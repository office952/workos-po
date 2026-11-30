import { narrowFinancialScope } from "../governance/organizationRoles.js";
import type { CommercialPriceProjection } from "./price.js";
import type {
  FrozenCommercialOffer,
  FrozenProductQuoteLine,
  FrozenQuoteLine,
  FrozenServiceEvidenceProvenance,
  FrozenSiteInstallationQuoteLine,
  QuoteSnapshot,
} from "./quoteSnapshot.js";
import type { OrderSnapshot } from "./orderSnapshot.js";
import type { EicResult } from "../resources/eic.js";
import type { FrozenEicReference } from "../production/snapshot.js";
import type { ExecutionPlanView } from "../execution/plan.js";
import type { ExecutionPlanPreview } from "../execution/preview.js";
import type { SiteInstallationOperatorView } from "../installation/scope.js";
import { scopeCommercialRequestView } from "./closure/projection.js";
import type { RequestDetailProjection } from "../requests/overview.js";
import { scopeFrozenRateAcknowledgement } from "./rateAcknowledgement.js";

export const FINANCIAL_ACCESS_SCOPES = ["owner", "commercial", "workshop"] as const;
export type FinancialAccessScope = (typeof FINANCIAL_ACCESS_SCOPES)[number];

export const FINANCIAL_ENDPOINT_FAMILIES = ["commercial", "workshop"] as const;
export type FinancialEndpointFamily = (typeof FINANCIAL_ENDPOINT_FAMILIES)[number];

export const INTERNAL_FINANCIAL_KEYS = [
  "internalCost",
  "internalCostCurrency",
  "internalCostCompleteness",
  "markupPercent",
  "markupAmount",
  "marginAmount",
  "marginValue",
  "eic",
  "eicTotal",
  "eicCurrency",
  "eicCompleteness",
  "actualInternalCost",
  "internalCostTotal",
  "rate",
  "cost",
  "plannedCost",
  "actualCost",
  "costCompletenessIssues",
] as const;

export const CLIENT_PRICE_KEYS = [
  "netPrice",
  "vatPercent",
  "vatAmount",
  "grossPrice",
  "grossDisplay",
] as const;

export type ScopedClientCommercial = {
  netPrice: number | null;
  vatPercent: number;
  vatAmount: number | null;
  grossPrice: number | null;
  currency: "EUR";
  completeness: string;
  unavailableReasons: readonly string[];
  discountPercent: number;
  discountAmount: number | null;
  adjustmentAmount: number | null;
  policyId: string;
  policyVersion: number;
  policySource?: string;
  commercialStrategy?: string;
  manualNetPrice?: number;
  calculationStatus?: string;
  verificationStatus?: string;
};

export type ScopedOwnerCommercial = ScopedClientCommercial & {
  internalCost: number;
  internalCostCurrency: string;
  internalCostCompleteness: string;
  markupPercent: number;
  markupAmount: number | null;
  marginAmount: number | null;
};

export function resolveFinancialAccess(input: {
  family: FinancialEndpointFamily;
  isOwner: boolean;
  /**
   * V1 Organization Access: when the organization role is known, the effective scope never
   * exceeds the role's scope (production/workshop → workshop; unknown role → workshop).
   */
  role?: unknown;
}): FinancialAccessScope {
  if (input.family === "workshop") {
    return "workshop";
  }
  const familyScope: FinancialAccessScope = input.isOwner ? "owner" : "commercial";
  return input.role === undefined ? familyScope : narrowFinancialScope(familyScope, input.role);
}

