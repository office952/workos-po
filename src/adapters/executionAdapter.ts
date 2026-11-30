import type {
  ActualConsumptionTransport,
  EligibleProviderTransport,
  ExecutionPlanProgressTransport,
  ExecutionPlanTransport,
  ExecutionTaskTransport,
  MaterialLineTransport,
  ExecutionTimeSummaryTransport,
  MachineRunTransport,
  PlannedResourceTransport,
  QualityAttemptTransport,
  ReworkEpisodeTransport,
  SiteInstallationOperationalTransport,
} from "../api/types";
import { asNumber, asRecord, asString, asStringList } from "./record";

export function presentExecutionPlan(payload: unknown): ExecutionPlanTransport | null {
  const record = asRecord(payload);
  const planView = asRecord(record?.executionPlan) ?? record;
  if (!planView) {
    return null;
  }
  const plan = asRecord(planView.plan) ?? planView;
  const planId = asString(plan.planId);
  if (!planId) {
    return null;
  }
  const progress = asRecord(planView.progress);
  const tasks = Array.isArray(planView.tasks) ? planView.tasks : [];
  const job = asRecord(record?.job);
  return {
    planId,
    productLabel: asString(plan.productLabel) ?? "",
    inscription: asString(plan.inscription) ?? "",
    priorityLabel: asString(job?.priorityLabel),
    targetDateLabel: asString(job?.targetDateLabel),
    statusLabel: asString(planView.statusLabel) ?? asString(plan.status) ?? "—",
    progressLabel: progressLabel(progress, planView),
    progress: presentExecutionProgress(progress),
    sourceSnapshotId: asString(plan.sourceSnapshotId) ?? "",
    jobId: asString(job?.jobId) ?? asString(plan.jobId),
    siteInstallation: presentSiteInstallation(record?.siteInstallation),
    canConfirmMaterial: record?.canConfirmMaterial === true,
    externalProviderChoices: presentExternalProviderChoices(planView.externalProviderChoices),
    timeSummary: presentTimeSummary(planView.timeSummary),
    tasks: tasks.flatMap((item) => {
      const presented = presentExecutionTask(item);
      return presented ? [presented] : [];
    }),
  };
}

export function presentSiteInstallation(value: unknown): SiteInstallationOperationalTransport | null {
  const row = asRecord(value);
  const street = asString(row?.street);
  const city = asString(row?.city);
  const providerModeLabel = asString(row?.providerModeLabel);
  if (!row || !street || !city || !providerModeLabel) {
    return null;
  }
  return {
    providerModeLabel,
    siteName: asString(row.siteName),
    street,
    city,
    surfaceTypeLabel: asString(row.surfaceTypeLabel) ?? "—",
    surfaceOtherNote: asString(row.surfaceOtherNote),
    mountingSurfaceWidthMm: asNumber(row.mountingSurfaceWidthMm),
    mountingSurfaceHeightMm: asNumber(row.mountingSurfaceHeightMm),
    fixingMethodLabel: asString(row.fixingMethodLabel) ?? "—",
    fixingOtherNote: asString(row.fixingOtherNote),
    installationElevationMm: asNumber(row.installationElevationMm),
    siteElectricalLabel: asString(row.siteElectricalLabel) ?? "—",
    accessNotes: asString(row.accessNotes),
    contactName: asString(row.contactName),
    contactPhone: asString(row.contactPhone),
    crewSize: asNumber(row.crewSize),
    plannedDurationHours: asNumber(row.plannedDurationHours),
  };
}

