import type { OfferingView } from "../adapters/commercialFinancialAdapter";
export type JsonObject = Record<string, unknown>;

export type HealthTransport = {
  status: string;
  service: string;
  apiContractId: string;
};

export type DraftValues = Record<string, string | number | boolean | null>;

export type PreviewRequest = {
  values: DraftValues;
  requestId?: string;
};

export type QuoteCommercialTermsTransport = {
  markupPercent: number;
  discountPercent: number;
  adjustmentAmount: number;
};

export type ConfirmRequest = {
  values: DraftValues;
  reviewId: string;
  requestId?: string;
  pricingMethod?: "PRODUCT_COST_PLUS" | "MANUAL_FIXED_PRODUCT";
  quoteCommercialTerms?: QuoteCommercialTermsTransport;
  manualProductNetPrice?: number;
  preferManualProductPrice?: boolean;
  /** Saved quote variant: the server confirms what it stores, not the values sent here. */
  variantId?: string;
  expectedVersion?: number;
};

export type QuoteFreezeRequest = {
  values: DraftValues;
  reviewId: string;
  customerId: string;
  requestId?: string;
  pricingMethod?: "PRODUCT_COST_PLUS" | "MANUAL_FIXED_PRODUCT";
  quoteCommercialTerms?: QuoteCommercialTermsTransport;
  manualProductNetPrice?: number;
  preferManualProductPrice?: boolean;
  commercialIntent?: string;
  rateAcknowledgement?: { bindingHash: string };
  /** Saved quote variant: the server issues what it stores, not the values sent here. */
  variantId?: string;
  expectedVersion?: number;
};

export type ConfigurationReadiness = "ready" | "blocked";

export type MissingFact = {
  componentId?: string;
  fieldId?: string;
  label: string;
};

export type InstallationTransport = {
  selected: boolean;
  prequoteReady: boolean | null;
  incompleteReasons: string[];
};

export type FormFieldOption = {
  value: string;
  label: string;
};

export type FormFieldType = "text" | "select" | "number";

export type PresentedFormField = {
  componentId?: string;
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  hint?: string;
  min?: number;
  options: FormFieldOption[];
};

export type PresentedFormSection = {
  componentId?: string;
  id: string;
  title: string;
  fields: PresentedFormField[];
};

export type PresentedFormSchema = {
  id: string;
  sections: PresentedFormSection[];
};

export type PresentedComponent = {
  id: string;
  label: string;
};

export type PreviewTransport = {
  componentDetails?: ConfigurationComponentDetails[];
  product: {
    code: string;
    label: string;
    identityFacts: Array<{ id: string; componentId?: string; label: string; value: string }>;
  };
  values: DraftValues;
  formSchema: PresentedFormSchema | null;
  selectedComponents: PresentedComponent[];
  readiness: ConfigurationReadiness;
  missing: MissingFact[];
  reviewId: string | null;
  installation: InstallationTransport;
};

export type ConfigurationComponentDetails = {
  componentId: string;
  label: string;
  typeId: string;
  facts: Array<{ id: string; label: string; value: string; kind: "MEASURED" | "TECHNICAL_SETTING" | "CALCULATED"; sourceLabel: string }>;
  inputFields: Array<{ fieldId: string; label: string; value: string; componentLabel: string }>;
  calculationLabel: string;
  unavailable: string[];
  hasTechnicalSettings: boolean;
  hasFormulas: boolean;
};

export type CostLineTransport = {
  resourceId: string;
  label: string;
  quantity: number;
  unit: string;
  rate: number;
  currency: string;
  cost: number;
};

export type CostCompletenessIssueTransport = {
  type:
    | "MISSING_COST_EVIDENCE"
    | "MISSING_TECHNICAL_INPUT"
    | "UNCALCULATED_COMPONENT"
    | "PROVISIONAL_COST_EVIDENCE"
    | "OTHER";
  impact: "BLOCKS_CALCULATION" | "REQUIRES_VERIFICATION";
  label: string;
  reason: string;
  resourceId: string | null;
  componentLabel: string | null;
  context: string | null;
  rate: number | null;
};

