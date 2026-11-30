import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetResourceCache } from "../data/resourceCache";
import { writeConfiguratorSession } from "../session/configuratorSession";
import {
  ConfiguratorPage,
  EDIT_PREVIEW_DEBOUNCE_MS,
  INITIAL_PREVIEW_DEBOUNCE_MS,
  withAssemblyLettersMountingDrafts,
  type ConfiguratorPageProps,
} from "./ConfiguratorPage";

const LETTERS_PRODUCT = "PRD-LETTERS-FRONTLIT-PLEXI-AL06";
const ACM_PRODUCT = "PRD-ACM-CASSETTE-NONE";
const LOGO_PRODUCT = "PRD-LOGO-FRONTLIT-PLEXI-AL06";
const LETTERS_ONLY_FIELD = "face.confirmedAreaMm2";
const ACM_ONLY_FIELD = "face.widthMm";

const previewBody = {
  product: {
    productCode: "PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    label: "Litere volumetrice luminoase — față plexiglas, volum aluminiu 0,6 mm",
  },
  values: {},
  formSchema: {
    id: "form",
    sections: [
      {
        id: "product",
        title: "Produs",
        fields: [
          {
            id: "root.inscription",
            label: "Textul literelor",
            type: "text",
            required: true,
          },
        ],
      },
    ],
  },
  selectedComponents: [{ id: "FACE", label: "Față" }],
  readiness: "ready",
  missing: [],
  reviewId: "crv1:letters-ready",
};

const acmPreviewBody = {
  product: {
    productCode: ACM_PRODUCT,
    label: "Casete luminoase ACM",
  },
  values: {},
  formSchema: {
    id: "form",
    sections: [
      {
        id: "product",
        title: "Produs",
        fields: [
          {
            id: ACM_ONLY_FIELD,
            label: "Lățime casetă",
            type: "number",
            required: true,
          },
        ],
      },
    ],
  },
  selectedComponents: [{ id: "CASSETTE", label: "Casetă" }],
  readiness: "ready",
  missing: [],
  reviewId: "crv1:acm-ready",
};

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

function confirmBody(options: {
  rate: number;
  cost: number;
  completeness?: string;
  calculationStatus?: string;
  verificationStatus?: string;
  calculatedPriceAvailable?: boolean;
  costCompletenessIssues?: Array<Record<string, unknown>>;
}) {
  const completeness = options.completeness ?? "COMPLETE";
  const calculationStatus =
    options.calculationStatus ??
    (completeness === "COMPLETE" ? "CALCULABLE" : "UNAVAILABLE");
  const verificationStatus = options.verificationStatus ?? "CONFIRMED";
  return {
    eic: {
      completeness,
      calculationStatus,
      verificationStatus,
      completenessReasons: [],
      currency: "EUR",
      total: options.cost,
      lines: [
        {
          resourceId: "aluminium_return_profile",
          label: "Profil aluminiu 0,6 mm",
          quantity: 12.5,
          unit: "m",
          rate: options.rate,
          currency: "EUR",
          cost: options.cost,
        },
      ],
    },
    commercialPrice: {
      netPrice: 100,
      grossPrice: 121,
      vatPercent: 21,
      vatAmount: 21,
      currency: "EUR",
      completeness: "COMPLETE",
      unavailableReasons: [],
      internalCost: options.cost,
      internalCostCurrency: "EUR",
      internalCostCompleteness: completeness,
      calculationStatus,
      verificationStatus,
    },
    costCompletenessIssues: options.costCompletenessIssues ?? [],
    organizationDefaults: {
      markupPercent: 35,
      discountPercent: 0,
      adjustmentAmount: 0,
    },
    quoteCommercialTerms: {
      markupPercent: 35,
      discountPercent: 0,
      adjustmentAmount: 0,
    },
    quoteTermsFromDefaults: true,
    pricingMethod: "PRODUCT_COST_PLUS",
    calculatedPriceAvailable: options.calculatedPriceAvailable ?? completeness === "COMPLETE",
    manualProductPriceAuthorized: true,
    commercialExperience: { quoteBlocker: null },
  };
}

