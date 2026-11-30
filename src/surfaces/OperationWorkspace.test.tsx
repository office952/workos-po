import { readFileSync } from "node:fs";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetResourceCache, writeResource } from "../data/resourceCache";
import { invalidateAfterOperatorSessionChange } from "../data/invalidation";
import { resourceKeys } from "../data/resourceKeys";
import { OperationWorkspace } from "./OperationWorkspace";

vi.mock("../session/CloudSessionContext", () => ({
  useCloudSession: () => ({
    ready: true,
    unavailable: false,
    mode: "single_plane",
    user: null,
    organization: { organizationId: "org-test", membershipRole: "owner" },
    memberships: [],
  }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

type TaskFixture = {
  taskId: string;
  processLabel: string;
  status: string;
  statusLabel: string;
  canComplete: boolean;
  requiresCompletedQuantity: boolean;
  plannedValue: number | null;
  completedQuantityLabel: string | null;
  varianceLabel: string | null;
};

function taskPayload(task: TaskFixture): Record<string, unknown> {
  return {
    taskId: task.taskId,
    processLabel: task.processLabel,
    scopeLabel: "Spate",
    seqLabel: task.taskId === "task-cut" ? "01" : "04",
    status: task.status,
    statusLabel: task.statusLabel,
    assignmentLabel: "CNC 4020",
    requiresProvider: false,
    canAssign: false,
    canAssignProvider: false,
    canClaimStart: false,
    canComplete: task.canComplete,
    requiresCompletedQuantity: task.requiresCompletedQuantity,
    measurableQuantity:
      task.plannedValue === null
        ? null
        : { label: "Lungime", value: task.plannedValue, unit: "m" },
    completedQuantityLabel: task.completedQuantityLabel,
    varianceLabel: task.varianceLabel,
    waitingFor: [],
    eligibleProviders: [],
  };
}

function planPayload(tasks: readonly TaskFixture[]): Record<string, unknown> {
  return {
    executionPlan: {
      plan: {
        planId: "exp:1",
        productLabel: "Litere",
        inscription: "WORKOS GOLDEN",
        sourceSnapshotId: "aps:1",
      },
      statusLabel: "În lucru",
      progress: {
        total: tasks.length,
        completed: tasks.filter((task) => task.status === "COMPLETED").length,
        inProgress: tasks.filter((task) => task.status === "IN_PROGRESS").length,
        planned: tasks.filter((task) => task.status === "PLANNED").length,
        waitingDependencies: 0,
        noProvider: 0,
        varianceCount: 0,
      },
      tasks: tasks.map(taskPayload),
    },
  };
}

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

describe("OperationWorkspace", () => {
  it.each([null, "Este necesară corecția"])("explains other active participants once, preserving a distinct primary reason: %s", async (qualityBlockLabel) => {
    const reason = "Mai lucrează: Maria. Fiecare trebuie să iasă înainte de finalizare.";
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo) => {
      if (String(input).includes("operator-session")) return jsonResponse({ operator: { personId: "per:ion", displayName: "Ion" } });
      const payload = planPayload([{ taskId: "task-cut", processLabel: "Debitare", status: "IN_PROGRESS", statusLabel: "În lucru", canComplete: false, requiresCompletedQuantity: false, plannedValue: null, completedQuantityLabel: null, varianceLabel: null }]);
      Object.assign((payload.executionPlan as { tasks: Record<string, unknown>[] }).tasks[0]!, { canLeave: true, qualityBlockLabel, completionParticipationBlock: reason, activeParticipantsLabel: "Ion, Maria" });
      return jsonResponse(payload);
    }));
    render(<OperationWorkspace planId="exp:1" taskId="task-cut"/>);
    const currentAction = await screen.findByTestId("execution-next");
    expect(within(currentAction).getAllByText(reason)).toHaveLength(1);
    if (qualityBlockLabel) expect(within(currentAction).getByText(qualityBlockLabel)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Finalizează operația" })).toBeNull();
    expect(screen.getByRole("button", { name: "Ieși din operație" })).toBeEnabled();
  });

  it("refreshes the selected operation after identification without a reload or a start command", async () => {
    let personId = "per:unqualified";
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) return jsonResponse({ operator: { personId, displayName: "Operator test" } });
      if (!url.includes("/execution-plans/")) return jsonResponse({});
      const eligible = personId === "per:qualified";
      const payload = planPayload([{ taskId: "task-led", processLabel: "Montare LED", status: "PLANNED",
        statusLabel: "Planificat", canComplete: false, requiresCompletedQuantity: false,
        plannedValue: null, completedQuantityLabel: null, varianceLabel: null }]);
      const plan = payload.executionPlan as { tasks: Record<string, unknown>[] };
      Object.assign(plan.tasks[0]!, { canClaimStart: eligible, operatorRelation: eligible ? "can_claim" : "not_eligible" });
      return jsonResponse(payload);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<OperationWorkspace planId="exp:1" taskId="task-led" />);
    expect(await screen.findAllByText("Necesită operator calificat")).not.toHaveLength(0);
    personId = "per:qualified";
    act(() => {
      writeResource(resourceKeys.operatorSession(), { personId, displayName: "Operator test" });
      invalidateAfterOperatorSessionChange();
    });
    expect(await screen.findByRole("button", { name: "Pornește operația" })).toBeEnabled();
    expect(screen.queryByText("Necesită operator calificat")).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/start"))).toBe(false);
    personId = "per:unqualified";
    act(() => {
      writeResource(resourceKeys.operatorSession(), { personId, displayName: "Operator test" });
      invalidateAfterOperatorSessionChange();
    });
    await screen.findAllByText("Necesită operator calificat");
    expect(screen.queryByRole("button", { name: "Pornește operația" })).not.toBeInTheDocument();
  });

  it("explains a busy machine and allows retry without starting another run locally", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) return jsonResponse({ operator: { personId: "per:cnc", displayName: "Operator CNC" } });
      if (url.endsWith("/machine-runs/start") && init?.method === "POST") return jsonResponse({ error: "machine_busy" }, 409);
      if (!url.includes("/execution-plans/")) return jsonResponse({});
      const payload = planPayload([{ taskId: "task-cnc", processLabel: "Debitare CNC", status: "IN_PROGRESS",
        statusLabel: "În lucru", canComplete: true, requiresCompletedQuantity: false,
        plannedValue: null, completedQuantityLabel: null, varianceLabel: null }]);
      const plan = payload.executionPlan as { tasks: Record<string, unknown>[] };
      Object.assign(plan.tasks[0]!, { canStartMachineRun: true, machineRuns: [] });
      return jsonResponse(payload);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<OperationWorkspace planId="exp:1" taskId="task-cnc" />);
    await user.click(await screen.findByRole("button", { name: "Pornește utilajul" }));
    expect(await screen.findByText("Utilajul rulează la altă operație. Încearcă din nou după oprirea rulării curente.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pornește utilajul" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Oprește utilajul" })).not.toBeInTheDocument();
  });

  it("keeps job identity and the operation draft while the compact selector navigates without saving", async () => {
    const cut: TaskFixture = { taskId: "task-cut", processLabel: "Debitare", status: "IN_PROGRESS", statusLabel: "În lucru", canComplete: true, requiresCompletedQuantity: true, plannedValue: 12.5, completedQuantityLabel: null, varianceLabel: null };
    const wire: TaskFixture = { ...cut, taskId: "task-wire", processLabel: "Cablare", status: "PLANNED", statusLabel: "Planificat", canComplete: false, requiresCompletedQuantity: false, plannedValue: null };
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      void init;
      const url = String(input);
      if (url.includes("/operator-session")) return jsonResponse({ operator: { personId: "per:1", displayName: "Ion Demo" } });
      if (url.includes("/jobs/job-1")) return jsonResponse({ job: { jobId: "job-1", productCode: "LETTERS", productLabel: "Litere volumetrice", inscription: "NORD", customerDisplayName: "Client Demo", stage: "EXECUTION_IN_PROGRESS", stageLabel: "În lucru", nextAction: "CONTINUE_EXECUTION", nextActionLabel: "Continuă execuția", orderSnapshotId: "ord-1" } });
      return jsonResponse(planPayload([cut, wire]));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const { rerender } = render(<OperationWorkspace planId="exp:1" jobId="job-1" taskId="task-cut" />);
    expect(await screen.findByRole("heading", { name: "NORD" })).toBeInTheDocument();
    expect(screen.getByText("Client Demo · Litere volumetrice")).toBeInTheDocument();
    await user.type(await screen.findByLabelText("Cantitate realizată"), "11,8");
    expect(screen.queryByRole("searchbox", { name: "Caută în operații" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Planul de execuție" })).toBeNull();
    expect(screen.getByRole("heading", { name: "01 Debitare" })).toBeInTheDocument();
    expect(screen.getByLabelText("Cantitate realizată")).toHaveValue("11,8");
    const oldUrl = window.location.href;
    try {
      await user.selectOptions(screen.getByRole("combobox", { name: "Schimbă operația" }), "task-wire");
      expect(window.location.pathname).toBe("/atelier");
    expect(new URLSearchParams(window.location.search).get("plan")).toBe("exp:1");
      expect(new URLSearchParams(window.location.search).get("task")).toBe("task-wire");
      expect(new URLSearchParams(window.location.search).get("job")).toBe("job-1");
      rerender(<OperationWorkspace planId="exp:1" jobId="job-1" taskId="task-wire" />);
      await screen.findByRole("heading", { name: "04 Cablare" });
      expect(screen.queryByLabelText("Cantitate realizată")).not.toBeInTheDocument();
      rerender(<OperationWorkspace planId="exp:1" jobId="job-1" taskId="task-cut" />);
      expect(await screen.findByLabelText("Cantitate realizată")).toHaveValue("11,8");
      expect(fetchMock.mock.calls.every(([, init]) => !init?.method || init.method === "GET")).toBe(true);
      const details = screen.getByText("Timpi, dependențe și diferențe").closest("details")!;
      expect(details).not.toHaveAttribute("open");
      await user.click(screen.getByText("Timpi, dependențe și diferențe"));
      expect(details).toHaveAttribute("open");
      expect(within(details).getByText("Durată declarată")).toBeInTheDocument();
      // Reproduce either stylesheet order: the legacy flex/grid rules caused
      // the selected operation to shrink with short task content.
      const style = document.createElement("style");
      document.head.append(style);
      try {
        const legacy = readFileSync("src/styles/ui.css", "utf8");
        const scoped = readFileSync("src/styles/surfaces/execution-flow.css", "utf8");
        for (const css of [legacy + scoped, scoped + legacy]) {
          style.textContent = css;
          expect(getComputedStyle(document.querySelector('[data-surface="execution"].operation-workspace')!).display).toBe("block");
          expect(getComputedStyle(document.querySelector(".operational-task--current")!).width).toBe("100%");
        }
      } finally { style.remove(); }
    } finally { window.history.replaceState({}, "", oldUrl); }
  });

  it("captures operator actual quantity and displays server variance after reload", async () => {
    const measurable: TaskFixture = {
      taskId: "task-cut",
      processLabel: "Debitare foaie CNC",
      status: "IN_PROGRESS",
      statusLabel: "În lucru",
      canComplete: true,
      requiresCompletedQuantity: true,
      plannedValue: 12.5,
      completedQuantityLabel: null,
      varianceLabel: null,
    };
    const nonMeasurable: TaskFixture = {
      taskId: "task-wire",
      processLabel: "Cablare electrică",
      status: "PLANNED",
      statusLabel: "Planificat",
      canComplete: true,
      requiresCompletedQuantity: false,
      plannedValue: null,
      completedQuantityLabel: null,
      varianceLabel: null,
    };
    let tasks: TaskFixture[] = [measurable, nonMeasurable];
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({
          operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
        });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        tasks = [
          {
            ...measurable,
            status: "COMPLETED",
            statusLabel: "Finalizat",
            canComplete: false,
            completedQuantityLabel: "Realizat: 11,8 m",
            varianceLabel: "Diferență față de plan: −0,7 m",
          },
          nonMeasurable,
        ];
        return jsonResponse({ ok: true });
      }
      return jsonResponse(planPayload(tasks));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);

    await screen.findByRole("heading", { name: "01 Debitare foaie CNC" });
    const measurableArticle = document.querySelector('[data-task-id="task-cut"]');
    const wiringArticle = document.querySelector('[data-task-id="task-wire"]');
    expect(measurableArticle).not.toBeNull();
    expect(wiringArticle).not.toBeNull();
    const actualField = within(measurableArticle as HTMLElement).getByLabelText(
      "Cantitate realizată",
    );
    expect(actualField).toHaveValue("");
    expect(actualField).toHaveAccessibleDescription("Planificat: Lungime 12.5 m");
    expect(within(measurableArticle as HTMLElement).getByText("Lungime 12.5 m")).toBeInTheDocument();
    expect(
      within(wiringArticle as HTMLElement).queryByLabelText("Cantitate realizată"),
    ).toBeNull();

    await userEvent.setup().clear(actualField);
    await userEvent.setup().type(actualField, "11,8");
    expect(actualField).toHaveValue("11,8");

    await userEvent.setup().click(
      within(measurableArticle as HTMLElement).getByRole("button", { name: "Finalizează operația" }),
    );

    await waitFor(() => {
      const completeCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url).includes("/complete") && init?.method === "POST",
      );
      expect(completeCall?.[1]?.body).toBe(JSON.stringify({ completedQuantity: 11.8 }));
      expect(String(completeCall?.[1]?.body)).not.toContain("12.5");
    });

    expect(await screen.findAllByText("Realizat: 11,8 m")).not.toHaveLength(0);
    expect(screen.getAllByText("Diferență față de plan: −0,7 m").length).toBeGreaterThan(0);
    expect(
      within(document.querySelector('[data-task-id="task-cut"]') as HTMLElement).queryByLabelText(
        "Cantitate realizată",
      ),
    ).toBeNull();
  });

  it("blocks completion when the operator actual is invalid", async () => {
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      void init;
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({
          operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
        });
      }
      return jsonResponse(
        planPayload([
          {
            taskId: "task-cut",
            processLabel: "Debitare foaie CNC",
            status: "IN_PROGRESS",
            statusLabel: "În lucru",
            canComplete: true,
            requiresCompletedQuantity: true,
            plannedValue: 12.5,
            completedQuantityLabel: null,
            varianceLabel: null,
          },
        ]),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    const user = userEvent.setup();
    const actualField = await screen.findByLabelText("Cantitate realizată");
    await user.clear(actualField);
    await user.type(actualField, "abc");
    await user.click(screen.getByRole("button", { name: "Finalizează operația" }));

    const quantityError = "Cantitatea realizată trebuie să fie un număr valid, zero sau pozitiv.";
    expect(await screen.findByText(quantityError)).toBeInTheDocument();
    expect(actualField).toHaveAttribute("aria-invalid", "true");
    expect(actualField).toHaveAccessibleDescription(new RegExp(quantityError));
    expect(actualField.closest(".field")).toContainElement(
      document.getElementById(`${actualField.id}-error`),
    );
    expect(actualField).toHaveFocus();
    const actions = document.getElementById("execution-actions") as HTMLElement;
    expect(within(actions).queryByRole("alert")).not.toBeInTheDocument();
    expect(within(actions).queryByText("Conexiunea a eșuat")).not.toBeInTheDocument();
    expect(within(actions).queryByText("Acțiunea a eșuat")).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([url, init]) => String(url).includes("/complete") && init?.method === "POST"),
    ).toBe(false);
    expect(actualField).toHaveValue("abc");
    expect(screen.getByRole("button", { name: "Finalizează operația" })).toBeEnabled();

    await user.clear(actualField);
    await user.type(actualField, "12,5");
    expect(screen.queryByText(quantityError)).not.toBeInTheDocument();
    expect(actualField).not.toHaveAttribute("aria-invalid", "true");
    expect(actualField).toHaveValue("12,5");
  });

  it("does not complete a measurable task until the operator enters an actual, including zero", async () => {
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({
          operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
        });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        return jsonResponse({ ok: true });
      }
      return jsonResponse(
        planPayload([
          {
            taskId: "task-cut",
            processLabel: "Debitare foaie CNC",
            status: "IN_PROGRESS",
            statusLabel: "În lucru",
            canComplete: true,
            requiresCompletedQuantity: true,
            plannedValue: 3.2,
            completedQuantityLabel: null,
            varianceLabel: null,
          },
        ]),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<OperationWorkspace planId="exp:1" />);
    const actualField = await screen.findByLabelText("Cantitate realizată");
    expect(actualField).toHaveValue("");
    expect(actualField).toHaveAccessibleDescription("Planificat: Lungime 3.2 m");
    await user.click(screen.getByRole("button", { name: "Finalizează operația" }));
    const quantityError = "Cantitatea realizată trebuie să fie un număr valid, zero sau pozitiv.";
    expect(await screen.findByText(quantityError)).toBeInTheDocument();
    expect(actualField).toHaveAttribute("aria-invalid", "true");
    expect(actualField).toHaveFocus();
    const actions = document.getElementById("execution-actions") as HTMLElement;
    expect(actions).toContainElement(actualField);
    expect(within(actions).queryByRole("alert")).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([url, init]) => String(url).includes("/complete") && init?.method === "POST"),
    ).toBe(false);

    await user.type(actualField, "0");
    expect(screen.queryByText(quantityError)).not.toBeInTheDocument();
    expect(actualField).toHaveValue("0");
    await user.click(screen.getByRole("button", { name: "Finalizează operația" }));
    await waitFor(() => {
      const completeCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url).includes("/complete") && init?.method === "POST",
      );
      expect(completeCall?.[1]?.body).toBe(JSON.stringify({ completedQuantity: 0 }));
    });
  });

  it("shows an active machine run as an operational refusal beside completion", async () => {
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({
          operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
        });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        return jsonResponse({ error: "machine_run_active" }, 422);
      }
      return jsonResponse(
        planPayload([
          {
            taskId: "task-cut",
            processLabel: "Debitare foaie CNC",
            status: "IN_PROGRESS",
            statusLabel: "În lucru",
            canComplete: true,
            requiresCompletedQuantity: true,
            plannedValue: 3.2,
            completedQuantityLabel: null,
            varianceLabel: null,
          },
        ]),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<OperationWorkspace planId="exp:1" />);
    const actualField = await screen.findByLabelText("Cantitate realizată");
    await user.type(actualField, "3,2");
    await user.click(screen.getByRole("button", { name: "Finalizează operația" }));
    const actions = document.getElementById("execution-actions") as HTMLElement;
    const refusal = await within(actions).findByRole("alert");
    expect(refusal).toHaveTextContent("Finalizarea nu este permisă");
    expect(refusal).toHaveTextContent("Oprește rularea utilajului înainte de a închide sarcina.");
    expect(actions).toContainElement(refusal);
    expect(actualField).not.toHaveAttribute("aria-invalid", "true");
    expect(actualField).toHaveValue("3,2");
    expect(screen.queryByText("Conexiunea a eșuat")).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([url, init]) => String(url).includes("/complete") && init?.method === "POST"),
    ).toBe(true);
    expect(screen.getByRole("button", { name: "Finalizează operația" })).toBeEnabled();
  });

  it("does not describe a missing quantity as a connection failure", async () => {
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({
          operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
        });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        return Promise.reject(new TypeError("Failed to fetch"));
      }
      return jsonResponse(
        planPayload([
          {
            taskId: "task-cut",
            processLabel: "Debitare foaie CNC",
            status: "IN_PROGRESS",
            statusLabel: "În lucru",
            canComplete: true,
            requiresCompletedQuantity: true,
            plannedValue: 3.2,
            completedQuantityLabel: null,
            varianceLabel: null,
          },
        ]),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<OperationWorkspace planId="exp:1" />);
    const actualField = await screen.findByLabelText("Cantitate realizată");
    await user.type(actualField, "3");
    await user.click(screen.getByRole("button", { name: "Finalizează operația" }));
    const actions = document.getElementById("execution-actions") as HTMLElement;
    const failure = await within(actions).findByRole("alert");
    expect(failure).toHaveTextContent("Conexiunea a eșuat");
    expect(failure).toHaveTextContent(
      "Finalizarea nu a putut fi trimisă. Verifică conexiunea și încearcă din nou.",
    );
    expect(actions).toContainElement(failure);
    expect(actualField).not.toHaveAttribute("aria-invalid", "true");
    expect(actualField).toHaveValue("3");
    expect(screen.queryByText("Finalizarea nu este permisă")).not.toBeInTheDocument();
  });

  it("keeps each task's entered actual when the operator changes task", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return jsonResponse({
            operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
          });
        }
        return jsonResponse(
          planPayload([
            {
              taskId: "task-cut",
              processLabel: "Debitare foaie CNC",
              status: "IN_PROGRESS",
              statusLabel: "În lucru",
              canComplete: true,
              requiresCompletedQuantity: true,
              plannedValue: 3.2,
              completedQuantityLabel: null,
              varianceLabel: null,
            },
            {
              taskId: "task-edge",
              processLabel: "Frezare cant",
              status: "IN_PROGRESS",
              statusLabel: "În lucru",
              canComplete: true,
              requiresCompletedQuantity: true,
              plannedValue: 8,
              completedQuantityLabel: null,
              varianceLabel: null,
            },
          ]),
        );
      }),
    );
    const user = userEvent.setup();
    const view = render(<OperationWorkspace planId="exp:1" taskId="task-cut" />);
    const first = await screen.findByLabelText("Cantitate realizată");
    await user.type(first, "11.8");
    expect(first).toHaveValue("11.8");

    view.rerender(<OperationWorkspace planId="exp:1" taskId="task-edge" />);
    const second = await screen.findByLabelText("Cantitate realizată");
    expect(second).toHaveValue("");
    expect(second).toHaveAccessibleDescription("Planificat: Lungime 8 m");
    await user.type(second, "2,5");

    view.rerender(<OperationWorkspace planId="exp:1" taskId="task-cut" />);
    expect(await screen.findByLabelText("Cantitate realizată")).toHaveValue("11.8");
    view.rerender(<OperationWorkspace planId="exp:1" taskId="task-edge" />);
    expect(screen.getByLabelText("Cantitate realizată")).toHaveValue("2,5");
  });

  it("completes a non-measurable task without sending a quantity", async () => {
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({
          operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
        });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        return jsonResponse({ ok: true });
      }
      return jsonResponse(
        planPayload([
          {
            taskId: "task-wire",
            processLabel: "Cablare electrică",
            status: "IN_PROGRESS",
            statusLabel: "În lucru",
            canComplete: true,
            requiresCompletedQuantity: false,
            plannedValue: null,
            completedQuantityLabel: null,
            varianceLabel: null,
          },
        ]),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByRole("button", { name: "Finalizează operația" })).toBeEnabled();
    expect(screen.queryByLabelText("Cantitate realizată")).toBeNull();
    await userEvent.setup().click(screen.getByRole("button", { name: "Finalizează operația" }));
    await waitFor(() => {
      const completeCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url).includes("/complete") && init?.method === "POST",
      );
      expect(completeCall?.[1]?.body).toBe(JSON.stringify({}));
    });
  });

  it("does not treat an unresolved session as unidentified", async () => {
    let releaseSession!: () => void;
    const sessionGate = new Promise<void>((resolve) => {
      releaseSession = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return sessionGate.then(() => jsonResponse({ operator: null }));
        }
        return jsonResponse(
          planPayload([
            {
              taskId: "task-cut",
              processLabel: "Debitare foaie CNC",
              status: "IN_PROGRESS",
              statusLabel: "În lucru",
              canComplete: true,
              requiresCompletedQuantity: true,
              plannedValue: 12.5,
              completedQuantityLabel: null,
              varianceLabel: null,
            },
          ]),
        );
      }),
    );

    render(<OperationWorkspace planId="exp:1" />);
    await screen.findByRole("heading", { name: "01 Debitare foaie CNC" });
    expect(screen.queryByText("Operator neidentificat")).not.toBeInTheDocument();
    expect(screen.getByText("Se identifică")).toBeInTheDocument();

    releaseSession();
    expect(await screen.findByText("Operator neidentificat")).toBeInTheDocument();
    expect(screen.queryByText("Se identifică")).not.toBeInTheDocument();
  });

  it("honors the task query and keeps the job back-link", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return jsonResponse({
            operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
          });
        }
        return jsonResponse({
          ...planPayload([
            {
              taskId: "task-cut",
              processLabel: "Debitare foaie CNC",
              status: "IN_PROGRESS",
              statusLabel: "În lucru",
              canComplete: true,
              requiresCompletedQuantity: true,
              plannedValue: 12.5,
              completedQuantityLabel: null,
              varianceLabel: null,
            },
            {
              taskId: "task-wire",
              processLabel: "Cablare electrică",
              status: "PLANNED",
              statusLabel: "Planificat",
              canComplete: false,
              requiresCompletedQuantity: false,
              plannedValue: null,
              completedQuantityLabel: null,
              varianceLabel: null,
            },
          ]),
          job: { jobId: "ord-1", href: "/jobs/ord-1" },
        });
      }),
    );

    render(<OperationWorkspace planId="exp:1" taskId="task-wire" jobId="ord-1" />);
    expect(await screen.findByRole("heading", { name: "04 Cablare electrică" })).toBeInTheDocument();
    expect(document.querySelector(".operational-task--current")).toHaveAttribute(
      "data-task-id",
      "task-wire",
    );
    expect(screen.getByRole("link", { name: "Revino la lucrare" })).toHaveAttribute(
      "href",
      "/lucrari/ord-1?task=task-wire",
    );
    expect(screen.getByRole("combobox", { name: "Schimbă operația" })).toHaveValue("task-wire");
    expect(screen.getByRole("option", { name: /01 · Debitare foaie CNC/ })).toBeInTheDocument();
    const current = document.querySelector(".operational-task--current")!;
    const action = current.querySelector(":scope > .ui-panel--operational");
    const dossier = current.querySelector(":scope > .task-dossier");
    expect(action).not.toBeNull();
    expect(dossier).not.toBeNull();
    expect(action!.compareDocumentPosition(dossier!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the plan material on the operation when readiness lines are not adopted", async () => {
    resetResourceCache();
    const led = {
      taskId: "task-led",
      processLabel: "Montare module LED",
      status: "PLANNED",
      statusLabel: "Planificat",
      canComplete: false,
      requiresCompletedQuantity: true,
      plannedValue: 125,
      completedQuantityLabel: null,
      varianceLabel: null,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return jsonResponse({
            operator: { personId: "per:maria", displayName: "Maria Ansamblu Demo" },
          });
        }
        if (url.includes("/material-preparation")) {
          return jsonResponse({
            preparation: {
              jobId: "job-led",
              planId: "exp:1",
              lines: [
                {
                  resourceId: "MAT-LED-MODULE",
                  label: "Modul LED 12V",
                  unit: "buc",
                  estimatedQuantity: 125,
                  taskIds: ["task-led"],
                  canCheck: true,
                  latestCheck: null,
                  openRequest: null,
                },
              ],
            },
          });
        }
        const plan = planPayload([led]);
        const executionPlan = plan.executionPlan as { tasks: Array<Record<string, unknown>> };
        executionPlan.tasks[0] = {
          ...executionPlan.tasks[0],
          resourceDemands: [
            { resourceId: "SVC-PLACE-LED-MODULES", label: "Montare module LED", quantity: 125, unit: "buc" },
            { resourceId: "MAT-LED-MODULE", label: "Modul LED 12V", quantity: 125, unit: "buc" },
          ],
          materialLines: [],
          materialParticipation: "NOT_ADOPTED",
        };
        return jsonResponse({ ...plan, job: { jobId: "job-led", href: "/jobs/job-led" } });
      }),
    );

    render(<OperationWorkspace planId="exp:1" taskId="task-led" jobId="job-led" />);

    expect(await screen.findByRole("heading", { name: "Materiale pentru operație" })).toBeInTheDocument();
    expect(screen.getByText("Modul LED 12V")).toBeInTheDocument();
    expect(screen.getByText(/Necesar estimat total pe lucrare: 125/)).toBeInTheDocument();
    expect(screen.queryByText("Montare module LED", { selector: "strong" })).not.toBeInTheDocument();
  });

  it("warns that a missing material does not hide the engine start action", async () => {
    resetResourceCache();
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return jsonResponse({
            operator: { personId: "per:maria", displayName: "Maria Ansamblu Demo" },
          });
        }
        if (url.includes("/material-preparation")) {
          return jsonResponse({
            preparation: {
              jobId: "job-led",
              planId: "exp:1",
              lines: [
                {
                  resourceId: "MAT-LED-MODULE",
                  label: "Modul LED 12V",
                  unit: "buc",
                  estimatedQuantity: 125,
                  taskIds: ["task-led"],
                  canCheck: true,
                  latestCheck: {
                    status: "MISSING",
                    checkedByLabel: "Maria Ansamblu Demo",
                    checkedAt: "2026-10-16T01:39:00.000Z",
                  },
                  openRequest: {
                    requestId: "mreq:secret-id",
                    requestedQuantity: 125,
                    unit: "buc",
                    status: "REQUESTED",
                    requestedByLabel: "Maria Ansamblu Demo",
                    requestedAt: "2026-10-16T01:39:00.000Z",
                    requiresReview: false,
                  },
                },
              ],
            },
          });
        }
        const plan = planPayload([
          {
            taskId: "task-led",
            processLabel: "Montare module LED",
            status: "PLANNED",
            statusLabel: "Planificat",
            canComplete: false,
            requiresCompletedQuantity: true,
            plannedValue: 125,
            completedQuantityLabel: null,
            varianceLabel: null,
          },
        ]);
        const executionPlan = plan.executionPlan as { tasks: Array<Record<string, unknown>> };
        executionPlan.tasks[0] = {
          ...executionPlan.tasks[0],
          canClaimStart: true,
          resourceDemands: [
            { resourceId: "MAT-LED-MODULE", label: "Modul LED 12V", quantity: 125, unit: "buc" },
          ],
          materialLines: [],
          materialParticipation: "NOT_ADOPTED",
          materialBlockLabel: null,
        };
        return jsonResponse({ ...plan, job: { jobId: "job-led", href: "/jobs/job-led" } });
      }),
    );

    render(<OperationWorkspace planId="exp:1" taskId="task-led" jobId="job-led" />);

    expect(await screen.findByText(/Avertisment: materialul nu este suficient/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pornește operația" })).toBeEnabled();
  });

  it("keeps a deep-linked completed task selected so history stays inspectable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return jsonResponse({
            operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
          });
        }
        return jsonResponse(
          planPayload([
            {
              taskId: "task-cut",
              processLabel: "Debitare foaie CNC",
              status: "COMPLETED",
              statusLabel: "Finalizat",
              canComplete: false,
              requiresCompletedQuantity: true,
              plannedValue: 12.5,
              completedQuantityLabel: "Realizat: 12,5 m",
              varianceLabel: "Conform planului",
            },
            {
              taskId: "task-wire",
              processLabel: "Cablare electrică",
              status: "IN_PROGRESS",
              statusLabel: "În lucru",
              canComplete: true,
              requiresCompletedQuantity: false,
              plannedValue: null,
              completedQuantityLabel: null,
              varianceLabel: null,
            },
          ]),
        );
      }),
    );

    render(<OperationWorkspace planId="exp:1" taskId="task-cut" jobId="ord-1" />);
    expect(await screen.findByRole("heading", { name: "01 Debitare foaie CNC" })).toBeInTheDocument();
    expect(document.querySelector(".operational-task--current")).toHaveAttribute(
      "data-task-id",
      "task-cut",
    );
    expect(screen.getByText("Sarcina selectată din plan")).toBeInTheDocument();
    expect(screen.getAllByText("Realizat: 12,5 m").length).toBeGreaterThan(0);
    expect(screen.getByRole("combobox", { name: "Schimbă operația" })).toHaveValue("task-cut");
    expect(screen.getByRole("option", { name: /04 · Cablare electrică/ })).toBeInTheDocument();
    expect(screen.queryByText("Prima sarcină eligibilă din acest plan.")).not.toBeInTheDocument();
  });

  it("explains a missing configured machine without creating one", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({
          operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
        });
      }
      return jsonResponse({
        executionPlan: {
          plan: {
            planId: "exp:1",
            productLabel: "Litere",
            inscription: "WORKOS GOLDEN",
            sourceSnapshotId: "aps:1",
          },
          statusLabel: "În lucru",
          progress: { completed: 0, total: 1 },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              assignmentLabel: "Nealocat",
              requiresProvider: true,
              requiredCapabilityId: "CNC_ROUTING",
              eligibleProviders: [],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findAllByText("Utilaj / zonă lipsă")).not.toHaveLength(0);
    expect(screen.getAllByText("Lipsește utilajul / zona necesară").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Adaugă utilajul de debitare" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Alocă/ })).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).includes("/organization-providers")),
    ).toBe(false);
  });

  it("lets an owner assign the single eligible provider after seeing its label", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/provider") && init?.method === "POST") {
        return jsonResponse({ ok: true });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          statusLabel: "Planificat",
          progress: { completed: 0, total: 1 },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              assignmentLabel: "Nealocat",
              requiresProvider: true,
              canAssign: true,
              canAssignProvider: true,
              eligibleProviders: [
                {
                  id: "mch:cnc-a",
                  kind: "MACHINE",
                  kindLabel: "Utilaj",
                  label: "CNC 4020",
                },
              ],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByText("Se alocă: Utilaj — CNC 4020")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Alocă CNC 4020" }));
    await waitFor(() => {
      const assignCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url).includes("/provider") && init?.method === "POST",
      );
      expect(assignCall?.[1]?.body).toBe(JSON.stringify({ providerId: "mch:cnc-a" }));
    });
  });

  it("requires an explicit choice when several eligible providers exist", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/provider") && init?.method === "POST") {
        return jsonResponse({ ok: true });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          statusLabel: "Planificat",
          progress: { completed: 0, total: 1 },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              assignmentLabel: "Nealocat",
              requiresProvider: true,
              canAssign: true,
              canAssignProvider: true,
              eligibleProviders: [
                {
                  id: "mch:cnc-a",
                  kind: "MACHINE",
                  kindLabel: "Utilaj",
                  label: "CNC Alfa",
                },
                {
                  id: "mch:cnc-b",
                  kind: "MACHINE",
                  kindLabel: "Utilaj",
                  label: "CNC Beta",
                },
              ],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByLabelText("Utilaj / zonă")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Alocă utilajul" })).toBeDisabled();
    await user.selectOptions(screen.getByLabelText("Utilaj / zonă"), "mch:cnc-b");
    expect(screen.getByRole("button", { name: "Alocă CNC Beta" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Alocă CNC Beta" }));
    await waitFor(() => {
      const assignCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url).includes("/provider") && init?.method === "POST",
      );
      expect(assignCall?.[1]?.body).toBe(JSON.stringify({ providerId: "mch:cnc-b" }));
    });
  });

  it("keeps the explicit choice when the first eligible provider is not the chosen one", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/provider") && init?.method === "POST") {
        return jsonResponse({ ok: true });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              canAssign: true,
              canAssignProvider: true,
              requiresProvider: true,
              eligibleProviders: [
                {
                  id: "mch:cnc-b",
                  kind: "MACHINE",
                  kindLabel: "Utilaj",
                  label: "CNC Beta",
                },
                {
                  id: "mch:cnc-a",
                  kind: "MACHINE",
                  kindLabel: "Utilaj",
                  label: "CNC Alfa",
                },
              ],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    await screen.findByLabelText("Utilaj / zonă");
    await user.selectOptions(screen.getByLabelText("Utilaj / zonă"), "mch:cnc-a");
    await user.click(screen.getByRole("button", { name: "Alocă CNC Alfa" }));
    await waitFor(() => {
      const assignCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url).includes("/provider") && init?.method === "POST",
      );
      expect(assignCall?.[1]?.body).toBe(JSON.stringify({ providerId: "mch:cnc-a" }));
    });
  });

  it("hides assignment action from a member and prefers a task the viewer can start", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          statusLabel: "Planificat",
          progress: { completed: 0, total: 2 },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              assignmentLabel: "Nealocat",
              requiresProvider: true,
              canAssign: true,
              canAssignProvider: false,
              canClaimStart: false,
              eligibleProviders: [
                {
                  id: "mch:cnc-a",
                  kind: "MACHINE",
                  kindLabel: "Utilaj",
                  label: "CNC 4020",
                },
              ],
            },
            {
              ...taskPayload({
                taskId: "task-wire",
                processLabel: "Cablare electrică",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              canAssign: false,
              canAssignProvider: false,
              canClaimStart: true,
              requiresProvider: false,
              eligibleProviders: [],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByRole("heading", { name: "04 Cablare electrică" })).toBeInTheDocument();
    expect(document.querySelector(".operational-task--current")).toHaveAttribute(
      "data-task-id",
      "task-wire",
    );
    expect(screen.getByRole("button", { name: "Pornește operația" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: /Alocă/ })).not.toBeInTheDocument();
  });

  it("shows member-visible task state without an assign action", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              assignmentLabel: "Nealocat",
              requiresProvider: true,
              canAssign: true,
              canAssignProvider: false,
              operatorRelation: "missing_provider",
              eligibleProviders: [
                {
                  id: "mch:cnc-a",
                  kind: "MACHINE",
                  kindLabel: "Utilaj",
                  label: "CNC 4020",
                },
              ],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByText("Se asociază automat: CNC 4020")).toBeInTheDocument();
    expect(screen.getAllByText("Așteaptă alocarea utilajului / zonei").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /01 Debitare foaie CNC/ })).toHaveTextContent(
      "Așteaptă alocarea utilajului / zonei",
    );
    expect(screen.queryByRole("button", { name: /Alocă/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Utilaj lipsește")).not.toBeInTheDocument();
    expect(screen.queryByText("Lipsește utilajul / zona necesară")).not.toBeInTheDocument();
    expect(screen.queryByText("Utilaj / zonă lipsă")).not.toBeInTheDocument();
  });

  it("reloads the plan after a successful assignment and keeps a failure from looking assigned", async () => {
    const user = userEvent.setup();
    let assigned = false;
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/provider") && init?.method === "POST") {
        assigned = true;
        return jsonResponse({ ok: true });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              assignmentLabel: assigned ? "CNC 4020" : "Nealocat",
              requiresProvider: true,
              canAssign: !assigned,
              canAssignProvider: !assigned,
              eligibleProviders: assigned
                ? []
                : [
                    {
                      id: "mch:cnc-a",
                      kind: "MACHINE",
                      kindLabel: "Utilaj",
                      label: "CNC 4020",
                    },
                  ],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    await user.click(await screen.findByRole("button", { name: "Alocă CNC 4020" }));
    expect(await screen.findAllByText("CNC 4020")).not.toHaveLength(0);
    expect(screen.queryByRole("button", { name: /Alocă/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Utilaj lipsește")).not.toBeInTheDocument();
  });

  it("shows the assigned provider label without a missing-provider blocker", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              assignmentLabel: "CNC Zebra",
              requiresProvider: true,
              canAssign: false,
              canAssignProvider: false,
              canClaimStart: true,
              eligibleProviders: [],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findAllByText("CNC Zebra")).not.toHaveLength(0);
    expect(screen.queryByText("Utilaj lipsește")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Alocă/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pornește operația" })).toBeInTheDocument();
  });

  it("shows an error and does not fake success when assignment fails", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/provider") && init?.method === "POST") {
        return jsonResponse({ error: "ineligible_provider" }, 422);
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              assignmentLabel: "Nealocat",
              requiresProvider: true,
              canAssign: true,
              canAssignProvider: true,
              eligibleProviders: [
                {
                  id: "mch:cnc-a",
                  kind: "MACHINE",
                  kindLabel: "Utilaj",
                  label: "CNC 4020",
                },
              ],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    await user.click(await screen.findByRole("button", { name: "Alocă CNC 4020" }));
    expect(await screen.findByText("Alocarea utilajului nu este permisă pentru această sarcină.")).toBeInTheDocument();
    expect(screen.getAllByText("Nealocat").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Alocă CNC 4020" })).toBeInTheDocument();
  });

  it("shows whole-plan summary, dependency labels, and truthful current-task copy", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          statusLabel: "În lucru",
          progress: {
            total: 4,
            completed: 1,
            inProgress: 1,
            planned: 2,
            waitingDependencies: 1,
            noProvider: 1,
            noExecutor: 2,
            varianceCount: 1,
          },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-done",
                processLabel: "Debitare foaie CNC",
                status: "COMPLETED",
                statusLabel: "Finalizat",
                canComplete: false,
                requiresCompletedQuantity: true,
                plannedValue: 12.5,
                completedQuantityLabel: "Realizat: 12,5 m",
                varianceLabel: "Diferență față de plan: 0 m",
              }),
              seqLabel: "01",
              assignmentLabel: "CNC Zebra",
              startedByLabel: "Andrei Goghi",
              assignedExecutor: { id: "per:andrei", label: "Andrei Goghi" },
            },
            {
              ...taskPayload({
                taskId: "task-live",
                processLabel: "Formare volume",
                status: "IN_PROGRESS",
                statusLabel: "În lucru",
                canComplete: true,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "02",
              canClaimStart: false,
              startedByLabel: "Andrei Goghi",
              assignedExecutor: { id: "per:andrei", label: "Andrei Goghi" },
            },
            {
              ...taskPayload({
                taskId: "task-wait",
                processLabel: "Cablare electrică",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "03",
              requiresProvider: false,
              waitingFor: ["Formare volume"],
              dependsOnLabels: ["Formare volume"],
            },
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Vopsire",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "04",
              assignmentLabel: "Nealocat",
              requiresProvider: true,
              eligibleProviders: [],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByLabelText("Starea planului")).toHaveTextContent("Finalizate 1 / 4");
    expect(screen.getByLabelText("Starea planului")).toHaveTextContent("În curs 1");
    expect(screen.getByLabelText("Starea planului")).toHaveTextContent("Așteaptă 1");
    expect(screen.getByLabelText("Starea planului")).toHaveTextContent("Fără utilaj / zonă 1");
    expect(screen.getByLabelText("Starea planului")).toHaveTextContent("Diferențe 1");
    expect(screen.getByLabelText("Starea planului")).not.toHaveTextContent("executor");
    expect(screen.getByText("Următoarea sarcină acționabilă")).toBeInTheDocument();
    expect(screen.queryByText("Prima sarcină eligibilă din acest plan.")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /03 Cablare electrică/ })).toBeInTheDocument();
    expect(screen.getAllByText("Așteaptă: Formare volume").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Lipsește utilajul / zona necesară").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Andrei Goghi").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Realizat: 12,5 m").length).toBeGreaterThan(0);
  });

  it("keeps a deep-linked blocked task selected without calling it eligible", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          progress: {
            total: 2,
            completed: 0,
            inProgress: 0,
            planned: 2,
            waitingDependencies: 1,
            noProvider: 0,
            varianceCount: 0,
          },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              canClaimStart: true,
            },
            {
              ...taskPayload({
                taskId: "task-wire",
                processLabel: "Cablare electrică",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              waitingFor: ["Debitare foaie CNC"],
              dependsOnLabels: ["Debitare foaie CNC"],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" taskId="task-wire" />);
    expect(await screen.findByText("Sarcina selectată din plan")).toBeInTheDocument();
    expect(document.querySelector(".operational-task--current")).toHaveAttribute(
      "data-task-id",
      "task-wire",
    );
    expect(screen.getAllByText("Așteaptă: Debitare foaie CNC").length).toBeGreaterThan(0);
    expect(screen.queryByText("Prima sarcină eligibilă din acest plan.")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Schimbă operația" })).toHaveValue("task-wire");
    expect(screen.getByRole("option", { name: /01 · Debitare foaie CNC/ })).toBeInTheDocument();
  });

  it("keeps the plan readable for an unidentified operator and disables start", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: null });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              canClaimStart: true,
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByText("Operator neidentificat")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "01 Debitare foaie CNC" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pornește operația" })).toBeDisabled();
    expect(screen.getAllByText("Identifică operatorul").length).toBeGreaterThan(0);
  });

  it("keeps completed-plan history visible", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          statusLabel: "Finalizat",
          progress: {
            total: 2,
            completed: 2,
            inProgress: 0,
            planned: 0,
            waitingDependencies: 0,
            noProvider: 0,
            varianceCount: 1,
          },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-cut",
                processLabel: "Debitare foaie CNC",
                status: "COMPLETED",
                statusLabel: "Finalizat",
                canComplete: false,
                requiresCompletedQuantity: true,
                plannedValue: 12.5,
                completedQuantityLabel: "Realizat: 11,8 m",
                varianceLabel: "Diferență față de plan: −0,7 m",
              }),
              assignmentLabel: "CNC Zebra",
              startedByLabel: "Andrei Goghi",
              assignedExecutor: { id: "per:andrei", label: "Andrei Goghi" },
            },
            {
              ...taskPayload({
                taskId: "task-wire",
                processLabel: "Cablare electrică",
                status: "COMPLETED",
                statusLabel: "Finalizat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "04",
              requiresProvider: false,
              assignmentLabel: "Nealocat",
              startedByLabel: "Andrei Goghi",
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByText("Producție finalizată")).toBeInTheDocument();
    expect(screen.getByText(/Livrarea și montajul nu sunt confirmate/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /01 Debitare foaie CNC/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /04 Cablare electrică/ })).toBeInTheDocument();
    expect(screen.getAllByText("CNC Zebra").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Andrei Goghi").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Realizat: 11,8 m").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Diferență față de plan: −0,7 m").length).toBeGreaterThan(0);
  });

  it("does not invent a machine blocker for a manual-only task", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-wire",
                processLabel: "Cablare electrică",
                status: "PLANNED",
                statusLabel: "Planificat",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              requiresProvider: false,
              assignmentLabel: "Nealocat",
              canClaimStart: true,
              eligibleProviders: [],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByRole("button", { name: "Pornește operația" })).toBeEnabled();
    expect(screen.queryByText("Utilaj lipsește")).not.toBeInTheDocument();
  });

  it("shows empty actual-consumption inputs for an owned in-progress task with two resources", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-led",
                processLabel: "Montaj LED",
                status: "IN_PROGRESS",
                statusLabel: "În lucru",
                canComplete: true,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "03",
              canRecordActualConsumption: true,
              resourceDemands: [
  {
    resourceId: "res:plexi",
    label: "Plexiglas opal 3 mm",
    quantity: 0.85,
    unit: "m²",
  },
  {
    resourceId: "res:screws",
    label: "Șuruburi inox",
    quantity: 12,
    unit: "buc",
  },
],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByRole("heading", { name: "Consum efectiv" })).toBeInTheDocument();
    const plexi = screen.getByLabelText("Plexiglas opal 3 mm — consum efectiv");
    const screws = screen.getByLabelText("Șuruburi inox — consum efectiv");
    expect(plexi).toHaveValue("");
    expect(screws).toHaveValue("");
    expect(screen.getByText("Planificat: 0,85 m²")).toBeInTheDocument();
    expect(screen.getByText("Planificat: 12 buc")).toBeInTheDocument();
    expect(screen.queryByText("res:plexi")).not.toBeInTheDocument();
    expect(screen.queryByText("res:screws")).not.toBeInTheDocument();
    expect(screen.queryByText(/EUR|tarif|cost/i)).not.toBeInTheDocument();
  });

  it("posts only the explicit actuals the operator typed", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        return jsonResponse({ ok: true });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-led",
                processLabel: "Montaj LED",
                status: "IN_PROGRESS",
                statusLabel: "În lucru",
                canComplete: true,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "03",
              canRecordActualConsumption: true,
              resourceDemands: [
  {
    resourceId: "res:plexi",
    label: "Plexiglas opal 3 mm",
    quantity: 0.85,
    unit: "m²",
  },
  {
    resourceId: "res:screws",
    label: "Șuruburi inox",
    quantity: 12,
    unit: "buc",
  },
],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    await user.type(await screen.findByLabelText("Plexiglas opal 3 mm — consum efectiv"), "0,80");
    await user.type(screen.getByLabelText("Șuruburi inox — consum efectiv"), "11");
    await user.click(screen.getByRole("button", { name: "Finalizează operația" }));
    await waitFor(() => {
      const completeCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url).includes("/complete") && init?.method === "POST",
      );
      expect(completeCall?.[1]?.body).toBe(
        JSON.stringify({
          actualConsumption: [
            { resourceId: "res:plexi", actualQuantity: 0.8 },
            { resourceId: "res:screws", actualQuantity: 11 },
          ],
        }),
      );
    });
    expect(String(fetchMock.mock.calls.find(([url]) => String(url).includes("/complete"))?.[1]?.body)).not.toContain("unit");
    expect(String(fetchMock.mock.calls.find(([url]) => String(url).includes("/complete"))?.[1]?.body)).not.toContain("0.85");
  });

  it("posts only the one actual line the operator entered", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        return jsonResponse({ ok: true });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-led",
                processLabel: "Montaj LED",
                status: "IN_PROGRESS",
                statusLabel: "În lucru",
                canComplete: true,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "03",
              canRecordActualConsumption: true,
              resourceDemands: [
  {
    resourceId: "res:plexi",
    label: "Plexiglas opal 3 mm",
    quantity: 0.85,
    unit: "m²",
  },
  {
    resourceId: "res:screws",
    label: "Șuruburi inox",
    quantity: 12,
    unit: "buc",
  },
],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    await user.type(await screen.findByLabelText("Plexiglas opal 3 mm — consum efectiv"), "0,80");
    await user.click(screen.getByRole("button", { name: "Finalizează operația" }));
    await waitFor(() => {
      const completeCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url).includes("/complete") && init?.method === "POST",
      );
      expect(completeCall?.[1]?.body).toBe(
        JSON.stringify({
          actualConsumption: [{ resourceId: "res:plexi", actualQuantity: 0.8 }],
        }),
      );
    });
    expect(String(fetchMock.mock.calls.find(([url]) => String(url).includes("/complete"))?.[1]?.body)).not.toContain("res:screws");
  });

  it("keeps a manual task executable without actual-consumption fields", async () => {
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        return jsonResponse({ ok: true });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-wire",
                processLabel: "Cablare electrică",
                status: "IN_PROGRESS",
                statusLabel: "În lucru",
                canComplete: true,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              canRecordActualConsumption: false,
              resourceDemands: [],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    expect(await screen.findByRole("button", { name: "Finalizează operația" })).toBeEnabled();
    expect(screen.queryByRole("heading", { name: "Consum efectiv" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/consum efectiv/i)).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Finalizează operația" }));
    await waitFor(() => {
      const completeCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url).includes("/complete") && init?.method === "POST",
      );
      expect(completeCall?.[1]?.body).toBe(JSON.stringify({}));
    });
  });

  it("does not let a non-completing operator edit actual consumption", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-led",
                processLabel: "Montaj LED",
                status: "IN_PROGRESS",
                statusLabel: "În lucru",
                canComplete: false,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "03",
              canRecordActualConsumption: false,
              resourceDemands: [
  {
    resourceId: "res:plexi",
    label: "Plexiglas opal 3 mm",
    quantity: 0.85,
    unit: "m²",
  },
  {
    resourceId: "res:screws",
    label: "Șuruburi inox",
    quantity: 12,
    unit: "buc",
  },
],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    await screen.findByRole("heading", { name: "03 Montaj LED" });
    expect(screen.queryByLabelText(/consum efectiv/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Finalizează operația" })).not.toBeInTheDocument();
  });

  it("reloads persisted actual history after a successful completion", async () => {
    const user = userEvent.setup();
    let completed = false;
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        completed = true;
        return jsonResponse({ ok: true });
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          statusLabel: completed ? "Executat" : "În lucru",
          progress: {
            total: 1,
            completed: completed ? 1 : 0,
            inProgress: completed ? 0 : 1,
            planned: 0,
            waitingDependencies: 0,
            noProvider: 0,
            varianceCount: 0,
          },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-led",
                processLabel: "Montaj LED",
                status: completed ? "COMPLETED" : "IN_PROGRESS",
                statusLabel: completed ? "Finalizat" : "În lucru",
                canComplete: !completed,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "03",
              canRecordActualConsumption: !completed,
              resourceDemands: [
  {
    resourceId: "res:plexi",
    label: "Plexiglas opal 3 mm",
    quantity: 0.85,
    unit: "m²",
  },
  {
    resourceId: "res:screws",
    label: "Șuruburi inox",
    quantity: 12,
    unit: "buc",
  },
],
              actualConsumption: completed
                ? [
                    {
                      resourceId: "res:plexi",
                      resourceLabel: "Plexiglas opal 3 mm",
                      actualQuantity: 0.8,
                      unit: "m²",
                      note: "Rest din foaie",
                    },
                  ]
                : [],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    await user.type(await screen.findByLabelText("Plexiglas opal 3 mm — consum efectiv"), "0,80");
    await user.click(screen.getByRole("button", { name: "Finalizează operația" }));
    expect(await screen.findByText("Consum înregistrat")).toBeInTheDocument();
    expect(screen.getByText("0,8 m²")).toBeInTheDocument();
    expect(screen.getByText("Rest din foaie")).toBeInTheDocument();
    expect(screen.queryByLabelText(/consum efectiv/i)).not.toBeInTheDocument();
    expect(screen.queryByText("res:plexi")).not.toBeInTheDocument();
  });

  it("keeps the task in progress when completion with actuals is rejected", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei Goghi" } });
      }
      if (url.includes("/complete") && init?.method === "POST") {
        return jsonResponse({ error: "invalid_quantity" }, 422);
      }
      return jsonResponse({
        executionPlan: {
          plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
          tasks: [
            {
              ...taskPayload({
                taskId: "task-led",
                processLabel: "Montaj LED",
                status: "IN_PROGRESS",
                statusLabel: "În lucru",
                canComplete: true,
                requiresCompletedQuantity: false,
                plannedValue: null,
                completedQuantityLabel: null,
                varianceLabel: null,
              }),
              seqLabel: "03",
              canRecordActualConsumption: true,
              resourceDemands: [
  {
    resourceId: "res:plexi",
    label: "Plexiglas opal 3 mm",
    quantity: 0.85,
    unit: "m²",
  },
  {
    resourceId: "res:screws",
    label: "Șuruburi inox",
    quantity: 12,
    unit: "buc",
  },
],
            },
          ],
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:1" />);
    await user.type(await screen.findByLabelText("Plexiglas opal 3 mm — consum efectiv"), "0,80");
    await user.click(screen.getByRole("button", { name: "Finalizează operația" }));
    expect(
      await screen.findByText("Cantitatea consumată trebuie să fie un număr valid, zero sau pozitiv."),
    ).toBeInTheDocument();
    expect(screen.queryByText("invalid_quantity")).not.toBeInTheDocument();
    expect(screen.queryByText("Finalizat")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Finalizează operația" })).toBeEnabled();
    expect(screen.getByLabelText("Plexiglas opal 3 mm — consum efectiv")).toHaveValue("0,80");
  });

  it("renders every assembly scope, including Logo and an unexpected extra scope", async () => {
    const tasks = [
      ["01", "Debitare semifabricat metalic", "Panou ACM"],
      ["05", "Debitare foaie CNC", "Litere"],
      ["15", "Probă uniformitate", "Logo"],
      ["25", "Montaj litere pe panou", "Ansamblare"],
      ["26", "Montaj logo pe panou", "Ansamblare"],
      ["30", "Vopsire suplimentară", "Finisaj"],
    ] as const;
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return jsonResponse({ operator: null });
        }
        return jsonResponse({
          executionPlan: {
            plan: {
              planId: "exp:v2",
              productLabel: "Panou ACM + litere + logo volumetric",
              inscription: "NORD",
              sourceSnapshotId: "aps:v2",
            },
            statusLabel: "Planificat",
            progress: {
              total: tasks.length,
              completed: 0,
              inProgress: 0,
              planned: tasks.length,
              waitingDependencies: 0,
              noProvider: 0,
              varianceCount: 0,
            },
            tasks: tasks.map(([seqLabel, processLabel, scopeLabel], index) => ({
              taskId: `task-${index}`,
              processLabel,
              scopeLabel,
              seqLabel,
              status: "PLANNED",
              statusLabel: "Planificat",
              assignmentLabel: "Nealocat",
              requiresProvider: false,
              canAssign: false,
              canAssignProvider: false,
              canClaimStart: false,
              canComplete: false,
              requiresCompletedQuantity: false,
              measurableQuantity: null,
              completedQuantityLabel: null,
              varianceLabel: null,
              waitingFor: [],
              eligibleProviders: [],
            })),
          },
        });
      }),
    );

    render(<OperationWorkspace planId="exp:v2" />);
    expect(
      (await screen.findAllByRole("heading", { name: "Panou ACM" })).length,
    ).toBeGreaterThan(0);
    const groups = [...document.querySelectorAll("[data-execution-scope]")].map(
      (node) => node.getAttribute("data-execution-scope"),
    );
    expect(groups).toEqual(["Panou ACM", "Litere", "Logo", "Ansamblare", "Finisaj"]);
    const logo = document.querySelector('[data-execution-scope="Logo"]');
    expect(logo).not.toBeNull();
    expect(within(logo as HTMLElement).getByText(/Probă uniformitate/)).toBeInTheDocument();
    expect(within(document.querySelector('[data-execution-scope="Ansamblare"]') as HTMLElement).getByText(/Montaj litere pe panou/)).toBeInTheDocument();
    expect(within(document.querySelector('[data-execution-scope="Ansamblare"]') as HTMLElement).getByText(/Montaj logo pe panou/)).toBeInTheDocument();
    expect(document.querySelectorAll(".operational-task--compact")).toHaveLength(tasks.length);
  });

  it("keeps a non-assembly plan in one list when scopes differ", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return jsonResponse({ operator: null });
        }
        return jsonResponse({
          executionPlan: {
            plan: {
              planId: "exp:logo",
              productLabel: "Logo volumetric luminos",
              inscription: "NORD LOGO",
              sourceSnapshotId: "aps:logo",
            },
            statusLabel: "Planificat",
            progress: {
              total: 2,
              completed: 0,
              inProgress: 0,
              planned: 2,
              waitingDependencies: 0,
              noProvider: 0,
              varianceCount: 0,
            },
            tasks: [
              {
                taskId: "task-face",
                processLabel: "Debitare față",
                scopeLabel: "Față",
                seqLabel: "01",
                status: "PLANNED",
                statusLabel: "Planificat",
                assignmentLabel: "Nealocat",
                requiresProvider: false,
                canAssign: false,
                canAssignProvider: false,
                canClaimStart: false,
                canComplete: false,
                requiresCompletedQuantity: false,
                measurableQuantity: null,
                completedQuantityLabel: null,
                varianceLabel: null,
                waitingFor: [],
                eligibleProviders: [],
              },
              {
                taskId: "task-volume",
                processLabel: "Formare profil aluminiu",
                scopeLabel: "Volum",
                seqLabel: "02",
                status: "PLANNED",
                statusLabel: "Planificat",
                assignmentLabel: "Nealocat",
                requiresProvider: false,
                canAssign: false,
                canAssignProvider: false,
                canClaimStart: false,
                canComplete: false,
                requiresCompletedQuantity: false,
                measurableQuantity: null,
                completedQuantityLabel: null,
                varianceLabel: null,
                waitingFor: [],
                eligibleProviders: [],
              },
            ],
          },
        });
      }),
    );

    render(<OperationWorkspace planId="exp:1" />);
    expect((await screen.findAllByText(/Debitare față/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Formare profil aluminiu/).length).toBeGreaterThan(0);
    expect(document.querySelectorAll("[data-execution-scope]")).toHaveLength(0);
    expect(document.querySelectorAll(".operational-task--compact")).toHaveLength(2);
  });

  it("shows frozen OTHER notes on the site task without reading the request", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      expect(url).not.toContain("/requests/");
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: null });
      }
      return jsonResponse({
        executionPlan: {
          plan: {
            planId: "exp:site",
            productLabel: "Litere",
            inscription: "ALTUL",
            sourceSnapshotId: "aps:site",
          },
          statusLabel: "Planificat",
          progress: {
            total: 1,
            completed: 0,
            inProgress: 0,
            planned: 1,
            waitingDependencies: 0,
            noProvider: 0,
            varianceCount: 0,
          },
          tasks: [
            {
              taskId: "task-site",
              processLabel: "Montaj la locație",
              scopeLabel: "Montaj la locație",
              seqLabel: "20",
              status: "PLANNED",
              statusLabel: "Planificat",
              assignmentLabel: "Nealocat",
              requiresProvider: false,
              canAssign: false,
              canAssignProvider: false,
              canClaimStart: false,
              canComplete: false,
              requiresCompletedQuantity: false,
              measurableQuantity: null,
              completedQuantityLabel: null,
              varianceLabel: null,
              waitingFor: [],
              eligibleProviders: [],
            },
          ],
        },
        siteInstallation: {
          providerModeLabel: "Intern",
          siteName: null,
          street: "Strada Sintetică 1",
          city: "Oraș Sintetic",
          surfaceTypeLabel: "Altul",
          surfaceOtherNote: "Suprafață sintetică specială",
          fixingMethodLabel: "Altul",
          fixingOtherNote: "Fixare sintetică specială",
          installationElevationMm: null,
          siteElectricalLabel: "Exclus — responsabilitatea clientului",
          accessNotes: null,
          contactName: null,
          contactPhone: null,
          crewSize: 2,
          plannedDurationHours: 3,
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OperationWorkspace planId="exp:site" taskId="task-site" />);
    expect(await screen.findByText("Suprafață sintetică specială")).toBeInTheDocument();
    expect(screen.getByText("Fixare sintetică specială")).toBeInTheDocument();
    expect(screen.getByText("Tip suprafață — detalii")).toBeInTheDocument();
    expect(screen.getByText("Metodă de fixare — detalii")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("/requests/"))).toBe(false);
  });

  it("shows external production facts read-only; supervisory actions are not offered in the operator workspace", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return jsonResponse({ operator: null });
        }
        return jsonResponse({
          executionPlan: {
            plan: {
              planId: "exp:ext",
              productLabel: "Litere",
              inscription: "EXTERN",
              sourceSnapshotId: "aps:ext",
            },
            statusLabel: "La furnizor extern",
            progress: {
              total: 1,
              completed: 0,
              inProgress: 0,
              outside: 1,
              planned: 0,
              waitingDependencies: 0,
              noProvider: 0,
              varianceCount: 0,
            },
            externalProviderChoices: [{ providerId: "xprov:1", name: "Atelier Extern" }],
            tasks: [
              {
                taskId: "task-ext",
                processLabel: "Vopsire",
                scopeLabel: "Față",
                seqLabel: "02",
                status: "OUTSIDE",
                statusLabel: "La furnizor extern",
                assignmentLabel: "Atelier Extern",
                executionMode: "EXTERNAL",
                externalProviderLabel: "Atelier Extern",
                handedOffAt: "2026-09-26T11:00:00.000Z",
                requiresProvider: true,
                canAssign: false,
                canAssignProvider: false,
                canClaimStart: false,
                canComplete: false,
                canStartMachineRun: false,
                canExternalize: false,
                canAssignExternalProvider: false,
                canHandOffExternal: false,
                canRecordExternalReturn: true,
                waitingFor: [],
                eligibleProviders: [],
              },
            ],
          },
        });
      }),
    );

    render(<OperationWorkspace planId="exp:ext" taskId="task-ext" />);
    expect((await screen.findAllByText("Poate fi înregistrată revenirea")).length).toBeGreaterThan(0);
    expect(screen.getByText("Următoarea sarcină acționabilă")).toBeInTheDocument();
    expect(screen.getByText("La furnizor extern 1")).toBeInTheDocument();
    expect(screen.queryByText("În lucru")).not.toBeInTheDocument();
    expect(screen.queryByText("În curs 1")).not.toBeInTheDocument();
    expect(screen.getAllByText("Atelier Extern").length).toBeGreaterThan(0);
    // F-03 · the return is recorded from the job sheet (Operații), by the account that holds the right.
    expect(screen.queryByRole("button", { name: "Înregistrează revenirea" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Predă către furnizor" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pornește operația" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Finalizează operația" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pornește utilajul" })).not.toBeInTheDocument();
  });
});

