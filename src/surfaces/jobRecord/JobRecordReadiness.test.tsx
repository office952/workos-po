import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { JobRecord, WorkHoursTask } from "../../api/jobRecord";
import { presentExecutionPlan } from "../../adapters/executionAdapter";
import { jobRecordFixture } from "../../test/jobRecordFixture";
import { JobRecordView } from "../JobRecordView";

function task(over: Partial<WorkHoursTask> & Pick<WorkHoursTask, "taskId" | "seqLabel" | "processLabel" | "status" | "statusLabel">): WorkHoursTask {
  return {
    scopeLabel: "Litere",
    completedQuantityLabel: null,
    varianceLabel: null,
    providerLabel: null,
    externalProviderLabel: null,
    actualConsumption: [],
    startedAt: null,
    completedAt: null,
    timeLabel: "Neînregistrat",
    complete: over.status === "COMPLETED",
    coverageLabel: "Fără sesiuni înregistrate",
    activeSessionCount: 0,
    provisional: false,
    undocumented: false,
    evidenceGap: null,
    evidenceGapLabel: null,
    declaredDurationLabel: null,
    machineTimeLabel: null,
    people: [],
    sessions: [],
    ...over,
  };
}

const tasks = [
  task({ taskId: "t1", seqLabel: "01", processLabel: "Debitare", status: "IN_PROGRESS", statusLabel: "În lucru", timeLabel: "20 min", startedAt: "2026-11-30T08:00:00Z" }),
  task({ taskId: "t2", seqLabel: "02", processLabel: "Frezare", status: "PLANNED", statusLabel: "Planificat" }),
  task({ taskId: "t3", seqLabel: "03", processLabel: "Formare profil", status: "PLANNED", statusLabel: "Planificat" }),
  task({ taskId: "t4", seqLabel: "04", processLabel: "Vopsire", status: "PLANNED", statusLabel: "Planificat" }),
];

const record: JobRecord = { ...jobRecordFixture, hours: { ...jobRecordFixture.hours!, tasks } };

const plan = presentExecutionPlan({
  executionPlan: {
    plan: { planId: "plan-1" },
    progress: { total: 4, completed: 0, inProgress: 1, planned: 3, waitingDependencies: 1, noProvider: 1, varianceCount: 0 },
    tasks: [
      { taskId: "t1", status: "IN_PROGRESS", assignmentLabel: "CNC", waitingFor: [] },
      { taskId: "t2", status: "PLANNED", assignmentLabel: "Nealocat", waitingFor: [], providerBindingState: "UNIQUE_PENDING" },
      { taskId: "t3", status: "PLANNED", assignmentLabel: "Nealocat", waitingFor: [], providerBindingState: "NONE" },
      { taskId: "t4", status: "PLANNED", assignmentLabel: "Nealocat", waitingFor: ["Formare profil"], requiredCapabilityLabel: "Vopsire", eligibleExecutors: [] },
    ],
  },
})!;

function renderSheet(withPlan: boolean) {
  return render(
    <JobRecordView
      section="operatii"
      record={record}
      plan={withPlan ? plan : null}
      canWriteFiles={false}
      operationHref={(id) => `/lucrari/job-1?task=${id}&sectiune=operatii`}
      selectedTaskId={null}
      selectedLabel={null}
      invalidTask={false}
      planUnavailable={false}
      workspaceHref={null}
      onOpenTask={() => undefined}
      onCloseTask={() => undefined}
      dossier={null}
      dates={null}
    />,
  );
}

function row(name: string) {
  return screen.getByRole("button", { name }).closest("tr")!;
}

describe("Wave 5 · operation register reads start conditions from the plan", () => {
  it("tells apart free, waiting and resource-missing planned operations", () => {
    renderSheet(true);
    expect(within(row("02 · Frezare")).getByText("Nu așteaptă alte operații")).toBeVisible();
    expect(within(row("04 · Vopsire")).getByText("Așteaptă: Formare profil · Nicio persoană cu competența „Vopsire”.")).toHaveAttribute("data-attention");
    const missing = within(row("03 · Formare profil")).getByText("Nicio resursă eligibilă configurată.");
    expect(missing).toHaveAttribute("data-attention");
    expect(within(row("01 · Debitare")).queryByText(/așteaptă/i)).toBeNull();
    expect(screen.getByText(/1 așteaptă operații anterioare · 1 fără utilaj sau zonă eligibilă · 1 fără persoană cu competența necesară/)).toBeVisible();
    expect(screen.getByText(/nu o programare/)).toBeVisible();
  });

  it("filters the operations waiting for predecessors without changing the totals", async () => {
    const user = userEvent.setup();
    renderSheet(true);
    const filters = screen.getByRole("group", { name: "Filtrează operațiile" });
    await user.click(within(filters).getByRole("button", { name: "Așteaptă alte operații · 1" }));
    const register = screen.getByRole("table", { name: "Registrul operațiilor" });
    expect(within(register).getAllByRole("button").map((button) => button.textContent)).toEqual(["04 · Vopsire"]);
    expect(within(filters).getByRole("button", { name: "Toate · 4" })).toBeVisible();
  });

  it("shows a not-started operation without repeating empty hours", () => {
    renderSheet(true);
    const waiting = row("04 · Vopsire");
    expect(waiting).toHaveAttribute("data-not-started");
    expect(within(waiting).getByText("Neîncepută")).toBeVisible();
    expect(within(waiting).queryByText("Neînregistrat")).toBeNull();
    expect(row("01 · Debitare")).not.toHaveAttribute("data-not-started");
  });

  it("offers no plan filter or start condition when the plan is not available", () => {
    renderSheet(false);
    expect(screen.queryByRole("button", { name: /Așteaptă alte operații/ })).toBeNull();
    expect(screen.queryByText("Nu așteaptă alte operații")).toBeNull();
  });
});
