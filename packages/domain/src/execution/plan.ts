import { activeWorkSessions, isWorkingOnTask, otherActiveWorkers, type WorkSession } from "./workSessions.js";
import { joinExecutionWork } from "./workParticipation.js";
import { eligibleExecutorsForCapability } from "../people/projection.js";
import { activePeople, type Person } from "../people/identity.js";
import {
  diagnoseAssignedPerson,
  type PeopleEligibilityContext,
} from "../people/eligibility.js";
import {
  frozenProviderRequirement,
  getProductionCapability,
  providerRequirementLabel,
  INSPECT_FINISHED_LETTER_ID,
  INSPECT_FINISHED_LOGO_ID,
  INSTALL_OR_CONNECT_PSU_ID,
  TEST_ILLUMINATION_UNIFORMITY_ID,
  TEST_LIGHTING_IGNITION_ID,
  WIRE_LIGHTING_ID,
  type ProductionCapabilityClassId,
  type ProviderRequirement,
} from "../processes/catalog.js";
import type { AcceptedProductionSnapshot } from "../production/snapshot.js";
import { productionWorkFromSnapshot } from "../production/snapshot.js";
import {
  workcenterRegistry,
  type ProviderKind,
  type WorkcenterRegistry,
} from "../workcenters/catalog.js";
import { providersForCapability } from "../workcenters/providers.js";
import {
  projectActualInternalCost,
  type ActualInternalCostProjection,
} from "./actualCost.js";
import type { ActualConsumptionEntry } from "./consumption.js";
import {
  DISABLED_MATERIAL_READINESS,
  materialBlockLabel,
  materialBlockResolverLabel,
  materialDemandLines,
  materialParticipation,
  type MaterialDemandLine,
  type MaterialParticipation,
  type MaterialReadinessContext,
} from "./materialReadiness.js";
import {
  formatMinutesLabel,
  formatSignedVarianceMinutes,
  projectExecutionTimeSummary,
  timeVarianceMinutes,
  type ExecutionTimeSummary,
} from "./actualDuration.js";
import {
  activeMachineRun,
  closedMachineRunTotalMinutes,
  type MachineRun,
} from "./machineRun.js";
import {
  EMPTY_QUALITY_CONTROL,
  isQualityControlExecutionProcess,
  projectQualityControl,
  taskQualityAttempts,
  taskReworkEpisodes,
  type QualityAttempt,
  type QualityControlProjectionInput,
  type QualityResult,
  type ReworkEpisode,
} from "./qualityControl.js";
import {
  resolveProviderBinding,
  type ProviderBindingSource,
  type ProviderBindingState,
} from "./providerBinding.js";

export const EXECUTION_PLAN_SCHEMA_VERSION = 1 as const;
export const EXECUTION_PLAN_STATUSES = ["PLANNED"] as const;
export type ExecutionPlanStatus = (typeof EXECUTION_PLAN_STATUSES)[number];

export const EXECUTION_PROGRESS_STATUSES = [
  "PLANNED",
  "IN_PROGRESS",
  "COMPLETED",
] as const;
export type ExecutionProgressStatus = (typeof EXECUTION_PROGRESS_STATUSES)[number];

export const EXECUTION_TASK_STATUSES = [
  "PLANNED",
  "IN_PROGRESS",
  "OUTSIDE",
  "COMPLETED",
] as const;
export type ExecutionTaskStatus = (typeof EXECUTION_TASK_STATUSES)[number];

export const EXTERNAL_EXECUTION_MODES = ["INTERNAL", "EXTERNAL"] as const;
export type ExternalExecutionMode = (typeof EXTERNAL_EXECUTION_MODES)[number];

export type ExternalExecutionProjection = {
  mode: "DISABLED" | "ENABLED";
  providers: readonly { providerId: string; name: string; active: boolean }[];
};

export const DISABLED_EXTERNAL_EXECUTION: ExternalExecutionProjection = {
  mode: "DISABLED",
  providers: [],
};

export function executionModeOf(
  task: { executionMode?: ExternalExecutionMode | null },
): ExternalExecutionMode {
  return task.executionMode === "EXTERNAL" ? "EXTERNAL" : "INTERNAL";
}

export function externalProviderDisplayLabel(
  task: Pick<ExecutionTask, "status" | "externalProviderId" | "externalProviderLabel">,
  providers: readonly { providerId: string; name: string }[],
): string | null {
  if (!task.externalProviderId) {
    return null;
  }
  if (task.status === "PLANNED") {
    return (
      providers.find((item) => item.providerId === task.externalProviderId)?.name ??
      task.externalProviderLabel ??
      null
    );
  }
  return task.externalProviderLabel ?? null;
}

export const COMPLETION_OUTCOMES = [
  "COMPLETED_AS_PLANNED",
  "COMPLETED_WITH_VARIANCE",
] as const;
export type CompletionOutcome = (typeof COMPLETION_OUTCOMES)[number];

export const COMPLETION_NOTE_MAX_LENGTH = 280;