export type CommercialPriceTransport = {
  netPrice: number | null;
  grossPrice: number | null;
  vatPercent: number | null;
  vatAmount: number | null;
  currency: string | null;
  completeness: string | null;
  unavailableReasons: string[];
  internalCost: number | null;
  internalCostCurrency: string | null;
  internalCostCompleteness: string | null;
  markupPercent: number | null;
  markupAmount: number | null;
  discountPercent: number | null;
  discountAmount: number | null;
  adjustmentAmount: number | null;
  marginAmount: number | null;
  policySource?: string | null;
  commercialStrategy?: string | null;
  calculationStatus?: string | null;
  verificationStatus?: string | null;
};

export type CommercialPolicyTransport = {
  source: string | null;
  sourceLabel: string | null;
  guidance: string | null;
  version: number | null;
};

export type ConfirmTransport = {
  reviewId: string;
  completeness: string | null;
  calculationStatus: string | null;
  verificationStatus: string | null;
  completenessReasons: string[];
  costCompletenessIssues: CostCompletenessIssueTransport[];
  currency: string | null;
  lines: CostLineTransport[];
  total: number | null;
  financialVisible: boolean;
  commercial: CommercialPriceTransport | null;
  commercialPolicy: CommercialPolicyTransport | null;
  organizationDefaults: QuoteCommercialTermsTransport | null;
  quoteCommercialTerms: QuoteCommercialTermsTransport | null;
  quoteTermsFromDefaults: boolean;
  pricingMethod: "PRODUCT_COST_PLUS" | "MANUAL_FIXED_PRODUCT" | null;
  calculatedPriceAvailable: boolean;
  manualProductPriceAuthorized: boolean;
  quoteBlocker: string | null;
  rateAcknowledgement: RateAcknowledgementTransport | null;
  /** Commercial & Financial V1: offering policy outcome for the current actor (no thresholds). */
  offering: OfferingView | null;
};

export type UnconfirmedRateTransport = {
  resourceId: string;
  label: string;
  reason: string;
  sourceLabel: string;
  unitLabel: string;
  context: string | null;
  amount: number | null;
  currency: string | null;
};

export type RateAcknowledgementTransport = {
  status: "REQUIRED" | "DISCLOSURE_ONLY";
  bindingHash: string | null;
  canAcknowledge: boolean;
  rates: UnconfirmedRateTransport[];
};

export type QuoteOfferLineTransport = {
  kind: string;
  label: string;
  netPrice: number | null;
  currency: string | null;
  detail?: string | null;
};

export type QuoteSnapshotTransport = {
  quoteSnapshotId: string;
  productCode: string;
  productLabel: string;
  inscription: string | null;
  sourceReviewId: string | null;
  customerId: string | null;
  customerDisplayName: string | null;
  requestId: string | null;
  requestReference: string | null;
  completeness: string | null;
  currency: string | null;
  lines: CostLineTransport[];
  total: number | null;
  financialVisible: boolean;
  commercial: CommercialPriceTransport | null;
  offerLines: QuoteOfferLineTransport[];
  jobCommercial: CommercialPriceTransport | null;
  stage: string | null;
  stageLabel: string | null;
  nextAction: string | null;
  nextActionLabel: string | null;
  orderSnapshotId: string | null;
  rateAcknowledgement: FrozenRateAcknowledgementTransport | null;
};

export type FrozenRateAcknowledgementTransport = {
  acknowledgedAt: string;
  rates: UnconfirmedRateTransport[];
};

export type CustomerTransport = {
  customerId: string;
  displayName: string;
  status: string;
  statusLabel: string;
  city: string | null;
  cui: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
};

export type CustomerRegistryItemTransport = CustomerTransport & {
  openRequestCount: number;
  quoteCount: number;
  /** WorkOS production jobs only. */
  jobCount: number;
  /** N-020 · historical records. */
  historicalWorkCount: number;
  /** N-020 · the client's "Lucrări": WorkOS jobs and historical records. */
  workCount: number;
  needsAttention: boolean;
  attentionLabel: string | null;
  /** N-023 · the active logo, or null (the monogram is shown). */
  logo: CustomerLogoTransport | null;
};

/** N-023 · the active customer logo as the API serves it: never a storage key or a path. */
export type CustomerLogoTransport = {
  revision: number;
  contentHref: string;
  width: number;
  height: number;
};

