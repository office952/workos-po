import type { ProductionCapabilityClassId } from "../processes/catalog.js";
import type { PeopleEligibilityContext } from "../people/eligibility.js";
import type { Person } from "../people/identity.js";
import {
  assignedProviderStillValid,
  dependenciesCompleted,
  plannedExecutorStartError,
  projectExecutionPlanView,
  executionModeOf,
  taskRequiresProvider,
  type ExecutionPlanRecord,
  type ExecutionPlanView,
  type ExecutionTaskView,
} from "./plan.js";
import {
  DISABLED_MATERIAL_READINESS,
  type MaterialReadinessContext,
} from "./materialReadiness.js";
import type { AcceptedProductionSnapshot } from "../production/snapshot.js";
import { activeWorkSessions } from "./workSessions.js";
import {
  workcenterRegistry,
  type WorkcenterRegistry,
} from "../workcenters/catalog.js";

export type OperatorInboxLaneKind =
  | "in_progress_mine"
  | "available_ready"
  | "available_needs_provider"
  | "waiting_operator"
  | "waiting_dependencies"
  | "blocked_no_executor"
  | "blocked_material";

export type OperatorInboxTaskItem = {
  taskId: string;
  planId: string;
  jobId: string | null;
  productLabel: string;
  inscription: string;
  customerDisplayName: string | null;
  processLabel: string;
  scopeLabel: string;
  seqLabel: string;
  requiredCapabilityLabel: string;
  statusLabel: string;
  providerLabel: string | null;
  requiresProvider: boolean;
  waitingForLabels: readonly string[];
  reservedForLabel: string | null;
  canClaimStart: boolean;
  materialBlockLabel: string | null;
  workspaceHref: string;
  lane: OperatorInboxLaneKind;
  planCreatedAt: string;
  seq: number;
};

export type OperatorTaskInboxProjection = {
  operator: {
    personId: string;
    displayName: string;
    availability: Person["availability"];
  };
  summary: {
    inProgressMine: number;
    availableReady: number;
    availableNeedsProvider: number;
    waitingOperator: number;
    waitingDependencies: number;
    blockedNoExecutor: number;
    blockedMaterial: number;
  };
  inProgressMine: readonly OperatorInboxTaskItem[];
  availableReady: readonly OperatorInboxTaskItem[];
  availableNeedsProvider: readonly OperatorInboxTaskItem[];
  waitingOperator: readonly OperatorInboxTaskItem[];
  waitingDependencies: readonly OperatorInboxTaskItem[];
  blockedNoExecutor: readonly OperatorInboxTaskItem[];
  blockedMaterial: readonly OperatorInboxTaskItem[];
  displayOrderNote: string;
};

export const OPERATOR_INBOX_DISPLAY_ORDER_NOTE =
  "Ordinea de afișare nu reprezintă programare sau prioritate de producție.";

export type OperatorInboxPlanSource = {
  record: ExecutionPlanRecord;
  snapshot: AcceptedProductionSnapshot | null;
  customerDisplayName: string | null;
  jobId?: string | null;
};

export function projectOperatorTaskInbox(input: {
  currentOperator: Person;
  people: readonly Person[];
  eligibility: PeopleEligibilityContext | null;
  plans: readonly OperatorInboxPlanSource[];
  providerRegistry?: WorkcenterRegistry;
  material?: MaterialReadinessContext;
}): OperatorTaskInboxProjection {
  const { currentOperator, people, eligibility, plans } = input;
  const providerRegistry = input.providerRegistry ?? workcenterRegistry;
  const material = input.material ?? DISABLED_MATERIAL_READINESS;
  const items: OperatorInboxTaskItem[] = [];
  let activeWorkTaskId: string | null = null;
  for (const plan of plans) {
    for (const task of plan.record.tasks) {
      if (activeWorkSessions(task).some((session) => session.personId === currentOperator.personId)) {
        activeWorkTaskId = task.taskId;
      }
    }
  }

  for (const plan of plans) {
    const view = projectExecutionPlanView(
      plan.record,
      people,
      plan.snapshot,
      eligibility,
      currentOperator.personId,
      providerRegistry,
      material,
      undefined,
      undefined,
      activeWorkTaskId,
    );
    const byId = new Map(view.tasks.map((task) => [task.taskId, task]));
    for (const task of view.tasks) {
      const item = classifyInboxTask({
        task,
        view,
        byId,
        currentOperatorId: currentOperator.personId,
        people,
        eligibility,
        customerDisplayName: plan.customerDisplayName,
        jobId: plan.jobId ?? plan.snapshot?.sourceOrderSnapshotId ?? null,
        planCreatedAt: view.plan.createdAt,
        providerRegistry,
      });
      if (item) {
        items.push(item);
      }
    }
  }

  const sorted = [...items].sort(compareInboxItems);
  const inProgressMine = sorted.filter((item) => item.lane === "in_progress_mine");
  const availableReady = sorted.filter((item) => item.lane === "available_ready");
  const availableNeedsProvider = sorted.filter(
    (item) => item.lane === "available_needs_provider",
  );
  const waitingOperator = sorted.filter((item) => item.lane === "waiting_operator");
  const waitingDependencies = sorted.filter(
    (item) => item.lane === "waiting_dependencies",
  );
  const blockedNoExecutor = sorted.filter((item) => item.lane === "blocked_no_executor");
  const blockedMaterial = sorted.filter((item) => item.lane === "blocked_material");

  return {
    operator: {
      personId: currentOperator.personId,
      displayName: currentOperator.displayName,
      availability: currentOperator.availability,
    },
    summary: {
      inProgressMine: inProgressMine.length,
      availableReady: availableReady.length,
      availableNeedsProvider: availableNeedsProvider.length,
      waitingOperator: waitingOperator.length,
      waitingDependencies: waitingDependencies.length,
      blockedNoExecutor: blockedNoExecutor.length,
      blockedMaterial: blockedMaterial.length,
    },
    inProgressMine,
    availableReady,
    availableNeedsProvider,
    waitingOperator,
    waitingDependencies,
    blockedNoExecutor,
    blockedMaterial,
    displayOrderNote: OPERATOR_INBOX_DISPLAY_ORDER_NOTE,
  };
}