export type TaskCompletionEvidence = {
  outcome: CompletionOutcome;
  completedQuantity: number | null;
  completedQuantityUnit: string | null;
  note: string | null;
};

export type MeasurablePlannedQuantity = {
  label: string;
  value: number;
  unit: string;
};

export type AssignedExecutionProvider = {
  id: string;
  kind: ProviderKind;
  label: string;
};

export type AssignedExecutionExecutor = {
  id: string;
  label: string;
};

export type ExecutionPlan = {
  planId: string;
  sourceSnapshotId: string;
  sourceSnapshotHash: string;
  productCode: string;
  productLabel: string;
  inscription: string;
  createdAt: string;
  status: ExecutionPlanStatus;
  taskCount: number;
  schemaVersion: typeof EXECUTION_PLAN_SCHEMA_VERSION;
  eicTotal: number;
  eicCurrency: "EUR";
  eicCompleteness: AcceptedProductionSnapshot["eic"]["completeness"];
};

export type ExecutionTask = {
  taskId: string;
  executionPlanId: string;
  sourceOperationId: string;
  processId: string;
  processLabel: string;
  scope: string;
  scopeLabel: string;
  seq: number;
  seqLabel: string;
  dependsOnTaskIds: readonly string[];
  requiredCapabilityId: string;
  requiredCapabilityLabel: string;
  providerRequirement: ProviderRequirement;
  status: ExecutionTaskStatus;
  executionMode?: ExternalExecutionMode;
  externalProviderId?: string | null;
  externalProviderLabel?: string | null;
  externalizedAt?: string | null;
  externalizedBy?: string | null;
  handedOffAt?: string | null;
  handedOffBy?: string | null;
  returnedAt?: string | null;
  returnedBy?: string | null;
  quantities: AcceptedProductionSnapshot["operations"][number]["quantities"];
  resourceDemands: AcceptedProductionSnapshot["operations"][number]["resourceDemands"];
  assignedProvider: AssignedExecutionProvider | null;
  providerBindingSource?: ProviderBindingSource | null;
  providerBoundAt?: string | null;
  providerBoundByAccountId?: string | null;
  providerBoundByOperatorId?: string | null;
  assignedExecutor: AssignedExecutionExecutor | null;
  plannedEffortMinutes: number | null;
  actualDurationMinutes: number | null;
  machineRuns: readonly MachineRun[];
  workSessions?: readonly WorkSession[];
  startedAt: string | null;
  completedAt: string | null;
  completion: TaskCompletionEvidence | null;
  actualConsumption: readonly ActualConsumptionEntry[];
  createdAt: string;
};

export type ExecutionPlanRecord = {
  plan: ExecutionPlan;
  tasks: readonly ExecutionTask[];
};

export const PLANNED_START_BLOCK_REASONS = [
  "executor_unavailable",
  "unavailable_person",
  "ineligible_executor",
  "active_work_elsewhere",
] as const;
export type PlannedStartBlockReason = (typeof PLANNED_START_BLOCK_REASONS)[number];

export type ExecutionEligibleProvider = {
  id: string;
  kind: ProviderKind;
  label: string;
};

export type OperatorTaskRelation =
  | "identify_required"
  | "can_claim"
  | "not_eligible"
  | "unavailable"
  | "missing_provider"
  | "waiting_dependencies"
  | "reserved_other"
  | "owned"
  | "owned_by_other"
  | "blocked_material"
  | "idle";

export type ExecutionTaskView = ExecutionTask & {
  canLeave: boolean;
  participants: readonly { personId: string; label: string; active: boolean }[];
  activeParticipantsLabel: string;
  completionParticipationBlock: string | null;
  statusLabel: string;
  assignmentLabel: string;
  dependsOnLabels: readonly string[];
  waitingFor: readonly string[];
  eligibleProviders: readonly ExecutionEligibleProvider[];
  eligibleExecutors: readonly AssignedExecutionExecutor[];
  measurableQuantity: MeasurablePlannedQuantity | null;
  requiresCompletedQuantity: boolean;
  completionOutcomeLabel: string | null;
  completedQuantityLabel: string | null;
  varianceLabel: string | null;
  requiresProvider: boolean;
  providerRequirementLabel: string;
  providerBindingState: ProviderBindingState;
  providerBindingSource: ProviderBindingSource | null;
  providerBindingLabel: string | null;
  canAssign: boolean;
  canAssignExecutor: boolean;
  canStart: boolean;
  canClaimStart: boolean;
  startBlockReason: PlannedStartBlockReason | null;
  operatorRelation: OperatorTaskRelation;
  startedByLabel: string | null;
  canComplete: boolean;
  hasPlannedResources: boolean;
  canRecordActualConsumption: boolean;
  plannedTimeLabel: string;
  actualDurationLabel: string;
  timeVarianceMinutes: number | null;
  timeVarianceLabel: string | null;
  activeMachineRun: MachineRun | null;
  machineRunTotalMinutes: number | null;
  machineRunTotalLabel: string | null;
  canStartMachineRun: boolean;
  canStopMachineRun: boolean;
  completionBlockedByActiveMachineRun: boolean;
  materialParticipation: MaterialParticipation;
  materialBlockLabel: string | null;
  /** Roles that can confirm the material when the operation is blocked; null when not blocked. */
  materialBlockResolverLabel: string | null;
  materialLines: readonly MaterialDemandLine[];
  executionMode: ExternalExecutionMode;
  externalProviderLabel: string | null;
  handedOffAt: string | null;
  returnedAt: string | null;
  canExternalize: boolean;
  canAssignExternalProvider: boolean;
  canHandOffExternal: boolean;
  canRecordExternalReturn: boolean;
  externalBlockLabel: string | null;
  qualityControl: boolean;
  latestQualityResult: QualityResult | null;
  qualityAttemptCount: number;
  qualityAttempts: readonly QualityAttempt[];
  reworkEpisodes: readonly ReworkEpisode[];
  openReworkEpisode: ReworkEpisode | null;
  canRecordQualityPass: boolean;
  canRecordQualityFail: boolean;
  canCloseReworkEpisode: boolean;
  qualityBlockLabel: string | null;
};