export type CustomerRegistryTransport = {
  summary: {
    total: number;
    active: number;
    retired: number;
    needsAttention: number;
  };
  customers: CustomerRegistryItemTransport[];
};

export type CustomerWorkspaceSummaryTransport = {
  requestCount: number;
  openRequestCount: number;
  requestNeedsAction: number;
  quoteCount: number;
  quoteNeedsAction: number;
  /** Server journey counts over the customer's requests and unlinked offers. */
  commercialActionableCount: number;
  commercialWaitingCount: number;
  /** WorkOS production jobs only. */
  jobCount: number;
  jobNeedsAction: number;
  /** N-020 · historical records. */
  historicalWorkCount: number;
  /** N-020 · the client's "Lucrări": WorkOS jobs and historical records. */
  workCount: number;
};

export type CustomerWorkspaceTransport = {
  customer: CustomerTransport;
  /** N-023 · the active logo, or null (the monogram is shown). */
  logo: CustomerLogoTransport | null;
  /** N-023 · the revision a logo change must name (0 while there never was one). */
  logoRevision: number;
  canCreateRequest: boolean;
  summary: CustomerWorkspaceSummaryTransport;
  requests: RequestListItemTransport[];
  quotes: QuoteListItemTransport[];
  jobs: JobListItemTransport[];
};

export type RequestListItemTransport = {
  requestId: string;
  title: string;
  reference: string | null;
  customerId: string;
  customerDisplayName: string | null;
  status: string | null;
  statusLabel: string;
  contextLabel: string | null;
  commercialProgress: string | null;
  createdAt: string | null;
  nextAction: string;
  nextActionLabel: string;
  nextActionHref: string | null;
  needsAttention: boolean;
  attentionLabel: string | null;
  linkedQuoteSnapshotId: string | null;
  linkedQuoteProductCode: string | null;
  linkedAssemblyId: string | null;
  commercialState?: string | null;
  commercialStateLabel?: string | null;
  ledgerRevision?: number | null;
  /** Server commercial journey; null when the payload has none (the row then shows no obligation). */
  journey: CommercialJourneyTransport | null;
};

/** One server-owned commercial status per offer; never derived in the UI. */
export type OfferCommercialStatusTransport = {
  commercialStatus: string | null;
  commercialStatusLabel: string | null;
  /** ACTIONABLE | WAITING | NONE */
  obligationKind: string | null;
  followUp: boolean;
  decided: boolean;
};

/** One obligation of the request journey; it only navigates. */
export type CommercialJourneyItemTransport = {
  kind: string;
  key: string;
  quoteSnapshotId: string | null;
  quoteKind: QuoteKindTransport | null;
  productCode: string | null;
  assemblyId: string | null;
  title: string;
  detail: string;
  hint: string | null;
  actionLabel: string;
  href: string;
  action: string;
};

export type CommercialJourneyOfferSummaryTransport = {
  count: number;
  awaitingCustomer: number;
  acceptedWithoutOrder: number;
  ordered: number;
  declined: number;
  notPursued: number;
  superseded: number;
  undecided: number;
  summaryLabel: string;
};

export type CommercialJourneyTransport = {
  offerSummary: CommercialJourneyOfferSummaryTransport;
  actionable: CommercialJourneyItemTransport[];
  waiting: CommercialJourneyItemTransport[];
  actionableCount: number;
  waitingCount: number;
  orderCount: number;
  nextAction: string;
  nextActionLabel: string;
  nextActionHref: string | null;
  needsAttention: boolean;
  attentionLabel: string | null;
  /** NEW | OPEN | REOPENED | CLOSED */
  phase: string;
  phaseLabel: string;
  phaseAt: string | null;
  administrativeNote: string | null;
};

/** Server summary of the whole request overview; null when absent. */
export type RequestOverviewSummaryTransport = {
  total: number | null;
  needsAttention: number | null;
  noOffer: number | null;
  commerciallyOpen: number | null;
  commerciallyClosed: number | null;
  newCount: number | null;
  inReview: number | null;
  waitingCustomer: number | null;
  readyForQuote: number | null;
  blocked: number | null;
  cancelled: number | null;
};

export type RequestOverviewTransport = {
  summary: RequestOverviewSummaryTransport | null;
  requests: RequestListItemTransport[];
};