function manualConfirmBody(options: Parameters<typeof confirmBody>[0], init?: RequestInit) {
  const request = JSON.parse(String(init?.body ?? "{}")) as { manualProductNetPrice?: number };
  const base = confirmBody(options);
  const net = request.manualProductNetPrice;
  const ready = typeof net === "number" && Number.isFinite(net) && net > 0;
  return {
    ...base,
    pricingMethod: "MANUAL_FIXED_PRODUCT",
    calculatedPriceAvailable: false,
    commercialPrice: {
      ...base.commercialPrice,
      netPrice: ready ? net : null,
      vatAmount: ready ? Number((net * 0.21).toFixed(2)) : null,
      grossPrice: ready ? Number((net * 1.21).toFixed(2)) : null,
      completeness: ready ? "COMPLETE" : "PARTIAL",
      unavailableReasons: ready ? [] : ["Prețul net manual nu este confirmat."],
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

function installFetch(options: {
  rate: number;
  cost: number;
  sellerConfigured?: boolean;
  completeness?: string;
  calculationStatus?: string;
  verificationStatus?: string;
  calculatedPriceAvailable?: boolean;
  costCompletenessIssues?: Array<Record<string, unknown>>;
}) {
  const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
    void init;
    const url = String(input);
    if (url.includes("/members/SIGNAGE_LETTERS")) {
      return jsonResponse({ customerId: "cus-1", requestId: "req-1", productCode: LETTERS_PRODUCT, values: null });
    }
    if (url.endsWith("/preview")) {
      return jsonResponse(url.includes(ACM_PRODUCT) ? acmPreviewBody : previewBody);
    }
    if (url.endsWith("/confirm")) {
      return jsonResponse(manualConfirmBody(options, init));
    }
    if (url.endsWith("/members") && init?.method === "POST") {
      const request = JSON.parse(String(init.body)) as { role: string; manualProductNetPrice?: number };
      const result = manualConfirmBody(options, init);
      return jsonResponse({ assembly: { assemblyId: "asm:1" }, role: request.role, confirmed: {
        confirmedAt: "2026-10-20T12:00:00Z", inscription: "PR92",
        customerPrice: request.manualProductNetPrice ? result.commercialPrice : null,
      } });
    }
    if (url.endsWith("/seller")) {
      return jsonResponse({
        configured: options.sellerConfigured !== false,
        seller:
          options.sellerConfigured === false ? null : { legalName: "Isolated" },
      });
    }
    if (url.endsWith("/customers") || url.endsWith("/requests")) {
      return jsonResponse({ error: "not-used-by-product" }, 500);
    }
    if (url.endsWith("/quote-snapshots")) {
      return jsonResponse({
        created: true,
        quoteSnapshot: {
          quoteSnapshotId: "q-live",
          productCode: "PRD-LETTERS-FRONTLIT-PLEXI-AL06",
          productLabel: "Litere",
          inscription: "text",
          sourceReviewId: "crv1:letters-ready",
          eic: {
            completeness: "COMPLETE",
            currency: "EUR",
            total: options.cost,
            lines: [
              {
                resourceId: "aluminium_return_profile",
                label: "Profil aluminiu 0,6 mm",
                quantity: 12.5,
                unit: "m",
                rate: options.rate,
                currency: "EUR",
                cost: options.cost,
              },
            ],
          },
        },
      });
    }
    return jsonResponse({});
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function previewPayload(
  fetchMock: ReturnType<typeof vi.fn>,
  productCode: string,
): { values: Record<string, unknown> } {
  const call = fetchMock.mock.calls.find((entry) =>
    String(entry[0]).includes(`/products/${productCode}/preview`),
  );
  expect(call).toBeDefined();
  return JSON.parse(String(call?.[1]?.body)) as { values: Record<string, unknown> };
}

function contextProps(overrides: Partial<ConfiguratorPageProps> = {}): ConfiguratorPageProps {
  return {
    customerId: "cus-1",
    requestId: "req-1",
    productCode: LETTERS_PRODUCT,
    ...overrides,
  };
}

function renderConfigurator(overrides: Partial<ConfiguratorPageProps> = {}) {
  return render(<ConfiguratorPage {...contextProps(overrides)} />);
}

function seedOwnedDrafts(
  drafts: Record<string, string>,
  overrides: Partial<ConfiguratorPageProps> = {},
): ConfiguratorPageProps {
  const context = contextProps(overrides);
  writeConfiguratorSession({
    drafts,
    draftContext: context,
    customerId: context.customerId,
    requestId: context.requestId,
    productCode: context.productCode,
    lastQuote: null,
  });
  return context;
}

async function confirmReady() {
  const user = userEvent.setup();
  await screen.findByLabelText("Textul literelor");
  await user.click(screen.getByRole("tab", { name: /Verificare/ }));
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeEnabled();
  });
  await user.click(screen.getByRole("button", { name: "Confirmă configurația" }));
  await waitFor(() => expect(screen.getByRole("tab", { name: /Preț și ofertă/ })).toHaveAttribute("aria-selected", "true"));
  const net = await screen.findByLabelText("Preț net al produsului, fără TVA");
  await user.type(net, "100");
  await user.click(screen.getByRole("button", { name: "Confirmă prețul" }));
  await waitFor(() => expect(screen.getByTestId("customer-price")).toHaveTextContent("Preț net client"));
  await user.click(screen.getByText(/Detalii de calcul și verificare/));
  await screen.findByTestId("profile-cost");
  return user;
}

describe("ConfiguratorPage", () => {
  it("hides old component calculations immediately after editing until the current preview arrives", async () => {
    let complete: ((value: unknown) => void) | undefined;
    let reads = 0;
    const payload = { ...previewBody, selectedComponents: [{ id: "LIGHTING", label: "Electrică / iluminare" }], componentDetails: [{
      componentId: "LIGHTING", label: "Electrică / iluminare", typeId: "LIGHTING_FRONT_LED", calculationLabel: "Calculat",
      facts: [{ id: "modules", label: "Module LED", value: "125 buc", kind: "CALCULATED", sourceLabel: "Calcul tehnic" }],
      inputFields: [], unavailable: [], hasTechnicalSettings: false, hasFormulas: false,
    }] };
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo) => {
      if (String(input).endsWith("/preview")) {
        reads += 1;
        if (reads > 1) return new Promise((resolve) => { complete = resolve; });
        return jsonResponse(payload);
      }
      return jsonResponse({ configured: true });
    }));
    renderConfigurator();
    await screen.findByLabelText("Textul literelor");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Electrică / iluminare" }));
    const inspector = within(screen.getByRole("region", { name: "Inspector: Electrică / iluminare" }));
    expect(inspector.getByText("125 buc")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Produs" }));
    await user.type(screen.getByLabelText("Textul literelor"), "NORD");
    await user.click(screen.getByRole("button", { name: "Electrică / iluminare" }));
    expect(screen.queryByText("125 buc")).not.toBeInTheDocument();
    expect(inspector.getByRole("status")).toHaveTextContent("se actualizează");
    await waitFor(() => expect(complete).toBeDefined());
    complete!({ ok: true, json: async () => ({ ...payload, componentDetails: [{ ...payload.componentDetails[0], facts: [{ ...payload.componentDetails[0].facts[0], value: "157 buc" }] }] }) });
    expect(await inspector.findByText("157 buc")).toBeVisible();
  });
  it("separates construction, read-only review and pricing without implicit confirmation", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    seedOwnedDrafts({ "root.inscription": "NORD" });
    renderConfigurator();
    await screen.findByLabelText("Textul literelor");
    expect(screen.queryByRole("button", { name: "Confirmă configurația" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Cost intern" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Verifică configurația" }));
    expect(screen.getByRole("region", { name: "Rezumat tehnic" })).toHaveTextContent("NORD");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Modifică Textul literelor" }));
    await waitFor(() => expect(screen.getByLabelText("Textul literelor")).toHaveFocus());
    expect(screen.getByLabelText("Textul literelor")).toHaveValue("NORD");
    await userEvent.click(screen.getByRole("tab", { name: "Preț și ofertă" }));
    expect(screen.getByRole("button", { name: "Verifică și confirmă configurația" })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/confirm"))).toBe(false);
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/quote-snapshots"))).toBe(false);
  });

  it("keeps cost details closed after explicit technical confirmation", async () => {
    installFetch({ rate: 3, cost: 37.5 });
    renderConfigurator();
    await screen.findByLabelText("Textul literelor");
    await userEvent.click(screen.getByRole("button", { name: "Verifică configurația" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmă configurația" }));
    await waitFor(() => expect(screen.getByRole("tab", { name: "Preț și ofertă" })).toHaveAttribute("aria-selected", "true"));
    expect(screen.getByText(/Detalii de calcul și verificare/).closest("details")).not.toHaveAttribute("open");
    expect(screen.getByRole("heading", { name: "Cost intern" })).toBeVisible();
    await userEvent.click(screen.getByRole("tab", { name: "Configurație" }));
    expect(screen.queryByRole("heading", { name: "Cost intern" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Textul literelor")).toBeVisible();
  });

  it("does not pull the operator into pricing after leaving a pending confirmation", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    let release: (body: Awaited<ReturnType<typeof jsonResponse>>) => void = () => {};
    const response = new Promise<Awaited<ReturnType<typeof jsonResponse>>>((resolve) => { release = resolve; });
    fetchMock.mockImplementation((input, init) => String(input).endsWith("/confirm") ? response : original(input, init));
    renderConfigurator();
    await screen.findByLabelText("Textul literelor");
    await userEvent.click(screen.getByRole("button", { name: "Verifică configurația" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmă configurația" }));
    await userEvent.click(screen.getByRole("tab", { name: "Configurație" }));
    release(await jsonResponse(confirmBody({ rate: 3, cost: 37.5 })));
    await screen.findByTestId("profile-cost");
    expect(screen.getByRole("tab", { name: "Configurație" })).toHaveAttribute("aria-selected", "true");
  });

  it("blocks confirmation immediately after an edit until the server rechecks it", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((input, init) => {
      if (String(input).endsWith("/preview") && String(init?.body).includes("NORD")) {
        return new Promise(() => {});
      }
      return original(input, init);
    });
    renderConfigurator();
    await screen.findByLabelText("Textul literelor");
    await userEvent.click(screen.getByRole("tab", { name: /Verificare/ }));
    expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: "Modifică Textul literelor" }));
    await userEvent.type(screen.getByLabelText("Textul literelor"), "NORD");
    await userEvent.click(screen.getByRole("tab", { name: /Verificare/ }));
    expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeDisabled();
    expect(screen.queryByText("Gata de confirmare")).not.toBeInTheDocument();
  });

  it("sends organization administration back to the originating Configurator", async () => {
    const lighting = {
      ...previewBody,
      selectedComponents: [{ id: "LIGHTING", label: "Electrică / iluminare" }],
      componentDetails: [{
        componentId: "LIGHTING",
        label: "Electrică / iluminare",
        typeId: "LIGHTING_FRONT_LED",
        calculationLabel: "Calculat",
        facts: [],
        inputFields: [],
        unavailable: [],
        hasTechnicalSettings: true,
        hasFormulas: true,
      }],
    };
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo) => {
      if (String(input).endsWith("/preview")) return jsonResponse(lighting);
      return jsonResponse({ configured: true });
    }));
    renderConfigurator();
    await userEvent.click(await screen.findByRole("tab", { name: /Verificare/ }));
    const settings = await screen.findByRole("link", { name: "Setări tehnice" });
    const formulas = screen.getByRole("link", { name: "Formule de calcul" });
    expect(new URL(settings.getAttribute("href") ?? "", "https://workos.local").searchParams.get("return")).toBe(
      `/configurator?customer=cus-1&request=req-1&product=${LETTERS_PRODUCT}`,
    );
    expect(new URL(formulas.getAttribute("href") ?? "", "https://workos.local").searchParams.get("return")).toBe(
      `/configurator?customer=cus-1&request=req-1&product=${LETTERS_PRODUCT}`,
    );
  });

  it("keeps assembly and role on the administration return from a member configuration", async () => {
    const lighting = {
      ...previewBody,
      selectedComponents: [{ id: "LIGHTING", label: "Electrică / iluminare" }],
      componentDetails: [{
        componentId: "LIGHTING",
        label: "Electrică / iluminare",
        typeId: "LIGHTING_FRONT_LED",
        calculationLabel: "Calculat",
        facts: [],
        inputFields: [],
        unavailable: [],
        hasTechnicalSettings: true,
        hasFormulas: false,
      }],
    };
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo) => {
      if (String(input).includes("/members/SIGNAGE_LETTERS")) {
        return jsonResponse({ customerId: "cus-1", requestId: "req-1", productCode: LETTERS_PRODUCT, values: null });
      }
      if (String(input).endsWith("/preview")) return jsonResponse(lighting);
      return jsonResponse({ configured: true });
    }));
    renderConfigurator({ assemblyId: "asm:1", memberRole: "SIGNAGE_LETTERS" });
    await userEvent.click(await screen.findByRole("tab", { name: /Verificare/ }));
    const settings = await screen.findByRole("link", { name: "Setări tehnice" });
    expect(new URL(settings.getAttribute("href") ?? "", "https://workos.local").searchParams.get("return")).toBe(
      `/configurator?customer=cus-1&request=req-1&product=${LETTERS_PRODUCT}&assembly=asm%3A1&role=SIGNAGE_LETTERS`,
    );
  });

  it("retries a failed preview from Verificare without leaving the work area or the draft", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    let attempts = 0;
    fetchMock.mockImplementation((input, init) => {
      if (String(input).endsWith("/preview") && ++attempts === 1) {
        return jsonResponse({ reasons: ["Verificarea temporar indisponibilă"] }, 503);
      }
      return original(input, init);
    });
    seedOwnedDrafts({ "root.inscription": "NORD" });
    renderConfigurator();
    await screen.findByRole("button", { name: "Reîncearcă previzualizarea" });
    await userEvent.click(screen.getByRole("tab", { name: /Verificare/ }));
    expect(screen.getByRole("tab", { name: /Verificare/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeDisabled();
    expect(screen.getByText("Verificarea temporar indisponibilă")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Reîncearcă previzualizarea" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeEnabled());
    expect(screen.getByRole("tab", { name: /Verificare/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: "Reîncearcă previzualizarea" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Rezumat tehnic" })).toHaveTextContent("NORD");
    expect(attempts).toBe(2);
  });

  it("retries a failed preview with the same owned draft", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    let attempts = 0;
    fetchMock.mockImplementation((input, init) => {
      if (String(input).endsWith("/preview") && ++attempts === 1) {
        return jsonResponse({ reasons: ["Verificarea temporar indisponibilă"] }, 503);
      }
      return original(input, init);
    });
    seedOwnedDrafts({ "root.inscription": "NORD" });
    renderConfigurator();
    await screen.findByRole("button", { name: "Reîncearcă previzualizarea" });
    await userEvent.click(screen.getByRole("tab", { name: /Verificare/ }));
    expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeDisabled();
    await userEvent.click(screen.getByRole("tab", { name: /Configurație/ }));
    await userEvent.click(screen.getByRole("button", { name: "Reîncearcă previzualizarea" }));
    expect(await screen.findByLabelText("Textul literelor")).toHaveValue("NORD");
    await userEvent.click(screen.getByRole("tab", { name: /Verificare/ }));
    expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeEnabled();
    expect(attempts).toBe(2);
  });

  it("keeps technical drafts and a manual net price while moving between work areas", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    renderConfigurator();
    const user = await confirmReady();
    const net = screen.getByLabelText("Preț net al produsului, fără TVA");
    await user.clear(net);
    await user.type(net, "142");
    const confirms = () => fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/confirm"));
    expect(confirms()).toHaveLength(2);
    await user.click(screen.getByRole("tab", { name: /Preț și ofertă/ }));
    expect(net).toHaveValue("142");
    expect(confirms()).toHaveLength(2);
    await user.click(screen.getByRole("tab", { name: /Configurație/ }));
    await user.type(screen.getByLabelText("Textul literelor"), "NORD");
    expect(screen.queryByTestId("profile-cost")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Îngheață oferta" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Textul literelor")).toHaveValue("NORD");
  });

  it("persists an assembly member only through explicit configuration confirmation", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    renderConfigurator({ assemblyId: "asm:1", memberRole: "SIGNAGE_LETTERS" });
    await screen.findByLabelText("Textul literelor");
    await userEvent.click(screen.getByRole("tab", { name: /Preț și ofertă/ }));
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/members"))).toBe(false);
    await confirmReady();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/assemblies/asm%3A1/members", expect.objectContaining({ method: "POST" })));
    expect(screen.queryByRole("button", { name: "Îngheață oferta" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Înapoi la ansamblu" })).toHaveAttribute("href", "/ansamblu?assembly=asm%3A1");
  });

  it("waits for the member save and displays the persisted price rather than the preliminary calculation", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    let pricedSave!: (value: Awaited<ReturnType<typeof jsonResponse>>) => void;
    fetchMock.mockImplementation((input, init) => {
      if (String(input).endsWith("/members") && init?.method === "POST") {
        const request = JSON.parse(String(init.body)) as { manualProductNetPrice?: number };
        if (request.manualProductNetPrice) return new Promise(resolve => { pricedSave = resolve; });
      }
      return original(input, init);
    });
    renderConfigurator({ assemblyId: "asm:1", memberRole: "SIGNAGE_LETTERS" });
    const user = userEvent.setup();
    await screen.findByLabelText("Textul literelor");
    await user.click(screen.getByRole("tab", { name: /Verificare/ }));
    await user.click(await screen.findByRole("button", { name: "Confirmă configurația" }));
    await user.type(await screen.findByLabelText("Preț net al produsului, fără TVA"), "605");
    await user.click(screen.getByRole("button", { name: "Confirmă prețul" }));
    await waitFor(() => expect(pricedSave).toBeDefined());
    expect(screen.queryByRole("button", { name: "Actualizează prețul" })).toBeNull();
    // The stored result is authoritative, even if the preliminary calculation differs.
    pricedSave({ ok: true, status: 200, json: async () => ({ assembly: { assemblyId: "asm:1" }, role: "SIGNAGE_LETTERS", confirmed: {
      confirmedAt: "2026-10-20T12:30:00Z", inscription: "PR92", customerPrice: { netPrice: 604.99, vatAmount: 127.05, grossPrice: 732.04, currency: "EUR" },
    } }) });
    await waitFor(() => expect(screen.getByTestId("customer-price")).toHaveTextContent("604,99 EUR"));
    expect(screen.getByTestId("customer-price")).toHaveTextContent("732,04 EUR");
    expect(screen.getByRole("button", { name: "Actualizează prețul" })).toBeEnabled();
  });

  it.each(["refused", "unconfirmed"])("keeps the manual draft and offers retry after a %s member save", async (failure) => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((input, init) => {
      if (String(input).endsWith("/members") && init?.method === "POST") {
        const request = JSON.parse(String(init.body)) as { manualProductNetPrice?: number };
        if (request.manualProductNetPrice) return failure === "refused"
          ? jsonResponse({ error: "save_failed", reasons: ["Salvarea membrului a eșuat."] }, 409)
          : jsonResponse({});
      }
      return original(input, init);
    });
    renderConfigurator({ assemblyId: "asm:1", memberRole: "SIGNAGE_LETTERS" });
    const user = userEvent.setup();
    await screen.findByLabelText("Textul literelor");
    await user.click(screen.getByRole("tab", { name: /Verificare/ }));
    await user.click(await screen.findByRole("button", { name: "Confirmă configurația" }));
    await user.type(await screen.findByLabelText("Preț net al produsului, fără TVA"), "605");
    await user.click(screen.getByRole("button", { name: "Confirmă prețul" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(failure === "refused" ? "Salvarea membrului a eșuat." : "Salvarea prețului în ansamblu nu a fost confirmată."));
    expect(screen.getByLabelText("Preț net al produsului, fără TVA")).toHaveValue("605");
    expect(screen.queryByRole("button", { name: "Actualizează prețul" })).toBeNull();
    expect(screen.getByRole("button", { name: "Confirmă prețul" })).toBeEnabled();
  });

  function confirmedMemberResponse(membersEditable: boolean) {
    return jsonResponse({
      customerId: "cus-1",
      requestId: "req-1",
      productCode: LETTERS_PRODUCT,
      values: { "root.inscription": "NORD" },
      membersEditable,
      confirmed: {
        confirmedAt: "2026-10-10T10:00:00.000Z",
        productLabel: "Litere",
        inscription: "NORD",
        customerPrice: { netPrice: 534.2, vatAmount: 112.18, grossPrice: 646.38, currency: "EUR", markupPercent: 30, discountPercent: 0, adjustmentAmount: 0 },
        internalCost: { total: 396.5, currency: "EUR", completeness: "COMPLETE", completenessLabel: "Complete pentru configurația curentă" },
      },
    });
  }

  it("reloads a confirmed member with its accepted price and cost without reconfirming or touching the assembly", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((input, init) => String(input).includes("/members/SIGNAGE_LETTERS") ? confirmedMemberResponse(true) : original(input, init));
    renderConfigurator({ assemblyId: "asm:1", memberRole: "SIGNAGE_LETTERS" });
    await waitFor(() => expect(screen.getByLabelText("Textul literelor")).toHaveValue("NORD"));
    await userEvent.click(screen.getByRole("tab", { name: /Preț și ofertă/ }));
    const price = await screen.findByTestId("confirmed-member-price");
    expect(price).toHaveTextContent("Ultima confirmare acceptată în ansamblu");
    expect(price).toHaveTextContent("646,38 EUR");
    expect(screen.getByText("396,50 EUR")).toBeInTheDocument();
    expect(screen.queryByText("Confirmă configurația pentru a citi costul intern cunoscut.")).not.toBeInTheDocument();
    expect(screen.queryByText("Configurația a fost modificată")).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/members") || String(url).endsWith("/confirm"))).toBe(false);
  });

  it("flags an edited confirmed member as differing from the accepted confirmation", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((input, init) => String(input).includes("/members/SIGNAGE_LETTERS") ? confirmedMemberResponse(true) : original(input, init));
    renderConfigurator({ assemblyId: "asm:1", memberRole: "SIGNAGE_LETTERS" });
    await waitFor(() => expect(screen.getByLabelText("Textul literelor")).toHaveValue("NORD"));
    await userEvent.type(screen.getByLabelText("Textul literelor"), "X");
    await userEvent.click(screen.getByRole("tab", { name: /Preț și ofertă/ }));
    expect(await screen.findByText("Configurația a fost modificată")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/members"))).toBe(false);
  });

  it("keeps a member of an ordered assembly consult-only", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((input, init) => String(input).includes("/members/SIGNAGE_LETTERS") ? confirmedMemberResponse(false) : original(input, init));
    renderConfigurator({ assemblyId: "asm:1", memberRole: "SIGNAGE_LETTERS" });
    expect(await screen.findByText("Doar consultare")).toBeInTheDocument();
    expect(await screen.findByLabelText("Textul literelor")).toBeDisabled();
    await userEvent.click(screen.getByRole("tab", { name: /Preț și ofertă/ }));
    expect(await screen.findByTestId("confirmed-member-price")).toHaveTextContent("646,38 EUR");
    expect(screen.queryByRole("button", { name: "Verifică și reconfirmă configurația" })).not.toBeInTheDocument();
  });

  it("asks for an explicit separate quote when the product already belongs to the request assembly", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    const freezeBodies: Record<string, unknown>[] = [];
    fetchMock.mockImplementation((input, init) => {
      if (String(input).endsWith("/quote-snapshots")) {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        freezeBodies.push(body);
        if (body.commercialIntent !== "SEPARATE_QUOTE") {
          return jsonResponse({ error: "request_assembly_overlap", assemblyId: "asm:1", reasons: ["Produsul face deja parte din ansamblul „Panou ACM + litere volumetrice” al acestei cereri."] }, 409);
        }
      }
      return original(input, init);
    });
    renderConfigurator();
    const user = await confirmReady();
    await user.click(screen.getByRole("button", { name: "Îngheață oferta" }));
    expect(await screen.findByText("Produsul este deja în ansamblul cererii")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Deschide ansamblul existent" })).toHaveAttribute("href", "/ansamblu?assembly=asm%3A1");
    await user.click(screen.getByRole("button", { name: "Îngheață ca ofertă separată" }));
    await screen.findByRole("link", { name: "Deschide oferta înghețată" });
    expect(freezeBodies.map((body) => body.commercialIntent ?? null)).toEqual([null, "SEPARATE_QUOTE"]);
  });

  function withRateAcknowledgement(
    fetchMock: ReturnType<typeof installFetch>,
    options: {
      status?: "REQUIRED" | "DISCLOSURE_ONLY";
      freezeResponse?: () => ReturnType<typeof jsonResponse>;
    } = {},
  ) {
    const status = options.status ?? "DISCLOSURE_ONLY";
    const freezeResponse = options.freezeResponse;
    const original = fetchMock.getMockImplementation()!;
    const freezeBodies: Record<string, unknown>[] = [];
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith("/confirm")) {
        const confirmed = (await (await original(input, init)).json()) as Record<string, unknown>;
        return jsonResponse({
          ...confirmed,
          rateAcknowledgement: {
            status,
            bindingHash: status === "REQUIRED" ? "f".repeat(64) : null,
            canAcknowledge: status === "REQUIRED",
            rates: [
              {
                resourceId: "MAT-VINYL-ORACAL-651",
                label: "Folie vinil sintetică",
                reason: "Tarif preluat din evidența veche, neconfirmat",
                sourceLabel: "Evidență legacy",
                unitLabel: "m²",
                context: null,
                amount: 9,
                currency: "EUR",
              },
            ],
          },
        });
      }
      if (url.endsWith("/quote-snapshots")) {
        freezeBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        if (freezeResponse) return freezeResponse();
      }
      return original(input, init);
    });
    return freezeBodies;
  }

  it("discloses unconfirmed internal-cost rates without gating a manual-price freeze", async () => {
    const freezeBodies = withRateAcknowledgement(installFetch({ rate: 3, cost: 37.5 }));
    renderConfigurator();
    const user = await confirmReady();
    expect(await screen.findByText("Tarife neconfirmate în costul intern")).toBeInTheDocument();
    expect(screen.getByText("Folie vinil sintetică")).toBeInTheDocument();
    expect(screen.queryByTestId("rate-acknowledgement")).toBeNull();
    expect(screen.queryByRole("checkbox", { name: /Am verificat tarifele neconfirmate/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Îngheață oferta" }));
    await screen.findByRole("link", { name: "Deschide oferta înghețată" });
    expect(freezeBodies).toHaveLength(1);
    expect(freezeBodies[0]?.manualProductNetPrice).toBe(100);
    expect(freezeBodies[0]).not.toHaveProperty("rateAcknowledgement");
  });

  it("keeps legacy acknowledgement-required freezes closed until the authorized user acknowledges", async () => {
    const freezeBodies = withRateAcknowledgement(installFetch({ rate: 3, cost: 37.5 }), { status: "REQUIRED" });
    renderConfigurator();
    const user = await confirmReady();
    expect(await screen.findByTestId("rate-acknowledgement")).toHaveTextContent("Folie vinil sintetică");
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: /Am verificat tarifele neconfirmate/ }));
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Îngheață oferta" }));
    await screen.findByRole("link", { name: "Deschide oferta înghețată" });
    expect(freezeBodies[0]?.rateAcknowledgement).toEqual({ bindingHash: "f".repeat(64) });
    expect(freezeBodies[0]).not.toHaveProperty("acknowledgedByUserId");
    expect(freezeBodies[0]).not.toHaveProperty("acknowledgedAt");
  });

  it("asks for a fresh price and acknowledgement when the server reports a stale acknowledgement", async () => {
    withRateAcknowledgement(installFetch({ rate: 3, cost: 37.5 }), {
      status: "REQUIRED",
      freezeResponse: () =>
        jsonResponse(
          {
            error: "rate_acknowledgement_stale",
            reasons: ["Oferta sau tarifele s-au schimbat după acceptare. Recalculează prețul și acceptă din nou tarifele neconfirmate."],
          },
          409,
        ),
    });
    renderConfigurator();
    const user = await confirmReady();
    await user.click(await screen.findByRole("checkbox", { name: /Am verificat tarifele neconfirmate/ }));
    await user.click(screen.getByRole("button", { name: "Îngheață oferta" }));
    expect(await screen.findByText(/s-au schimbat după acceptare/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeDisabled();
    expect(screen.queryByRole("checkbox", { name: /Am verificat tarifele neconfirmate/ })).toBeNull();
  });

  it("sends configuration values to preview and keeps reviewId on confirm", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });

    expect(await screen.findByLabelText("Textul literelor")).toBeInTheDocument();
    expect(screen.getByLabelText("Textul literelor")).toHaveValue("");
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/products/PRD-LETTERS-FRONTLIT-PLEXI-AL06/preview",
        expect.objectContaining({ method: "POST" }),
      );
    });

    await userEvent.click(screen.getByRole("tab", { name: /Verificare/ }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeEnabled();
    });
    await userEvent.setup().click(screen.getByRole("button", { name: "Confirmă configurația" }));
    expect(await screen.findByTestId("profile-cost")).toHaveTextContent(
      "12,5 m × 3,00 EUR/m = 37,50 EUR",
    );

    const confirmCall = fetchMock.mock.calls.find((call) =>
      String(call[0]).endsWith("/confirm"),
    );
    expect(confirmCall?.[1]).toEqual(
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("\"reviewId\":\"crv1:letters-ready\""),
      }),
    );
    expect(String(confirmCall?.[1]?.body)).toContain("\"values\"");
    expect(String(confirmCall?.[1]?.body)).not.toContain("ProductDefinition");
    expect(String(confirmCall?.[1]?.body)).not.toContain("quoteCommercialTerms");
  });

  it("separates local draft, server evaluation, confirmation and frozen quote in the state bar", async () => {
    installFetch({ rate: 3, cost: 37.5 });
    renderConfigurator();
    const bar = await screen.findByTestId("configuration-state-bar");
    await waitFor(() => expect(bar).toHaveAttribute("data-state", "SERVER_CHECK"));
    expect(screen.getByTestId("configuration-readiness")).toHaveTextContent("Pregătit pentru verificare");
    const user = await confirmReady();
    expect(bar).toHaveAttribute("data-state", "CONFIRMED_CONFIGURATION");
    expect(bar).toHaveTextContent("Prețul manual nu este salvat. Se păstrează numai la înghețarea ofertei.");
    expect(screen.getByTestId("configuration-readiness")).toHaveTextContent("Configurație confirmată");
    await user.click(screen.getByRole("button", { name: "Îngheață oferta" }));
    await screen.findByRole("link", { name: "Deschide oferta înghețată" });
    expect(bar).toHaveAttribute("data-state", "FROZEN_QUOTE");
    expect(bar).not.toHaveTextContent("Prețul manual nu este salvat");
    expect(screen.getByTestId("configuration-readiness")).toHaveTextContent("Înghețată în ofertă");
    await user.click(screen.getByRole("tab", { name: "Configurație" }));
    await user.type(screen.getByLabelText("Textul literelor"), "X");
    expect(bar).toHaveAttribute("data-state", "LOCAL_DRAFT");
    await waitFor(() => expect(bar).toHaveAttribute("data-state", "SERVER_CHECK"));
    expect(screen.getByRole("link", { name: "Înapoi la cerere" })).toHaveAttribute("href", "/cereri/req-1");
  });

  it("freezes only with existing customer context and does not create seller, customer, or request", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    const user = await confirmReady();
    await user.click(screen.getByRole("button", { name: "Îngheață oferta" }));
    expect(await screen.findByText("Deschide oferta înghețată")).toBeInTheDocument();

    const methods = fetchMock.mock.calls.map((call) => ({
      url: String(call[0]),
      method: String(call[1]?.method ?? "GET"),
    }));
    expect(methods.some((call) => call.url.endsWith("/customers") && call.method === "POST")).toBe(
      false,
    );
    expect(methods.some((call) => call.url.endsWith("/seller") && call.method === "PATCH")).toBe(
      false,
    );
    expect(methods.some((call) => call.url.endsWith("/requests") && call.method === "POST")).toBe(
      false,
    );

    const freezeCall = fetchMock.mock.calls.find((call) =>
      String(call[0]).endsWith("/quote-snapshots"),
    );
    expect(String(freezeCall?.[1]?.body)).toContain("\"reviewId\":\"crv1:letters-ready\"");
    expect(String(freezeCall?.[1]?.body)).toContain("\"customerId\":\"cus-1\"");
  });

  it("blocks freeze when customer context is missing and does not create a customer", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    window.history.replaceState(
      null,
      "",
      "/?product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ customerId: null, requestId: null });
    await confirmReady();
    expect(screen.getByText("Context comercial incomplet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeDisabled();
    expect(
      fetchMock.mock.calls.some(
        (call) =>
          String(call[0]).endsWith("/customers") &&
          String(call[1]?.method) === "POST",
      ),
    ).toBe(false);
    expect(
      fetchMock.mock.calls.some((call) => String(call[0]).endsWith("/quote-snapshots")),
    ).toBe(false);
  });

  it("marks customer price stale after editing manual net and blocks freeze until reconfirmation", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    renderConfigurator();
    const user = await confirmReady();
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeEnabled();
    const net = screen.getByLabelText("Preț net al produsului, fără TVA");
    await user.clear(net);
    await user.type(net, "148");
    expect(screen.getByText("Preț neactualizat")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Actualizează prețul" }));
    await waitFor(() => {
      expect(screen.queryByText("Preț neactualizat")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeEnabled();
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/confirm")).length).toBeGreaterThan(2);
  });

  it("distinguishes seller fetch error from missing issuer data", async () => {
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      void init;
      const url = String(input);
      if (url.endsWith("/preview")) {
        return jsonResponse(previewBody);
      }
      if (url.endsWith("/confirm")) {
        return jsonResponse(manualConfirmBody({ rate: 3, cost: 37.5 }, init));
      }
      if (url.endsWith("/seller")) {
        return jsonResponse({ error: "denied" }, 503);
      }
      return jsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);
    renderConfigurator();
    const user = await confirmReady();
    expect(
      await screen.findByText("Nu am putut verifica datele firmei emitente"),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Denumire firmă")).not.toBeInTheDocument();
    expect(screen.queryByText("Datele firmei emitente lipsesc")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Îngheață oferta" }));
    expect(fetchMock.mock.calls.some((call) => String(call[0]).endsWith("/quote-snapshots"))).toBe(
      false,
    );
  });

  it("blocks freeze when seller is missing and does not update seller", async () => {
    const fetchMock = installFetch({
      rate: 3,
      cost: 37.5,
      sellerConfigured: false,
    });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    await confirmReady();
    // Commercial & Financial V1: the identity is completed in Administrare › Date firmă only.
    expect(screen.getByRole("link", { name: "Administrare › Date firmă" })).toHaveAttribute("href", "/admin/company");
    expect(screen.getByText(/denumirea legală și identificatorul/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeDisabled();
    expect(
      fetchMock.mock.calls.some(
        (call) =>
          String(call[0]).endsWith("/seller") && String(call[1]?.method) === "PATCH",
      ),
    ).toBe(false);
    expect(screen.queryByLabelText("Denumire firmă")).not.toBeInTheDocument();
  });

  it("presents the server freeze reason without inventing a local quote", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const fallback = fetchMock.getMockImplementation();
    fetchMock.mockImplementation((input: RequestInfo, init?: RequestInit) => {
      if (String(input).endsWith("/quote-snapshots")) {
        return jsonResponse(
          {
            error: "seller_unconfigured",
            reasons: ["Datele firmei trebuie configurate înainte de a crea oferta."],
          },
          422,
        );
      }
      return fallback ? fallback(input, init) : jsonResponse({});
    });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    const user = await confirmReady();
    await user.click(screen.getByRole("button", { name: "Îngheață oferta" }));
    expect(
      await screen.findByText("Datele firmei trebuie configurate înainte de a crea oferta."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Deschide oferta înghețată")).not.toBeInTheDocument();
  });

  it("presents a later server cost without calculating it in the browser", async () => {
    installFetch({ rate: 3.2, cost: 40 });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    await userEvent.click(screen.getByRole("tab", { name: /Verificare/ }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeEnabled();
    });
    await userEvent.setup().click(screen.getByRole("button", { name: "Confirmă configurația" }));
    expect(await screen.findByTestId("profile-cost")).toHaveTextContent(
      "12,5 m × 3,20 EUR/m = 40,00 EUR",
    );
  });

  it("uses manual net for new quotations while keeping estimated cost separate", async () => {
    installFetch({ rate: 3, cost: 37.5 });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    await confirmReady();
    expect(screen.getByTestId("manual-price-method")).toHaveTextContent("Preț net stabilit manual");
    expect(screen.queryByText("Calculat din costuri")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Preț net al produsului, fără TVA")).toHaveValue("100");
    expect(screen.getByText("Cost intern cunoscut")).toBeInTheDocument();
    expect(screen.getByTestId("customer-price")).toHaveTextContent("Preț net client");
    expect(screen.queryByText("Preț net manual produs")).not.toBeInTheDocument();
  });

  it("does not use proof A/B language", async () => {
    installFetch({ rate: 3, cost: 37.5 });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    await confirmReady();
    expect(screen.queryByRole("button", { name: "Îngheață oferta A" })).not.toBeInTheDocument();
    expect(screen.queryByText("Oferta A")).not.toBeInTheDocument();
    expect(screen.queryByText("Oferta B")).not.toBeInTheDocument();
  });

  it("starts the first contextual preview without the edit debounce", async () => {
    expect(INITIAL_PREVIEW_DEBOUNCE_MS).toBe(0);
    expect(EDIT_PREVIEW_DEBOUNCE_MS).toBe(250);
    const timeoutSpy = vi.spyOn(window, "setTimeout");
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    window.history.replaceState(
      null,
      "",
      "/configurator?customer=cus-1&request=req-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator();
    expect(await screen.findByLabelText("Textul literelor")).toBeInTheDocument();
    const previewCall = fetchMock.mock.calls.find((call) => String(call[0]).endsWith("/preview"));
    expect(previewCall).toBeDefined();
    expect(
      timeoutSpy.mock.calls.some((call) => call[1] === INITIAL_PREVIEW_DEBOUNCE_MS),
    ).toBe(true);
    expect(
      timeoutSpy.mock.calls.some((call) => call[1] === EDIT_PREVIEW_DEBOUNCE_MS),
    ).toBe(false);

    await userEvent.setup().type(screen.getByLabelText("Textul literelor"), "A");
    expect(
      timeoutSpy.mock.calls.some((call) => call[1] === EDIT_PREVIEW_DEBOUNCE_MS),
    ).toBe(true);
    timeoutSpy.mockRestore();
  });

  it("does not send LETTERS-only drafts on the first ACM preview", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    seedOwnedDrafts({ [LETTERS_ONLY_FIELD]: "18000" }, { productCode: LETTERS_PRODUCT });
    renderConfigurator({ productCode: ACM_PRODUCT });
    expect(await screen.findByLabelText("Lățime casetă")).toBeInTheDocument();
    expect(screen.getByLabelText("Lățime casetă")).toHaveValue("");
    const values = previewPayload(fetchMock, ACM_PRODUCT).values;
    expect(values[LETTERS_ONLY_FIELD]).toBeUndefined();
    expect(Object.keys(values)).not.toContain(LETTERS_ONLY_FIELD);
  });

  it("does not send ACM-only drafts on the first LETTERS preview", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    seedOwnedDrafts({ [ACM_ONLY_FIELD]: "1200" }, { productCode: ACM_PRODUCT });
    renderConfigurator();
    expect(await screen.findByLabelText("Textul literelor")).toBeInTheDocument();
    expect(screen.getByLabelText("Textul literelor")).toHaveValue("");
    const values = previewPayload(fetchMock, LETTERS_PRODUCT).values;
    expect(values[ACM_ONLY_FIELD]).toBeUndefined();
    expect(Object.keys(values)).not.toContain(ACM_ONLY_FIELD);
  });

  it("restores compatible drafts when returning to the same product", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    seedOwnedDrafts({ [ACM_ONLY_FIELD]: "1200" }, { productCode: ACM_PRODUCT });
    renderConfigurator({ productCode: ACM_PRODUCT });
    expect(await screen.findByLabelText("Lățime casetă")).toHaveValue("1200");
    expect(previewPayload(fetchMock, ACM_PRODUCT).values[ACM_ONLY_FIELD]).toBe(1200);
  });

  it("clears foreign drafts when the product changes without remounting", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    seedOwnedDrafts({ [LETTERS_ONLY_FIELD]: "18000" }, { productCode: LETTERS_PRODUCT });
    const view = renderConfigurator();
    expect(await screen.findByLabelText("Textul literelor")).toBeInTheDocument();

    view.rerender(
      <ConfiguratorPage
        key={ACM_PRODUCT}
        {...contextProps({ productCode: ACM_PRODUCT })}
      />,
    );

    expect(await screen.findByLabelText("Lățime casetă")).toHaveValue("");
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some((call) => String(call[0]).includes(`/products/${ACM_PRODUCT}/preview`)),
      ).toBe(true);
    });
    const values = previewPayload(fetchMock, ACM_PRODUCT).values;
    expect(values[LETTERS_ONLY_FIELD]).toBeUndefined();
  });

  it("restores drafts for the same product, customer, and request", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    seedOwnedDrafts({ [ACM_ONLY_FIELD]: "1200" }, { productCode: ACM_PRODUCT });
    renderConfigurator({ productCode: ACM_PRODUCT });
    expect(await screen.findByLabelText("Lățime casetă")).toHaveValue("1200");
    expect(previewPayload(fetchMock, ACM_PRODUCT).values[ACM_ONLY_FIELD]).toBe(1200);
  });

  it("does not inherit drafts when the request changes for the same product", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    seedOwnedDrafts({ [ACM_ONLY_FIELD]: "1200" }, { productCode: ACM_PRODUCT, requestId: "req-A" });
    renderConfigurator({ productCode: ACM_PRODUCT, requestId: "req-B" });
    expect(await screen.findByLabelText("Lățime casetă")).toHaveValue("");
    expect(previewPayload(fetchMock, ACM_PRODUCT).values[ACM_ONLY_FIELD]).toBeUndefined();
  });

  it("does not inherit drafts when the customer and request change for the same product", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    seedOwnedDrafts(
      { [ACM_ONLY_FIELD]: "1200" },
      { productCode: ACM_PRODUCT, customerId: "cus-A", requestId: "req-A" },
    );
    renderConfigurator({
      productCode: ACM_PRODUCT,
      customerId: "cus-B",
      requestId: "req-B",
    });
    expect(await screen.findByLabelText("Lățime casetă")).toHaveValue("");
    expect(previewPayload(fetchMock, ACM_PRODUCT).values[ACM_ONLY_FIELD]).toBeUndefined();
  });

  it("freezes with the current customer and request, not a previous context", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    seedOwnedDrafts(
      {},
      { productCode: LETTERS_PRODUCT, customerId: "cus-A", requestId: "req-A" },
    );
    renderConfigurator({ customerId: "cus-B", requestId: "req-B" });
    const user = await confirmReady();
    await user.click(screen.getByRole("button", { name: "Îngheață oferta" }));
    await screen.findByText("Deschide oferta înghețată");
    const freezeCall = fetchMock.mock.calls.find((call) =>
      String(call[0]).endsWith("/quote-snapshots"),
    );
    const payload = JSON.parse(String(freezeCall?.[1]?.body)) as {
      customerId?: string;
      requestId?: string;
    };
    expect(payload.customerId).toBe("cus-B");
    expect(payload.requestId).toBe("req-B");
  });

  it("does not show a frozen quote from another configuration context", async () => {
    writeConfiguratorSession({
      drafts: {},
      draftContext: contextProps({
        productCode: ACM_PRODUCT,
        customerId: "cus-A",
        requestId: "req-A",
      }),
      customerId: "cus-A",
      requestId: "req-A",
      productCode: ACM_PRODUCT,
      lastQuote: {
        productCode: ACM_PRODUCT,
        quoteSnapshotId: "q-from-a",
        customerId: "cus-A",
        requestId: "req-A",
      },
    });
    installFetch({ rate: 3, cost: 37.5 });
    renderConfigurator({
      productCode: ACM_PRODUCT,
      customerId: "cus-B",
      requestId: "req-B",
    });
    expect(await screen.findByLabelText("Lățime casetă")).toBeInTheDocument();
    expect(screen.queryByText("Deschide oferta înghețată")).not.toBeInTheDocument();
  });

  it("does not wait for seller before the product form or initial preview", async () => {
    let releaseSeller: (() => void) | undefined;
    const sellerGate = new Promise<void>((resolve) => {
      releaseSeller = resolve;
    });
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.endsWith("/preview")) {
        return jsonResponse(previewBody);
      }
      if (url.endsWith("/seller")) {
        return sellerGate.then(() =>
          jsonResponse({
            configured: true,
            seller: { legalName: "Isolated" },
          }),
        );
      }
      return jsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState(
      null,
      "",
      `/?customer=cus-1&product=${LETTERS_PRODUCT}`,
    );
    renderConfigurator({ requestId: null });
    expect(await screen.findByLabelText("Textul literelor")).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some((call) => String(call[0]).endsWith("/preview")),
    ).toBe(true);
    releaseSeller?.();
  });

  it("composes from SlicePage and SurfacePanel without the legacy panel chassis", async () => {
    installFetch({ rate: 3, cost: 37.5 });
    renderConfigurator({ requestId: null });
    expect(await screen.findByLabelText("Textul literelor")).toBeInTheDocument();
    expect(document.querySelector(".page-workspace--configuration")).not.toBeNull();
    expect(document.querySelector(".ui-panel")).not.toBeNull();
    expect(document.querySelector(".floorplan")).toBeNull();
    expect(document.querySelector(".floorplan--form")).toBeNull();
    expect(document.querySelector(".panel")).toBeNull();
    expect(document.querySelector(".panel__header")).toBeNull();
    expect(document.querySelector(".panel__body")).toBeNull();
    expect(document.querySelector(".configurator-new-panel")).toBeNull();
  });

  it("offers no manual price entry or price action to a user without commercial authority", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    const original = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).endsWith("/confirm")) {
        const confirmed = (await (await original(input, init)).json()) as Record<string, unknown>;
        return jsonResponse({ ...confirmed, manualProductPriceAuthorized: false });
      }
      return original(input, init);
    });
    renderConfigurator();
    const user = userEvent.setup();
    await screen.findByLabelText("Textul literelor");
    await user.click(screen.getByRole("tab", { name: /Verificare/ }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeEnabled();
    });
    await user.click(screen.getByRole("button", { name: "Confirmă configurația" }));
    // Commercial Role Clarity V1: an explicit continuation instead of an unavailable action.
    const handoff = await screen.findByTestId("owner-pricing-handoff");
    expect(handoff).toHaveTextContent("Configurația este gata. Prețul îl stabilește Proprietarul");
    expect(handoff).toHaveTextContent("Proprietarul:");
    expect(handoff).toHaveTextContent("După înghețare:");
    expect(handoff).toHaveTextContent("nu sunt transmise automat Proprietarului");
    expect(screen.getByTestId("owner-pricing-pending")).toBeInTheDocument();
    expect(screen.queryByLabelText("Preț net al produsului, fără TVA")).toBeNull();
    expect(screen.queryByRole("button", { name: "Confirmă prețul" })).toBeNull();
    expect(screen.queryByText("Prețul nu este gata")).toBeNull();
    expect(screen.queryByRole("button", { name: "Îngheață oferta" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Trimite Proprietarului/ })).toBeNull();
  });

  it("shows the missing cost-evidence resource and a cost-evidence action", async () => {
    installFetch({
      rate: 3,
      cost: 345,
      completeness: "PARTIAL",
      calculatedPriceAvailable: false,
      costCompletenessIssues: [
        {
          type: "MISSING_COST_EVIDENCE",
          impact: "BLOCKS_CALCULATION",
          resourceId: "plexiglas_3mm_opal",
          label: "Plexiglas 3 mm opal",
          reason: "Tarif lipsă pentru Plexiglas 3 mm opal",
        },
      ],
    });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    await confirmReady();
    expect(screen.getByText("Cost intern cunoscut")).toBeInTheDocument();
    expect(screen.getByText("Incomplet")).toBeInTheDocument();
    expect(screen.getByText("Linii cunoscute")).toBeInTheDocument();
    expect(screen.getByText("Ce lipsește din cost")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Vezi ce lipsește" })).toHaveAttribute(
      "href",
      "#cost-intern-gaps",
    );
    expect(screen.getByText("Plexiglas 3 mm opal")).toBeInTheDocument();
    expect(screen.getByText("Tarif lipsă pentru Plexiglas 3 mm opal")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Deschide costurile de producție" })).toHaveAttribute(
      "href",
      "/admin/resources",
    );
    expect(screen.getByLabelText("Preț net al produsului, fără TVA")).toBeEnabled();
    expect(screen.getByText(/Acceptarea și comanda rămân supuse verificărilor interne/)).toBeInTheDocument();
    await userEvent.click(screen.getByText(/Detalii de calcul și verificare/));
    expect(screen.getByText(/Detalii de calcul și verificare/).closest("details")).not.toHaveAttribute("open");
    await userEvent.click(screen.getByRole("link", { name: "Vezi ce lipsește" }));
    expect(screen.getByText(/Detalii de calcul și verificare/).closest("details")).toHaveAttribute("open");
  });

  it("shows a technical gap without claiming a missing tariff", async () => {
    installFetch({
      rate: 3,
      cost: 0,
      completeness: "PARTIAL",
      calculatedPriceAvailable: false,
      costCompletenessIssues: [
        {
          type: "MISSING_TECHNICAL_INPUT",
          impact: "BLOCKS_CALCULATION",
          label: "Față",
          reason: "Suprafață față neconfirmată",
          componentLabel: "Față",
        },
      ],
    });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    await confirmReady();
    expect(screen.getByText("Suprafață față neconfirmată")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Completează configurația" })).toHaveAttribute(
      "href",
      "#configuratie",
    );
    expect(screen.queryByText(/Tarif lipsă/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Completează configurația" }));
    expect(screen.getByRole("tab", { name: "Configurație" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("Textul literelor")).toBeVisible();
  });

  it("shows provisional evidence as unconfirmed, not missing", async () => {
    installFetch({
      rate: 3,
      cost: 386,
      completeness: "COMPLETE",
      calculationStatus: "CALCULABLE",
      verificationStatus: "NEEDS_VERIFICATION",
      calculatedPriceAvailable: true,
      costCompletenessIssues: [
        {
          type: "PROVISIONAL_COST_EVIDENCE",
          impact: "REQUIRES_VERIFICATION",
          resourceId: "MAT-VINYL-ORACAL-651",
          label: "Vinil Oracal 651",
          reason: "Cost existent, dar neconfirmat",
          rate: 9,
        },
      ],
    });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    await confirmReady();
    expect(screen.getByText("Cost intern estimat")).toBeInTheDocument();
    expect(screen.getByText("Calculat")).toBeInTheDocument();
    expect(screen.getAllByText("Necesită verificare").length).toBeGreaterThan(0);
    expect(screen.getByText("Valori care necesită verificare")).toBeInTheDocument();
    expect(screen.getByText("Vinil Oracal 651")).toBeInTheDocument();
    expect(screen.getByText("9,00 EUR")).toBeInTheDocument();
    expect(screen.getByText("Cost existent, dar neconfirmat")).toBeInTheDocument();
    expect(screen.queryByText("Ce lipsește din cost")).not.toBeInTheDocument();
    expect(screen.queryByText(/Tarif lipsă/)).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /Calculat din costuri/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Preț net al produsului, fără TVA")).toBeEnabled();
    expect(screen.getByLabelText("Preț net al produsului, fără TVA")).toBeEnabled();
    expect(screen.queryByText(/Calculul automat nu este disponibil/)).not.toBeInTheDocument();
  });

  it("hides unresolved cost issues when EIC is complete", async () => {
    installFetch({ rate: 3, cost: 37.5 });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    await confirmReady();
    expect(screen.queryByTestId("cost-completeness-issues")).not.toBeInTheDocument();
    expect(screen.queryByText("Ce lipsește din cost")).not.toBeInTheDocument();
  });

  it("does not show internal cost gaps when financial context is hidden", async () => {
    const fetchMock = installFetch({
      rate: 3,
      cost: 345,
      completeness: "PARTIAL",
      calculatedPriceAvailable: false,
      costCompletenessIssues: [
        {
          type: "MISSING_COST_EVIDENCE",
          impact: "BLOCKS_CALCULATION",
          resourceId: "plexiglas_3mm_opal",
          label: "Plexiglas 3 mm opal",
          reason: "Tarif lipsă pentru Plexiglas 3 mm opal",
        },
      ],
    });
    fetchMock.mockImplementation((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/preview")) {
        return jsonResponse(previewBody);
      }
      if (url.endsWith("/confirm")) {
        return jsonResponse({
          commercialPrice: {
            netPrice: 400,
            grossPrice: 484,
            vatPercent: 21,
            vatAmount: 84,
            currency: "EUR",
            completeness: "COMPLETE",
            unavailableReasons: [],
          },
          pricingMethod: "MANUAL_FIXED_PRODUCT",
          calculatedPriceAvailable: false,
          manualProductPriceAuthorized: true,
          costCompletenessIssues: [
            {
              type: "MISSING_COST_EVIDENCE",
              label: "Plexiglas 3 mm opal",
              reason: "Tarif lipsă pentru Plexiglas 3 mm opal",
            },
          ],
        });
      }
      if (url.endsWith("/seller")) {
        return jsonResponse({ configured: true, seller: { legalName: "Isolated" } });
      }
      void init;
      return jsonResponse({});
    });
    window.history.replaceState(
      null,
      "",
      "/?customer=cus-1&product=PRD-LETTERS-FRONTLIT-PLEXI-AL06",
    );
    renderConfigurator({ requestId: null });
    const user = userEvent.setup();
    await screen.findByLabelText("Textul literelor");
    await userEvent.click(screen.getByRole("tab", { name: /Verificare/ }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Confirmă configurația" })).toBeEnabled();
    });
    await user.click(screen.getByRole("button", { name: "Confirmă configurația" }));
    expect(await screen.findByTestId("internal-cost-owner-only")).toHaveTextContent(
      "Costul intern este vizibil doar Proprietarului.",
    );
    expect(screen.queryByText("Cost intern indisponibil")).toBeNull();
    expect(screen.queryByTestId("cost-completeness-issues")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Preț net al produsului, fără TVA")).toBeEnabled();
  });

  it("R-001A starts new quotes with manual customer pricing and never offers cost-plus", async () => {
    const fetchMock = installFetch({ rate: 3, cost: 37.5 });
    renderConfigurator({ requestId: null });
    const user = await confirmReady();
    expect(screen.queryByText("Calculat din costuri")).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /Calculat din costuri/ })).not.toBeInTheDocument();
    expect(screen.getByTestId("manual-price-method")).toHaveTextContent("Preț net stabilit manual");

    const input = screen.getByLabelText("Preț net al produsului, fără TVA");
    await user.clear(input);
    await user.type(input, "680");
    await user.click(screen.getByRole("button", { name: "Actualizează prețul" }));

    await waitFor(() => {
      const confirmCalls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/confirm"));
      expect(confirmCalls.length).toBeGreaterThanOrEqual(2);
    });
    const last = fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/confirm")).at(-1);
    const body = JSON.parse(String(last?.[1]?.body)) as Record<string, unknown>;
    expect(body.pricingMethod).toBe("MANUAL_FIXED_PRODUCT");
    expect(body.manualProductNetPrice).toBe(680);
    expect(String(last?.[1]?.body)).not.toContain("PRODUCT_COST_PLUS");
    expect(String(last?.[1]?.body)).not.toContain("quoteCommercialTerms");
  });

  it("states that a disabled product is unavailable for new work", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo) => {
        const url = String(input);
        if (url.endsWith("/preview")) {
          return jsonResponse(
            {
              error: "product_not_enabled",
              reasons: [
                "Acest produs nu este oferit pentru lucrări noi. Ofertele și lucrările existente rămân deschise.",
              ],
            },
            409,
          );
        }
        if (url.endsWith("/seller")) {
          return jsonResponse({ configured: true, seller: { legalName: "Isolated" } });
        }
        return jsonResponse({});
      }),
    );
    window.history.replaceState(
      null,
      "",
      `/configurator?product=${ACM_PRODUCT}`,
    );
    renderConfigurator({ productCode: ACM_PRODUCT, customerId: null, requestId: null });
    expect(await screen.findByText("Produsul nu este oferit")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Acest produs nu este oferit pentru lucrări noi. Ofertele și lucrările existente rămân deschise.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("product_not_enabled")).not.toBeInTheDocument();
    expect(screen.queryByText(ACM_PRODUCT)).not.toBeInTheDocument();
  });

  it("reloads a logo draft as a ready select without touching depth", async () => {
    const logoSchema = {
      id: "logo-form",
      sections: [
        {
          id: "product",
          title: "Produs",
          fields: [
            {
              id: "root.inscription",
              label: "Denumire logo",
              type: "text",
              required: true,
            },
          ],
        },
        {
          id: "face",
          title: "Față",
          fields: [
            {
              id: "face.confirmedAreaMm2",
              label: "Suprafață confirmată (mm²)",
              type: "number",
              required: true,
            },
          ],
        },
        {
          id: "volume",
          title: "Volum",
          fields: [
            {
              id: "volume.depthMm",
              label: "Adâncime volum",
              type: "select",
              required: true,
              options: [{ value: "60", label: "60 mm" }],
            },
            {
              id: "volume.confirmedPerimeterMm",
              label: "Perimetru confirmat (mm)",
              type: "number",
              required: true,
            },
          ],
        },
      ],
    };
    const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/seller")) {
        return jsonResponse({ configured: true, seller: { legalName: "Isolated" } });
      }
      if (!url.endsWith("/preview")) {
        return jsonResponse({});
      }
      const values = JSON.parse(String(init?.body)).values as Record<string, unknown>;
      const depthIsSelect = values["volume.depthMm"] === "60";
      return jsonResponse({
        product: { productCode: LOGO_PRODUCT, label: "Logo volumetric luminos" },
        values,
        formSchema: logoSchema,
        selectedComponents: [],
        readiness: depthIsSelect ? "ready" : "blocked",
        missing: depthIsSelect ? [] : [{ label: "Adâncime volum", fieldId: "volume.depthMm" }],
        reviewId: depthIsSelect ? "crv1:logo-ready" : null,
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    seedOwnedDrafts(
      {
        "root.inscription": "NORD LOGO",
        "face.confirmedAreaMm2": "180000",
        "volume.depthMm": "60",
        "volume.confirmedPerimeterMm": "8400",
      },
      { productCode: LOGO_PRODUCT },
    );
    renderConfigurator({ productCode: LOGO_PRODUCT });

    expect(await screen.findByText("Gata de confirmare")).toBeInTheDocument();
    expect(screen.queryByText("Lipsesc fapte")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Adâncime volum")).toHaveValue("60");
    const previewCalls = fetchMock.mock.calls.filter((call) =>
      String(call[0]).endsWith("/preview"),
    );
    expect(previewCalls).toHaveLength(2);
    const first = JSON.parse(String(previewCalls[0]?.[1]?.body)).values as Record<string, unknown>;
    const second = JSON.parse(String(previewCalls[1]?.[1]?.body)).values as Record<
      string,
      unknown
    >;
    expect(first["volume.depthMm"]).toBe(60);
    expect(second["volume.depthMm"]).toBe("60");
    expect(second["volume.confirmedPerimeterMm"]).toBe(8400);
    expect(second["face.confirmedAreaMm2"]).toBe(180000);
    expect(second["root.inscription"]).toBe("NORD LOGO");
  });
});