export type ExecutionPlanProgress = {
  total: number;
  completed: number;
  inProgress: number;
  outside: number;
  planned: number;
  waitingDependencies: number;
  noProvider: number;
  noExecutor: number;
  varianceCount: number;
  status: ExecutionProgressStatus;
};

export const EXECUTION_SOURCE_KINDS = ["ORDER", "PILOT"] as const;
export type ExecutionSourceKind = (typeof EXECUTION_SOURCE_KINDS)[number];

export type ExecutionPlanView = {
  plan: ExecutionPlan;
  progress: ExecutionPlanProgress;
  progressStatus: ExecutionProgressStatus;
  statusLabel: string;
  sourceKind: ExecutionSourceKind;
  sourceKindLabel: string;
  jobHref: string | null;
  tasks: readonly ExecutionTaskView[];
  externalProviderChoices: readonly { providerId: string; name: string }[];
  timeSummary: ExecutionTimeSummary;
  actualInternalCost: ActualInternalCostProjection;
};

export function executionPlanIdFromSnapshot(
  snapshotId: string,
): string {
  return `exp:${snapshotId}`;
}

export function executionTaskId(planId: string, sourceOperationId: string): string {
  return `task:${planId}:${sourceOperationId}`;
}

export function materializeExecutionPlanFromSnapshot(
  snapshot: AcceptedProductionSnapshot,
  options?: { createdAt?: string },
): ExecutionPlanRecord {
  const work = productionWorkFromSnapshot(snapshot);
  const createdAt = options?.createdAt ?? new Date().toISOString();
  const planId = executionPlanIdFromSnapshot(snapshot.snapshotId);
  const tasks = work.operations.map((operation, index) => {
    const seq = index + 1;
    return {
      taskId: executionTaskId(planId, operation.id),
      executionPlanId: planId,
      sourceOperationId: operation.id,
      processId: operation.processId,
      processLabel: operation.processLabel,
      scope: operation.scope,
      scopeLabel: operation.scopeLabel,
      seq,
      seqLabel: String(seq).padStart(2, "0"),
      dependsOnTaskIds: operation.dependsOn.map((operationId) =>
        executionTaskId(planId, operationId),
      ),
      requiredCapabilityId: operation.requiredCapabilityId,
      requiredCapabilityLabel: operation.requiredCapabilityLabel,
      providerRequirement: frozenProviderRequirement(operation.providerRequirement),
      status: "PLANNED" as const,
      executionMode: "INTERNAL" as const,
      externalProviderId: null,
      externalProviderLabel: null,
      externalizedAt: null,
      externalizedBy: null,
      handedOffAt: null,
      handedOffBy: null,
      returnedAt: null,
      returnedBy: null,
      quantities: operation.quantities,
      resourceDemands: operation.resourceDemands,
      assignedProvider: null,
      assignedExecutor: null,
      plannedEffortMinutes: null,
      actualDurationMinutes: null,
      machineRuns: [],
      startedAt: null,
      completedAt: null,
      completion: null,
      actualConsumption: [],
      createdAt,
    };
  });

  return {
    plan: {
      planId,
      sourceSnapshotId: snapshot.snapshotId,
      sourceSnapshotHash: snapshot.contentHash,
      productCode: snapshot.productCode,
      productLabel: snapshot.productLabel,
      inscription: snapshot.inscription,
      createdAt,
      status: "PLANNED",
      taskCount: tasks.length,
      schemaVersion: EXECUTION_PLAN_SCHEMA_VERSION,
      eicTotal: work.eic.total,
      eicCurrency: work.eic.currency,
      eicCompleteness: work.eic.completeness,
    },
    tasks,
  };
}

function activeTaskIdInRecord(
  record: ExecutionPlanRecord,
  personId: string | null,
): string | null {
  if (!personId) {
    return null;
  }
  for (const task of record.tasks) {
    if (activeWorkSessions(task).some((session) => session.personId === personId)) {
      return task.taskId;
    }
  }
  return null;
}