export type RequestLinkedOfferTransport = {
  quoteSnapshotId: string;
  kind: "PRODUCT" | "ASSEMBLY";
  kindLabel: string;
  /** Present when the server names the assembly that owns this quote. */
  assemblyId?: string | null;
  productCode: string;
  productLabel: string | null;
  /** The frozen quote's inscription; null when the server sends none or an empty one. */
  inscription: string | null;
  reference: string | null;
  stage?: string | null;
  stageLabel: string | null;
  createdAt?: string | null;
  superseded: boolean;
  needsAttention?: boolean;
  attentionLabel: string | null;
  nextAction?: string | null;
  grossDisplay?: string | null;
  currency?: string | null;
  orderSnapshotId: string | null;
  disposition?: string | null;
  dispositionLabel?: string | null;
  decisionRequired?: boolean;
  resumable?: boolean;
} & OfferCommercialStatusTransport;

export type RequestAssemblyWorkTransport = {
  assemblyId: string;
  label: string;
  stage: string;
  stageLabel: string;
  quoteGrossPrice: number | null;
  currency: string | null;
  quoteSnapshotId: string | null;
  orderSnapshotId: string | null;
  hasProduction: boolean;
  executionPlanId: string | null;
  revisionPending: boolean;
  membersEditable: boolean;
};

export type RequestAttachmentTransport = {
  attachmentId: string;
  originalFileName: string;
  sizeLabel: string;
  createdAt: string;
  downloadHref: string;
};

export type RequestInstallationReasonTransport = {
  id: string;
  label: string;
};

export type RequestInstallationScopeTransport = {
  label: string;
  eicCompleteness: string | null;
  commercialCompleteness: string | null;
  commercialNetPrice: number | null;
  commercialGrossPrice: number | null;
  commercialVatPercent: number | null;
  incompleteReasons: RequestInstallationReasonTransport[];
  ownerInternalCostLabel: string | null;
  ownerInternalCostTotal: number | null;
  electricalCostLabel?: string | null;
  electricalCostTotal?: number | null;
  electricalCostDeliberateZero?: boolean;
};

export type RequestInstallationOfferTransport = {
  capabilityId: string;
  selected: boolean;
  label: string;
  mode: string | null;
  orgConfigured: boolean;
  orgOfferMode: string | null;
  canSelectNew: boolean;
  canChangeSelection: boolean;
  canChangeMode: boolean;
  selectionLocked: boolean;
  showModeControl: boolean;
  availableModes: string[];
  persistedSelectionPreserved: boolean;
  persistedModeIncompatible: boolean;
};

export type RequestPatchInput = {
  optionalScopeIds?: string[];
  siteInstallationMode?: string | null;
  confirmDeleteInstallationFacts?: boolean;
};

export type RequestInstallationFactsTransport = {
  version: number;
  siteName: string | null;
  street: string;
  city: string;
  county: string | null;
  postalCode: string | null;
  contactName: string | null;
  contactPhone: string | null;
  accessNotes: string | null;
  measurementStatus: string;
  mountingSurfaceWidthMm: number | null;
  mountingSurfaceHeightMm: number | null;
  installationElevationMm: number | null;
  facadeType: string;
  facadeOtherNote: string | null;
  fixingMethod: string;
  fixingOtherNote: string | null;
  siteElectrical: string;
  crewSize: number | null;
  plannedDurationHours: number | null;
};

export type RequestDetailTransport = {
  requestId: string;
  title: string;
  reference: string | null;
  description: string;
  customerId: string;
  customerDisplayName: string | null;
  status: string | null;
  statusLabel: string;
  commercialProgress: string | null;
  commercialProgressLabel: string | null;
  createdAt: string | null;
  nextAction: string;
  nextActionLabel: string;
  /** Server target of the request-level next action, identical to the request overview row. */
  nextActionHref: string | null;
  linkedQuoteSnapshotId: string | null;
  linkedQuoteProductCode: string | null;
  canUploadAttachments: boolean;
  linkedOffers: RequestLinkedOfferTransport[];
  linkedQuoteIds: string[];
  linkedQuoteProductCodes: string[];
  assemblies: RequestAssemblyWorkTransport[];
  linkedAssemblyId: string | null;
  canStartAdditionalWork: boolean;
  attachments: RequestAttachmentTransport[];
  installationOffer: RequestInstallationOfferTransport | null;
  installationScope: RequestInstallationScopeTransport | null;
  installationFacts: RequestInstallationFactsTransport | null;
  canWriteInstallationFacts: boolean;
  canWriteInstallationPrice: boolean;
  commercial?: CommercialRequestTransport | null;
  journey: CommercialJourneyTransport | null;
  installationObligation: RequestInstallationObligationTransport | null;
};

