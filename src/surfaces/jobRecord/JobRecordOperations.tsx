import { createPortal } from "react-dom";
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { JobRecord, WorkHoursTask } from "../../api/jobRecord";
import type { ExecutionPlanTransport, ExecutionTaskTransport } from "../../api/types";
import { Button } from "../../components/Button";
import { InlineAlert } from "../../components/InlineAlert";
import { lacksEligiblePerson, presentStartCondition } from "../../presentation/startCondition";
import { exportHours } from "./exportHours";
import { moment } from "./format";
import { sessionPresenceLabel, taskEvidence } from "./peopleModel";
import { Heading } from "./presentation";
import "../../styles/surfaces/job-operation-bench.css";

const OPERATION_FILTERS = [
  { status: "ALL", label: "Toate" },
  { status: "IN_PROGRESS", label: "În lucru" },
  { status: "COMPLETED", label: "Finalizate" },
  { status: "PLANNED", label: "Planificate" },
  { status: "WAITING", label: "Așteaptă alte operații" },
] as const;
type OperationFilter = (typeof OPERATION_FILTERS)[number]["status"];

function resultCountLabel(count: number): string {
  return count === 1 ? "1 rezultat" : `${count} rezultate`;
}

function waitingForOthers(planTask: ExecutionTaskTransport | undefined): boolean {
  return Boolean(planTask && planTask.status !== "COMPLETED" && planTask.waitingFor.length > 0);
}

function notStarted(task: WorkHoursTask): boolean {
  return task.status === "PLANNED" && !task.startedAt && task.people.length === 0;
}