export function projectExecutionPlanView(
  record: ExecutionPlanRecord,
  people: readonly Person[] = [],
  snapshot: AcceptedProductionSnapshot | null = null,
  eligibility: PeopleEligibilityContext | null = null,
  currentOperatorId: string | null = null,
  providerRegistry: WorkcenterRegistry = workcenterRegistry,
  material: MaterialReadinessContext = DISABLED_MATERIAL_READINESS,
  external: ExternalExecutionProjection = DISABLED_EXTERNAL_EXECUTION,
  quality: QualityControlProjectionInput = EMPTY_QUALITY_CONTROL,
  /** Active participation on another plan. Same-plan sessions are read from the record. */
  externalActiveWorkTaskId: string | null = null,
): ExecutionPlanView {
  const byId = new Map(record.tasks.map((task) => [task.taskId, task]));
  const activeWorkTaskId =
    activeTaskIdInRecord(record, currentOperatorId) ?? externalActiveWorkTaskId;
  const availablePeople = activePeople(people).filter(
    (person) => person.availability === "AVAILABLE",
  );
  const tasks = record.tasks.map((task) => {
    const eligibleExecutors = eligibility
      ? eligibleExecutorsForCapability({
          capabilityId: task.requiredCapabilityId as ProductionCapabilityClassId,
          people,
          skills: eligibility.skills,
          assignments: eligibility.assignments,
          requirements: eligibility.requirements,
        })
      : availablePeople.map((person) => ({
          id: person.personId,
          label: person.displayName,
        }));
    const eligibleProviders = liveEligibleProviders(
      task.requiredCapabilityId,
      providerRegistry,
    );
    const providerBinding = resolveProviderBinding(task, providerRegistry);
    const dependsOnLabels = task.dependsOnTaskIds.flatMap((id) => {
      const dependency = byId.get(id);
      return dependency ? [taskDependencyLabel(dependency)] : [];
    });
    const waitingFor = incompleteDependencyLabels(task, byId);
    const measurableQuantity = measurablePlannedQuantity(task);
    const assignedExecutor = projectAssignedExecutor(task, people);
    const lines = materialDemandLines(task, material.confirmations);
    const participation = materialParticipation(material.mode, lines);
    const materialBlocked = task.status === "PLANNED" && participation === "BLOCKED";
    const legacyCanClaimStart =
      canClaimStartTask(
        task,
        byId,
        people,
        eligibility,
        currentOperatorId,
        providerRegistry,
      ) && !materialBlocked;
    const blockedByElsewhere = activeWorkTaskId !== null && activeWorkTaskId !== task.taskId;
    const joinReady = currentOperatorId !== null &&
      !activeWorkSessions(task).some(s => s.personId === currentOperatorId) &&
      joinExecutionWork(record, task.taskId, currentOperatorId, task.startedAt ?? task.createdAt,
        people, eligibility, providerRegistry, material, "projection-only").ok;
    const canClaimStart = joinReady && !blockedByElsewhere;
    const operatorRelation = canClaimStart ? "can_claim" : task.status === "IN_PROGRESS" && (task.workSessions ?? []).length
      ? currentOperatorId === null ? "identify_required" : isWorkingOnTask(task, currentOperatorId) ? "owned" : "not_eligible"
      : projectOperatorRelation({
      task,
      assignedExecutor,
      waitingFor,
      people,
      eligibility,
      currentOperatorId,
      canClaimStart: blockedByElsewhere ? false : legacyCanClaimStart,
      providerRegistry,
      materialBlocked,
    });
    const ownedByCurrent = isWorkingOnTask(task, currentOperatorId);
    const othersWorking = otherActiveWorkers(task, currentOperatorId);
    const currentSessions = activeWorkSessions(task);

    const running = activeMachineRun(task);
    const machineTotal = closedMachineRunTotalMinutes(task);
    const variance = timeVarianceMinutes(task.plannedEffortMinutes, task.actualDurationMinutes);
    const mode = executionModeOf(task);
    const externalLabel = externalProviderDisplayLabel(task, external.providers);
    const externalPlanned = mode === "EXTERNAL" && task.status === "PLANNED";
    const dependenciesReady = waitingFor.length === 0;
    const qualityProjection = projectQualityControl({
      processId: task.processId,
      status: task.status,
      executionMode: mode,
      ownedByCurrent: ownedByCurrent && othersWorking.length === 0,
      machineRunActive: running !== null,
      attempts: taskQualityAttempts(quality, task.taskId),
      episodes: taskReworkEpisodes(quality, task.taskId),
      viewerIsOwner: quality.viewerIsOwner,
    });
    const canExternalize =
      external.mode === "ENABLED" &&
      task.status === "PLANNED" &&
      mode === "INTERNAL" &&
      !isQualityControlExecutionProcess(task.processId);
    const canAssignExternalProvider = externalPlanned;
    const canHandOffExternal =
      externalPlanned && task.externalProviderId != null && dependenciesReady;
    const canRecordExternalReturn = mode === "EXTERNAL" && task.status === "OUTSIDE";
    const externalBlockLabel = externalPlanned
      ? waitingFor.length > 0
        ? `Așteaptă: ${waitingFor.join(", ")}`
        : externalLabel
          ? null
          : "Alege furnizorul extern."
      : null;
    const internalClaim = mode === "INTERNAL" && canClaimStart;
    const operatorOccupied =
      blockedByElsewhere &&
      waitingFor.length === 0 &&
      !materialBlocked &&
      mode === "INTERNAL" &&
      task.status === "PLANNED" &&
      currentOperatorId !== null &&
      plannedExecutorStartError(
        currentOperatorId,
        task.requiredCapabilityId as ProductionCapabilityClassId,
        people,
        eligibility,
      ) === null;
    return {
      ...task,
      participants: [...new Map((task.workSessions ?? []).map(s => [s.personId, { personId: s.personId, label: s.personLabel,
        active: currentSessions.some(a => a.personId === s.personId) }])).values()],
      canLeave: currentSessions.some(s => s.personId === currentOperatorId),
      activeParticipantsLabel: currentSessions.length ? currentSessions.map(s => s.personLabel).join(" · ") : "Nicio participare activă înregistrată",
      completionParticipationBlock: ownedByCurrent && othersWorking.length ? "Mai lucrează: " + othersWorking.map(s => s.personLabel).join(" · ") + ". Fiecare trebuie să iasă înainte de finalizare." : null,
      assignedExecutor,
      executionMode: mode,
      externalProviderLabel: externalLabel,
      handedOffAt: task.handedOffAt ?? null,
      returnedAt: task.returnedAt ?? null,
      statusLabel: executionTaskStatusLabel(task.status),
      assignmentLabel:
        mode === "EXTERNAL"
          ? (externalLabel ?? "Nealocat")
          : (providerBinding.label ?? task.assignedProvider?.label ?? "Nealocat"),
      dependsOnLabels,
      waitingFor,
      eligibleProviders,
      eligibleExecutors,
      measurableQuantity,
      requiresCompletedQuantity: measurableQuantity !== null,
      completionOutcomeLabel: task.completion
        ? completionOutcomeLabel(task.completion.outcome)
        : null,
      completedQuantityLabel: completedQuantityLabel(task.completion),
      varianceLabel: varianceLabel(measurableQuantity, task.completion),
      requiresProvider: taskRequiresProvider(task),
      providerRequirementLabel: providerRequirementLabel(
        frozenProviderRequirement(task.providerRequirement),
      ),
      providerBindingState: providerBinding.state,
      providerBindingSource: providerBinding.source,
      providerBindingLabel: providerBinding.label,
      canAssign:
        mode === "INTERNAL" &&
        task.status === "PLANNED" &&
        taskRequiresProvider(task) &&
        !task.assignedProvider &&
        providerBinding.state === "CHOICE_REQUIRED",
      canAssignExecutor: false,
      canStart: internalClaim,
      canClaimStart: internalClaim,
      startBlockReason: operatorOccupied
        ? "active_work_elsewhere"
        : plannedStartBlockReason(
            task,
            byId,
            people,
            eligibility,
            providerRegistry,
          ),
      operatorRelation,
      startedByLabel:
        mode === "INTERNAL" && (task.status === "IN_PROGRESS" || task.status === "COMPLETED")
          ? assignedExecutor?.label ?? null
          : null,
      canComplete:
        mode === "INTERNAL" &&
        ownedByCurrent &&
        othersWorking.length === 0 &&
        running === null &&
        !isQualityControlExecutionProcess(task.processId),
      hasPlannedResources: task.resourceDemands.length > 0,
      canRecordActualConsumption:
        mode === "INTERNAL" &&
        task.status === "IN_PROGRESS" &&
        task.resourceDemands.length > 0 &&
        (currentOperatorId === null || ownedByCurrent),
      plannedTimeLabel:
        task.plannedEffortMinutes === null
          ? "Necunoscut"
          : formatMinutesLabel(task.plannedEffortMinutes),
      actualDurationLabel:
        task.actualDurationMinutes === null
          ? "Necunoscut"
          : formatMinutesLabel(task.actualDurationMinutes),
      timeVarianceMinutes: variance,
      timeVarianceLabel: variance === null ? null : formatSignedVarianceMinutes(variance),
      activeMachineRun: running,
      machineRunTotalMinutes: machineTotal,
      machineRunTotalLabel: machineTotal === null ? null : formatMinutesLabel(machineTotal),
      canStartMachineRun:
        mode === "INTERNAL" &&
        ownedByCurrent &&
        task.assignedProvider?.kind === "MACHINE" &&
        running === null,
      canStopMachineRun: mode === "INTERNAL" && ownedByCurrent && running !== null,
      completionBlockedByActiveMachineRun: mode === "INTERNAL" && ownedByCurrent && running !== null,
      materialParticipation: participation,
      materialBlockLabel: materialBlocked ? materialBlockLabel(participation, lines) : null,
      materialBlockResolverLabel: materialBlocked ? materialBlockResolverLabel() : null,
      materialLines: participation === "NOT_ADOPTED" ? [] : lines,
      canExternalize,
      canAssignExternalProvider,
      canHandOffExternal,
      canRecordExternalReturn,
      externalBlockLabel,
      ...qualityProjection,
    };
  });
  const progress = summarizeExecutionProgress(tasks);
  const sourceKind = executionSourceKind(snapshot);
  return {
    plan: record.plan,
    progress,
    progressStatus: progress.status,
    statusLabel: presentActiveExecutionLabel(progress),
    sourceKind,
    sourceKindLabel: executionSourceKindLabel(sourceKind),
    jobHref: executionJobHref(snapshot),
    tasks,
    externalProviderChoices: external.providers
      .filter((item) => item.active)
      .map((item) => ({ providerId: item.providerId, name: item.name })),
    timeSummary: projectExecutionTimeSummary(tasks),
    actualInternalCost: projectActualInternalCost(record, snapshot),
  };
}

