import { describe, expect, it } from "vitest";
import type { ExecutionTaskTransport } from "../api/types";
import {
  hasViewerExecutionAction,
  presentCurrentTaskRole,
  presentExecutionNextAction,
} from "./executionNextAction";

function task(
  overrides: Partial<ExecutionTaskTransport> = {},
): ExecutionTaskTransport {
  return {
    taskId: "task:1",
    processLabel: "Debitare",
    scopeLabel: "Spate",
    seqLabel: "01",
    status: "PLANNED",
    statusLabel: "Planificat",
    assignmentLabel: "Nealocat",
    requiresProvider: false,
    requiredCapabilityId: null,
    requiredCapabilityLabel: null,
    canAssign: false,
    canAssignProvider: false,
    canClaimStart: false,
    canComplete: false,
    requiresCompletedQuantity: false,
    plannedQuantity: null,
    plannedQuantityLabel: null,
    completedQuantityLabel: null,
    varianceLabel: null,
    waitingFor: [],
    dependsOnLabels: [],
    eligibleProviders: [],
    startBlockReason: null,
    operatorRelation: null,
    startedByLabel: null,
    executorLabel: null,
    canRecordActualConsumption: false,
    plannedResources: [],
    actualConsumption: [],
    plannedEffortMinutes: null,
    plannedTimeLabel: "Necunoscut",
    actualDurationMinutes: null,
    actualDurationLabel: "Necunoscut",
    timeVarianceMinutes: null,
    timeVarianceLabel: null,
    machineRuns: [],
    machineRunTotalMinutes: null,
    machineRunTotalLabel: null,
    canStartMachineRun: false,
    canStopMachineRun: false,
    completionBlockedByActiveMachineRun: false,
    activeMachineRunLabel: null,
    activeMachineRunStartedLabel: null,
    ...overrides,
  };
}

