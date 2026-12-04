import type { ReactNode } from "react";
import type { JobRecord } from "../api/jobRecord";
import type { ExecutionPlanTransport } from "../api/types";
import type { JobSheetSection } from "../routing/appRoute";
import { JobRecordFiles } from "./jobRecord/JobRecordFiles";
import { JobRecordHistory } from "./jobRecord/JobRecordHistory";
import { JobRecordIssues } from "./jobRecord/JobRecordIssues";
import { JobRecordOperations } from "./jobRecord/JobRecordOperations";
import { JobRecordPeople } from "./jobRecord/JobRecordPeople";
import { JobSituationBrief } from "./jobRecord/JobSituationBrief";
import { JobRecordSummary, type JobSummaryContext } from "./jobRecord/JobRecordSummary";
import "../styles/surfaces/job-record.css";

function Section({ active, section, children }: { active: JobSheetSection; section: JobSheetSection; children: ReactNode }) {
  return <div className="job-sheet__section" hidden={active !== section}>{children}</div>;
}

export function JobRecordView({
  section,
  record,
  canWriteFiles,
  operationHref,
  selectedTaskId,
  selectedLabel,
  invalidTask,
  planUnavailable,
  workspaceHref,
  onOpenTask,
  onCloseTask,
  dossier,
  viewer = null,
  viewerExpanded = false,
  files,
  dates,
  economics = null,
  supervision = null,
  summaryContext,
  productionFinished = false,
  plan = null,
}: {
  section: JobSheetSection;
  record: JobRecord | null;
  /** The execution plan the page already reads: why each open operation can or cannot start. */
  plan?: ExecutionPlanTransport | null;
  canWriteFiles: boolean;
  operationHref: (id: string) => string;
  selectedTaskId: string | null;
  selectedLabel: string | null;
  invalidTask: boolean;
  planUnavailable: boolean;
  workspaceHref: string | null;
  onOpenTask: (taskId: string) => void;
  onCloseTask: () => void;
  dossier: ReactNode;
  viewer?: ReactNode;
  viewerExpanded?: boolean;
  /** The Fișiere section, built by the page (its file detail lives in the URL). */
  files?: ReactNode;
  dates: ReactNode;
  /** Commercial & Financial V1: planned vs operational result (Owner only, built by the page). */
  economics?: ReactNode;
  /** Production supervision for the Operații section (built by the page from server flags). */
  supervision?: ReactNode;
  summaryContext?: JobSummaryContext;
  productionFinished?: boolean;
}) {
  return (
    <div className="job-record job-record-sections">
      <Section active={section} section="situatie">
        {record ? (
          <JobSituationBrief
            record={record}
            plan={plan}
            productionFinished={productionFinished}
            context={summaryContext}
            operationHref={operationHref}
            economics={economics}
          />
        ) : null}
        {record?.hours ? <JobRecordSummary record={record} operationHref={operationHref} /> : record ? (
          <section className="job-record__section" aria-label="Evidența orelor">
            <h2>Evidența orelor</h2>
            <p>Evidența orelor, a duratei calendaristice și a timpului de utilaj nu este disponibilă.</p>
          </section>
        ) : null}
        {record ? <JobRecordIssues record={record} operationHref={operationHref} /> : null}
      </Section>
      <Section active={section} section="operatii">
        {supervision}
        <JobRecordOperations
          record={record}
          plan={plan}
          selectedTaskId={selectedTaskId}
          selectedLabel={selectedLabel}
          invalidTask={invalidTask}
          planUnavailable={planUnavailable}
          workspaceHref={workspaceHref}
          onOpen={onOpenTask}
          onClose={onCloseTask}
          dossier={dossier}
          viewer={section === "operatii" ? viewer : null}
          viewerExpanded={viewerExpanded}
        />
      </Section>
      <Section active={section} section="fisiere">
        {files ?? (record ? <JobRecordFiles record={record} canWriteFiles={canWriteFiles} operationHref={operationHref} /> : null)}
      </Section>
      <Section active={section} section="oameni">
        {record ? <JobRecordPeople key={record.jobId} record={record} productionFinished={productionFinished} operationHref={operationHref} /> : null}
      </Section>
      <Section active={section} section="istoric">
        {record ? <JobRecordHistory events={record.timeline} operationHref={operationHref} /> : null}
      </Section>
      <Section active={section} section="date">
        {dates}
      </Section>
    </div>
  );
}