const PUBLISHED_PRESET_ID = "pst.depth80";

const presetPreviewBody = {
  ...previewBody,
  formSchema: {
    id: "form",
    sections: [
      {
        id: "product",
        title: "Produs",
        fields: [
          { id: "root.inscription", label: "Textul literelor", type: "text", required: true },
          { id: "face.confirmedAreaMm2", label: "Suprafață confirmată", type: "text", required: false },
          { id: "volume.confirmedPerimeterMm", label: "Perimetru confirmat", type: "text", required: false },
          { id: "volume.depthMm", label: "Adâncime volum", type: "text", required: false },
          { id: "volume.finish", label: "Finisaj", type: "text", required: false },
          { id: "note.site", label: "Notă de șantier", type: "text", required: false },
        ],
      },
    ],
  },
};

const publishedPresetPayload = {
  canEdit: true,
  templateCode: LETTERS_PRODUCT,
  presets: [
    {
      presetId: PUBLISHED_PRESET_ID,
      revision: 2,
      lifecycle: "PUBLISHED",
      name: "Cant 80 vopsit",
      description: "",
      templateCode: LETTERS_PRODUCT,
      templateVersion: "1",
      selections: [
        { fieldId: "volume.depthMm", value: "80" },
        { fieldId: "volume.finish", value: "painted" },
      ],
      supersedesRevision: 1,
    },
  ],
};

