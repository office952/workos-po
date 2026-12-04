import type { ReactNode } from "react";
import type { JobRecord } from "../../api/jobRecord";
import type { ExecutionPlanTransport, ExecutionTaskTransport } from "../../api/types";
import { jobHref } from "../../routing/appRoute";
import type { JobSummaryContext } from "./JobRecordSummary";

function openTask(tasks: readonly ExecutionTaskTransport[]): ExecutionTaskTransport | null {
  return (
    tasks.find((task) => task.status === "IN_PROGRESS") ??
    tasks.find((task) => task.status !== "COMPLETED") ??
    null
  );
}

/**
 * The situation answers the administrator's questions from the plan, the dossier and the
 * economics the page already loaded. It does not invent progress, documents or costs.
 */
export function JobSituationBrief({
  record,
  plan,
  productionFinished,
  context,
  operationHref,
  economics,
}: {
  record: JobRecord;
  plan: ExecutionPlanTransport | null;
  productionFinished: boolean;
  context?: JobSummaryContext;
  operationHref: (id: string) => string;
  economics: ReactNode;
}) {
  const tasks = plan?.tasks ?? [];
  const progress = plan?.progress ?? null;
  const finishedCount = progress?.completed ?? tasks.filter((task) => task.status === "COMPLETED").length;
  const total = progress?.total ?? tasks.length;
  const openIssues = (record.issues ?? []).filter((issue) => issue.status !== "RESOLVED");
  const current = productionFinished ? null : openTask(tasks);
  const live = current?.status === "IN_PROGRESS";
  const documents = record.files.length;
  return (
    <section className="job-situation" aria-label="Situația lucrării">
      <header className="job-situation__now">
        <h2>Situația lucrării</h2>
      </header>
      <div className="job-situation__grid">
        <article>
          <h3>Finalizat</h3>
          <p className="job-situation__figure">{total > 0 ? `${finishedCount} din ${total}` : "Fără operații în plan"}</p>
          {progress && progress.inProgress > 0 ? <p>{progress.inProgress} în curs</p> : null}
          {progress && progress.waitingDependencies > 0 ? <p>{progress.waitingDependencies} așteaptă o dependență</p> : null}
        </article>
        <article>
          <h3>Necesită intervenție</h3>
          {openIssues.length > 0 ? (
            <ul>
              {openIssues.slice(0, 3).map((issue) => (
                <li key={issue.entryId}>
                  {issue.taskId ? (
                    <a href={operationHref(issue.taskId)}>{issue.taskLabel ?? issue.statusLabel}</a>
                  ) : (
                    <span>{issue.statusLabel}</span>
                  )}
                  <span>{issue.reasonLabel ?? issue.statusLabel}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>{context?.attentionLabel ?? "Nicio problemă deschisă."}</p>
          )}
        </article>
        <article>
          <h3>{live ? "În lucru" : "Urmează"}</h3>
          {current ? (
            <>
              <a className="job-situation__next" href={operationHref(current.taskId)}>
                {current.seqLabel} · {current.processLabel}
              </a>
              <p>{current.statusLabel}{current.scopeLabel ? ` · ${current.scopeLabel}` : ""}</p>
            </>
          ) : (
            <p>{productionFinished ? "Nu mai este o operație de continuat." : "Nicio operație deschisă."}</p>
          )}
        </article>
        <article>
          <h3>Documente</h3>
          <a href={jobHref(record.jobId, { section: "fisiere" })}>
            {documents === 0 ? "Niciun document în dosar" : documents === 1 ? "1 document în dosar" : `${documents} documente în dosar`}
          </a>
        </article>
      </div>
      {economics ? (
        <div className="job-situation__economics">
          <p className="job-situation__kicker">Rezultatul economic cunoscut</p>
          {economics}
        </div>
      ) : null}
    </section>
  );
}
