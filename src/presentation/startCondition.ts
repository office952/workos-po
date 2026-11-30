import type { ExecutionTaskTransport } from "../api/types";
import { jobTaskAttentionNotes, presentJobStartBlockReason } from "./jobOperationNotes";

export type StartCondition = {
  text: string;
  /** Predecessors are not finished yet (server `waitingFor`). */
  waiting: boolean;
  /** Something other than predecessors needs a decision (resource, material, external, quality). */
  attention: boolean;
};

export type StartConditionScope = "job" | "workload";

/**
 * Why a planned operation can or cannot start, read from the server plan only.
 * Viewer-specific start blocks (who is identified, who works elsewhere) stay out of shared lists.
 * In the workload view the resource state is already the group and the binding line, so it is not repeated.
 */
export function presentStartCondition(task: ExecutionTaskTransport, scope: StartConditionScope): StartCondition | null {
  if (task.status !== "PLANNED") return null;
  const viewerBlock = presentJobStartBlockReason(task.startBlockReason);
  const blocks = [
    ...(scope === "job"
      ? jobTaskAttentionNotes(task).filter((note) => note !== viewerBlock)
      : [task.materialBlockLabel, task.externalBlockLabel, task.qualityBlockLabel].filter((note): note is string => Boolean(note))),
    ...(lacksEligiblePerson(task) ? [noEligiblePersonLabel(task)] : []),
  ];
  const waiting = task.waitingFor.length > 0;
  const parts = [...(waiting ? [`Așteaptă: ${task.waitingFor.join(" · ")}`] : []), ...blocks];
  if (parts.length === 0) return { text: "Nu așteaptă alte operații", waiting: false, attention: false };
  return { text: [...new Set(parts)].join(" · "), waiting, attention: blocks.length > 0 };
}

/** The server lists nobody with the competence; work done by an external provider does not need a person. */
export function lacksEligiblePerson(task: ExecutionTaskTransport): boolean {
  return task.status === "PLANNED" && !task.externalProviderLabel && Array.isArray(task.eligibleExecutors) && task.eligibleExecutors.length === 0;
}

function noEligiblePersonLabel(task: ExecutionTaskTransport): string {
  return task.requiredCapabilityLabel
    ? `Nicio persoană cu competența „${task.requiredCapabilityLabel}”.`
    : "Nicio persoană eligibilă configurată.";
}