function seedPresetDrafts(lastQuote: {
  productCode: string;
  quoteSnapshotId: string;
  customerId: string | null;
  requestId: string | null;
} | null = null) {
  writeConfiguratorSession({
    drafts: {
      "root.inscription": "VITRINA",
      "face.confirmedAreaMm2": "250000",
      "volume.confirmedPerimeterMm": "12500",
      "volume.depthMm": "30",
      "volume.finish": "raw",
      "note.site": "acces din spate",
    },
    draftContext: contextProps(),
    customerId: "cus-1",
    requestId: "req-1",
    productCode: LETTERS_PRODUCT,
    lastQuote,
  });
}

function installPresetFetch(options: { hangConfirmAfter?: number } = {}) {
  let confirmCalls = 0;
  const late: { release: (() => void) | null } = { release: null };
  const fetchMock = vi.fn((input: RequestInfo, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/api/catalog/presets")) return jsonResponse(publishedPresetPayload);
    if (url.includes("/members/SIGNAGE_LETTERS")) {
      return jsonResponse({ customerId: "cus-1", requestId: "req-1", productCode: LETTERS_PRODUCT, values: null });
    }
    if (url.endsWith("/preview")) return jsonResponse(presetPreviewBody);
    if (url.endsWith("/confirm")) {
      confirmCalls += 1;
      const body = manualConfirmBody({ rate: 12, cost: 40 }, init);
      if (options.hangConfirmAfter !== undefined && confirmCalls > options.hangConfirmAfter) {
        return new Promise((resolve) => {
          late.release = () => resolve({ ok: true, status: 200, json: async () => body });
        });
      }
      return jsonResponse(body);
    }
    if (url.endsWith("/seller")) return jsonResponse({ configured: true, seller: { legalName: "Isolated" } });
    if (url.endsWith("/customers") || url.endsWith("/requests")) return jsonResponse({ error: "not-used-by-product" }, 500);
    if (url.endsWith("/quote-snapshots")) {
      return jsonResponse({
        created: true,
        quoteSnapshot: {
          quoteSnapshotId: "q-live",
          productCode: LETTERS_PRODUCT,
          productLabel: "Litere",
          inscription: "text",
          sourceReviewId: "crv1:letters-ready",
          eic: { completeness: "COMPLETE", currency: "EUR", total: 40, lines: [] },
        },
      });
    }
    return jsonResponse({});
  });
  vi.stubGlobal("fetch", fetchMock);
  return {
    fetchMock,
    releaseLateConfirm() {
      if (!late.release) throw new Error("late confirm was not started");
      const release = late.release;
      late.release = null;
      release();
    },
  };
}