export type RequestInstallationObligationTransport = {
  mode: "COMMON";
  holderOrderSnapshotId: string;
  sharedInstallationNet: number;
  documentSumNet: number;
  duplicatedInstallationNet: number;
  consolidatedObligationNet: number;
  decidedByLabel: string;
  decidedAt: string;
};

export type CommercialActorTransport = {
  displayName: string;
  role: string;
  roleLabel: string;
  accountId: string | null;
};

export type CommercialAuditEventTransport = {
  eventId: string;
  eventKind: string;
  eventKindLabel: string;
  quoteSnapshotId: string | null;
  disposition: string | null;
  dispositionLabel: string | null;
  reason: string;
  occurredAt: string;
  actor: CommercialActorTransport;
  operationId: string;
  correlationId: string;
};

export type CommercialOfferViewTransport = {
  quoteSnapshotId: string;
  disposition: string | null;
  dispositionLabel: string | null;
  commerciallyResolved: boolean;
  resolutionSource: string;
  outstandingOrderObligation: boolean;
  decisionRequired: boolean;
  resumable: boolean;
  history: CommercialAuditEventTransport[];
};

export type CommercialRequestTransport = {
  state: string;
  stateLabel: string;
  revision: number;
  closedAt: string | null;
  closedBy: CommercialActorTransport | null;
  closeReason: string | null;
  reopenedAt: string | null;
  reopenedBy: CommercialActorTransport | null;
  reopenReason: string | null;
  offers: CommercialOfferViewTransport[];
  availableActions: string[];
  blockingReasons: Array<{ code: string; label: string; quoteSnapshotId: string | null }>;
  outstandingAcceptedWithoutOrder: Array<{ quoteSnapshotId: string; label: string }>;
  unresolvedQuoteSnapshotIds: string[];
  canClose: boolean;
  canReopen: boolean;
  canSaveDecisions: boolean;
  canCreateQuote: boolean;
  timeline: CommercialAuditEventTransport[];
};

export type CatalogProductTransport = {
  code: string;
  label: string;
  description: string;
  familyLabel: string | null;
  categoryLabel: string | null;
};

export type QuoteKindTransport = "PRODUCT" | "ASSEMBLY";

export type QuoteListItemTransport = {
  quoteSnapshotId: string;
  kind: QuoteKindTransport;
  kindLabel: string;
  assemblyId: string | null;
  sectionCount: number;
  superseded: boolean;
  grossDisplay: string | null;
  currency: string | null;
  productCode: string;
  productLabel: string;
  reference: string;
  inscription: string;
  customerDisplayName: string | null;
  stage: string | null;
  stageLabel: string;
  createdAt: string | null;
  nextAction: string;
  nextActionLabel: string;
  needsAttention: boolean;
  attentionLabel: string | null;
  requestId: string | null;
  requestReference: string | null;
  orderSnapshotId: string | null;
  disposition?: string | null;
  dispositionLabel?: string | null;
} & OfferCommercialStatusTransport;

export type AssemblyQuoteSectionTransport = {
  memberId: string;
  roleLabel: string;
  productLabel: string;
  inscription: string;
  netPrice: number;
  vatPercent: number;
  vatAmount: number;
  grossPrice: number;
  currency: string;
};

export type AssemblyQuoteCostTransport = {
  sourceLabel: string;
  sections: {
    memberId: string;
    roleLabel: string;
    total: number;
    currency: string;
    completeness: string;
    completenessLabel: string;
  }[];
  production: {
    total: number;
    currency: string;
    completeness: string;
    completenessLabel: string;
    unpricedOperations: { processLabel: string; missingInputs: string[] }[];
  } | null;
  productionPending: boolean;
};