describe("OperationWorkspace missing-provider guidance", () => {
  function missingProviderPlan(overrides: Record<string, unknown> = {}) {
    return {
      executionPlan: {
        plan: {
          planId: "exp:1",
          productLabel: "Litere",
          inscription: "WORKOS GOLDEN",
          sourceSnapshotId: "aps:1",
        },
        statusLabel: "În lucru",
        progress: { completed: 0, total: 1 },
        tasks: [
          {
            ...taskPayload({
              taskId: "task-cut",
              processLabel: "Debitare foaie CNC",
              status: "PLANNED",
              statusLabel: "Planificat",
              canComplete: false,
              requiresCompletedQuantity: false,
              plannedValue: null,
              completedQuantityLabel: null,
              varianceLabel: null,
            }),
            assignmentLabel: "Nealocat",
            requiresProvider: true,
            requiredCapabilityId: "CNC_ROUTING",
            requiredCapabilityLabel: "Debitare CNC",
            eligibleProviders: [],
            ...overrides,
          },
        ],
      },
    };
  }

  function registry(coverage: string, canEdit: boolean) {
    return {
      canEdit,
      workcenters: [],
      machines: [],
      capabilities: [
        {
          id: "CNC_ROUTING",
          label: "Debitare CNC",
          coverage,
          coverageLabel: coverage,
          providers: coverage === "NO_PROVIDER" ? [] : [{ id: "mch:new", label: "Router nou" }],
        },
      ],
    };
  }

  function stubFetch(
    workcenters: () => Promise<unknown>,
    plan: Record<string, unknown> = missingProviderPlan(),
  ) {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/operator-session")) {
        return jsonResponse({ operator: { personId: "per:andrei", displayName: "Andrei" } });
      }
      if (url.endsWith("/api/workcenters")) {
        return workcenters();
      }
      return jsonResponse(plan);
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  function onlyReads(fetchMock: ReturnType<typeof vi.fn>): boolean {
    return fetchMock.mock.calls.every(
      ([, init]) => String((init as RequestInit | undefined)?.method ?? "GET") === "GET",
    );
  }

  it("tells the owner that a planned resource needs activation, without activating it", async () => {
    const fetchMock = stubFetch(() => jsonResponse(registry("PROVIDER_PLANNED", true)));

    render(<OperationWorkspace planId="exp:1" />);

    expect(await screen.findByText("Utilaj / zonă neactivată")).toBeInTheDocument();
    expect(screen.getByText(/capabilitatea „Debitare CNC”, dar este încă Planificat/)).toBeInTheDocument();
    expect(screen.getByText(/Activează zona sau utilajul în Administrare/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Deschide zone și utilaje" })).toHaveAttribute(
      "href",
      "/admin/workcenters",
    );
    expect(screen.queryByRole("button", { name: /Activează|Alocă/ })).not.toBeInTheDocument();
    expect(onlyReads(fetchMock)).toBe(true);
  });

  it("tells a member that the organization owner performs the activation", async () => {
    stubFetch(() => jsonResponse(registry("PROVIDER_PLANNED", false)));

    render(<OperationWorkspace planId="exp:1" />);

    expect(await screen.findByText("Utilaj / zonă neactivată")).toBeInTheDocument();
    expect(screen.getByText(/Activarea o face proprietarul organizației/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Vezi zone și utilaje" })).toBeInTheDocument();
  });

  it("does not call a missing capability an inactive resource", async () => {
    const fetchMock = stubFetch(() => jsonResponse(registry("NO_PROVIDER", true)));

    render(<OperationWorkspace planId="exp:1" />);

    expect(
      await screen.findByText(
        "Nu există momentan o zonă sau un utilaj disponibil pentru această capabilitate.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Utilaj / zonă lipsă").length).toBeGreaterThan(0);
    expect(screen.queryByText("Utilaj / zonă neactivată")).not.toBeInTheDocument();
    expect(
      screen.getByText(
        /Verifică resursele existente și starea lor.*configurează sau activează o resursă eligibilă/,
      ),
    ).toBeInTheDocument();
    expect(onlyReads(fetchMock)).toBe(true);
  });

  it("keeps conditional guidance when the resource registry is unavailable", async () => {
    stubFetch(() => jsonResponse({ error: "internal" }, 500));

    render(<OperationWorkspace planId="exp:1" />);

    expect(
      await screen.findByText(/Verifică în Administrare › Zone și utilaje capabilitatea, starea zonei și starea utilajului/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Atribuirea și activarea le face proprietarul organizației/)).toBeInTheDocument();
    expect(screen.queryByText("Utilaj / zonă neactivată")).not.toBeInTheDocument();
  });

  it("does not read the resource registry when the task already has eligible providers", async () => {
    const fetchMock = stubFetch(
      () => jsonResponse(registry("COVERED", true)),
      missingProviderPlan({
        eligibleProviders: [{ id: "mch:new", kind: "MACHINE", kindLabel: "Utilaj", label: "Router nou" }],
      }),
    );

    render(<OperationWorkspace planId="exp:1" />);

    expect(await screen.findByText(/Se asociază automat: Router nou/)).toBeInTheDocument();
    expect(screen.queryByText("Utilaj / zonă lipsă")).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).endsWith("/api/workcenters")),
    ).toBe(false);
  });

  it("keeps completed quantity in the close step and shows a dependency without that field", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.includes("/operator-session")) {
          return jsonResponse({
            operator: { personId: "per:andrei", displayName: "Andrei Goghi" },
          });
        }
        return jsonResponse({
          executionPlan: {
            plan: { planId: "exp:1", productLabel: "Litere", inscription: "WORKOS" },
            statusLabel: "În lucru",
            progress: {
              total: 2,
              completed: 0,
              inProgress: 1,
              planned: 1,
              waitingDependencies: 1,
              noProvider: 0,
              varianceCount: 0,
            },
            tasks: [
              {
                ...taskPayload({
                  taskId: "task-cut",
                  processLabel: "Debitare foaie CNC",
                  status: "IN_PROGRESS",
                  statusLabel: "În lucru",
                  canComplete: true,
                  requiresCompletedQuantity: true,
                  plannedValue: 12.5,
                  completedQuantityLabel: null,
                  varianceLabel: null,
                }),
                completionBlockedByActiveMachineRun: true,
                canStopMachineRun: true,
                activeMachineRunLabel: "Router 1",
                activeMachineRunStartedLabel: "08:10",
                machineRuns: [{ machineRunId: "run-1", active: true }],
              },
              {
                ...taskPayload({
                  taskId: "task-wait",
                  processLabel: "Montare module LED",
                  status: "PLANNED",
                  statusLabel: "Planificat",
                  canComplete: false,
                  requiresCompletedQuantity: true,
                  plannedValue: 125,
                  completedQuantityLabel: null,
                  varianceLabel: null,
                }),
                waitingFor: ["Debitare foaie CNC"],
              },
            ],
          },
        });
      }),
    );

    render(<OperationWorkspace planId="exp:1" taskId="task-wait" />);
    expect(await screen.findByRole("heading", { name: "Următorul pas" })).toBeInTheDocument();
    expect(screen.getAllByText("Așteaptă: Debitare foaie CNC").length).toBeGreaterThan(0);
    expect(screen.queryByLabelText("Cantitate realizată")).toBeNull();
    expect(screen.queryByRole("button", { name: "Pornește operația" })).not.toBeInTheDocument();

    render(<OperationWorkspace planId="exp:1" taskId="task-cut" />);
    expect(await screen.findByLabelText("Cantitate realizată")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Finalizează operația" })).toBeDisabled();
    expect(screen.getByText("Oprește rularea utilajului înainte de a închide sarcina.")).toBeInTheDocument();
  });
});