export function presentExecutionTask(value: unknown): ExecutionTaskTransport | null {
  const row = asRecord(value);
  if (!row || typeof row.taskId !== "string") {
    return null;
  }
  const measurable = asRecord(row.measurableQuantity);
  return {
    taskId: row.taskId,
    processLabel: asString(row.processLabel) ?? "",
    scopeLabel: asString(row.scopeLabel) ?? "",
    seqLabel: asString(row.seqLabel) ?? "",
    status: asString(row.status) ?? "",
    statusLabel: asString(row.statusLabel) ?? asString(row.status) ?? "—",
    assignmentLabel: asString(row.assignmentLabel) ?? "Nealocat",
    providerBindingState: asString(row.providerBindingState),
    providerBindingSource: asString(row.providerBindingSource),
    providerBindingLabel: asString(row.providerBindingLabel),
    requiresProvider: row.requiresProvider === true,
    requiredCapabilityId: asString(row.requiredCapabilityId),
    requiredCapabilityLabel: asString(row.requiredCapabilityLabel),
    canAssign: row.canAssign === true,
    canAssignProvider: row.canAssignProvider === true,
    canClaimStart: row.canClaimStart === true || row.canStart === true,
    canLeave: row.canLeave === true,
    activeParticipantsLabel: asString(row.activeParticipantsLabel) ?? undefined,
    completionParticipationBlock: asString(row.completionParticipationBlock),
    participants: Array.isArray(row.participants) ? row.participants.flatMap(v => {
      const p = asRecord(v); const id = asString(p?.personId); const label = asString(p?.label);
      return id && label ? [{ personId: id, label, active: p?.active === true }] : [];
    }) : [],
    canComplete: row.canComplete === true,
    requiresCompletedQuantity: row.requiresCompletedQuantity === true,
    plannedQuantity: asNumber(measurable?.value),
    plannedQuantityLabel: measurable
      ? [asString(measurable.label), asNumber(measurable.value), asString(measurable.unit)]
          .filter((part) => part !== null)
          .join(" ")
      : null,
    completedQuantityLabel: asString(row.completedQuantityLabel),
    varianceLabel: asString(row.varianceLabel),
    waitingFor: asStringList(row.waitingFor),
    dependsOnLabels: asStringList(row.dependsOnLabels),
    eligibleProviders: presentEligibleProviders(row.eligibleProviders),
    eligibleExecutors: presentEligibleExecutors(row.eligibleExecutors),
    startBlockReason: asString(row.startBlockReason),
    operatorRelation: asString(row.operatorRelation),
    startedByLabel: asString(row.startedByLabel),
    executorLabel: presentExecutorLabel(row),
    canRecordActualConsumption: row.canRecordActualConsumption === true,
    plannedResources: presentPlannedResources(row.resourceDemands ?? row.plannedResources),
    actualConsumption: presentActualConsumption(row.actualConsumption),
    materialBlockLabel: asString(row.materialBlockLabel),
    materialBlockResolverLabel: asString(row.materialBlockResolverLabel),
    materialLines: presentMaterialLines(row.materialLines),
    executionMode: asString(row.executionMode) ?? "INTERNAL",
    externalProviderLabel: asString(row.externalProviderLabel),
    handedOffAt: asString(row.handedOffAt),
    returnedAt: asString(row.returnedAt),
    canExternalize: row.canExternalize === true,
    canAssignExternalProvider: row.canAssignExternalProvider === true,
    canHandOffExternal: row.canHandOffExternal === true,
    canRecordExternalReturn: row.canRecordExternalReturn === true,
    externalBlockLabel: asString(row.externalBlockLabel),
    qualityControl: row.qualityControl === true,
    latestQualityResult: presentQualityResult(row.latestQualityResult),
    qualityAttemptCount: asNumber(row.qualityAttemptCount) ?? 0,
    qualityAttempts: presentQualityAttempts(row.qualityAttempts),
    reworkEpisodes: presentReworkEpisodes(row.reworkEpisodes),
    openReworkEpisode: presentReworkEpisode(row.openReworkEpisode),
    canRecordQualityPass: row.canRecordQualityPass === true,
    canRecordQualityFail: row.canRecordQualityFail === true,
    canCloseReworkEpisode: row.canCloseReworkEpisode === true,
    qualityBlockLabel: asString(row.qualityBlockLabel),
    ...presentTaskTime(row),
  };
}

function presentQualityResult(value: unknown): "PASS" | "FAIL" | null {
  return value === "PASS" || value === "FAIL" ? value : null;
}