export function scopeCommercialPrice(
  price: CommercialPriceProjection,
  access: FinancialAccessScope,
): ScopedOwnerCommercial | ScopedClientCommercial | undefined {
  if (access === "workshop") {
    return undefined;
  }
  const client: ScopedClientCommercial = {
    netPrice: price.netPrice,
    vatPercent: price.vatPercent,
    vatAmount: price.vatAmount,
    grossPrice: price.grossPrice,
    currency: price.currency,
    completeness: price.completeness,
    unavailableReasons: price.unavailableReasons,
    discountPercent: price.discountPercent,
    discountAmount: price.discountAmount,
    adjustmentAmount: price.adjustmentAmount,
    policyId: price.policyId,
    policyVersion: price.policyVersion,
    ...(price.policySource ? { policySource: price.policySource } : {}),
    ...(price.commercialStrategy ? { commercialStrategy: price.commercialStrategy } : {}),
    calculationStatus: price.calculationStatus,
    verificationStatus: price.verificationStatus,
  };
  if (access === "commercial") {
    return client;
  }
  const marginAmount =
    price.netPrice === null || price.internalCostCompleteness !== "COMPLETE"
      ? null
      : roundMoney(price.netPrice - price.internalCost);
  return {
    ...client,
    internalCost: price.internalCost,
    internalCostCurrency: price.internalCostCurrency,
    internalCostCompleteness: price.internalCostCompleteness,
    markupPercent: price.markupPercent,
    markupAmount: price.markupAmount,
    marginAmount,
  };
}

export function scopeFrozenCommercial(
  offer: FrozenCommercialOffer,
  access: FinancialAccessScope,
  internalCost?: number,
  internalCostCompleteness: "COMPLETE" | "PARTIAL" = "COMPLETE",
): ScopedOwnerCommercial | ScopedClientCommercial | undefined {
  if (access === "workshop") {
    return undefined;
  }
  const client: ScopedClientCommercial = {
    netPrice: offer.netPrice,
    vatPercent: offer.vatPercent,
    vatAmount: offer.vatAmount,
    grossPrice: offer.grossPrice,
    currency: offer.currency,
    completeness: offer.completeness,
    unavailableReasons: [],
    discountPercent: offer.discountPercent,
    discountAmount: offer.discountAmount,
    adjustmentAmount: offer.adjustmentAmount,
    policyId: offer.policyId,
    policyVersion: offer.policyVersion,
    ...(offer.policySource ? { policySource: offer.policySource } : {}),
    ...(offer.commercialStrategy ? { commercialStrategy: offer.commercialStrategy } : {}),
    ...(offer.manualNetPrice !== undefined ? { manualNetPrice: offer.manualNetPrice } : {}),
  };
  if (access === "commercial") {
    return client;
  }
  const cost = internalCost ?? null;
  const costComplete = cost !== null && internalCostCompleteness === "COMPLETE";
  return {
    ...client,
    internalCost: cost ?? 0,
    internalCostCurrency: "EUR",
    internalCostCompleteness,
    markupPercent: offer.markupPercent,
    markupAmount: offer.markupAmount,
    marginAmount: costComplete ? roundMoney(offer.netPrice - cost) : null,
  };
}

export function scopeEic(
  eic: EicResult | FrozenEicReference,
  access: FinancialAccessScope,
): EicResult | FrozenEicReference | undefined {
  if (access !== "owner") {
    return undefined;
  }
  return eic;
}

export function omitForbiddenFinancialFields(
  value: unknown,
  access: FinancialAccessScope,
): unknown {
  if (access === "owner") {
    return value;
  }
  const forbidden = new Set<string>(
    access === "workshop"
      ? [...INTERNAL_FINANCIAL_KEYS, ...CLIENT_PRICE_KEYS]
      : INTERNAL_FINANCIAL_KEYS,
  );
  return omitKeysDeep(value, forbidden);
}

