import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { invalidateResources } from "../data/resourceCache";
import { PlatformAdminPage } from "./PlatformAdminPage";

afterEach(() => {
  invalidateResources("platform-organizations");
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown) {
  return Promise.resolve({
    ok: true,
    status: 200,
    json: async () => body,
  });
}

describe("PlatformAdminPage resume", () => {
  it("prefills an incomplete organization and does not show the failure code", async () => {
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("/api/platform/events")) {
        return jsonResponse({ events: [] });
      }
      return jsonResponse({
        organizations: [
          {
            organizationId: "org:active",
            displayName: "Atelier Alpha",
            status: "ACTIVE",
            provisionOwnerEmail: "owner.alpha@r04.test",
            provisionFailureCode: null,
          },
          {
            organizationId: "org:held",
            displayName: "Atelier Delta",
            status: "FAILED_RETRYABLE",
            provisionOwnerEmail: "owner.delta@r04.test",
            provisionFailureCode: "plane_missing",
          },
        ],
      });
    }));

    render(<PlatformAdminPage />);

    expect(await screen.findByRole("button", { name: "Reia" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Reia" })).toHaveLength(1);
    expect(document.body.textContent).not.toContain("plane_missing");

    await userEvent.click(screen.getByRole("button", { name: "Reia" }));

    expect(screen.getByRole("heading", { name: "Reluare" })).toBeTruthy();
    expect((screen.getByLabelText("Denumire") as HTMLInputElement).value).toBe("Atelier Delta");
    expect((screen.getByLabelText("Emailul primului proprietar") as HTMLInputElement).value).toBe("owner.delta@r04.test");
    expect(screen.getByRole("button", { name: "Reia configurarea" })).toBeTruthy();
    expect((screen.getByRole("button", { name: "Reia configurarea" }) as HTMLButtonElement).disabled).toBe(true);

    await userEvent.click(screen.getByRole("button", { name: "Anulează reluarea" }));
    expect(screen.getByRole("heading", { name: "Organizație nouă" })).toBeTruthy();
  });
});