function presentQualityAttempts(value: unknown): QualityAttemptTransport[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const row = asRecord(item);
    const attemptSeq = asNumber(row?.attemptSeq);
    const result = presentQualityResult(row?.result);
    const recordedAt = asString(row?.recordedAt);
    if (!row || attemptSeq === null || !result || !recordedAt) {
      return [];
    }
    return [
      {
        attemptSeq,
        result,
        note: asString(row.note),
        recordedAt,
      },
    ];
  });
}

function presentReworkEpisodes(value: unknown): ReworkEpisodeTransport[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const episode = presentReworkEpisode(item);
    return episode ? [episode] : [];
  });
}

function presentReworkEpisode(value: unknown): ReworkEpisodeTransport | null {
  const row = asRecord(value);
  const episodeSeq = asNumber(row?.episodeSeq);
  const status = row?.status === "OPEN" || row?.status === "CLOSED" ? row.status : null;
  if (!row || episodeSeq === null || !status) {
    return null;
  }
  return {
    episodeSeq,
    status,
    correctionNote: asString(row.correctionNote),
    closedAt: asString(row.closedAt),
  };
}

function presentExternalProviderChoices(
  value: unknown,
): Array<{ providerId: string; name: string }> {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const row = asRecord(item);
    const providerId = asString(row?.providerId);
    const name = asString(row?.name);
    if (!providerId || !name) {
      return [];
    }
    return [{ providerId, name }];
  });
}

function presentMaterialLines(value: unknown): MaterialLineTransport[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const row = asRecord(item);
    const resourceId = asString(row?.resourceId);
    const label = asString(row?.label);
    const status = asString(row?.status);
    if (!row || !resourceId || !label || !status) {
      return [];
    }
    return [
      {
        resourceId,
        label,
        status,
        statusLabel: asString(row.statusLabel) ?? status,
      },
    ];
  });
}

function presentExecutorLabel(row: Record<string, unknown>): string | null {
  const assigned = asRecord(row.assignedExecutor);
  return asString(assigned?.label) ?? asString(row.startedByLabel);
}

function presentExecutionProgress(
  progress: Record<string, unknown> | null,
): ExecutionPlanProgressTransport | null {
  if (!progress) {
    return null;
  }
  const total = asNumber(progress.total);
  const completed = asNumber(progress.completed);
  const inProgress = asNumber(progress.inProgress);
  const outside = asNumber(progress.outside) ?? 0;
  const planned = asNumber(progress.planned);
  const waitingDependencies = asNumber(progress.waitingDependencies);
  const noProvider = asNumber(progress.noProvider);
  const varianceCount = asNumber(progress.varianceCount);
  if (
    total === null ||
    completed === null ||
    inProgress === null ||
    planned === null ||
    waitingDependencies === null ||
    noProvider === null ||
    varianceCount === null
  ) {
    return null;
  }
  return {
    total,
    completed,
    inProgress,
    outside,
    planned,
    waitingDependencies,
    noProvider,
    varianceCount,
  };
}

function presentPlannedResources(value: unknown): PlannedResourceTransport[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const row = asRecord(item);
    if (!row) {
      return [];
    }
    const resourceId = asString(row.resourceId);
    const label = asString(row.label);
    const plannedQuantity = asNumber(row.plannedQuantity ?? row.quantity);
    const unit = asString(row.unit);
    if (!resourceId || !label || plannedQuantity === null || !unit) {
      return [];
    }
    return [{ resourceId, label, plannedQuantity, unit }];
  });
}

function presentActualConsumption(value: unknown): ActualConsumptionTransport[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const row = asRecord(item);
    if (!row) {
      return [];
    }
    const resourceId = asString(row.resourceId);
    const label = asString(row.resourceLabel) ?? asString(row.label);
    const actualQuantity = asNumber(row.actualQuantity);
    const unit = asString(row.unit);
    if (!resourceId || !label || actualQuantity === null || !unit) {
      return [];
    }
    return [
      {
        resourceId,
        label,
        actualQuantity,
        unit,
        note: typeof row.note === "string" && row.note.trim() !== "" ? row.note : null,
      },
    ];
  });
}

function presentEligibleExecutors(value: unknown): { id: string; label: string }[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  return value.flatMap((person) => {
    const item = asRecord(person);
    return item && typeof item.id === "string" && typeof item.label === "string" ? [{ id: item.id, label: item.label }] : [];
  });
}