export function scopeQuoteSnapshot(
  snapshot: QuoteSnapshot,
  access: FinancialAccessScope,
): Record<string, unknown> {
  const commercial = snapshot.commercial
    ? scopeFrozenCommercial(
        snapshot.commercial,
        access,
        snapshot.eic?.total,
        snapshot.eic?.completeness === "COMPLETE" ? "COMPLETE" : "PARTIAL",
      )
    : undefined;
  const eic = snapshot.eic ? scopeEic(snapshot.eic, access) : undefined;
  const scoped: Record<string, unknown> = {
    quoteSnapshotId: snapshot.quoteSnapshotId,
    schemaVersion: snapshot.schemaVersion,
    status: snapshot.status,
    createdAt: snapshot.createdAt,
    productCode: snapshot.productCode,
    productLabel: snapshot.productLabel,
    inscription: snapshot.inscription,
    sourceReviewId: snapshot.sourceReviewId,
    contentHash: snapshot.contentHash,
    truth: snapshot.truth,
    quantities: snapshot.quantities,
    productionInput: snapshot.productionInput,
    customer: snapshot.customer,
    // V1: the seller block carries bank and fiscal details; not for the workshop scope.
    ...(access === "workshop" ? {} : { seller: snapshot.seller }),
  };
  if (commercial) {
    scoped.commercial = commercial;
  }
  if (eic) {
    scoped.eic = eic;
  }
  if (snapshot.lines) {
    scoped.lines = snapshot.lines.map((line) => scopeFrozenQuoteLine(line, access));
  }
  if (snapshot.jobCommercial && access !== "workshop") {
    scoped.jobCommercial = {
      netPrice: snapshot.jobCommercial.netPrice,
      vatAmount: snapshot.jobCommercial.vatAmount,
      grossPrice: snapshot.jobCommercial.grossPrice,
      currency: snapshot.jobCommercial.currency,
      completeness: snapshot.jobCommercial.completeness,
    };
  }
  const rateAcknowledgement = snapshot.rateAcknowledgement
    ? scopeFrozenRateAcknowledgement(snapshot.rateAcknowledgement, access)
    : null;
  if (rateAcknowledgement) {
    scoped.rateAcknowledgement = rateAcknowledgement;
  }
  // Commercial & Financial V1: who priced the quote and under which policy (no internal values).
  if (snapshot.offering && access !== "workshop") {
    scoped.offering = snapshot.offering;
  }
  return omitForbiddenFinancialFields(scoped, access) as Record<string, unknown>;
}

export function scopeOrderSnapshot(
  snapshot: OrderSnapshot,
  access: FinancialAccessScope,
): Record<string, unknown> {
  const commercial = snapshot.commercial
    ? scopeFrozenCommercial(
        snapshot.commercial,
        access,
        snapshot.eic?.total,
        snapshot.eic?.completeness === "COMPLETE" ? "COMPLETE" : "PARTIAL",
      )
    : undefined;
  const eic = snapshot.eic ? scopeEic(snapshot.eic, access) : undefined;
  const scoped: Record<string, unknown> = {
    orderSnapshotId: snapshot.orderSnapshotId,
    schemaVersion: snapshot.schemaVersion,
    status: snapshot.status,
    createdAt: snapshot.createdAt,
    // AUD-PRICING-002: the Owner exception is internal-cost information (Owner scope only).
    ...(access === "owner" && snapshot.incompleteCostAcceptance
      ? { incompleteCostAcceptance: snapshot.incompleteCostAcceptance }
      : {}),
    sourceQuoteSnapshotId: snapshot.sourceQuoteSnapshotId,
    sourceQuoteContentHash: snapshot.sourceQuoteContentHash,
    sourceAcceptanceId: snapshot.sourceAcceptanceId,
    sourceAcceptedAt: snapshot.sourceAcceptedAt,
    productCode: snapshot.productCode,
    productLabel: snapshot.productLabel,
    inscription: snapshot.inscription,
    sourceReviewId: snapshot.sourceReviewId,
    contentHash: snapshot.contentHash,
    truth: snapshot.truth,
    quantities: snapshot.quantities,
    productionInput: snapshot.productionInput,
    customer: snapshot.customer,
    // V1: the seller block carries bank and fiscal details; not for the workshop scope.
    ...(access === "workshop" ? {} : { seller: snapshot.seller }),
  };
  if (commercial) {
    scoped.commercial = commercial;
  }
  if (eic) {
    scoped.eic = eic;
  }
  if (snapshot.lines) {
    scoped.lines = snapshot.lines.map((line) => scopeFrozenQuoteLine(line, access));
  }
  if (snapshot.jobCommercial && access !== "workshop") {
    scoped.jobCommercial = {
      netPrice: snapshot.jobCommercial.netPrice,
      vatAmount: snapshot.jobCommercial.vatAmount,
      grossPrice: snapshot.jobCommercial.grossPrice,
      currency: snapshot.jobCommercial.currency,
      completeness: snapshot.jobCommercial.completeness,
    };
  }
  return omitForbiddenFinancialFields(scoped, access) as Record<string, unknown>;
}