function planSummary(plan: ExecutionPlanTransport): string | null {
  const progress = plan.progress;
  if (!progress) return null;
  const noPerson = plan.tasks.filter(lacksEligiblePerson).length;
  const parts = [
    progress.waitingDependencies > 0 ? `${progress.waitingDependencies} așteaptă operații anterioare` : null,
    progress.noProvider > 0 ? `${progress.noProvider} fără utilaj sau zonă eligibilă` : null,
    noPerson > 0 ? `${noPerson} fără persoană cu competența necesară` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

function quantityText(task: WorkHoursTask): string {
  if (!task.plannedQuantity) return "Planificat: neînregistrat";
  return `Planificat: ${task.plannedQuantity.value.toLocaleString("ro-RO")} ${task.plannedQuantity.unit}`;
}

/**
 * N-018 · compact operation switcher: the current operation with its place in the plan, the
 * previous and next operations by name, and every operation grouped by component with its state.
 */
function OperationSwitcher({ tasks, current, onOpen }: { tasks: readonly WorkHoursTask[]; current: WorkHoursTask; onOpen: (taskId: string) => void }) {
  const [listOpen, setListOpen] = useState(false);
  const listId = useId();
  const index = tasks.findIndex((task) => task.taskId === current.taskId);
  const previous = index > 0 ? tasks[index - 1] : null;
  const next = index >= 0 && index < tasks.length - 1 ? tasks[index + 1] : null;
  const groups: { scope: string; tasks: WorkHoursTask[] }[] = [];
  for (const task of tasks) {
    const group = groups.find((item) => item.scope === task.scopeLabel);
    if (group) group.tasks.push(task);
    else groups.push({ scope: task.scopeLabel, tasks: [task] });
  }
  function choose(taskId: string) {
    setListOpen(false);
    onOpen(taskId);
  }
  return (
    <nav className="op-switcher" aria-label="Comutator operații">
      <div className="op-switcher__head">
        <p className="op-switcher__place">{`Operația ${current.seqLabel} din ${tasks.length} · ${current.scopeLabel}`}</p>
        <button type="button" className="op-switcher__all" aria-expanded={listOpen} aria-controls={listId} onClick={() => setListOpen((open) => !open)}>
          Toate operațiile <span aria-hidden="true">{listOpen ? "▴" : "▾"}</span>
        </button>
      </div>
      {listOpen ? (
        <div id={listId} className="op-switcher__list">
          {groups.map((group) => (
            <section key={group.scope} aria-label={group.scope}>
              <p className="op-switcher__group">{`${group.scope} · ${group.tasks.filter((task) => task.status === "COMPLETED").length}/${group.tasks.length}`}</p>
              <ul>
                {group.tasks.map((task) => (
                  <li key={task.taskId}>
                    <button type="button" aria-current={task.taskId === current.taskId ? "true" : undefined} onClick={() => choose(task.taskId)}>
                      <span className="op-switcher__seq">{task.seqLabel}</span>
                      <span><strong>{task.processLabel}</strong><small>{task.statusLabel}{task.people.length ? ` · ${task.people.length} ${task.people.length === 1 ? "persoană" : "persoane"}` : ""}</small></span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}
      <div className="op-switcher__steps">
        {previous ? (
          <button type="button" className="op-switcher__step" onClick={() => onOpen(previous.taskId)}>
            <span aria-hidden="true">‹</span><span><small>Anterioara</small>{`${previous.seqLabel} · ${previous.processLabel}`}</span>
          </button>
        ) : <span className="op-switcher__step" data-empty>Prima operație</span>}
        {next ? (
          <button type="button" className="op-switcher__step" data-next onClick={() => onOpen(next.taskId)}>
            <span><small>Următoarea</small>{`${next.seqLabel} · ${next.processLabel}`}</span><span aria-hidden="true">›</span>
          </button>
        ) : <span className="op-switcher__step" data-empty>Ultima operație</span>}
      </div>
    </nav>
  );
}

function OperationEvidence({ task }: { task: WorkHoursTask }) {
  return (
    <>
      <div data-op-part="brief">
      <h4>Rezultate</h4>
      <div className="job-record__facts-grid">
        <div>
          <h5>Cantități</h5>
          <p>{quantityText(task)}</p>
          <p>{task.completedQuantityLabel ?? "Realizat: neînregistrat"}</p>
          {task.varianceLabel ? <p>{task.varianceLabel}</p> : null}
        </div>
        <div>
          <h5>Consumuri</h5>
          {task.plannedConsumption?.length ? (
            <ul aria-label="Consum planificat">
              {task.plannedConsumption.map((item, index) => (
                <li key={`${item.resourceLabel}-${index}`}>Planificat · {item.resourceLabel}: {item.quantity.toLocaleString("ro-RO")} {item.unit}</li>
              ))}
            </ul>
          ) : <p>Consum planificat: neînregistrat</p>}
          {task.actualConsumption.length ? (
            <ul aria-label="Consum efectiv">
              {task.actualConsumption.map((item, index) => (
                <li key={`${item.resourceLabel}-${index}`}>Efectiv · {item.resourceLabel}: {item.actualQuantity.toLocaleString("ro-RO")} {item.unit}</li>
              ))}
            </ul>
          ) : <p>Fără consum înregistrat</p>}
        </div>
        <div>
          <h5>Control</h5>
          {task.qualityLabel ? <p>{task.qualityLabel}</p> : null}
          {!task.qualityLabel ? <p>Control neînregistrat</p> : null}
        </div>
      </div>
      </div>
      <div data-op-part="people">
      <h4>Sesiuni</h4>
      {task.sessions.length ? (
        <table className="job-record__table">
          <caption className="u-visually-hidden">Sesiuni pentru {task.seqLabel} · {task.processLabel}</caption>
          <thead><tr><th>Persoană</th><th>Intrare</th><th>Ieșire</th><th>Timp</th></tr></thead>
          <tbody>
            {task.sessions.map((session) => (
              <tr key={session.sessionId}>
                <td data-label="Persoană">{session.personLabel}</td>
                <td data-label="Intrare">{moment(session.startedAt)}</td>
                <td data-label="Ieșire">{session.endedAt ? moment(session.endedAt) : "Sesiune activă"}</td>
                <td data-label="Timp">{session.timeLabel}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">TOTAL OPERAȚIE</th><td /><td /><td>{task.timeLabel}</td></tr></tfoot>
        </table>
      ) : <p>Fără sesiuni înregistrate. Orele lipsă rămân neînregistrate.</p>}
      </div>
    </>
  );
}

const OPERATION_TABS = [
  { id: "brief", label: "Pe scurt" },
  { id: "files", label: "Fișiere" },
  { id: "people", label: "Oameni" },
  { id: "history", label: "Istoric" },
] as const;
type OperationTab = (typeof OPERATION_TABS)[number]["id"];

export function JobRecordOperations({
  record,
  plan = null,
  selectedTaskId,
  selectedLabel,
  invalidTask,
  planUnavailable,
  workspaceHref,
  onOpen,
  onClose,
  dossier,
  viewer = null,
  viewerExpanded = false,
}: {
  record: JobRecord | null;
  plan?: ExecutionPlanTransport | null;
  selectedTaskId: string | null;
  selectedLabel: string | null;
  invalidTask: boolean;
  planUnavailable: boolean;
  workspaceHref: string | null;
  onOpen: (taskId: string) => void;
  onClose: () => void;
  dossier: ReactNode;
  /** N-018 · the file viewer next to the open operation. */
  viewer?: ReactNode;
  viewerExpanded?: boolean;
}) {
  const detailId = useId();
  const hours = record?.hours ?? null;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<OperationFilter>('ALL');
  const selected = hours?.tasks.find((task) => task.taskId === selectedTaskId) ?? null;
  const planTasks = new Map((plan?.tasks ?? []).map((task) => [task.taskId, task]));
  const filters = OPERATION_FILTERS.filter(({ status }) => status !== 'WAITING' || plan !== null);
  const summary = plan ? planSummary(plan) : null;
  function filterAllows(task: WorkHoursTask, status: OperationFilter): boolean {
    if (status === 'ALL') return true;
    if (status === 'WAITING') return waitingForOthers(planTasks.get(task.taskId));
    return task.status === status;
  }
  function matches(task: WorkHoursTask, text: string, status: OperationFilter) {
    return filterAllows(task, status) &&
      [task.seqLabel, task.processLabel, task.scopeLabel, task.providerLabel, ...task.people.map(person => person.label)]
        .join(' ').toLocaleLowerCase('ro').includes(text.trim().toLocaleLowerCase('ro'));
  }
  const visibleTasks = hours?.tasks.filter(task => matches(task, query, filter)) ?? [];
  function changeFilter(text: string, status: OperationFilter) {
    setQuery(text);
    setFilter(status);
    if (selected && !matches(selected, text, status)) onClose();
  }
  const toggles = useRef(new Map<string, HTMLButtonElement>());
  const rootRef = useRef<HTMLElement>(null);
  const standbyRef = useRef<HTMLDivElement>(null);
  const [host] = useState(() => {
    const node = document.createElement("div");
    node.className = "job-record__detail-host";
    return node;
  });
  const open = Boolean(selectedTaskId);
  const [placed, setPlaced] = useState(false);
  const label = selected ? `${selected.seqLabel} · ${selected.processLabel}` : selectedLabel;
  // N-018 · sub-tabs of the open operation; they only show or hide blocks, so drafts survive.
  const [opTab, setOpTab] = useState<{ taskId: string | null; tab: OperationTab }>({ taskId: selectedTaskId, tab: "brief" });
  if (opTab.taskId !== selectedTaskId) setOpTab({ taskId: selectedTaskId, tab: "brief" });
  const fileCount = selected && record ? record.files.filter((file) => file.usages.some((usage) => usage.taskId === selected.taskId)).length : null;
  const tabCount = (tab: OperationTab): number | null => (tab === "files" ? fileCount : tab === "people" ? selected?.people.length ?? null : null);

  useLayoutEffect(() => {
    const slot = rootRef.current?.querySelector<HTMLElement>("[data-detail-slot='open']");
    const destination = slot ?? standbyRef.current;
    const active = document.activeElement;
    const movingFocus = active instanceof HTMLElement && host.contains(active) ? active : null;
    const moved = Boolean(destination && host.parentElement !== destination);
    if (moved && destination) destination.appendChild(host);
    if (moved && movingFocus && document.activeElement !== movingFocus) movingFocus.focus();
    const nextPlaced = Boolean(slot && host.parentElement === slot);
    setPlaced((current) => current === nextPlaced ? current : nextPlaced);
  }, [host, selectedTaskId, record]);

  // Closing the bench brings the register back; focus returns to the operation that was open.
  const lastOpen = useRef<string | null>(null);
  useEffect(() => {
    if (selectedTaskId) {
      lastOpen.current = selectedTaskId;
      return;
    }
    const previous = lastOpen.current;
    lastOpen.current = null;
    if (previous) toggles.current.get(previous)?.focus();
  }, [selectedTaskId]);

  function close() {
    onClose();
  }

  const detail = open || dossier ? createPortal(
    <section id={detailId} className="job-record__operation-detail" aria-label="Dosarul operației selectate" data-op-tab={selected ? opTab.tab : undefined}>
      <header>
        <h3 tabIndex={-1}>{label ?? "Operație"}</h3>
        <Button variant="secondary" onClick={close}>Închide detaliul</Button>
      </header>
      {selected ? <p>{selected.scopeLabel} · {selected.statusLabel}</p> : null}
      {workspaceHref ? <a className="job-sheet__link-button" href={workspaceHref}>{selected ? `Deschide operația ${selected.seqLabel} în Atelier` : "Deschide operația în Atelier"}</a> : null}
      {selected ? (
        <div className="op-tabs" role="group" aria-label="Părțile operației">
          {OPERATION_TABS.map((tab) => {
            const count = tabCount(tab.id);
            return (
              <button key={tab.id} type="button" aria-pressed={opTab.tab === tab.id} onClick={() => setOpTab({ taskId: selectedTaskId, tab: tab.id })}>
                {count === null ? tab.label : `${tab.label} · ${count}`}
              </button>
            );
          })}
        </div>
      ) : null}
      {selected ? <OperationEvidence task={selected} /> : open ? <p>Rezultatele și sesiunile se afișează după citirea evidenței.</p> : null}
      {dossier}
    </section>,
    host,
  ) : null;

  return (
    <section ref={rootRef} className="job-record__section" aria-label="Operațiile lucrării">
      <header>
        <div>
          <Heading icon="hours">Operațiile lucrării</Heading>
          <p>Stare, participanți și timp. Deschide o operație pentru rezultate și dosar.</p>
        </div>
        {hours && record ? <Button variant="secondary" onClick={() => exportHours(record)}>Exportă orele CSV</Button> : null}
      </header>
      {planUnavailable ? <InlineAlert tone="error" title="Operațiile nu au putut fi citite">Drepturile și detaliile operațiilor nu sunt disponibile.</InlineAlert> : null}
      {invalidTask ? <InlineAlert tone="error" title="Operația nu există în această lucrare">Linkul nu a fost înlocuit cu altă operație.</InlineAlert> : null}
      {hours && selected ? (
        <div className="op-bench" data-viewer={viewer ? "" : undefined} data-expanded={viewer && viewerExpanded ? "" : undefined}>
          <OperationSwitcher tasks={hours.tasks} current={selected} onOpen={onOpen} />
          <div data-detail-slot="open" />
          {viewer}
        </div>
      ) : null}
      {hours && !selected ? <div className="job-record__operation-toolbar">
        <label className="job-record__search">Caută operație, componentă sau persoană<input type="search" value={query} onChange={event => changeFilter(event.target.value, filter)}/></label>
        <div className="job-plan__filters" role="group" aria-label="Filtrează operațiile">
          {filters.map(({ status, label }) => <button key={status} type="button" aria-pressed={filter === status} onClick={() => changeFilter(query, status)}>{label} · {hours.tasks.filter(task => filterAllows(task, status)).length}</button>)}
        </div>
        <p className="job-record__result-count" role="status">{resultCountLabel(visibleTasks.length)}</p>
        {summary ? <p className="job-record__plan-summary">{summary}. Ordinea operațiilor urmează dependențele planului, nu o programare.</p> : null}
      </div> : null}
      {hours && !selected ? (
        <table className="job-record__table job-record__operations-table">
          <caption className="u-visually-hidden">Registrul operațiilor</caption>
          <thead><tr><th scope="col">Operație / componentă</th><th scope="col">Stare</th><th scope="col">Participanți</th><th scope="col">Ore</th><th scope="col">Început / final</th></tr></thead>
          <tbody>
            {visibleTasks.map((task) => {
              const expanded = task.taskId === selectedTaskId;
              const planTask = planTasks.get(task.taskId);
              const condition = task.status === "PLANNED" && planTask ? presentStartCondition(planTask, "job") : null;
              const idle = notStarted(task);
              return (
                <Fragment key={task.taskId}>
                  <tr data-selected={expanded} data-not-started={idle || undefined}>
                    <td data-label="Operație">
                      <button
                        type="button"
                        className="job-record__operation-toggle"
                        aria-expanded={expanded}
                        aria-controls={expanded ? detailId : undefined}
                        ref={(node) => { if (node) toggles.current.set(task.taskId, node); else toggles.current.delete(task.taskId); }}
                        onClick={() => expanded ? close() : onOpen(task.taskId)}
                      >
                        {task.seqLabel} · {task.processLabel}
                      </button>
                      <p>{task.scopeLabel}{task.providerLabel || task.externalProviderLabel ? ` · ${task.externalProviderLabel ?? task.providerLabel}` : ''}</p>
                    </td>
                    <td data-label="Stare">
                      <span className="job-record__status" data-status={task.status}>{task.statusLabel}</span>
                      {task.status === "IN_PROGRESS" ? <p className="job-record__session" data-live={taskEvidence(task).activeSessions > 0 ? "true" : "false"}>{sessionPresenceLabel(task)}</p> : null}
                      {condition ? <p className="job-record__start-condition" data-attention={condition.attention || undefined}>{condition.text}</p> : null}
                    </td>
                    {idle ? <>
                      <td data-label="Participanți" data-idle>—</td>
                      <td data-label="Ore" data-idle>Neîncepută</td>
                      <td data-label="Început / final" data-idle>—</td>
                    </> : <>
                    <td data-label="Participanți">{task.people.length ? task.people.map((person) => <p key={person.personId}>{person.label} · {person.timeLabel}{person.active ? " · activ" : ""}</p>) : "Fără sesiuni înregistrate"}</td>
                    <td data-label="Ore">
                      <p className="job-record__hours"><span>Oameni</span><strong>{task.timeLabel}</strong></p>
                      {!task.complete ? <p>{task.coverageLabel}</p> : null}
                      {task.declaredDurationLabel ? <p>Durată declarată: {task.declaredDurationLabel}</p> : null}
                      <p>Utilaj: {task.machineTimeLabel ?? "Fără rulări înregistrate"}</p>
                    </td>
                    <td data-label="Început / final">
                      <span className="job-record__date">Început: {moment(task.startedAt)}</span>
                      <span className="job-record__date">Final: {moment(task.completedAt)}</span>
                    </td>
                    </>}
                  </tr>
                  <tr hidden={!expanded} className="job-record__detail-row">
                    <td colSpan={5}><div data-detail-slot={expanded ? "open" : "closed"} /></td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">TOTAL ÎNREGISTRAT</th>
              <td>{hours.coverageLabel}</td>
              <td>{hours.people.length} persoane</td>
              <td><p className="job-record__hours"><span>Oameni</span><strong>{hours.totalLabel}</strong></p><p>Utilaj: {hours.machineTimeLabel}</p></td>
              <td><span className="job-record__date">Început: {moment(hours.startedAt)}</span><span className="job-record__date">Final: {moment(hours.completedAt)}</span></td>
            </tr>
          </tfoot>
        </table>
      ) : record && !hours ? <p>Planul de execuție nu există încă.</p> : null}
      {hours && !selected && !visibleTasks.length ? <p role="status">Nicio operație nu corespunde filtrelor.</p> : null}
      {hours ? <section className="job-record__print-sheet" hidden aria-label="Rezultatele operațiilor pentru tipărire">
        <h2>Rezultatele operațiilor</h2>
        {hours.tasks.map((task) => <article key={task.taskId}>
          <h3>{task.seqLabel} · {task.processLabel}</h3>
          <p>{task.scopeLabel} · {task.statusLabel}</p>
          <p>Oameni: {task.timeLabel}</p>
          <p>{task.coverageLabel}</p>
          {task.declaredDurationLabel ? <p>Durată declarată: {task.declaredDurationLabel}</p> : null}
          <p>Utilaj: {task.machineTimeLabel ?? "Fără rulări înregistrate"}</p>
          <p>Început: {moment(task.startedAt)}</p>
          <p>Final: {moment(task.completedAt)}</p>
          <OperationEvidence task={task} />
        </article>)}
      </section> : null}
      <div ref={standbyRef} hidden={placed || !open} />
      {detail}
    </section>
  );
}