export type AssemblyQuoteTransport = {
  item: QuoteListItemTransport;
  label: string;
  assemblyId: string;
  requestId: string | null;
  superseded: boolean;
  sections: AssemblyQuoteSectionTransport[];
  serviceSection: {
    label: string;
    netPrice: number;
    vatAmount: number;
    grossPrice: number;
    currency: string;
    electricalLabel?: string | null;
  } | null;
  totals: { netPrice: number; vatAmount: number; grossPrice: number; currency: string };
  orderSnapshotId: string | null;
  /** Present only for owners; null when the evidence cannot be traced. */
  internalCost: AssemblyQuoteCostTransport | null | undefined;
  /** Server dry run of accepting this exact snapshot; absent or malformed means not acceptable. */
  acceptance: {
    canAccept: boolean;
    reason: string | null;
    /** AUD-PRICING-002 · told by the server only to a role that may read internal cost. */
    incompleteCostExceptionRequired: boolean;
  };
  /** Recorded Owner exception of an accepted quote; Owner scope only. */
  incompleteCostAcceptance: { reason: string; acceptedAt: string | null } | null;
};

export type JobListItemTransport = {
  jobId: string;
  kind: string;
  kindLabel: string;
  productCode: string;
  productLabel: string;
  inscription: string;
  memberLabels: string[];
  customerId: string | null;
  customerDisplayName: string | null;
  requestId: string | null;
  stage: string;
  stageLabel: string;
  nextAction: string;
  nextActionLabel: string;
  priority: string;
  priorityLabel: string;
  targetDate: string | null;
  targetDateLabel: string;
  planningEditable: boolean;
  overdue: boolean;
  needsAttention: boolean;
  attentionLabel: string | null;
  /** Open plus acknowledged reports on this job; absent or 0 when the server sends none. */
  activeIssueCount?: number;
  progressLabel: string | null;
  /** Operation counts of the execution plan, when the server sends them; never derived from text. */
  completedCount?: number | null;
  taskCount?: number | null;
  inProgressCount?: number | null;
  createdAt: string | null;
  releaseSnapshotId: string | null;
  planId: string | null;
  orderSnapshotId: string;
};

/** Server summary of the whole job overview; null when the payload carries none. */
export type JobOverviewSummaryTransport = {
  total: number | null;
  active: number | null;
  inExecution: number | null;
  needsAttention: number | null;
  completed: number | null;
};

export type JobOverviewTransport = {
  summary: JobOverviewSummaryTransport | null;
  jobs: JobListItemTransport[];
};

export type OperatorCandidateTransport = {
  personId: string;
  displayName: string;
  pinConfigured: boolean;
  availabilityLabel: string;
};

export type OperatorSessionTransport = {
  personId: string;
  displayName: string;
};

export type InboxTaskLane =
  | "in_progress_mine"
  | "available_ready"
  | "available_needs_provider"
  | "waiting_operator"
  | "waiting_dependencies"
  | "blocked_no_executor"
  | "blocked_material";

export type InboxTaskTransport = {
  taskId: string;
  planId: string;
  jobId: string | null;
  processLabel: string;
  scopeLabel: string;
  statusLabel: string;
  productLabel: string;
  inscription: string;
  customerDisplayName: string;
  seqLabel: string;
  waitingForLabels: string[];
  requiredCapabilityLabel: string | null;
  providerLabel: string | null;
  canClaimStart: boolean;
  requiresProvider: boolean;
  lane: InboxTaskLane;
  materialBlockLabel: string | null;
};

export type MaterialLineTransport = {
  resourceId: string;
  label: string;
  status: string;
  statusLabel: string;
};

export type EligibleProviderTransport = {
  id: string;
  kind: string;
  kindLabel: string;
  label: string;
};

export type PlannedResourceTransport = {
  resourceId: string;
  label: string;
  plannedQuantity: number;
  unit: string;
};

export type ActualConsumptionTransport = {
  resourceId: string;
  label: string;
  actualQuantity: number;
  unit: string;
  note: string | null;
};

export type ExecutionTaskCompletionInput = {
  completedQuantity?: number;
  note?: string;
  actualConsumption?: Array<{
    resourceId: string;
    actualQuantity: number;
  }>;
  actualDurationMinutes?: number;
};

export type MachineRunTransport = {
  machineRunId: string;
  machineProviderLabel: string;
  startedAtLabel: string;
  durationMinutes: number | null;
  durationLabel: string | null;
  active: boolean;
};