export function scopeExecutionPlanPreview(
  preview: ExecutionPlanPreview,
  access: FinancialAccessScope,
): Record<string, unknown> {
  if (access === "owner") {
    return { ...preview };
  }
  return omitForbiddenFinancialFields(preview, access) as Record<string, unknown>;
}

export function scopeExecutionPlanView(
  view: ExecutionPlanView,
  access: FinancialAccessScope,
): Record<string, unknown> {
  const plan = { ...view.plan };
  const scoped: Record<string, unknown> = {
    plan: plan,
    progress: view.progress,
    progressStatus: view.progressStatus,
    statusLabel: view.statusLabel,
    sourceKind: view.sourceKind,
    sourceKindLabel: view.sourceKindLabel,
    jobHref: view.jobHref,
    tasks: view.tasks,
    externalProviderChoices: view.externalProviderChoices,
    timeSummary: view.timeSummary,
  };
  if (access === "owner") {
    scoped.actualInternalCost = view.actualInternalCost;
    return scoped;
  }
  delete (scoped.plan as { eicTotal?: number }).eicTotal;
  delete (scoped.plan as { eicCurrency?: string }).eicCurrency;
  delete (scoped.plan as { eicCompleteness?: string }).eicCompleteness;
  return omitForbiddenFinancialFields(scoped, access) as Record<string, unknown>;
}

export function scopeSiteInstallationOperatorView(
  view: SiteInstallationOperatorView,
  access: FinancialAccessScope,
): SiteInstallationOperatorView {
  if (access === "owner" || (!view.ownerInternalCost && !view.electricalCost)) {
    return view;
  }
  const rest = { ...view };
  delete rest.ownerInternalCost;
  delete rest.electricalCost;
  return rest;
}

/**
 * Workshop may read the request, not its prices or commercial free text.
 * Owner and Comercial keep the issued gross display and the decision reason.
 */
function scopeLinkedOffersForAccess(
  offers: RequestDetailProjection["linkedOffers"],
  access: FinancialAccessScope,
): RequestDetailProjection["linkedOffers"] {
  if (access !== "workshop") {
    return offers;
  }
  return offers.map((offer) => {
    const scoped = { ...offer };
    delete (scoped as { grossDisplay?: string }).grossDisplay;
    return scoped;
  });
}

function scopeCommercialViewForWorkshop(
  commercial: NonNullable<RequestDetailProjection["commercial"]>,
): NonNullable<RequestDetailProjection["commercial"]> {
  const withoutReason = <T extends { reason: string }>(event: T): T => ({ ...event, reason: "" });
  return {
    ...commercial,
    closeReason: null,
    reopenReason: null,
    timeline: commercial.timeline.map(withoutReason),
    offers: commercial.offers.map((offer) => ({
      ...offer,
      history: offer.history.map(withoutReason),
    })),
  };
}

export function scopeRequestDetailProjection(
  detail: RequestDetailProjection,
  access: FinancialAccessScope,
  /** Commercial Role Clarity V1: the actor holds `requests.outcome.manage`. */
  mayDecideOutcome = false,
): RequestDetailProjection {
  const commercialBase =
    detail.commercial && access !== "owner"
      ? scopeCommercialRequestView(detail.commercial, false, mayDecideOutcome)
      : detail.commercial;
  const commercial =
    commercialBase && access === "workshop"
      ? scopeCommercialViewForWorkshop(commercialBase)
      : commercialBase;
  const linkedOffers = scopeLinkedOffersForAccess(detail.linkedOffers, access);
  const installationScope = detail.installationScope
    ? scopeSiteInstallationOperatorView(detail.installationScope, access)
    : detail.installationScope;
  if (
    commercial === detail.commercial &&
    linkedOffers === detail.linkedOffers &&
    installationScope === detail.installationScope
  ) {
    return detail;
  }
  return {
    ...detail,
    commercial,
    linkedOffers,
    installationScope,
  };
}

