import { useMemo, useState } from "react";
import { presentOperatorSession } from "../adapters/operatorAdapter";
import { TransportError, readTransportErrorCode } from "../api/http";
import { configureOperatorPin, identifyOperator, logoutOperator } from "../api/operator";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import { InlineAlert } from "../components/InlineAlert";
import { LoadingFloor } from "../components/LoadingFloor";
import { SelectField } from "../components/SelectField";
import { StatusBadge } from "../components/StatusBadge";
import { SurfacePanel } from "../components/SurfacePanel";
import { TextField } from "../components/TextField";
import { Worklist } from "../components/Worklist";
import { WorklistRow } from "../components/WorklistRow";
import { invalidateAfterOperatorSessionChange } from "../data/invalidation";
import { writeResource } from "../data/resourceCache";
import { resourceKeys } from "../data/resourceKeys";
import {
  loadOperatorCandidates,
  loadOperatorInbox,
  loadOperatorSession,
} from "../data/routeLoaders";
import { useResource } from "../data/useResource";
import { SlicePage } from "../layout/SlicePage";
import { presentInboxContext, presentInboxLane, inboxLaneLabel } from "../presentation/inboxLane";
import type { InboxTaskLane, InboxTaskTransport } from "../api/types";
import "../styles/surfaces/atelier.css";
import { matchesSearch } from "../presentation/listFilter";
import { statusTone } from "../presentation/statusTone";
import { navigate } from "../routing/navigate";
import { OperationWorkspace } from "./OperationWorkspace";
import { atelierHref, executionHref } from "../routing/appRoute";

/** N-018 · the way back is named after where it really leads. */
function returnLabel(returnTo: string): string {
  return returnTo.startsWith("/lucrari/") ? "Revino la fișa lucrării" : "Revino la operație";
}

function taskHref(task: InboxTaskTransport, jobId: string | null): string {
  return executionHref(task.planId, { taskId: task.taskId, jobId: task.jobId ?? jobId });
}

function taskIdentity(task: InboxTaskTransport): string {
  return `${task.seqLabel ? `${task.seqLabel} ` : ""}${task.processLabel} · ${task.scopeLabel}`;
}

function LaneList({
  lane,
  label,
  tasks,
  jobId,
}: {
  lane: InboxTaskLane;
  label: string;
  tasks: readonly InboxTaskTransport[];
  jobId: string | null;
}) {
  if (tasks.length === 0) return null;
  return (
    <section className="atelier-lane" data-lane={lane} aria-labelledby={`atelier-lane-${lane}`}>
      <h2 className="atelier-lane__title" id={`atelier-lane-${lane}`}>{label}{" "}<span>{tasks.length}</span></h2>
      <Worklist variant="operational" label={label}>
        {tasks.map((task) => {
          const presented = presentInboxLane(task);
          return (
            <WorklistRow
              key={task.taskId}
              variant="operational"
              href={taskHref(task, jobId)}
              identity={taskIdentity(task)}
              identityDetail={lane === "in_progress_mine" || lane === "available_ready" ? task.providerLabel ?? undefined : presented.reason}
              context={presentInboxContext(task)}
              actionLabel={presented.actionLabel}
            />
          );
        })}
      </Worklist>
    </section>
  );
}