export type ExecutionTimeSummaryTransport = {
  plannedKnownLabel: string;
  actualKnownLabel: string;
};

export type ExecutionTaskTransport = {
  taskId: string;
  processLabel: string;
  scopeLabel: string;
  seqLabel: string;
  status: string;
  statusLabel: string;
  assignmentLabel: string;
  providerBindingState?: string | null;
  providerBindingSource?: string | null;
  providerBindingLabel?: string | null;
  requiresProvider: boolean;
  requiredCapabilityId: string | null;
  requiredCapabilityLabel: string | null;
  canAssign: boolean;
  canAssignProvider: boolean;
  canClaimStart: boolean;
  canLeave?: boolean;
  activeParticipantsLabel?: string;
  completionParticipationBlock?: string | null;
  participants?: { personId: string; label: string; active: boolean }[];
  canComplete: boolean;
  requiresCompletedQuantity: boolean;
  plannedQuantity: number | null;
  plannedQuantityLabel: string | null;
  completedQuantityLabel: string | null;
  varianceLabel: string | null;
  waitingFor: string[];
  dependsOnLabels: string[];
  eligibleProviders: EligibleProviderTransport[];
  /** People the server finds eligible for the task's capability; null when the payload does not carry the list. */
  eligibleExecutors?: { id: string; label: string }[] | null;
  startBlockReason: string | null;
  operatorRelation: string | null;
  startedByLabel: string | null;
  executorLabel: string | null;
  canRecordActualConsumption: boolean;
  plannedResources: PlannedResourceTransport[];
  actualConsumption: ActualConsumptionTransport[];
  plannedEffortMinutes: number | null;
  plannedTimeLabel: string;
  actualDurationMinutes: number | null;
  actualDurationLabel: string;
  timeVarianceMinutes: number | null;
  timeVarianceLabel: string | null;
  machineRuns: MachineRunTransport[];
  machineRunTotalMinutes: number | null;
  machineRunTotalLabel: string | null;
  canStartMachineRun: boolean;
  canStopMachineRun: boolean;
  completionBlockedByActiveMachineRun: boolean;
  activeMachineRunLabel: string | null;
  activeMachineRunStartedLabel: string | null;
  materialBlockLabel?: string | null;
  /** Roles that can confirm the material when the operation is blocked (from the server). */
  materialBlockResolverLabel?: string | null;
  materialLines?: MaterialLineTransport[];
  executionMode?: string;
  externalProviderLabel?: string | null;
  handedOffAt?: string | null;
  returnedAt?: string | null;
  canExternalize?: boolean;
  canAssignExternalProvider?: boolean;
  canHandOffExternal?: boolean;
  canRecordExternalReturn?: boolean;
  externalBlockLabel?: string | null;
  qualityControl?: boolean;
  latestQualityResult?: "PASS" | "FAIL" | null;
  qualityAttemptCount?: number;
  qualityAttempts?: QualityAttemptTransport[];
  reworkEpisodes?: ReworkEpisodeTransport[];
  openReworkEpisode?: ReworkEpisodeTransport | null;
  canRecordQualityPass?: boolean;
  canRecordQualityFail?: boolean;
  canCloseReworkEpisode?: boolean;
  qualityBlockLabel?: string | null;
};

export type QualityAttemptTransport = {
  attemptSeq: number;
  result: "PASS" | "FAIL";
  note: string | null;
  recordedAt: string;
};

export type ReworkEpisodeTransport = {
  episodeSeq: number;
  status: "OPEN" | "CLOSED";
  correctionNote: string | null;
  closedAt: string | null;
};

export type ExecutionPlanProgressTransport = {
  total: number;
  completed: number;
  inProgress: number;
  outside: number;
  planned: number;
  waitingDependencies: number;
  noProvider: number;
  varianceCount: number;
};

export type SiteInstallationOperationalTransport = {
  providerModeLabel: string;
  siteName: string | null;
  street: string;
  city: string;
  surfaceTypeLabel: string;
  surfaceOtherNote: string | null;
  mountingSurfaceWidthMm: number | null;
  mountingSurfaceHeightMm: number | null;
  fixingMethodLabel: string;
  fixingOtherNote: string | null;
  installationElevationMm: number | null;
  siteElectricalLabel: string;
  accessNotes: string | null;
  contactName: string | null;
  contactPhone: string | null;
  crewSize: number | null;
  plannedDurationHours: number | null;
};