export function scopeFrozenServiceEvidence(
  evidence: FrozenServiceEvidenceProvenance,
  access: FinancialAccessScope,
): FrozenServiceEvidenceProvenance | undefined {
  if (access !== "owner") {
    return undefined;
  }
  return evidence;
}

export function scopeFrozenQuoteLine(
  line: FrozenQuoteLine,
  access: FinancialAccessScope,
): Record<string, unknown> {
  switch (line.kind) {
    case "PRODUCT":
      return scopeFrozenProductQuoteLine(line, access);
    case "SITE_INSTALLATION":
      return scopeFrozenSiteInstallationQuoteLine(line, access);
    default: {
      const _exhaustive: never = line;
      return _exhaustive;
    }
  }
}

function scopeFrozenProductQuoteLine(
  line: FrozenProductQuoteLine,
  access: FinancialAccessScope,
): Record<string, unknown> {
  const scoped: Record<string, unknown> = {
    kind: line.kind,
    lineVersion: line.lineVersion,
    commercialStrategy: line.commercialStrategy,
    label: line.label,
    productCode: line.productCode,
  };
  if (access === "workshop") {
    return scoped;
  }
  const commercial = scopeFrozenCommercial(
    line.commercial,
    access,
    line.eic.total,
    line.eic.completeness === "COMPLETE" ? "COMPLETE" : "PARTIAL",
  );
  const eic = scopeEic(line.eic, access);
  if (commercial) {
    scoped.commercial = commercial;
  }
  if (eic) {
    scoped.eic = eic;
  }
  return scoped;
}

function scopeFrozenSiteInstallationQuoteLine(
  line: FrozenSiteInstallationQuoteLine,
  access: FinancialAccessScope,
): Record<string, unknown> {
  const scoped: Record<string, unknown> = {
    kind: line.kind,
    lineVersion: line.lineVersion,
    scopeId: line.scopeId,
    label: line.label,
    quantity: line.quantity,
    commercialUnit: line.commercialUnit,
  };
  if (line.lineVersion === 2) {
    scoped.hostContext = line.hostContext;
    scoped.mountingInterface = line.mountingInterface;
    scoped.siteExecutionContext = {
      ...line.siteExecutionContext,
    };
    delete (scoped.siteExecutionContext as { contactName?: string }).contactName;
    delete (scoped.siteExecutionContext as { contactPhone?: string }).contactPhone;
  }
  if (access === "workshop") {
    return scoped;
  }
  scoped.providerMode = line.providerMode;
  scoped.commercialStrategy = line.commercialStrategy;
  const commercial = scopeFrozenCommercial(
    line.commercial,
    access,
    line.eic.total,
    line.eic.completeness === "COMPLETE" ? "COMPLETE" : "PARTIAL",
  );
  if (commercial) {
    scoped.commercial = commercial;
  }
  if (access === "owner") {
    scoped.sourceRequestId = line.sourceRequestId;
    if (line.lineVersion === 1) {
      scoped.technicalConfiguration = line.technicalConfiguration;
    }
    const eic = scopeEic(line.eic, access);
    if (eic) {
      scoped.eic = eic;
    }
    const evidence = scopeFrozenServiceEvidence(line.evidence, access);
    if (evidence) {
      scoped.evidence = evidence;
    }
  }
  return scoped;
}

export function collectFinancialKeys(value: unknown, found = new Set<string>()): Set<string> {
  if (value === null || value === undefined) {
    return found;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectFinancialKeys(item, found);
    }
    return found;
  }
  if (typeof value !== "object") {
    return found;
  }
  for (const [key, child] of Object.entries(value)) {
    if (
      (INTERNAL_FINANCIAL_KEYS as readonly string[]).includes(key) ||
      (CLIENT_PRICE_KEYS as readonly string[]).includes(key)
    ) {
      found.add(key);
    }
    collectFinancialKeys(child, found);
  }
  return found;
}

function omitKeysDeep(value: unknown, forbidden: Set<string>): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => omitKeysDeep(item, forbidden));
  }
  if (typeof value !== "object") {
    return value;
  }
  const next: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (forbidden.has(key)) {
      continue;
    }
    next[key] = omitKeysDeep(child, forbidden);
  }
  return next;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
