import { describe, expect, it } from "vitest";
import { presentExecutionPlan } from "../adapters/executionAdapter";
import { presentStartCondition } from "./startCondition";

const task = presentExecutionPlan({ executionPlan: { plan: { planId: "plan" }, tasks: [{ taskId: "task", status: "PLANNED", assignmentLabel: "Nealocat", waitingFor: [] }] } })!.tasks[0]!;

describe("start condition of a planned operation", () => {
  it("says an operation is free to start only when the plan has no wait and no block", () => {
    expect(presentStartCondition(task, "job")).toEqual({ text: "Nu așteaptă alte operații", waiting: false, attention: false });
    expect(presentStartCondition({ ...task, providerBindingState: "UNIQUE_PENDING" }, "job")?.text).toBe("Nu așteaptă alte operații");
  });

  it("names the predecessors from the server plan as an ordinary wait", () => {
    expect(presentStartCondition({ ...task, waitingFor: ["Debitare", "Frezare"] }, "job")).toEqual({
      text: "Așteaptă: Debitare · Frezare", waiting: true, attention: false,
    });
  });

  it("raises attention for a missing eligible resource on the job sheet but not in the resource view", () => {
    const none = { ...task, waitingFor: ["Debitare"], providerBindingState: "NONE" };
    expect(presentStartCondition(none, "job")).toEqual({
      text: "Așteaptă: Debitare · Nicio resursă eligibilă configurată.", waiting: true, attention: true,
    });
    expect(presentStartCondition(none, "workload")).toEqual({ text: "Așteaptă: Debitare", waiting: true, attention: false });
  });

  it("keeps material blocks and leaves out the viewer's own start block", () => {
    const busy = { ...task, startBlockReason: "active_work_elsewhere", materialBlockLabel: "Material neconfirmat" };
    expect(presentStartCondition(busy, "job")).toEqual({ text: "Material neconfirmat", waiting: false, attention: true });
    expect(presentStartCondition(busy, "workload")).toEqual({ text: "Material neconfirmat", waiting: false, attention: true });
  });

  it("names a competence nobody in the organization has, in both views", () => {
    const nobody = { ...task, requiredCapabilityLabel: "Asamblare electrică", eligibleExecutors: [] };
    const expected = { text: "Nicio persoană cu competența „Asamblare electrică”.", waiting: false, attention: true };
    expect(presentStartCondition(nobody, "job")).toEqual(expected);
    expect(presentStartCondition(nobody, "workload")).toEqual(expected);
    expect(presentStartCondition({ ...nobody, waitingFor: ["Debitare"] }, "job")?.text).toBe("Așteaptă: Debitare · Nicio persoană cu competența „Asamblare electrică”.");
  });

  it("claims nothing about people when the list is absent or the work is external", () => {
    expect(presentStartCondition({ ...task, eligibleExecutors: null }, "job")?.text).toBe("Nu așteaptă alte operații");
    expect(presentStartCondition({ ...task, eligibleExecutors: [{ id: "per:1", label: "Ion" }] }, "job")?.text).toBe("Nu așteaptă alte operații");
    expect(presentStartCondition({ ...task, eligibleExecutors: [], externalProviderLabel: "Vopsitorie partener" }, "job")?.text).toBe("Nu așteaptă alte operații");
  });

  it("reads the people list from the plan payload", () => {
    const adapted = presentExecutionPlan({ executionPlan: { plan: { planId: "plan" }, tasks: [
      { taskId: "a", status: "PLANNED", waitingFor: [], eligibleExecutors: [] },
      { taskId: "b", status: "PLANNED", waitingFor: [], eligibleExecutors: [{ id: "per:1", label: "Ion" }] },
      { taskId: "c", status: "PLANNED", waitingFor: [] },
    ] } })!;
    expect(adapted.tasks.map((t) => t.eligibleExecutors)).toEqual([[], [{ id: "per:1", label: "Ion" }], null]);
  });

  it("has nothing to say about work that already started or finished", () => {
    expect(presentStartCondition({ ...task, status: "IN_PROGRESS" }, "job")).toBeNull();
    expect(presentStartCondition({ ...task, status: "COMPLETED", waitingFor: ["Debitare"] }, "workload")).toBeNull();
  });
});