export type ExecutionPlanTransport = {
  planId: string;
  productLabel: string;
  inscription: string;
  priorityLabel: string | null;
  targetDateLabel: string | null;
  statusLabel: string;
  progressLabel: string;
  progress: ExecutionPlanProgressTransport | null;
  sourceSnapshotId: string;
  jobId: string | null;
  tasks: ExecutionTaskTransport[];
  externalProviderChoices: Array<{ providerId: string; name: string }>;
  timeSummary: ExecutionTimeSummaryTransport | null;
  siteInstallation: SiteInstallationOperationalTransport | null;
  canConfirmMaterial?: boolean;
};

export type PlanningWorkloadTaskTransport = {
  taskId: string;
  executionPlanId: string;
  status: string;
  statusLabel: string;
  processLabel: string;
  requiredCapabilityLabel: string;
  productLabel: string;
  inscription: string;
  scopeLabel: string;
  customerDisplayName: string | null;
  priorityLabel: string;
  targetDateLabel: string;
  jobId: string | null;
  jobHref: string | null;
  executionHref: string;
  assignedProvider: { id: string; kind: string; label: string } | null;
  providerBindingState: string | null;
  providerBindingLabel: string | null;
  plannedEffortMinutes: number | null;
  requiresProvider: boolean;
  canEditEffort: boolean;
};

export type PlanningWorkloadProviderTransport = {
  provider: {
    kind: string;
    kindLabel: string;
    id: string;
    label: string;
  };
  knownQueuedMinutes: number;
  unknownEffortCount: number;
  tasks: PlanningWorkloadTaskTransport[];
};

export type PlanningWorkloadTransport = {
  canEditEffort: boolean;
  providers: PlanningWorkloadProviderTransport[];
  unassigned: PlanningWorkloadTaskTransport[];
  manual: PlanningWorkloadTaskTransport[];
};

export type ResourcesWriteState = "READY" | "NOT_IMPLEMENTED";

export type CostEvidenceQualifierTransport = {
  kind: string;
  label: string;
  unitLabel: string;
  value: number;
};

export type CostEvidenceRowTransport = {
  evidenceRowId: string | null;
  resourceId: string;
  resourceLabel: string;
  qualifierIdentity: string | null;
  qualifierLabel: string | null;
  qualifier: CostEvidenceQualifierTransport | null;
  amount: number | null;
  currency: string | null;
  unitLabel: string | null;
  amountDisplay: string | null;
  note: string | null;
  lastChangedAt: string | null;
  kindLabel: string | null;
  classificationLabel: string | null;
  sourceLabel: string | null;
  supplierLabel?: string | null;
  validFrom?: string | null;
  validUntil?: string | null;
};

export type OperationalServiceCapabilityTransport = {
  capabilityId: string;
  label: string;
  selectable: boolean;
  reserved: boolean;
  offerMode: string | null;
  offerModeLabel: string;
};

export type OperationalServicesAdminTransport = {
  canWrite: boolean;
  capabilities: OperationalServiceCapabilityTransport[];
};

export type ResourcesAdminTransport = {
  writeState: ResourcesWriteState;
  canEdit: boolean;
  rows: CostEvidenceRowTransport[];
};

export type CloudAccessMode = "cloud" | "single_plane";

/** V1 Organization Access: the four fixed roles (labels and capabilities come from the server). */
export type CloudMembershipRole = "owner" | "member" | "production" | "workshop";

export type CloudSessionUserTransport = {
  userId: string;
  email: string;
};

export type CloudSessionOrganizationTransport = {
  organizationId: string;
  displayName: string;
  slug: string;
  role: CloudMembershipRole | null;
};

export type CloudSessionMembershipTransport = {
  organizationId: string;
  displayName: string;
  slug: string;
  role: CloudMembershipRole;
  status: "ACTIVE" | "DISABLED";
};

export type CloudSessionTransport = {
  mode: CloudAccessMode;
  authConfigured: boolean;
  user: CloudSessionUserTransport | null;
  organization: CloudSessionOrganizationTransport | null;
  memberships: CloudSessionMembershipTransport[];
};
