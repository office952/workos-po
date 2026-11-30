import type { ExecutionTaskTransport } from "../api/types";
import { readTransportErrorCode, TransportError } from "../api/http";
import { presentJobStartBlockReason } from "./jobOperationNotes";

export function hasViewerExecutionAction(task: ExecutionTaskTransport): boolean {
  return Boolean(
    task.canLeave || task.canComplete ||
      task.canClaimStart ||
      task.canAssignProvider ||
      task.canExternalize ||
      task.canAssignExternalProvider ||
      task.canHandOffExternal ||
      task.canRecordExternalReturn ||
      task.canRecordQualityPass ||
      task.canRecordQualityFail ||
      task.canCloseReworkEpisode,
  );
}

export function presentExecutionNextAction(
  task: ExecutionTaskTransport,
  identified: boolean | null,
): string {
  if (task.executionMode === "EXTERNAL") {
    if (task.canRecordExternalReturn) {
      return "Poate fi înregistrată revenirea";
    }
    if (task.status === "OUTSIDE") {
      return "La furnizor extern";
    }
    if (task.waitingFor.length > 0) {
      return `Așteaptă: ${task.waitingFor.join(", ")}`;
    }
    if (task.externalBlockLabel) {
      return task.externalBlockLabel;
    }
    if (task.canHandOffExternal) {
      return "Poate fi predată";
    }
    if (task.canRecordExternalReturn) {
      return "Poate fi înregistrată revenirea";
    }
    return task.statusLabel;
  }
  if (task.waitingFor.length > 0) {
    return `Așteaptă: ${task.waitingFor.join(", ")}`;
  }
  const providerAction = presentUnassignedProviderAction(task);
  if (providerAction) {
    return providerAction;
  }
  if (task.canAssignProvider) {
    return "Alocare utilaj / zonă necesară";
  }
  if (task.materialBlockLabel) {
    return task.materialBlockLabel;
  }
  if (task.qualityBlockLabel) {
    return task.qualityBlockLabel;
  }
  if (task.completionParticipationBlock) return task.completionParticipationBlock;
  if (task.canComplete) {
    return "Poate fi finalizată";
  }
  if (task.canClaimStart) {
    return identified === false ? "Identifică operatorul" : task.status === "IN_PROGRESS" ? "Poți continua operația" : "Poate fi pornită";
  }
  if (task.status === "COMPLETED") {
    return presentCompletedTaskAction(task);
  }
  if (task.startBlockReason === "active_work_elsewhere") {
    return presentJobStartBlockReason(task.startBlockReason) ?? presentOperatorRelation(task);
  }
  return presentOperatorRelation(task);
}

function presentCompletedTaskAction(task: ExecutionTaskTransport): string {
  const label = task.statusLabel.trim();
  return label.length > 0 ? label : "Finalizat";
}

function presentUnassignedProviderAction(task: ExecutionTaskTransport): string | null {
  if (
    !task.requiresProvider ||
    task.assignmentLabel !== "Nealocat" ||
    task.status === "COMPLETED"
  ) {
    return null;
  }
  if (task.eligibleProviders.length === 0) {
    return "Lipsește utilajul / zona necesară";
  }
  if (task.canAssignProvider) {
    return "Alocare utilaj / zonă necesară";
  }
  return "Așteaptă alocarea utilajului / zonei";
}

function presentOperatorRelation(task: ExecutionTaskTransport): string {
  switch (task.operatorRelation) {
    case "identify_required":
      return "Identifică operatorul";
    case "can_claim":
      return "Poate fi pornită";
    case "not_eligible":
      return "Necesită operator calificat";
    case "unavailable":
      return "Operator indisponibil";
    case "missing_provider":
      return task.eligibleProviders.length > 0
        ? "Așteaptă alocarea utilajului / zonei"
        : "Lipsește utilajul / zona necesară";
    case "waiting_dependencies":
      return "Așteaptă dependențe";
    case "reserved_other":
      return "Rezervată altui operator";
    case "owned":
      return "În lucru de tine";
    case "owned_by_other":
      return "În lucru la alt operator";
    case "blocked_material":
      return task.materialBlockLabel ?? "Materialul nu este confirmat disponibil.";
    case "idle":
    case null:
      return task.statusLabel;
    default:
      return task.statusLabel;
  }
}

export function presentExecutionStartError(error: unknown): string {
  if (!(error instanceof TransportError)) {
    return "Pornirea a eșuat.";
  }
  const code = readTransportErrorCode(error.body);
  if (code === "active_work_elsewhere") return "Ieși din operația la care lucrezi înainte să intri în alta.";
  if (code === "material_not_ready") {
    return "Materialul nu este confirmat disponibil. Sarcina nu poate porni.";
  }
  return "Sarcina nu poate fi începută. Verifică identificarea și eligibilitatea.";
}

export function presentCurrentTaskRole(
  task: ExecutionTaskTransport,
  actionable: ExecutionTaskTransport | null,
): string {
  if (actionable && actionable.taskId === task.taskId && hasViewerExecutionAction(task)) {
    return "Următoarea sarcină acționabilă";
  }
  return "Sarcina selectată din plan";
}