function presentEligibleProviders(value: unknown): EligibleProviderTransport[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((provider) => {
    const item = asRecord(provider);
    if (!item || typeof item.id !== "string" || typeof item.label !== "string") {
      return [];
    }
    return [
      {
        id: item.id,
        kind: asString(item.kind) ?? "",
        kindLabel: asString(item.kindLabel) ?? "",
        label: item.label,
      },
    ];
  });
}

function progressLabel(
  progress: Record<string, unknown> | null,
  planView: Record<string, unknown>,
): string {
  if (typeof progress?.completed === "number" && typeof progress.total === "number") {
    return `${progress.completed} / ${progress.total}`;
  }
  return asString(planView.statusLabel) ?? "—";
}

function presentTimeSummary(value: unknown): ExecutionTimeSummaryTransport | null {
  const row = asRecord(value);
  const plannedKnownLabel = asString(row?.plannedKnownLabel);
  const actualKnownLabel = asString(row?.actualKnownLabel);
  if (!plannedKnownLabel || !actualKnownLabel) {
    return null;
  }
  return { plannedKnownLabel, actualKnownLabel };
}

function presentTaskTime(row: Record<string, unknown>): Pick<
  ExecutionTaskTransport,
  | "plannedEffortMinutes"
  | "plannedTimeLabel"
  | "actualDurationMinutes"
  | "actualDurationLabel"
  | "timeVarianceMinutes"
  | "timeVarianceLabel"
  | "machineRuns"
  | "machineRunTotalMinutes"
  | "machineRunTotalLabel"
  | "canStartMachineRun"
  | "canStopMachineRun"
  | "completionBlockedByActiveMachineRun"
  | "activeMachineRunLabel"
  | "activeMachineRunStartedLabel"
> {
  const active = asRecord(row.activeMachineRun);
  const runs = Array.isArray(row.machineRuns) ? row.machineRuns : [];
  return {
    plannedEffortMinutes: asNumber(row.plannedEffortMinutes),
    plannedTimeLabel: asString(row.plannedTimeLabel) ?? "Necunoscut",
    actualDurationMinutes: asNumber(row.actualDurationMinutes),
    actualDurationLabel: asString(row.actualDurationLabel) ?? "Necunoscut",
    timeVarianceMinutes: asNumber(row.timeVarianceMinutes),
    timeVarianceLabel: asString(row.timeVarianceLabel),
    machineRuns: runs.flatMap((item, index) => {
      const run = presentMachineRun(item, index);
      return run ? [run] : [];
    }),
    machineRunTotalMinutes: asNumber(row.machineRunTotalMinutes),
    machineRunTotalLabel: asString(row.machineRunTotalLabel),
    canStartMachineRun: row.canStartMachineRun === true,
    canStopMachineRun: row.canStopMachineRun === true,
    completionBlockedByActiveMachineRun: row.completionBlockedByActiveMachineRun === true,
    activeMachineRunLabel: asString(active?.machineProviderLabel),
    activeMachineRunStartedLabel: formatRunInstant(asString(active?.startedAt)),
  };
}

function presentMachineRun(value: unknown, index: number): MachineRunTransport | null {
  const row = asRecord(value);
  const machineRunId = asString(row?.machineRunId);
  const machineProviderLabel = asString(row?.machineProviderLabel);
  if (!row || !machineRunId || !machineProviderLabel) {
    return null;
  }
  const durationMinutes = asNumber(row.durationMinutes);
  return {
    machineRunId,
    machineProviderLabel,
    startedAtLabel: formatRunInstant(asString(row.startedAt)) ?? "",
    durationMinutes,
    durationLabel:
      durationMinutes === null ? null : `Rulare ${index + 1} — ${durationMinutes} min`,
    active: row.completedAt === null || row.completedAt === undefined,
  };
}

const runInstantFormat = new Intl.DateTimeFormat("ro-RO", {
  dateStyle: "short",
  timeStyle: "short",
});

function formatRunInstant(value: string | null): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return runInstantFormat.format(date);
}