async function applyPublishedPreset(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("tab", { name: "Configurație" }));
  await user.selectOptions(screen.getByRole("combobox", { name: "Variantă publicată" }), PUBLISHED_PRESET_ID);
}

describe("published preset application", () => {
  afterEach(() => {
    resetResourceCache();
  });

  it("invalidates a confirmed price and blocks freeze as soon as a published preset is applied", async () => {
    seedPresetDrafts({
      productCode: LETTERS_PRODUCT,
      quoteSnapshotId: "q-historical",
      customerId: "cus-1",
      requestId: "req-1",
    });
    const { fetchMock } = installPresetFetch();
    renderConfigurator();
    const user = await confirmReady();
    expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeEnabled();
    expect(screen.getByTestId("customer-price")).toBeInTheDocument();
    const snapshotsBefore = fetchMock.mock.calls.filter((call) => String(call[0]).includes("/quote-snapshots")).length;

    await applyPublishedPreset(user);

    expect(screen.queryByRole("button", { name: "Îngheață oferta", hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByTestId("customer-price")).not.toBeInTheDocument();
    expect(screen.getByText("Se actualizează")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Preț și ofertă/ }));
    expect(screen.getByText("Prețul clientului apare după calculul de pe server.")).toBeInTheDocument();
    expect(screen.getByText("După confirmarea configurației introduci prețul net pentru această ofertă. Costul intern rămâne separat.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Deschide oferta înghețată" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Îngheață oferta" })).not.toBeInTheDocument();
    const snapshotsAfter = fetchMock.mock.calls.filter((call) => String(call[0]).includes("/quote-snapshots")).length;
    expect(snapshotsAfter).toBe(snapshotsBefore);
  });

  it("ignores a late confirmation response after a preset application", async () => {
    seedPresetDrafts();
    const harness = installPresetFetch({ hangConfirmAfter: 2 });
    renderConfigurator();
    const user = await confirmReady();
    await user.click(screen.getByRole("button", { name: "Actualizează prețul" }));
    await applyPublishedPreset(user);
    expect(screen.queryByTestId("customer-price")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Îngheață oferta", hidden: true })).not.toBeInTheDocument();
    harness.releaseLateConfirm();
    await waitFor(() => {
      expect(screen.queryByTestId("customer-price")).not.toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: "Îngheață oferta", hidden: true })).not.toBeInTheDocument();
  });

  it("allows freeze again after the new preview is reconfirmed", async () => {
    seedPresetDrafts();
    installPresetFetch();
    renderConfigurator();
    const user = await confirmReady();
    await applyPublishedPreset(user);
    expect(screen.queryByRole("button", { name: "Îngheață oferta", hidden: true })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Pregătit pentru verificare")).toBeInTheDocument());
    await user.click(screen.getByRole("tab", { name: /Verificare/ }));
    await user.click(screen.getByRole("button", { name: "Confirmă configurația" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Îngheață oferta" })).toBeEnabled());
    expect(screen.getByTestId("customer-price")).toBeInTheDocument();
  });

  it("keeps inscription, measurements and unrelated draft fields when a preset is applied", async () => {
    seedPresetDrafts();
    installPresetFetch();
    renderConfigurator();
    const user = userEvent.setup();
    expect(await screen.findByLabelText("Textul literelor")).toHaveValue("VITRINA");
    await applyPublishedPreset(user);
    expect(screen.getByLabelText("Textul literelor")).toHaveValue("VITRINA");
    expect(screen.getByLabelText("Suprafață confirmată")).toHaveValue("250000");
    expect(screen.getByLabelText("Perimetru confirmat")).toHaveValue("12500");
    expect(screen.getByLabelText("Notă de șantier")).toHaveValue("acces din spate");
    expect(screen.getByLabelText("Adâncime volum")).toHaveValue("80");
    expect(screen.getByLabelText("Finisaj")).toHaveValue("painted");
  });
});

describe("assembly letters mounting drafts", () => {
  it("records the panel context without replacing an operator back profile", () => {
    expect(withAssemblyLettersMountingDrafts({ "back.profile": "GROOVED", "root.inscription": "NORD" })).toEqual({
      "constructive.mountingContext": "acm_panel",
      "back.supportKind": "PANEL",
      "back.profile": "GROOVED",
      "root.inscription": "NORD",
    });
    expect(withAssemblyLettersMountingDrafts({ "back.profile": "FLAT", "back.supportKind": "METAL_FRAME" })).toEqual({
      "constructive.mountingContext": "acm_panel",
      "back.supportKind": "METAL_FRAME",
      "back.profile": "FLAT",
    });
    expect(withAssemblyLettersMountingDrafts({})).toEqual({
      "constructive.mountingContext": "acm_panel",
      "back.supportKind": "PANEL",
    });
  });
});

describe("saved variant local recovery", () => {
  afterEach(() => {
    resetResourceCache();
  });

  it("does not overwrite the saved variant while the person still chooses which copy to keep", async () => {
    seedOwnedDrafts({ "root.inscription": "LOCAL" });
    const variant = {
      variantId: "var-1",
      requestId: "req-1",
      indexLabel: "01",
      productCode: LETTERS_PRODUCT,
      productLabel: "Litere",
      inscription: "SERVER",
      lifecycle: "ACTIVE",
      version: 3,
      state: "READY_TO_VERIFY",
      stateLabel: "Gata de verificare",
      action: "VERIFY",
      actionLabel: "Verifică configurația",
      needsAction: true,
      missingCount: 0,
      updatedAt: "2026-11-22T10:00:00Z",
      updatedByLabel: "Proprietar",
    };
    const fetchMock = installFetch({ rate: 3.2, cost: 40 });
    const fallback = fetchMock.getMockImplementation();
    fetchMock.mockImplementation((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/requests/req-1/variants/var-1")) {
        if (init?.method === "PATCH") {
          return jsonResponse({ error: "unexpected_autosave" }, 500);
        }
        return jsonResponse({
          variant,
          values: { "root.inscription": "SERVER", "face.finish": "none" },
        });
      }
      if (url.endsWith("/api/requests/req-1/variants")) {
        return jsonResponse({ variants: [variant] });
      }
      if (url.endsWith("/api/requests/req-1/journal")) {
        return jsonResponse({ entries: [], officialEvents: [] });
      }
      return fallback ? fallback(input, init) : jsonResponse({});
    });
    renderConfigurator({ variantId: "var-1" });
    expect(await screen.findByText("Modificări locale nesalvate")).toBeInTheDocument();
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) => String(url).includes("/api/requests/req-1/variants/var-1") && init?.method === "PATCH",
      ),
    ).toBe(false);
    expect(screen.getByLabelText("Textul literelor")).toHaveValue("LOCAL");
  });
});

describe("closed saved variant", () => {
  afterEach(() => {
    resetResourceCache();
  });

  function installClosedVariant(overrides: Record<string, unknown>) {
    seedOwnedDrafts({ "root.inscription": "LOCAL" });
    const variant = {
      variantId: "var-1",
      requestId: "req-1",
      indexLabel: "01",
      productCode: LETTERS_PRODUCT,
      productLabel: "Litere",
      inscription: "SERVER",
      lifecycle: "ACTIVE",
      version: 5,
      state: "ISSUED",
      stateLabel: "Ofertă emisă",
      action: "OPEN_QUOTE",
      actionLabel: "Deschide oferta",
      needsAction: false,
      missingCount: 0,
      quoteSnapshotId: "qts-issued",
      updatedAt: "2026-11-22T10:00:00Z",
      updatedByLabel: "Proprietar",
      ...overrides,
    };
    const fetchMock = installFetch({ rate: 3.2, cost: 40 });
    const fallback = fetchMock.getMockImplementation();
    fetchMock.mockImplementation((input: RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/requests/req-1/variants/var-1")) {
        if (init?.method && init.method !== "GET") return jsonResponse({ error: "variant_issued" }, 409);
        return jsonResponse({ variant, values: { "root.inscription": "SERVER", "face.finish": "none" } });
      }
      if (url.endsWith("/api/requests/req-1/variants")) return jsonResponse({ variants: [variant] });
      if (url.endsWith("/api/requests/req-1/journal")) return jsonResponse({ entries: [], officialEvents: [] });
      return fallback ? fallback(input, init) : jsonResponse({});
    });
    return fetchMock;
  }

  function variantWrites(fetchMock: ReturnType<typeof installFetch>) {
    return fetchMock.mock.calls.filter(([url, init]) => {
      const method = String(init?.method ?? "GET");
      return method !== "GET" && (String(url).includes("/api/requests/req-1/variants/var-1") || String(url).endsWith("/confirm"));
    });
  }

  it("consults an issued variant with server values and sends no write on interaction", async () => {
    const fetchMock = installClosedVariant({});
    renderConfigurator({ variantId: "var-1" });
    const field = await screen.findByLabelText("Textul literelor");
    await waitFor(() => expect(field).toHaveValue("SERVER"));
    expect(screen.queryByText("Modificări locale nesalvate")).not.toBeInTheDocument();
    expect(field).toBeDisabled();
    fireEvent.change(field, { target: { value: "EDIT" } });
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    expect(variantWrites(fetchMock)).toEqual([]);
    expect(field).toHaveValue("SERVER");
    expect(screen.getAllByRole("link", { name: "Deschide oferta" })[0]).toHaveAttribute("href", expect.stringContaining("qts-issued"));
    expect(screen.queryByRole("button", { name: "Verifică configurația" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirmă configurația" })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Ofertă emisă/).length).toBeGreaterThan(0);
  });

  it("keeps a withdrawn variant consult-only and points back to the request to resume it", async () => {
    const fetchMock = installClosedVariant({ quoteSnapshotId: null, lifecycle: "WITHDRAWN", state: "WITHDRAWN", stateLabel: "Retrasă", action: "RESUME", actionLabel: "Reia" });
    renderConfigurator({ variantId: "var-1" });
    const field = await screen.findByLabelText("Textul literelor");
    await waitFor(() => expect(field).toHaveValue("SERVER"));
    expect(field).toBeDisabled();
    // Header status and the notice both name the server state; neither claims readiness.
    expect(screen.getAllByText("Variantă retrasă")).toHaveLength(2);
    expect(screen.queryByText("Pregătit pentru verificare")).not.toBeInTheDocument();
    fireEvent.change(field, { target: { value: "EDIT" } });
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    expect(variantWrites(fetchMock)).toEqual([]);
  });
});