function classifyInboxTask(input: {
  task: ExecutionTaskView;
  view: ExecutionPlanView;
  byId: ReadonlyMap<string, ExecutionTaskView>;
  currentOperatorId: string;
  people: readonly Person[];
  eligibility: PeopleEligibilityContext | null;
  customerDisplayName: string | null;
  jobId: string | null;
  planCreatedAt: string;
  providerRegistry: WorkcenterRegistry;
}): OperatorInboxTaskItem | null {
  const { task, byId, currentOperatorId, people, eligibility } = input;

  if (executionModeOf(task) === "EXTERNAL") {
    return null;
  }

  if (task.status === "IN_PROGRESS" && (task.canLeave || (!(task.workSessions ?? []).length && task.assignedExecutor?.id === currentOperatorId))) {
    return toInboxItem(input, "in_progress_mine");
  }

  if (task.status === "IN_PROGRESS") return task.canClaimStart ? toInboxItem(input, "available_ready") : null;

  if (task.status !== "PLANNED") {
    return null;
  }

  const nobodyEligible = eligibility !== null && task.eligibleExecutors.length === 0;

  if (!nobodyEligible && !task.canClaimStart && task.assignedExecutor && task.assignedExecutor.id !== currentOperatorId) {
    return null;
  }

  const eligibilityBlock = plannedExecutorStartError(
    currentOperatorId,
    task.requiredCapabilityId as ProductionCapabilityClassId,
    people,
    eligibility,
  );
  if (!nobodyEligible && eligibilityBlock !== null) {
    return null;
  }

  if (!nobodyEligible && task.canClaimStart) {
    return toInboxItem(input, "available_ready");
  }

  const depsDone = dependenciesCompleted(task, byId);
  if (!depsDone) {
    return toInboxItem(input, "waiting_dependencies");
  }

  if (nobodyEligible) {
    return toInboxItem(input, "blocked_no_executor");
  }

  if (task.startBlockReason === "active_work_elsewhere") {
    return toInboxItem(input, "waiting_operator");
  }

  if (taskRequiresProvider(task)) {
    const providerOk =
      task.assignedProvider !== null &&
      assignedProviderStillValid(
        task.requiredCapabilityId,
        task.assignedProvider,
        input.providerRegistry,
      );
    if (!providerOk) {
      return toInboxItem(input, "available_needs_provider");
    }
  }

  if (task.materialParticipation === "BLOCKED") {
    return toInboxItem(input, "blocked_material");
  }

  return null;
}

function toInboxItem(
  input: {
    task: ExecutionTaskView;
    view: ExecutionPlanView;
    customerDisplayName: string | null;
    jobId: string | null;
    planCreatedAt: string;
  },
  lane: OperatorInboxLaneKind,
): OperatorInboxTaskItem {
  const { task, view, customerDisplayName, jobId, planCreatedAt } = input;
  return {
    taskId: task.taskId,
    planId: view.plan.planId,
    jobId,
    productLabel: view.plan.productLabel,
    inscription: view.plan.inscription,
    customerDisplayName,
    processLabel: task.processLabel,
    scopeLabel: task.scopeLabel,
    seqLabel: task.seqLabel,
    requiredCapabilityLabel: task.requiredCapabilityLabel,
    statusLabel: task.statusLabel,
    providerLabel: task.assignedProvider?.label ?? null,
    requiresProvider: task.requiresProvider,
    waitingForLabels: task.waitingFor,
    reservedForLabel:
      task.assignedExecutor && task.status === "PLANNED" && lane !== "in_progress_mine"
        ? task.assignedExecutor.label
        : null,
    canClaimStart: lane === "available_ready",
    materialBlockLabel: task.materialBlockLabel,
    workspaceHref: `/atelier?plan=${encodeURIComponent(view.plan.planId)}&task=${encodeURIComponent(task.taskId)}`,
    lane,
    planCreatedAt,
    seq: task.seq,
  };
}

function compareInboxItems(left: OperatorInboxTaskItem, right: OperatorInboxTaskItem): number {
  const byCreated = left.planCreatedAt.localeCompare(right.planCreatedAt);
  if (byCreated !== 0) {
    return byCreated;
  }
  if (left.seq !== right.seq) {
    return left.seq - right.seq;
  }
  return left.taskId.localeCompare(right.taskId);
}