describe("presentExecutionNextAction", () => {
  it("maps server flags into operator copy without treating no-executor as a blocker", () => {
    expect(
      presentExecutionNextAction(task({ waitingFor: ["Debitare foaie CNC"] }), true),
    ).toBe("Așteaptă: Debitare foaie CNC");
    expect(
      presentExecutionNextAction(
        task({
          requiresProvider: true,
          assignmentLabel: "Nealocat",
          eligibleProviders: [],
        }),
        true,
      ),
    ).toBe("Lipsește utilajul / zona necesară");
    expect(presentExecutionNextAction(task({ canAssignProvider: true }), true)).toBe(
      "Alocare utilaj / zonă necesară",
    );
    expect(presentExecutionNextAction(task({
      canAssignProvider: true,
      requiresProvider: true,
      assignmentLabel: "Nealocat",
      eligibleProviders: [{ id: "mch:1", kind: "MACHINE", kindLabel: "Utilaj", label: "CNC 1" }, { id: "mch:2", kind: "MACHINE", kindLabel: "Utilaj", label: "CNC 2" }],
      startBlockReason: "active_work_elsewhere",
    }), true)).toBe("Ieși din operația la care lucrezi înainte să intri în alta.");
    expect(presentExecutionNextAction(task({ canComplete: true }), true)).toBe(
      "Poate fi finalizată",
    );
    expect(
      presentExecutionNextAction(
        task({
          qualityControl: true,
          canComplete: false,
          qualityBlockLabel: "Controlul poate fi înregistrat",
        }),
        true,
      ),
    ).toBe("Controlul poate fi înregistrat");
    expect(
      presentExecutionNextAction(
        task({ qualityControl: true, qualityBlockLabel: "Este necesară corecția" }),
        true,
      ),
    ).toBe("Este necesară corecția");
    expect(
      presentExecutionNextAction(
        task({ qualityControl: true, qualityBlockLabel: "Poate fi verificată din nou" }),
        true,
      ),
    ).toBe("Poate fi verificată din nou");
    expect(presentExecutionNextAction(task({ canClaimStart: true }), true)).toBe(
      "Poate fi pornită",
    );
    expect(presentExecutionNextAction(task({ canClaimStart: true }), false)).toBe(
      "Identifică operatorul",
    );
    expect(
      presentExecutionNextAction(task({ operatorRelation: "not_eligible" }), true),
    ).toBe("Necesită operator calificat");
    expect(
      presentExecutionNextAction(
        task({
          operatorRelation: "not_eligible",
          startBlockReason: "active_work_elsewhere",
        }),
        true,
      ),
    ).toBe("Ieși din operația la care lucrezi înainte să intri în alta.");
    expect(
      presentExecutionNextAction(task({ operatorRelation: "owned_by_other" }), true),
    ).toBe("În lucru la alt operator");
  });

  it("shows a completed task as finished before an operator-ownership hint", () => {
    expect(
      presentExecutionNextAction(
        task({
          status: "COMPLETED",
          statusLabel: "Finalizat",
          operatorRelation: "owned_by_other",
        }),
        true,
      ),
    ).toBe("Finalizat");
    expect(
      presentExecutionNextAction(
        task({
          status: "COMPLETED",
          statusLabel: "   ",
          operatorRelation: "owned",
        }),
        false,
      ),
    ).toBe("Finalizat");
  });

  it("keeps active ownership, dependencies, quality and external copy ahead of completion", () => {
    expect(
      presentExecutionNextAction(
        task({
          status: "IN_PROGRESS",
          statusLabel: "În lucru",
          operatorRelation: "owned_by_other",
        }),
        true,
      ),
    ).toBe("În lucru la alt operator");
    expect(
      presentExecutionNextAction(
        task({
          status: "COMPLETED",
          statusLabel: "Finalizat",
          waitingFor: ["Debitare foaie CNC"],
          operatorRelation: "owned_by_other",
        }),
        true,
      ),
    ).toBe("Așteaptă: Debitare foaie CNC");
    expect(
      presentExecutionNextAction(
        task({
          status: "COMPLETED",
          statusLabel: "Finalizat",
          qualityControl: true,
          qualityBlockLabel: "Este necesară corecția",
          operatorRelation: "owned_by_other",
        }),
        true,
      ),
    ).toBe("Este necesară corecția");
    expect(
      presentExecutionNextAction(
        task({
          executionMode: "EXTERNAL",
          status: "OUTSIDE",
          statusLabel: "La furnizor extern",
          operatorRelation: "owned_by_other",
        }),
        true,
      ),
    ).toBe("La furnizor extern");
  });

  it("does not call an unassigned eligible provider missing", () => {
    const memberWaiting = task({
      requiresProvider: true,
      assignmentLabel: "Nealocat",
      canAssign: true,
      canAssignProvider: false,
      operatorRelation: "missing_provider",
      eligibleProviders: [
        {
          id: "mch:cnc",
          kind: "MACHINE",
          kindLabel: "Utilaj",
          label: "CNC 4020",
        },
      ],
    });
    expect(presentExecutionNextAction(memberWaiting, true)).toBe(
      "Așteaptă alocarea utilajului / zonei",
    );
    expect(presentExecutionNextAction(memberWaiting, true)).not.toBe("Utilaj lipsește");
    expect(presentExecutionNextAction(memberWaiting, true)).not.toBe(
      "Lipsește utilajul / zona necesară",
    );
  });

  it("keeps provider wording usable for a work center", () => {
    expect(
      presentExecutionNextAction(
        task({
          requiresProvider: true,
          assignmentLabel: "Nealocat",
          canAssignProvider: true,
          eligibleProviders: [
            {
              id: "wc:paint",
              kind: "WORKCENTER",
              kindLabel: "Zonă",
              label: "Vopsitorie",
            },
          ],
        }),
        true,
      ),
    ).toBe("Alocare utilaj / zonă necesară");
    expect(
      presentExecutionNextAction(
        task({
          requiresProvider: true,
          assignmentLabel: "Nealocat",
          operatorRelation: "missing_provider",
          eligibleProviders: [],
        }),
        true,
      ),
    ).toBe("Lipsește utilajul / zona necesară");
  });

  it("does not describe an external task as a missing machine", () => {
    expect(
      presentExecutionNextAction(
        task({
          executionMode: "EXTERNAL",
          status: "PLANNED",
          statusLabel: "Planificat",
          requiresProvider: true,
          assignmentLabel: "Nealocat",
          externalBlockLabel: "Alege furnizorul extern.",
        }),
        true,
      ),
    ).toBe("Alege furnizorul extern.");
    expect(
      presentExecutionNextAction(
        task({
          executionMode: "EXTERNAL",
          status: "OUTSIDE",
          statusLabel: "La furnizor extern",
        }),
        true,
      ),
    ).toBe("La furnizor extern");
    expect(
      presentExecutionNextAction(
        task({
          executionMode: "EXTERNAL",
          status: "OUTSIDE",
          statusLabel: "La furnizor extern",
          canRecordExternalReturn: true,
        }),
        true,
      ),
    ).toBe("Poate fi înregistrată revenirea");
  });

  it("does not invent eligibility and distinguishes selected vs actionable copy", () => {
    const blocked = task({ waitingFor: ["Cablare"] });
    const ready = task({ taskId: "task:2", canClaimStart: true });
    expect(hasViewerExecutionAction(blocked)).toBe(false);
    expect(hasViewerExecutionAction(task({ canExternalize: true }))).toBe(true);
    expect(hasViewerExecutionAction(task({ canAssignExternalProvider: true }))).toBe(true);
    expect(hasViewerExecutionAction(task({ canHandOffExternal: true }))).toBe(true);
    expect(hasViewerExecutionAction(task({ canRecordExternalReturn: true }))).toBe(true);
    expect(hasViewerExecutionAction(task({ executionMode: "EXTERNAL", status: "OUTSIDE" }))).toBe(
      false,
    );
    expect(presentCurrentTaskRole(blocked, ready)).toBe("Sarcina selectată din plan");
    expect(presentCurrentTaskRole(ready, ready)).toBe("Următoarea sarcină acționabilă");
  });
});