/** The operator's floor: the operation in hand, then what can start, then what cannot. */
function AtelierFloor({
  groups,
  jobId,
}: {
  groups: { lane: InboxTaskLane; label: string; tasks: InboxTaskTransport[] }[];
  jobId: string | null;
}) {
  const now = groups.find((group) => group.lane === "in_progress_mine");
  const ready = groups.find((group) => group.lane === "available_ready");
  const hero = now?.tasks[0] ?? ready?.tasks[0] ?? null;
  const heroFromNow = Boolean(now?.tasks[0]);
  const holds = groups.filter((group) => group.lane !== "in_progress_mine" && group.lane !== "available_ready");
  return (
    <div className="atelier-floor">
      {hero ? (
        <article className="atelier-now" data-live={heroFromNow ? "true" : "false"}>
          <p className="atelier-now__kicker">{heroFromNow ? "Execuți acum" : "Poți porni"}</p>
          <h2>{taskIdentity(hero)}</h2>
          <p>{presentInboxContext(hero)}</p>
          {hero.providerLabel ? <p>{hero.providerLabel}</p> : null}
          {!heroFromNow ? <p>{presentInboxLane(hero).reason}</p> : null}
          <a className="button button--primary atelier-now__action" href={taskHref(hero, jobId)}>
            Deschide operația
            <span className="u-visually-hidden"> {taskIdentity(hero)}</span>
          </a>
        </article>
      ) : null}
      <div className="atelier-queue">
        <LaneList lane="in_progress_mine" label={now?.label ?? "În lucru de tine"} tasks={heroFromNow ? now!.tasks.slice(1) : []} jobId={jobId} />
        <LaneList lane="available_ready" label={ready?.label ?? "Poate fi pornită"} tasks={heroFromNow ? (ready?.tasks ?? []) : (ready?.tasks.slice(1) ?? [])} jobId={jobId} />
        {holds.map((group) => (
          <LaneList key={group.lane} lane={group.lane} label={group.label} tasks={group.tasks} jobId={jobId} />
        ))}
      </div>
    </div>
  );
}

type AtelierPageProps = {
  jobId?: string | null;
  returnTo?: string | null;
  planId?: string | null;
  taskId?: string | null;
};