function executionJobHref(snapshot: AcceptedProductionSnapshot | null): string | null {
  const orderSnapshotId = snapshot?.sourceOrderSnapshotId?.trim();
  if (!orderSnapshotId) {
    return null;
  }
  return `/jobs/${encodeURIComponent(orderSnapshotId)}`;
}

function executionSourceKind(
  snapshot: AcceptedProductionSnapshot | null,
): ExecutionSourceKind {
  if (snapshot?.releaseSource === "ORDER" || Boolean(snapshot?.sourceOrderSnapshotId)) {
    return "ORDER";
  }
  return "PILOT";
}

function executionSourceKindLabel(kind: ExecutionSourceKind): string {
  switch (kind) {
    case "ORDER":
      return "Eliberată din comandă";
    case "PILOT":
      return "Atelier / test tehnic";
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

export function summarizeExecutionProgress(
  tasks: readonly Pick<
    ExecutionTaskView,
    | "status"
    | "waitingFor"
    | "eligibleProviders"
    | "completion"
    | "assignedExecutor"
    | "requiresProvider"
    | "executionMode"
  >[],
): ExecutionPlanProgress {
  return {
    total: tasks.length,
    completed: tasks.filter((task) => task.status === "COMPLETED").length,
    inProgress: tasks.filter((task) => task.status === "IN_PROGRESS").length,
    outside: tasks.filter((task) => task.status === "OUTSIDE").length,
    planned: tasks.filter((task) => task.status === "PLANNED").length,
    waitingDependencies: tasks.filter((task) => task.waitingFor.length > 0).length,
    noProvider: tasks.filter(
      (task) =>
        executionModeOf(task) !== "EXTERNAL" &&
        task.requiresProvider &&
        task.eligibleProviders.length === 0,
    ).length,
    noExecutor: tasks.filter(
      (task) => executionModeOf(task) !== "EXTERNAL" && task.assignedExecutor === null,
    ).length,
    varianceCount: tasks.filter(
      (task) => task.completion?.outcome === "COMPLETED_WITH_VARIANCE",
    ).length,
    status: deriveExecutionProgress(tasks),
  };
}

const QUALITATIVE_COMPLETION_PROCESS_IDS = new Set([
  WIRE_LIGHTING_ID,
  INSTALL_OR_CONNECT_PSU_ID,
  TEST_LIGHTING_IGNITION_ID,
  TEST_ILLUMINATION_UNIFORMITY_ID,
  INSPECT_FINISHED_LETTER_ID,
  INSPECT_FINISHED_LOGO_ID,
]);

export function measurablePlannedQuantity(
  task: Pick<ExecutionTask, "processId" | "quantities">,
): MeasurablePlannedQuantity | null {
  if (QUALITATIVE_COMPLETION_PROCESS_IDS.has(task.processId)) {
    return null;
  }
  if (task.quantities.length !== 1) {
    return null;
  }
  const quantity = task.quantities[0];
  if (!quantity) {
    return null;
  }
  return {
    label: quantity.label,
    value: quantity.value,
    unit: quantity.unit,
  };
}

export function completionOutcomeLabel(outcome: CompletionOutcome): string {
  switch (outcome) {
    case "COMPLETED_AS_PLANNED":
      return "Conform planului";
    case "COMPLETED_WITH_VARIANCE":
      return "Cu diferență față de plan";
    default: {
      const _exhaustive: never = outcome;
      return _exhaustive;
    }
  }
}

function completedQuantityLabel(
  completion: TaskCompletionEvidence | null,
): string | null {
  if (!completion || completion.completedQuantity === null || !completion.completedQuantityUnit) {
    return null;
  }
  return `Realizat: ${formatExecutionQuantity(completion.completedQuantity)} ${formatExecutionUnit(completion.completedQuantityUnit)}`;
}

function varianceLabel(
  planned: MeasurablePlannedQuantity | null,
  completion: TaskCompletionEvidence | null,
): string | null {
  if (!completion) {
    return null;
  }
  if (completion.outcome === "COMPLETED_AS_PLANNED") {
    return "Conform planului";
  }
  if (
    !planned ||
    completion.completedQuantity === null ||
    !completion.completedQuantityUnit
  ) {
    return "Cu diferență față de plan";
  }
  const delta = completion.completedQuantity - planned.value;
  const signed = `${delta > 0 ? "+" : ""}${formatExecutionQuantity(delta)}`;
  return `Diferență față de plan: ${signed} ${formatExecutionUnit(completion.completedQuantityUnit)}`;
}

function formatExecutionQuantity(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toLocaleString("ro-RO", { maximumFractionDigits: 4 });
}

function formatExecutionUnit(unit: string): string {
  return unit === "m2" ? "m²" : unit;
}

export function deriveExecutionProgress(
  tasks: readonly { status: ExecutionTaskStatus }[],
): ExecutionProgressStatus {
  if (tasks.length === 0 || tasks.every((task) => task.status === "PLANNED")) {
    return "PLANNED";
  }
  if (tasks.every((task) => task.status === "COMPLETED")) {
    return "COMPLETED";
  }
  return "IN_PROGRESS";
}

export function executionPlanStatusLabel(status: ExecutionPlanStatus): string {
  switch (status) {
    case "PLANNED":
      return "Planificat";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function presentActiveExecutionLabel(
  progress: Pick<ExecutionPlanProgress, "status" | "inProgress" | "outside">,
): string {
  switch (progress.status) {
    case "PLANNED":
      return "Planificat";
    case "COMPLETED":
      return "Finalizat";
    case "IN_PROGRESS":
      if (progress.inProgress > 0 && progress.outside > 0) {
        return "În lucru · La furnizor extern";
      }
      if (progress.outside > 0) {
        return "La furnizor extern";
      }
      return "În lucru";
    default: {
      const _exhaustive: never = progress.status;
      return _exhaustive;
    }
  }
}

export function executionProgressStatusLabel(
  status: ExecutionProgressStatus,
): string {
  switch (status) {
    case "PLANNED":
      return "Planificat";
    case "IN_PROGRESS":
      return "În lucru";
    case "COMPLETED":
      return "Finalizat";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function executionTaskStatusLabel(status: ExecutionTaskStatus): string {
  switch (status) {
    case "PLANNED":
      return "Planificat";
    case "IN_PROGRESS":
      return "În lucru";
    case "OUTSIDE":
      return "La furnizor extern";
    case "COMPLETED":
      return "Finalizat";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function liveEligibleProviders(
  capabilityId: string,
  registry: WorkcenterRegistry = workcenterRegistry,
): ExecutionEligibleProvider[] {
  const capability = getProductionCapability(capabilityId);
  if (!capability) {
    return [];
  }
  return providersForCapability(capability.id, registry)
    .filter((item) => item.lifecycle === "ACTIVE")
    .map((item) => ({
      id: item.id,
      kind: item.kind,
      label: item.label,
    }))
    .sort((left, right) => left.label.localeCompare(right.label, "ro"));
}

export function assignedProviderStillValid(
  capabilityId: string,
  assigned: AssignedExecutionProvider,
  registry: WorkcenterRegistry = workcenterRegistry,
): boolean {
  return liveEligibleProviders(capabilityId, registry).some(
    (item) => item.id === assigned.id && item.kind === assigned.kind,
  );
}

export function incompleteDependencyLabels(
  task: ExecutionTask,
  byId: ReadonlyMap<string, ExecutionTask>,
): string[] {
  return task.dependsOnTaskIds.flatMap((id) => {
    const dependency = byId.get(id);
    if (!dependency || dependency.status === "COMPLETED") {
      return [];
    }
    return [taskDependencyLabel(dependency)];
  });
}

export function dependenciesCompleted(
  task: ExecutionTask,
  byId: ReadonlyMap<string, ExecutionTask>,
): boolean {
  return task.dependsOnTaskIds.every((id) => byId.get(id)?.status === "COMPLETED");
}

export function taskRequiresProvider(
  task: Pick<ExecutionTask, "providerRequirement">,
): boolean {
  return frozenProviderRequirement(task.providerRequirement) === "REQUIRED";
}

function providerReadyForStart(
  task: ExecutionTask,
  registry: WorkcenterRegistry,
): boolean {
  if (!taskRequiresProvider(task)) {
    return true;
  }
  if (task.assignedProvider) {
    return assignedProviderStillValid(
      task.requiredCapabilityId,
      task.assignedProvider,
      registry,
    );
  }
  if (task.status !== "PLANNED" || executionModeOf(task) === "EXTERNAL") {
    return false;
  }
  return resolveProviderBinding(task, registry).state === "UNIQUE_PENDING";
}

function canClaimStartTask(
  task: ExecutionTask,
  byId: ReadonlyMap<string, ExecutionTask>,
  people: readonly Person[],
  eligibility: PeopleEligibilityContext | null,
  currentOperatorId: string | null,
  providerRegistry: WorkcenterRegistry,
): boolean {
  if (
    task.status !== "PLANNED" ||
    executionModeOf(task) === "EXTERNAL" ||
    !currentOperatorId ||
    !providerReadyForStart(task, providerRegistry) ||
    !dependenciesCompleted(task, byId)
  ) {
    return false;
  }
  if (task.assignedExecutor && task.assignedExecutor.id !== currentOperatorId) {
    return false;
  }
  return (
    plannedExecutorStartError(
      currentOperatorId,
      task.requiredCapabilityId as ProductionCapabilityClassId,
      people,
      eligibility,
    ) === null
  );
}

function projectOperatorRelation(input: {
  task: ExecutionTask;
  assignedExecutor: AssignedExecutionExecutor | null;
  waitingFor: readonly string[];
  people: readonly Person[];
  eligibility: PeopleEligibilityContext | null;
  currentOperatorId: string | null;
  canClaimStart: boolean;
  providerRegistry: WorkcenterRegistry;
  materialBlocked: boolean;
}): OperatorTaskRelation {
  const { task, assignedExecutor, waitingFor, currentOperatorId, canClaimStart } = input;
  if (executionModeOf(task) === "EXTERNAL") {
    if (task.status === "PLANNED" && waitingFor.length > 0) {
      return "waiting_dependencies";
    }
    return "idle";
  }
  if (task.status === "IN_PROGRESS" || task.status === "COMPLETED") {
    if (!currentOperatorId || !assignedExecutor) {
      return "owned_by_other";
    }
    return assignedExecutor.id === currentOperatorId ? "owned" : "owned_by_other";
  }
  if (task.status !== "PLANNED") {
    return "idle";
  }
  if (!currentOperatorId) {
    return "identify_required";
  }
  if (waitingFor.length > 0) {
    return "waiting_dependencies";
  }
  if (!providerReadyForStart(task, input.providerRegistry)) {
    return "missing_provider";
  }
  if (task.assignedExecutor && task.assignedExecutor.id !== currentOperatorId) {
    return "reserved_other";
  }
  if (canClaimStart) {
    return "can_claim";
  }
  const diagnosis = diagnoseAssignedPerson({
    personId: currentOperatorId,
    capabilityId: task.requiredCapabilityId as ProductionCapabilityClassId,
    people: input.people,
    eligibility: input.eligibility,
  });
  if (diagnosis?.reason === "TEMPORARILY_UNAVAILABLE") {
    return "unavailable";
  }
  if (input.materialBlocked && diagnosis?.eligible) {
    return "blocked_material";
  }
  return "not_eligible";
}

function plannedStartBlockReason(
  task: ExecutionTask,
  byId: ReadonlyMap<string, ExecutionTask>,
  people: readonly Person[],
  eligibility: PeopleEligibilityContext | null,
  providerRegistry: WorkcenterRegistry,
): PlannedStartBlockReason | null {
  if (
    task.status !== "PLANNED" ||
    !task.assignedExecutor ||
    !providerReadyForStart(task, providerRegistry) ||
    !dependenciesCompleted(task, byId)
  ) {
    return null;
  }
  return plannedExecutorStartError(
    task.assignedExecutor.id,
    task.requiredCapabilityId as ProductionCapabilityClassId,
    people,
    eligibility,
  );
}

export function plannedExecutorStartError(
  personId: string,
  capabilityId: ProductionCapabilityClassId,
  people: readonly Person[],
  eligibility: PeopleEligibilityContext | null,
): PlannedStartBlockReason | null {
  const diagnosis = diagnoseAssignedPerson({
    personId,
    capabilityId,
    people,
    eligibility,
  });
  if (!diagnosis) {
    return "executor_unavailable";
  }
  if (diagnosis.eligible) {
    return null;
  }
  switch (diagnosis.reason) {
    case "RETIRED":
      return "executor_unavailable";
    case "TEMPORARILY_UNAVAILABLE":
      return "unavailable_person";
    case "MISSING_SKILL":
    case "RETIRED_SKILL":
    case "CAPABILITY_UNMAPPED":
      return "ineligible_executor";
    case null:
      return "ineligible_executor";
    default: {
      const _exhaustive: never = diagnosis.reason;
      return _exhaustive;
    }
  }
}

export function assignedExecutorStillActive(
  assigned: AssignedExecutionExecutor,
  people: readonly Person[],
): boolean {
  return people.some(
    (person) => person.personId === assigned.id && person.status === "ACTIVE",
  );
}

function projectAssignedExecutor(
  task: ExecutionTask,
  people: readonly Person[],
): AssignedExecutionExecutor | null {
  if (!task.assignedExecutor) {
    return null;
  }
  if (task.status === "PLANNED") {
    const live = people.find((person) => person.personId === task.assignedExecutor?.id);
    if (live) {
      return { id: live.personId, label: live.displayName };
    }
  }
  return task.assignedExecutor;
}

function taskDependencyLabel(task: ExecutionTask): string {
  return `${task.processLabel} — ${task.scopeLabel}`;
}
