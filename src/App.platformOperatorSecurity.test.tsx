import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

const health = {
  status: "ok",
  service: "workos-final-api",
  apiContractId: "workos-ui-contract-v1",
};

const operatorSession = {
  mode: "cloud",
  platformOperator: true,
  user: { userId: "usr:platform", email: "platform.operator@example.test" },
  organization: null,
  memberships: [],
};

const companySession = {
  mode: "cloud",
  platformOperator: false,
  user: { userId: "usr:owner", email: "company.owner@example.test" },
  organization: {
    organizationId: "org:a",
    displayName: "Atelier Alpha",
    slug: "alpha",
    role: "owner",
  },
  memberships: [
    {
      organizationId: "org:a",
      displayName: "Atelier Alpha",
      slug: "alpha",
      role: "owner",
      status: "ACTIVE",
    },
  ],
};

const security = {
  email: "platform.operator@example.test",
  emailVerified: false,
  passwordChangedAt: null,
  emailDeliveryAvailable: false,
  sessions: [],
  memberships: [],
  recentEvents: [],
  secondFactor: { capability: "optional", confirmed: false },
};

function installFetch(session: unknown) {
  vi.stubGlobal("fetch", vi.fn((input: RequestInfo) => {
    const url = String(input);
    if (url.endsWith("/api/health")) return json(health);
    if (url.endsWith("/api/cloud/session")) return json(session);
    if (url.endsWith("/api/account/security")) {
      return json(url.includes("company") ? { ...security, email: "company.owner@example.test" } : security);
    }
    if (url.includes("/api/platform/organizations")) return json({ organizations: [], events: [] });
    return json({});
  }));
}

function json(body: unknown) {
  return Promise.resolve({
    ok: true,
    status: 200,
    json: async () => body,
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
});

describe("platform operator account security navigation", () => {
  it("opens own security from the account menu, keeps it on refresh, and returns to platform administration", async () => {
    installFetch(operatorSession);
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    expect(await screen.findByRole("heading", { name: "Organizații" })).toBeInTheDocument();
    expect(screen.getAllByText("Administrare platformă").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Cont" }));
    await user.click(screen.getByRole("menuitem", { name: "Contul meu · Securitate" }));

    expect(await screen.findByRole("heading", { name: "Securitate" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Activează al doilea factor" })).toBeInTheDocument();
    expect(screen.getAllByText("Administrare platformă").length).toBeGreaterThan(0);
    expect(screen.queryByRole("heading", { name: "Organizații" })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe("/cont/securitate");

    unmount();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Securitate" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/cont/securitate");

    await user.click(screen.getByRole("link", { name: "WorkOS" }));
    expect(await screen.findByRole("heading", { name: "Organizații" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });

  it("still opens account security for an organization user", async () => {
    window.history.replaceState({}, "", "/cont/securitate");
    installFetch(companySession);
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Securitate" })).toBeInTheDocument();
    expect(screen.queryByText("Administrare platformă")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Organizații provisionate" })).not.toBeInTheDocument();
  });
});