export function AtelierPage({ jobId = null, returnTo = null, planId = null, taskId = null }: AtelierPageProps) {
  const [lastSelection, setLastSelection] = useState({ planId, taskId, jobId });
  if (planId && (lastSelection.planId !== planId || lastSelection.taskId !== taskId || lastSelection.jobId !== jobId)) {
    setLastSelection({ planId, taskId, jobId });
  }
  const candidates = useResource(resourceKeys.operatorCandidates(), loadOperatorCandidates);
  const session = useResource(resourceKeys.operatorSession(), loadOperatorSession);
  const inbox = useResource(
    session.status === "success" && session.data ? resourceKeys.operatorInbox() : null,
    loadOperatorInbox,
  );
  const [query, setQuery] = useState("");
  const [personId, setPersonId] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [actionState, setActionState] = useState<"idle" | "pending" | "error">("idle");
  const [actionError, setActionError] = useState<string | null>(null);

  const people = useMemo(() => candidates.data ?? [], [candidates.data]);
  const currentSession = session.data ?? null;
  const tasks = useMemo(() => {
    const all = inbox.data?.tasks ?? [];
    if (!jobId) {
      return all;
    }
    return all.filter((task) => task.jobId === jobId);
  }, [inbox.data, jobId]);
  const selectedPersonId = personId || people[0]?.personId || "";
  const selected = people.find((item) => item.personId === selectedPersonId) ?? null;
  const shownTasks = tasks.filter(task => matchesSearch(query, [presentInboxContext(task), task.processLabel, task.scopeLabel, task.providerLabel ?? "", presentInboxLane(task).reason]));
  const laneOrder: InboxTaskLane[] = [
    "in_progress_mine",
    "waiting_operator",
    "available_ready",
    "available_needs_provider",
    "waiting_dependencies",
    "blocked_no_executor",
    "blocked_material",
  ];
  const laneGroups = laneOrder
    .map((lane) => ({
      lane,
      label: inboxLaneLabel(lane),
      tasks: shownTasks.filter((task) => task.lane === lane),
    }))
    .filter((group) => group.tasks.length > 0);
  const inProgressCount = tasks.filter((task) => task.lane === "in_progress_mine").length;
  const occupiedCount = tasks.filter((task) => task.lane === "waiting_operator").length;
  const readyCount = tasks.filter((task) => task.lane === "available_ready").length;
  const needsProviderCount = tasks.filter((task) => task.lane === "available_needs_provider").length;
  const waitingCount = tasks.filter((task) => task.lane === "waiting_dependencies").length;
  const blockedCount = tasks.filter((task) => task.lane === "blocked_material").length;
  const noExecutorCount = tasks.filter((task) => task.lane === "blocked_no_executor").length;
  const displayOrderNote = inbox.data?.displayOrderNote ?? null;
  const sessionKnown = session.status === "success";
  const candidatesPending = candidates.status !== "success" && people.length === 0;

  async function login(): Promise<void> {
    if (!selectedPersonId || pin.trim() === "") {
      return;
    }
    setActionState("pending");
    setActionError(null);
    try {
      const next = presentOperatorSession(await identifyOperator(selectedPersonId, pin));
      if (!next) {
        setActionState("error");
        setActionError("Identificarea nu a reușit.");
        return;
      }
      setPin("");
      setActionState("idle");
      writeResource(resourceKeys.operatorSession(), next);
      invalidateAfterOperatorSessionChange();
      if (returnTo && !planId) navigate(returnTo, "replace");
    } catch (error) {
      setActionState("error");
      const code =
        error instanceof TransportError ? readTransportErrorCode(error.body) : null;
      setActionError(
        code === "not_configured"
          ? "PIN-ul acestui operator nu este configurat."
          : "PIN-ul nu este recunoscut.",
      );
    }
  }

  async function configurePin(): Promise<void> {
    if (!selectedPersonId || pin.trim() === "" || pin !== confirmPin) {
      setActionState("error");
      setActionError("PIN-ul și confirmarea trebuie să coincidă.");
      return;
    }
    setActionState("pending");
    setActionError(null);
    try {
      await configureOperatorPin(selectedPersonId, pin, confirmPin);
      setConfirmPin("");
      setActionState("idle");
      invalidateAfterOperatorSessionChange();
    } catch {
      setActionState("error");
      setActionError("PIN-ul nu a putut fi configurat.");
    }
  }

  async function logout(): Promise<void> {
    await logoutOperator();
    writeResource(resourceKeys.operatorSession(), null);
    invalidateAfterOperatorSessionChange();
  }

  return (
    <SlicePage
      contextLabel="Atelier"
      currentHref={atelierHref({ jobId })}
      workspace="operational"
      surface="atelier"
      headerVariant="pilot-compact"
      eyebrow="Atelier"
      title="Atelier"
      lead={
        jobId
          ? "Operațiile tale pentru această lucrare."
          : "Continuă lucrul sau alege o operație disponibilă."
      }
      status={
        currentSession && planId ? <span className="atelier-current-operator">Operator: <strong>{currentSession.displayName}</strong></span> : !sessionKnown || currentSession ? null : (
          <StatusBadge label="Neidentificat" tone={statusTone("warning")} />
        )
      }
      action={
        currentSession ? (
          <Button variant="secondary" onClick={() => void logout()}>
            Ieși din atelier
          </Button>
        ) : null
      }
    >
      {currentSession && lastSelection.planId ? <div className="atelier-selection" hidden={!planId}>
        <a className="atelier-selection__back text-link" href={atelierHref({ jobId })}>← Lista mea de operații</a>
        {returnTo?.startsWith("/lucrari/") ? <a className="atelier-selection__back text-link" href={returnTo}>← Fișa lucrării</a> : null}
        <OperationWorkspace planId={lastSelection.planId} taskId={lastSelection.taskId} jobId={lastSelection.jobId} active={Boolean(planId)} />
      </div> : null}
      <div hidden={Boolean(currentSession && planId)} className="atelier-inbox">
      {candidates.status === "error" && people.length === 0 ? (
        <InlineAlert tone="error" title="Atelierul nu a putut fi citit">
          Operatorii nu sunt disponibili.
        </InlineAlert>
      ) : null}
      {!sessionKnown || candidatesPending ? (
        <SurfacePanel variant="operational" title="Operator" label="Identificare" busy>
          <LoadingFloor variant="operational" label="Se citește atelierul" />
        </SurfacePanel>
      ) : !currentSession ? (
        <SurfacePanel variant="operational" title="Operator" label="Identificare">
          {people.length === 0 ? (
            <EmptyState
              title="Nu există operatori configurați"
              description="Calificările se setează explicit în organizație. Atelierul nu creează persoane și nu atribuie meserii. Poți lucra comercial fără Atelier."
            />
          ) : (
            <div className="atelier-identify">
              <div className="atelier-identify__form">
              <SelectField
                id="operator-person"
                label="Persoană"
                value={selectedPersonId}
                options={people.map((item) => ({
                  value: item.personId,
                  label: item.displayName,
                }))}
                onChange={setPersonId}
              />
              <TextField
                id="operator-pin"
                label="PIN"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={pin}
                onChange={setPin}
              />
              {selected && !selected.pinConfigured ? (
                <>
                  <TextField
                    id="operator-pin-confirm"
                    label="Confirmă PIN"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    value={confirmPin}
                    onChange={setConfirmPin}
                  />
                  <Button
                    variant="secondary"
                    disabled={actionState === "pending"}
                    onClick={() => void configurePin()}
                  >
                    Configurează PIN
                  </Button>
                </>
              ) : (
                <Button disabled={actionState === "pending"} onClick={() => void login()}>
                  Identifică operatorul
                </Button>
              )}
          {actionError ? (
            <InlineAlert tone="error" title="Identificarea a eșuat">
              {actionError}
            </InlineAlert>
          ) : null}
              </div>
              <aside className="atelier-identify__aside">
                <p className="atelier-identify__kicker">Identificare</p>
                <ol>
                  <li>PIN-ul confirmă persoana. Lista nu pornește lucrul.</li>
                  <li>După identificare vezi ce poți executa, ce este blocat și ce așteaptă.</li>
                </ol>
                {returnTo ? (
                  <p>
                    <a className="text-link" href={returnTo}>
                      {returnLabel(returnTo)}
                    </a>
                  </p>
                ) : null}
              </aside>
            </div>
          )}
        </SurfacePanel>
      ) : (
        <SurfacePanel
          variant="flush"
          label="Sarcini"
          busy={inbox.status === "loading" && tasks.length === 0}
        >
          <div className="lane-summary atelier-status">
            <p className="atelier-operator">
              <span className="atelier-operator__kicker">Operator</span>
              <strong>{currentSession.displayName}</strong>
            </p>
            {returnTo ? (
              <a className="text-link" href={returnTo}>
                {returnLabel(returnTo)}
              </a>
            ) : null}
            {inbox.status === "success" ? (
              <>
                <span>{inProgressCount} în lucru de tine</span>
                {occupiedCount > 0 ? <span>{occupiedCount} așteaptă să termini operația în lucru</span> : null}
                <span>{readyCount} pot fi pornite</span>
                {needsProviderCount > 0 ? (
                  <span>{needsProviderCount} necesită alocare</span>
                ) : null}
                {waitingCount > 0 ? <span>{waitingCount} așteaptă dependențe</span> : null}
                {noExecutorCount > 0 ? <span>{noExecutorCount} fără persoană eligibilă</span> : null}
                {blockedCount > 0 ? <span>{blockedCount} material blocant</span> : null}
              </>
            ) : (
              <span>Se citește</span>
            )}
          </div>
          {inbox.status !== "success" && tasks.length === 0 ? (
            <LoadingFloor
              variant="registry"
              worklistVariant="operational"
              reserveToolbar={false}
              label="Se citesc sarcinile"
              columns={["Sarcină", "Context", "Pregătire", "Acțiune"]}
            />
          ) : null}
          {inbox.status === "success" && tasks.length === 0 ? (
            <div className="ui-panel__pad">
              <EmptyState
                title={
                  jobId
                    ? "Nu există sarcini pentru această lucrare în inbox."
                    : "Nu există sarcini în inbox-ul curent."
                }
              />
              {jobId ? (
                <p>
                  <a className="text-link" href={atelierHref()}>
                    Vezi toate sarcinile
                  </a>
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="atelier-toolbar"><label className="production-search"><span className="u-visually-hidden">Caută în atelier</span><input type="search" placeholder="Caută lucrare, client sau operație" value={query} onChange={event => setQuery(event.target.value)} /></label><span role="status">{shownTasks.length} din {tasks.length} operații</span></div>
          {query && shownTasks.length === 0 ? <EmptyState title="Nicio operație pentru această căutare." /> : null}
          <AtelierFloor groups={laneGroups} jobId={jobId} />
          <div className="ui-panel__pad">
            <p className="ui-note">
              Selectarea unei operații nu pornește lucrul.
              {displayOrderNote ? ` ${displayOrderNote}` : ""}
            </p>
          </div>
        </SurfacePanel>
      )}
      </div>
    </SlicePage>
  );
}
