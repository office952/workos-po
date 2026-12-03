import {
  presentProductSystem,
  projectNewWorkProductCatalog,
  type AcceptedProductionSnapshot,
  type DisplayLabelCatalog,
  type ExecutionPlanRecord,
  type InventoryItemDetail,
  type InventoryStockProjection,
  type Customer,
  type CustomerMutationResult,
  type CustomerProfilePatch,
  type CustomerRegistryProjection,
  type CustomerWorkspaceProjection,
  jobsForCustomer,
  projectCustomerRegistry,
  projectCustomerRegistryItem,
  projectCustomerWorkspace,
  quotesForCustomer,
  requestsForCustomer,
  type SellerMutationResult,
  type SellerProfile,
  type SellerProfileInput,
  type SellerProfileVersion,
  initializeSellerProfile,
  updateSellerProfile,
  type OfferingPolicy,
  type OfferingPolicyMode,
  type OfferingPolicyRules,
  type PriceApprovalRecord,
  type PriceApprovalStatus,
  diagnoseEligibility,
  type PeopleEligibilityContext,
  type PeopleRegistryProjection,
  type Person,
  type PersonEligibilityDiagnosis,
  type PersonMutationResult,
  type PersonProfilePatch,
  type PersonSkillMutationResult,
  type OperatorCandidate,
  type OperatorSessionRecord,
  type OperatorTaskInboxProjection,
  resolveEligiblePeople,
  type Skill,
  type SkillMutationResult,
  projectExecutionPlanView,
  projectOperatorTaskInbox,
  confirmMaterialReadiness,
  type MaterialReadinessConfirmation,
  type MaterialReadinessContext,
  type MaterialReadinessModeRecord,
  type MaterialConfirmationError,
  type ExternalExecutionProjection,
  type ExternalProductionHandoffModeRecord,
  type ExternalProductionProvider,
  type ExternalProviderMutationError,
  projectAssemblyJobOverviewItem,
  projectJobOverview,
  projectJobOverviewItem,
  planningMetadataIsEditable,
  parseOperationalPriority,
  parseTargetDate,
  type AssemblyOrderSnapshot,
  type AssemblyProductionSnapshot,
  type AssemblyQuoteSnapshot,
  type ConfirmedChildProduct,
  type JobPlanningMetadata,
  type QuoteOverviewItem,
  projectAssemblyQuoteOverviewItem,
  projectQuoteOverview,
  projectQuoteOverviewItem,
  supersededAssemblyQuoteIds,
  projectRequestAssemblyWork,
  projectRequestDetail,
  projectRequestOverview,
  projectRequestOverviewItem,
  commercialRequestReference,
  canUploadRequestAttachment,
  generateAttachmentId,
  projectRequestAttachment,
  MAX_REQUEST_ATTACHMENT_BYTES,
  type CommercialRequest,
  type CommercialRequestAttachment,
  type CommercialRequestLinkResult,
  type CommercialRequestMutationResult,
  type CommercialRequestStatus,
  type JobOverviewProjection,
  type QuoteOverviewProjection,
  type RequestAttachmentError,
  type RequestAttachmentProjection,
  type RequestAssemblyWork,
  type RequestDetailProjection,
  type RequestOverviewProjection,
  type SiteInstallationFactsMutationResult,
  type SiteInstallationFactsPatch,
  type OperationalServiceProviderMode,
  type OperationalServicesAdminProjection,
  type OrganizationServiceOfferMutationResult,
  type CommercialPolicyDraftValues,
  type CommercialPolicyResolution,
  type CommercialPolicyVersionRecord,
  type CatalogTreeNode,
  type PersistedProductEnablementVersion,
  type ProductEnablementDraft,
  type ProductEnablementResolution,
  type TechnicalSettingActor,
  type TechnicalSettingDraftValue,
  type PersistedTechnicalSettingVersion,
  type TechnicalSettingResolution,
  type ComponentTechnicalSettingDefinition,
  type FormulaActor,
  type FormulaDraftExpression,
  type PersistedFormulaVersion,
  type FormulaResolution,
  type OrderSnapshot,
  type QuoteAcceptanceDecision,
  type QuoteSnapshot,
  type QualityControlProjectionInput,
  type TaskCompletionInput,
  type TaskMutationResult,
  type IssueTransitionAction,
  type ProviderBindingStamp,
  projectResourcesAdministration,
  siteInstallationEvidenceFromRows,
  type CostEvidence,
  type ResourcesAdministrationWriteStats,
  type ResourcesAdminProjection,
  workcenterRegistry,
  type Machine,
  type MachineCreateInput,
  type MachinePatch,
  type ProviderMutationResult,
  type Workcenter,
  type WorkcenterCreateInput,
  type WorkcenterPatch,
  type WorkcenterRegistry,
} from "@workos-final/domain";
import {
  applyOperationalBootstrap,
  resolveProviderRegistry,
  resolveProviderRegistryKind,
  type ProviderRegistryKind,
} from "../cloud/bootstrapPolicy.js";
import {
  ensureOrganizationProviderFoundation,
  hasOrganizationProviderOwnership,
  loadOrganizationProviderRegistry,
  persistCreatedMachine,
  persistCreatedWorkcenter,
  persistUpdatedMachine,
  persistUpdatedWorkcenter,
} from "../workcenters/organizationProviderStore.js";
import type { BootstrapPolicy } from "../cloud/controlPlane.js";
import {
  applyMigrations,
  openSqliteDatabase,
  openSqliteDatabaseWithoutMigrations,
  resolveProductSystemSqlitePath,
  type SqliteDatabase,
} from "../persistence/sqlite.js";
import {
  createOrganizationProductDefinition,
  listOrganizationProductDefinitions,
  listPublishedOrganizationProductEditions,
  publishOrganizationProductDefinition,
  type StoredOrganizationProductDefinition,
} from "../product/organizationProductDefinitionStore.js";
import {
  getExecutionPlanByTaskId,
  getExecutionPlanBySnapshotId,
  getExecutionPlanRecord,
  insertExecutionPlanRecord,
  listOpenExecutionPlanRecords,
  persistAssignedExecutor,
  persistAssignedProvider,
  persistPlannedEffort,
  persistClaimAndStart,
  persistWorkLeave,
  persistUniqueProviderBinding,
  persistMachineRunStart,
  persistMachineRunStop,
  persistTaskComplete,
  persistTaskStart,
} from "../execution/store.js";
import { readActiveWorkTaskId } from "../execution/workSessionStore.js";
import {
  addTaskArtifact as storeAddTaskArtifact,
  addTaskDossierEntry as storeAddTaskDossierEntry,
  addJobArtifact as storeAddJobArtifact,
  linkTaskArtifact as storeLinkTaskArtifact,
  markTaskArtifactUsed as storeMarkTaskArtifactUsed,
  readActiveIssueCountByJobId,
  readJobFileArchive as storeReadJobFileArchive,
  readTaskArtifactDownload as storeReadTaskArtifactDownload,
  readTaskDossier as storeReadTaskDossier,
  transitionTaskIssue as storeTransitionTaskIssue,
} from "../execution/taskDossierStore.js";
import {
  persistQualityCorrectionClose,
  persistQualityFail,
  persistQualityPass,
  readQualityControlForPlan,
} from "../execution/qualityControlStore.js";
import {
  persistInventoryAdjustment,
  readInventoryItem,
  readInventoryProjection,
  type InventoryAdjustmentResult,
} from "../inventory/store.js";
import {
  getCustomer,
  listCustomers,
  persistCreatedCustomer,
  persistRenamedCustomer,
  persistRetiredCustomer,
  persistUpdatedCustomer,
} from "../customers/store.js";
import {
  getSellerProfile,
  listSellerProfileVersions,
  persistSellerProfile,
  readSellerProfile,
  readSellerProfileVersionNumber,
  saveSellerProfile,
  type SellerSaveResult,
} from "../seller/store.js";
import {
  decidePriceApproval,
  listOfferingPolicyVersions,
  listPriceApprovalEvents,
  listPriceApprovals,
  persistIncompleteCostAcceptance,
  readEffectiveOfferingPolicy,
  readIncompleteCostAcceptance,
  readLatestPriceApproval,
  readPriceApproval,
  requestPriceApproval,
  saveOfferingPolicy,
  type ApprovalDecisionResult,
  type ApprovalEvent,
  type ApprovalRequestResult,
  type OfferingPolicySaveResult,
} from "../commercial/offeringStore.js";
import {
  ensureTrustedWorkforce,
  getPerson,
  listPeople,
  persistAssignedPersonSkill,
  persistCreatedPerson,
  persistCreatedSkill,
  persistRenamedPerson,
  persistRenamedSkill,
  persistRetiredPerson,
  persistRetiredPersonSkill,
  persistRetiredSkill,
  persistUpdatedPerson,
  readPeopleEligibilityContext,
  runtimePeopleEligibilityContext,
  readPeopleRegistry,
  listSkills,
} from "../people/store.js";
import {
  identifyOperator,
  listOperatorCandidates,
  logoutOperatorSession,
  personHasOperatorPin,
  resolveOperatorSession,
  setOperatorPin,
  createDevOperatorSession,
} from "../operator/store.js";
import {
  getOrderSnapshot,
  getOrderSnapshotByQuoteSnapshotId,
  getQuoteAcceptanceBySnapshotId,
  getQuoteSnapshot,
  listOrderSnapshots,
  listQuoteSnapshots,
  insertOrderSnapshot,
  insertQuoteAcceptance,
  insertQuoteSnapshot,
} from "../commercial/store.js";
import {
  listCommercialPolicyVersions,
  persistCommercialPolicySave,
  resolveStoredCommercialPolicy,
  type CommercialPolicySaveResult,
} from "../commercial/policyStore.js";
import {
  listTechnicalSettingVersions,
  persistTechnicalSettingSave,
  resolveStoredTechnicalSettings,
  type TechnicalSettingSaveResult,
} from "../product/technicalSettingStore.js";
import {
  listFormulaVersions,
  persistFormulaSave,
  resolveStoredFormulas,
  type FormulaSaveResult,
} from "../product/formulaStore.js";
import {
  listProductEnablementVersions,
  persistProductEnablementSave,
  resolveStoredProductEnablement,
  type ProductEnablementSaveResult,
} from "../product/productEnablementStore.js";
import {
  currentOrganizationPresets,
  listOrganizationPresetRevisions,
  persistOrganizationPreset,
  visiblePresetHistory,
  type OrganizationPresetSaveInput,
  type OrganizationPresetSaveResult,
  type StoredOrganizationPreset,
} from "../catalog/presetStore.js";
import {
  listAssemblyOrders,
  listAssemblyQuotes,
  listRequestAssemblies,
  readAssemblyOrder,
  readAssemblyOrderByQuote,
  readAssemblyProductionByOrder,
  readAssemblyQuote,
  readConfirmedChild,
  readLatestAssemblyQuote,
  readAssemblyProductionBySnapshot,
  saveAssemblyProduction as persistAssemblyProduction,
} from "../assembly/store.js";
import { readJobPlanningMetadata, writeJobPlanningMetadata } from "../jobs/planningStore.js";
import {
  getAcceptedProductionSnapshot,
  getAcceptedProductionSnapshotByOrder,
  insertAcceptedProductionSnapshot,
} from "../production/store.js";
import {
  getCommercialRequest,
  getCommercialRequestAttachment,
  getCommercialRequestQuoteLinkByQuote,
  insertCommercialRequestAttachment,
  listCommercialRequestAttachments,
  listCommercialRequestQuoteLinks,
  listCommercialRequests,
  persistCommercialRequestQuoteLink,
  persistCreatedCommercialRequest,
  persistInstallationManualPrice,
  persistUpdatedCommercialRequest,
} from "../requests/store.js";
import { openVariantStages } from "../requests/variantStore.js";
import {
  decorateQuotesWithCommercial,
  projectStoredCommercialView,
  readCommercialLedger,
} from "../commercial/closureStore.js";
import {
  getInstallationFacts,
  persistUpdatedInstallationFacts,
  requestHasLinkedQuotes,
} from "../requests/installationFacts.js";
import {
  applyMaterialReadinessMode,
  readMaterialReadinessContext,
  readMaterialReadinessMode,
  upsertMaterialConfirmation,
} from "../execution/materialReadinessStore.js";
import {
  listJobMaterialRequests,
  readJobMaterialPreparation,
  recordJobMaterialDecision,
  type JobMaterialDecisionInput,
  type JobMaterialPreparation,
  type JobMaterialRequest,
} from "../materials/store.js";
import {
  createStoredExternalProductionProvider,
  externalProductionProjection,
  listExternalProductionProviders,
  persistAssignExternalProvider,
  persistHandOffExternalTask,
  persistMarkTaskExternal,
  persistRecordExternalReturn,
  readExternalProductionHandoffMode,
  updateStoredExternalProductionProvider,
  writeExternalProductionHandoffMode,
} from "../execution/externalProductionStore.js";
import {
  persistOrganizationServiceOffer,
  readOperationalServicesAdmin,
  readOrganizationServiceOffer,
} from "../operationalServices/store.js";
import {
  readRequestAttachmentBytes,
  removeRequestAttachmentFile,
  resolveDocumentsRoot,
  writeRequestAttachmentBytes,
  attachmentIntegrityMatches,
} from "../requests/attachmentStorage.js";
import { createProductSystemPresentationReuse } from "./presentationReuse.js";
import { createResourcesAdministrationReuse } from "./resourcesAdministrationReuse.js";
import {
  loadDisplayLabelCatalog,
  updateDisplayLabel,
  type DisplayLabelWriteResult,
} from "./store.js";
import {
  createInitialCostEvidence as persistInitialCostEvidence,
  listActiveCostEvidence as readActiveCostEvidence,
  supersedeCostEvidence as persistSupersededCostEvidence,
  type CostEvidenceWriteResult,
} from "../resources/store.js";
import {
  assertPlaneIdentity,
  bindOperationalPlaneIdentity,
  readOperationalPlaneIdentity,
} from "../cloud/planeIdentity.js";
import { countHistoricalWorksByCustomer } from "../customerDossier/counts.js";
import { customerLogoRef, listActiveCustomerLogos, readLatestCustomerLogoRevision } from "../customerDossier/logoStore.js";

export type AssemblyQuoteRecord = {
  item: QuoteOverviewItem;
  quote: AssemblyQuoteSnapshot;
  order: AssemblyOrderSnapshot | null;
  production: AssemblyProductionSnapshot | null;
  superseded: boolean;
  confirmedChildren: ConfirmedChildProduct[];
};

export type ProductSystemRuntime = {
  sqlitePath: string;
  documentsRoot: string;
  labels(): DisplayLabelCatalog;
  present(): ReturnType<typeof presentProductSystem>;
  updateDisplayLabel(
    entityKind: string,
    entityId: string,
    displayLabel: unknown,
    expectedRevision?: number,
  ): DisplayLabelWriteResult;
  acceptProductionSnapshot(snapshot: AcceptedProductionSnapshot): {
    created: boolean;
    snapshot: AcceptedProductionSnapshot;
  };
  readProductionSnapshot(snapshotId: string): AcceptedProductionSnapshot | null;
  readProductionReleaseByOrder(orderSnapshotId: string): AcceptedProductionSnapshot | null;
  listCommercialPolicyVersions(): CommercialPolicyVersionRecord[];
  resolveCommercialPolicy(): CommercialPolicyResolution;
  saveCommercialPolicy(values: CommercialPolicyDraftValues): CommercialPolicySaveResult;
  listTechnicalSettingVersions(): PersistedTechnicalSettingVersion[];
  resolveTechnicalSettings(options?: {
    readonly requiredDefinitions?: readonly ComponentTechnicalSettingDefinition[];
  }): TechnicalSettingResolution;
  saveTechnicalSettings(
    drafts: readonly TechnicalSettingDraftValue[],
    actor: TechnicalSettingActor,
  ): TechnicalSettingSaveResult;
  listFormulaVersions(): PersistedFormulaVersion[];
  resolveFormulas(): FormulaResolution;
  saveFormulas(
    drafts: readonly FormulaDraftExpression[],
    actor: FormulaActor,
  ): FormulaSaveResult;
  listProductEnablementVersions(): PersistedProductEnablementVersion[];
  resolveProductEnablement(): ProductEnablementResolution;
  saveProductEnablement(
    drafts: readonly ProductEnablementDraft[],
    actorUserId: string | null,
  ): ProductEnablementSaveResult;
  listOrganizationPresets(
    templateCode: string | null,
    actorRole: "owner" | "member",
  ): StoredOrganizationPreset[];
  readOrganizationPresetHistory(
    presetId: string,
    actorRole: "owner" | "member",
  ): StoredOrganizationPreset[];
  saveOrganizationPreset(
    input: OrganizationPresetSaveInput,
  ): OrganizationPresetSaveResult;
  presentNewWorkCatalog(): CatalogTreeNode[];
  listOrganizationProductDefinitions(): StoredOrganizationProductDefinition[];
  createOrganizationProductDefinition(input: {
    label: string;
    componentTypeIds: readonly string[];
    fixedValues: Record<string, string | number | boolean | null>;
    code?: string;
  }): ReturnType<typeof createOrganizationProductDefinition>;
  publishOrganizationProductDefinition(
    definitionId: string,
  ): ReturnType<typeof publishOrganizationProductDefinition>;
  persistQuoteSnapshot(snapshot: QuoteSnapshot): {
    created: boolean;
    snapshot: QuoteSnapshot;
  };
  readQuoteSnapshot(quoteSnapshotId: string): QuoteSnapshot | null;
  persistQuoteAcceptance(decision: QuoteAcceptanceDecision): {
    created: boolean;
    decision: QuoteAcceptanceDecision;
  };
  readQuoteAcceptance(quoteSnapshotId: string): QuoteAcceptanceDecision | null;
  persistOrderSnapshot(snapshot: OrderSnapshot): {
    created: boolean;
    snapshot: OrderSnapshot;
  };
  readOrderSnapshot(orderSnapshotId: string): OrderSnapshot | null;
  readOrderSnapshotByQuote(quoteSnapshotId: string): OrderSnapshot | null;
  persistExecutionPlan(record: ExecutionPlanRecord): {
    created: boolean;
    record: ExecutionPlanRecord;
  };
  readExecutionPlan(planId: string): ExecutionPlanRecord | null;
  readExecutionPlanBySnapshot(snapshotId: string): ExecutionPlanRecord | null;
  readExecutionPlanByTaskId(taskId: string): ExecutionPlanRecord | null;
  listOpenExecutionPlans(): ExecutionPlanRecord[];
  assignExecutionTaskProvider(
    taskId: string,
    providerId: string,
    stamp?: ProviderBindingStamp | null,
  ): TaskMutationResult;
  setExecutionTaskPlannedEffort(
    taskId: string,
    plannedEffortMinutes: unknown,
  ): TaskMutationResult;
  assignExecutionTaskExecutor(taskId: string, personId: string): TaskMutationResult;
  startExecutionTask(taskId: string): TaskMutationResult;
  claimAndStartExecutionTask(
    taskId: string,
    personId: string,
    stamp?: ProviderBindingStamp | null,
  ): TaskMutationResult;
  leaveExecutionWork(taskId: string, personId: string, at: string): TaskMutationResult;
  bindUniqueExecutionProvider(
    taskId: string,
    stamp: ProviderBindingStamp,
  ): TaskMutationResult;
  readTaskDossier(taskId: string): ReturnType<typeof storeReadTaskDossier>;
  addTaskDossierEntry(
    taskId: string,
    kind: "INSTRUCTION" | "OBSERVATION" | "ISSUE_REPORT",
    body: unknown,
    actor: { accountId: string; operatorId: string | null },
    createdAt: string,
    reasonCode?: unknown,
  ): ReturnType<typeof storeAddTaskDossierEntry>;
  transitionTaskIssue(
    taskId: string,
    entryId: string,
    action: IssueTransitionAction,
    actor: { accountId: string; operatorId: string | null },
    occurredAt: string,
  ): ReturnType<typeof storeTransitionTaskIssue>;
  addTaskArtifact(
    taskId: string,
    input: {
      originalFileName: string;
      mimeType: string | null;
      bytes: Uint8Array;
      supersedesArtifactId?: string | null;
      purpose?: unknown;
      note?: unknown;
    },
    actor: { accountId: string; operatorId: string | null },
    uploadedAt: string,
  ): ReturnType<typeof storeAddTaskArtifact>;
  linkTaskArtifact(
    taskId: string,
    artifactId: string,
    actor: { accountId: string; operatorId: string | null },
    linkedAt: string,
  ): ReturnType<typeof storeLinkTaskArtifact>;
  markTaskArtifactUsed(
    taskId: string,
    artifactId: string,
    actor: { accountId: string; operatorId: string | null },
    usedAt: string,
  ): ReturnType<typeof storeMarkTaskArtifactUsed>;
  readTaskArtifactDownload(artifactId: string): ReturnType<typeof storeReadTaskArtifactDownload>;
  readJobFileArchive(jobId: string): ReturnType<typeof storeReadJobFileArchive>;
  addJobArtifact(
    jobId: string,
    input: {
      originalFileName: string;
      mimeType: string | null;
      bytes: Uint8Array;
      supersedesArtifactId?: string | null;
      purpose?: unknown;
      note?: unknown;
    },
    actor: { accountId: string; operatorId: string | null },
    uploadedAt: string,
  ): ReturnType<typeof storeAddJobArtifact>;
  materialReadinessContext(): MaterialReadinessContext;
  readMaterialReadiness(): MaterialReadinessModeRecord;
  setMaterialReadinessMode(
    mode: string,
    actorId: string,
    updatedAt: string,
  ):
    | { ok: true; record: MaterialReadinessModeRecord; alreadyApplied: boolean }
    | { ok: false; error: "invalid_mode" };
  confirmExecutionMaterial(input: {
    taskId: string;
    resourceId: string;
    status: string;
    confirmedBy: string;
    confirmedAt: string;
  }):
    | { ok: true; confirmation: MaterialReadinessConfirmation; alreadyApplied: boolean }
    | { ok: false; error: MaterialConfirmationError };
  readJobMaterialPreparation(jobId: string): JobMaterialPreparation | null;
  decideJobMaterial(
    input: Omit<JobMaterialDecisionInput, "organizationId" | "record">,
  ): ReturnType<typeof recordJobMaterialDecision> |
    { ok: false; error: "job_not_found" | "plan_missing" };
  listJobMaterialRequests(): JobMaterialRequest[];
  externalProductionContext(): ExternalExecutionProjection;
  readExternalProductionHandoff(): ExternalProductionHandoffModeRecord;
  setExternalProductionHandoffMode(
    mode: string,
    actorId: string,
    updatedAt: string,
  ):
    | { ok: true; record: ExternalProductionHandoffModeRecord; alreadyApplied: boolean }
    | { ok: false; error: "invalid_mode" };
  listExternalProductionProviders(): ExternalProductionProvider[];
  createExternalProductionProvider(
    name: unknown,
    actorId: string,
    createdAt: string,
  ):
    | { ok: true; provider: ExternalProductionProvider }
    | { ok: false; error: ExternalProviderMutationError };
  updateExternalProductionProvider(
    providerId: string,
    patch: { name?: unknown; active?: unknown },
  ):
    | { ok: true; provider: ExternalProductionProvider; alreadyApplied: boolean }
    | { ok: false; error: ExternalProviderMutationError | "invalid_payload" };
  markExecutionTaskExternal(taskId: string, actorId: string, markedAt: string): TaskMutationResult;
  assignExternalProductionProvider(taskId: string, providerId: string): TaskMutationResult;
  handOffExternalExecutionTask(
    taskId: string,
    actorId: string,
    handedOffAt: string,
  ): TaskMutationResult;
  recordExternalExecutionReturn(
    taskId: string,
    actorId: string,
    returnedAt: string,
  ): TaskMutationResult;
  completeExecutionTask(
    taskId: string,
    input?: TaskCompletionInput,
    actorPersonId?: string | null,
  ): TaskMutationResult;
  qualityControlProjection(
    planId: string,
    viewerIsOwner: boolean,
  ): QualityControlProjectionInput;
  recordQualityFail(
    taskId: string,
    actorPersonId: string,
    note: unknown,
    recordedAt: string,
  ): TaskMutationResult;
  recordQualityPass(
    taskId: string,
    actorPersonId: string,
    note: unknown,
    recordedAt: string,
  ): TaskMutationResult;
  closeQualityReworkEpisode(
    taskId: string,
    correctionNote: unknown,
    closedBy: string,
    closedAt: string,
  ): TaskMutationResult;
  startMachineRun(taskId: string, personId: string): TaskMutationResult;
  stopMachineRun(machineRunId: string, personId: string): TaskMutationResult;
  listOperatorCandidates(): OperatorCandidate[];
  setOperatorPin(
    personId: string,
    pin: string,
    confirmPin: string,
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  identifyOperator(
    personId: string,
    pin: string,
  ): Promise<
    | {
        ok: true;
        person: Person;
        session: OperatorSessionRecord;
        rawToken: string;
      }
    | { ok: false; error: string }
  >;
  createDevOperatorSession(env?: NodeJS.ProcessEnv):
    | {
        ok: true;
        person: Person;
        session: OperatorSessionRecord;
        rawToken: string;
      }
    | { ok: false; error: string };
  resolveOperatorSession(rawToken: string | undefined | null):
    | {
        ok: true;
        person: Person;
        session: OperatorSessionRecord;
      }
    | { ok: false; error: string };
  logoutOperatorSession(rawToken: string | undefined | null): void;
  personHasOperatorPin(personId: string): boolean;
  getOperatorTaskInbox(personId: string): OperatorTaskInboxProjection | null;
  activeWorkTaskId(personId: string): string | null;
  readInventory(): InventoryStockProjection;
  readInventoryItem(resourceId: string): InventoryItemDetail | null;
  recordInventoryAdjustment(
    resourceId: string,
    quantityDelta: number,
    note?: string,
  ): InventoryAdjustmentResult;
  listActiveCostEvidence(): CostEvidence[];
  resourcesAdministration(): ResourcesAdminProjection;
  supersedeCostEvidence(
    evidenceRowId: string,
    amount: unknown,
    note: unknown,
    extras?: {
      supplierLabel?: unknown;
      validFrom?: unknown;
      validUntil?: unknown;
    },
  ): CostEvidenceWriteResult;
  createInitialCostEvidence(input: {
    resourceId: string;
    amount: unknown;
    note?: unknown;
    when?: unknown;
    supplierLabel?: unknown;
    validFrom?: unknown;
    validUntil?: unknown;
  }): CostEvidenceWriteResult;
  listPeople(): Person[];
  getPerson(personId: string): Person | null;
  listPeopleRegistry(): PeopleRegistryProjection;
  listSkills(): Skill[];
  peopleEligibilityContext(): PeopleEligibilityContext | null;
  readEligibility(capabilityId: string): {
    eligiblePeople: Array<{ personId: string; displayName: string }>;
    diagnoses: readonly PersonEligibilityDiagnosis[];
  };
  createSkill(input: {
    code: string;
    displayLabel: string;
    description?: string | null;
  }): SkillMutationResult;
  renameSkill(skillId: string, displayLabel: string): SkillMutationResult;
  retireSkill(skillId: string): SkillMutationResult;
  assignPersonSkill(personId: string, skillId: string): PersonSkillMutationResult;
  retirePersonSkill(personId: string, skillId: string): PersonSkillMutationResult;
  updatePerson(personId: string, patch: PersonProfilePatch): PersonMutationResult;
  materializeTrustedWorkforce(): void;
  listCustomers(): Customer[];
  getCustomer(customerId: string): Customer | null;
  listCustomerRegistry(): CustomerRegistryProjection;
  readCustomerWorkspace(customerId: string): CustomerWorkspaceProjection | null;
  getSellerProfile(): SellerProfile | null;
  bootstrapPolicy: BootstrapPolicy | null;
  providerRegistry: WorkcenterRegistry;
  providerRegistryKind: ProviderRegistryKind;
  /** Fixture/platform write without history (tests, synthetic seeds). Operators use saveSellerProfile. */
  updateSellerProfile(input: SellerProfileInput): SellerMutationResult;
  saveSellerProfile(
    input: SellerProfileInput,
    actor: { userId: string; label: string },
    expectedVersion: number | null,
  ): SellerSaveResult;
  readSellerProfileVersion(): number;
  listSellerProfileVersions(): SellerProfileVersion[];
  readOfferingPolicy(): OfferingPolicy;
  listOfferingPolicyVersions(): OfferingPolicy[];
  saveOfferingPolicy(
    input: { mode: OfferingPolicyMode; rules: OfferingPolicyRules },
    actor: { userId: string; label: string },
    expectedVersion: number,
  ): OfferingPolicySaveResult;
  readLatestPriceApproval(requestId: string, productCode: string, variantId?: string | null): PriceApprovalRecord | null;
  readPriceApproval(approvalId: string): PriceApprovalRecord | null;
  listPriceApprovals(options?: { status?: PriceApprovalStatus; limit?: number }): PriceApprovalRecord[];
  listPriceApprovalEvents(approvalId: string): ApprovalEvent[];
  requestPriceApproval(
    input: Omit<Parameters<typeof requestPriceApproval>[1], "subject"> & {
      requestId: string;
      productCode: string;
      variantId?: string | null;
    },
    actor: { userId: string; label: string },
  ): ApprovalRequestResult;
  decidePriceApproval(
    approvalId: string,
    decision: "APPROVED" | "REJECTED",
    reason: string | null,
    actor: { userId: string; label: string },
  ): ApprovalDecisionResult;
  readOperationalServicesAdmin(): OperationalServicesAdminProjection;
  updateOrganizationServiceOffer(
    capabilityId: string,
    offerMode: string,
  ): OrganizationServiceOfferMutationResult;
  listJobOverview(): JobOverviewProjection;
  readAssemblyOrder(orderSnapshotId: string): AssemblyOrderSnapshot | null;
  readAssemblyProductionBySnapshot(snapshotId: string): AssemblyProductionSnapshot | null;
  readAssemblyProductionForOrder(orderSnapshotId: string): AssemblyProductionSnapshot | null;
  saveAssemblyProduction(snapshot: AssemblyProductionSnapshot): void;
  updateJobPlanning(
    jobId: string,
    patch: { priority?: unknown; targetDate?: unknown },
    updatedAt: string,
  ):
    | { ok: true; alreadyApplied: boolean }
    | {
        ok: false;
        error:
          | "not_found"
          | "invalid_payload"
          | "invalid_priority"
          | "invalid_target_date"
          | "planning_readonly";
      };
  /** Oferte registry: standalone product quotes and assembly quotes in one projection. */
  listQuoteOverview(): QuoteOverviewProjection;
  readAssemblyQuoteRecord(quoteSnapshotId: string): AssemblyQuoteRecord | null;
  listRequestOverview(): RequestOverviewProjection;
  readCommercialRequest(requestId: string): CommercialRequest | null;
  readRequestDetail(requestId: string): RequestDetailProjection | null;
  readRequestAssemblyWork(requestId: string): RequestAssemblyWork[];
  listRequestAttachments(requestId: string): RequestAttachmentProjection[] | null;
  createRequestAttachment(
    requestId: string,
    input: {
      originalFileName: string;
      mimeType: string | null;
      bytes: Uint8Array;
    },
  ):
    | { ok: true; attachment: RequestAttachmentProjection }
    | { ok: false; error: RequestAttachmentError };
  readRequestAttachmentDownload(
    requestId: string,
    attachmentId: string,
  ):
    | {
        ok: true;
        attachment: CommercialRequestAttachment;
        bytes: Uint8Array;
      }
    | { ok: false; error: RequestAttachmentError };
  createCommercialRequest(
    customerId: string,
    title: string,
    description: string,
  ): CommercialRequestMutationResult;
  updateCommercialRequest(
    requestId: string,
    patch: {
      title?: string;
      description?: string;
      status?: CommercialRequestStatus;
      customerId?: string;
      optionalScopeIds?: readonly string[];
      siteInstallationMode?: OperationalServiceProviderMode | null;
      confirmDeleteInstallationFacts?: boolean;
    },
  ): CommercialRequestMutationResult;
  updateInstallationFacts(
    requestId: string,
    patch: SiteInstallationFactsPatch,
    expectedVersion: number,
  ): SiteInstallationFactsMutationResult;
  updateInstallationManualPrice(
    requestId: string,
    netPrice: number | null,
    isOwner: boolean,
  ): CommercialRequestMutationResult;
  linkRequestQuote(
    requestId: string,
    quoteSnapshotId: string,
  ): CommercialRequestLinkResult;
  createPerson(
    displayName: string,
    options?: { roleLabel?: string | null },
  ): PersonMutationResult;
  createWorkcenter(input: WorkcenterCreateInput): ProviderMutationResult<Workcenter>;
  updateWorkcenter(
    workcenterId: string,
    patch: WorkcenterPatch,
  ): ProviderMutationResult<Workcenter>;
  createMachine(input: MachineCreateInput): ProviderMutationResult<Machine>;
  updateMachine(machineId: string, patch: MachinePatch): ProviderMutationResult<Machine>;
  renamePerson(personId: string, displayName: string): PersonMutationResult;
  retirePerson(personId: string): PersonMutationResult;
  createCustomer(
    displayName: string,
    profile?: CustomerProfilePatch,
  ): CustomerMutationResult;
  updateCustomer(
    customerId: string,
    patch: CustomerProfilePatch,
  ): CustomerMutationResult;
  renameCustomer(customerId: string, displayName: string): CustomerMutationResult;
  retireCustomer(customerId: string): CustomerMutationResult;
  close(): void;
  assemblyPlane(): { organizationId: string; db: SqliteDatabase };
  organizationId: string | null;
  planeId: string | null;
  assertBoundPlaneIdentity(expected: {
    planeId: string;
    organizationId: string;
  }): void;
};

export type ProductSystemRuntimeOptions = {
  documentsRoot?: string;
  planeIdentity?: { planeId: string; organizationId: string };
  /** Provision may bind once. Request open must only assert. Defaults to bind. */
  bindPlaneIdentity?: boolean;
  bootstrapPolicy?: BootstrapPolicy;
  providerRegistry?: WorkcenterRegistry;
  observeDisplayLabelCatalogLoad?: () => void;
  observeProductSystemPresentationBuild?: () => void;
  observeActiveCostEvidenceLoad?: () => void;
  observeResourcesAdministrationBuild?: () => void;
  observeResourcesAdministrationDelta?: (
    stats: ResourcesAdministrationWriteStats,
  ) => void;
  now?: () => string;
};

function resolveExecutionPlanJobIdForInbox(
  db: SqliteDatabase,
  organizationId: string,
  sourceSnapshotId: string,
): string | null {
  const acceptedSnapshot = getAcceptedProductionSnapshot(db, sourceSnapshotId);
  if (acceptedSnapshot?.sourceOrderSnapshotId) {
    return acceptedSnapshot.sourceOrderSnapshotId;
  }
  const assemblyProduction = acceptedSnapshot
    ? null
    : readAssemblyProductionBySnapshot(db, organizationId, sourceSnapshotId);
  return assemblyProduction?.sourceOrderSnapshotId ?? null;
}

export function createProductSystemRuntime(
  sqlitePath = resolveProductSystemSqlitePath(),
  options: ProductSystemRuntimeOptions = {},
): ProductSystemRuntime {
  if (options.planeIdentity && options.bindPlaneIdentity === false) {
    const db = openVerifiedCloudRequestDatabase(sqlitePath, options.planeIdentity);
    return createProductSystemRuntimeFromOpenDb(db, sqlitePath, options);
  }
  const db = openSqliteDatabase(sqlitePath);
  return createProductSystemRuntimeFromOpenDb(db, sqlitePath, options);
}

function openVerifiedCloudRequestDatabase(
  sqlitePath: string,
  expected: { planeId: string; organizationId: string },
): SqliteDatabase {
  const db = openSqliteDatabaseWithoutMigrations(sqlitePath);
  try {
    assertExistingPlaneIdentity(db, expected);
    applyMigrations(db);
    assertExistingPlaneIdentity(db, expected);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export function createProductSystemRuntimeFromOpenDb(
  db: SqliteDatabase,
  sqlitePath: string,
  options: ProductSystemRuntimeOptions = {},
): ProductSystemRuntime {
  const documentsRoot = options.documentsRoot ?? resolveDocumentsRoot();
  let planeIdentity;
  try {
    planeIdentity = options.planeIdentity
      ? options.bindPlaneIdentity === false
        ? assertExistingPlaneIdentity(db, options.planeIdentity)
        : bindOperationalPlaneIdentity(db, options.planeIdentity)
      : readOperationalPlaneIdentity(db);
  } catch (error) {
    db.close();
    throw error;
  }
  if (options.bindPlaneIdentity === false) {
    if (!options.bootstrapPolicy || !options.providerRegistry) {
      db.close();
      throw new Error("cloud_request_runtime_requires_bootstrap_context");
    }
  }
  const bootstrapPolicy = options.bootstrapPolicy ?? null;
  const providerRegistryKind = resolveProviderRegistryKind(
    bootstrapPolicy ?? "SINGLE_PLANE",
  );
  const codeOrInjectedRegistry =
    options.providerRegistry ??
    (bootstrapPolicy
      ? resolveProviderRegistry(bootstrapPolicy)
      : workcenterRegistry);
  applyOperationalBootstrap(db, bootstrapPolicy ?? undefined);
  const eligibilityFailClosed = bootstrapPolicy !== null;
  const currentOrganizationId = (): string =>
    planeIdentity?.organizationId ?? "single-plane";
  const currentProviderRegistry = (): WorkcenterRegistry => {
    if (
      providerRegistryKind === "EMPTY_FOUNDATION" ||
      hasOrganizationProviderOwnership(db)
    ) {
      return loadOrganizationProviderRegistry(db);
    }
    return codeOrInjectedRegistry;
  };
  const establishOrganizationProviderAuthority = (): void => {
    ensureOrganizationProviderFoundation(db, codeOrInjectedRegistry);
  };
  const currentEligibility = () =>
    runtimePeopleEligibilityContext(db, {
      failClosedWhenUnmapped: eligibilityFailClosed,
    });
  const presentationReuse = createProductSystemPresentationReuse({
    loadLabels() {
      options.observeDisplayLabelCatalogLoad?.();
      return loadDisplayLabelCatalog(db);
    },
    present(labels) {
      options.observeProductSystemPresentationBuild?.();
      return presentProductSystem(
        labels,
        listPublishedOrganizationProductEditions(db, currentOrganizationId()),
      );
    },
  });
  const resourcesReuse = createResourcesAdministrationReuse({
    loadEvidence() {
      options.observeActiveCostEvidenceLoad?.();
      return readActiveCostEvidence(db);
    },
    project(rows, asOf) {
      options.observeResourcesAdministrationBuild?.();
      return projectResourcesAdministration(rows, asOf);
    },
    now: options.now,
    observeDelta: options.observeResourcesAdministrationDelta,
  });
  return {
    sqlitePath,
    documentsRoot,
    organizationId: planeIdentity?.organizationId ?? null,
    planeId: planeIdentity?.planeId ?? null,
    bootstrapPolicy,
    get providerRegistry() {
      return currentProviderRegistry();
    },
    providerRegistryKind,
    labels: presentationReuse.labels,
    present: presentationReuse.present,
    updateDisplayLabel(entityKind, entityId, displayLabel, expectedRevision) {
      const result = updateDisplayLabel(
        db,
        entityKind,
        entityId,
        displayLabel,
        expectedRevision,
      );
      if (result.ok) {
        presentationReuse.invalidate();
      }
      return result;
    },
    acceptProductionSnapshot(snapshot) {
      return insertAcceptedProductionSnapshot(db, snapshot);
    },
    readProductionSnapshot(snapshotId) {
      return getAcceptedProductionSnapshot(db, snapshotId);
    },
    readProductionReleaseByOrder(orderSnapshotId) {
      return getAcceptedProductionSnapshotByOrder(db, orderSnapshotId);
    },
    listCommercialPolicyVersions() {
      return listCommercialPolicyVersions(db);
    },
    resolveCommercialPolicy() {
      return resolveStoredCommercialPolicy(db);
    },
    saveCommercialPolicy(values) {
      return persistCommercialPolicySave(db, values);
    },
    listTechnicalSettingVersions() {
      return listTechnicalSettingVersions(db);
    },
    resolveTechnicalSettings(options) {
      return resolveStoredTechnicalSettings(db, options);
    },
    saveTechnicalSettings(drafts, actor) {
      return persistTechnicalSettingSave(db, drafts, actor);
    },
    listFormulaVersions() {
      return listFormulaVersions(db);
    },
    resolveFormulas() {
      return resolveStoredFormulas(db);
    },
    saveFormulas(drafts, actor) {
      return persistFormulaSave(db, drafts, actor);
    },
    listProductEnablementVersions() {
      return listProductEnablementVersions(db);
    },
    resolveProductEnablement() {
      return resolveStoredProductEnablement(db);
    },
    saveProductEnablement(drafts, actorUserId) {
      return persistProductEnablementSave(db, drafts, actorUserId);
    },
    listOrganizationPresets(templateCode, actorRole) {
      return currentOrganizationPresets(
        listOrganizationPresetRevisions(db, currentOrganizationId(), templateCode),
        actorRole,
      );
    },
    readOrganizationPresetHistory(presetId, actorRole) {
      return visiblePresetHistory(
        listOrganizationPresetRevisions(db, currentOrganizationId(), null),
        presetId,
        actorRole,
      );
    },
    saveOrganizationPreset(input) {
      return persistOrganizationPreset(db, currentOrganizationId(), input);
    },
    presentNewWorkCatalog() {
      const resolution = resolveStoredProductEnablement(db);
      return projectNewWorkProductCatalog(
        presentationReuse.labels(),
        resolution.ok ? resolution.enabledTemplateCodes : [],
        listPublishedOrganizationProductEditions(db, currentOrganizationId()),
      );
    },
    listOrganizationProductDefinitions() {
      return listOrganizationProductDefinitions(db, currentOrganizationId());
    },
    createOrganizationProductDefinition(input) {
      const result = createOrganizationProductDefinition(db, {
        ...input,
        organizationId: currentOrganizationId(),
      });
      if (result.ok) {
        presentationReuse.invalidate();
      }
      return result;
    },
    publishOrganizationProductDefinition(definitionId) {
      const result = publishOrganizationProductDefinition(db, currentOrganizationId(), definitionId);
      if (result.ok) {
        presentationReuse.invalidate();
      }
      return result;
    },
    persistQuoteSnapshot(snapshot) {
      return insertQuoteSnapshot(db, snapshot);
    },
    readQuoteSnapshot(quoteSnapshotId) {
      return getQuoteSnapshot(db, quoteSnapshotId);
    },
    persistQuoteAcceptance(decision) {
      return db.transaction(() => {
        const stored = insertQuoteAcceptance(db, decision);
        if (stored.created && decision.incompleteCost) {
          persistIncompleteCostAcceptance(db, decision.acceptanceId, decision.incompleteCost);
        }
        const incompleteCost = readIncompleteCostAcceptance(db, stored.decision.quoteSnapshotId);
        return incompleteCost ? { ...stored, decision: { ...stored.decision, incompleteCost } } : stored;
      })();
    },
    readQuoteAcceptance(quoteSnapshotId) {
      const decision = getQuoteAcceptanceBySnapshotId(db, quoteSnapshotId);
      if (!decision) return decision;
      const incompleteCost = readIncompleteCostAcceptance(db, quoteSnapshotId);
      return incompleteCost ? { ...decision, incompleteCost } : decision;
    },
    persistOrderSnapshot(snapshot) {
      return insertOrderSnapshot(db, snapshot);
    },
    readOrderSnapshot(orderSnapshotId) {
      return getOrderSnapshot(db, orderSnapshotId);
    },
    readOrderSnapshotByQuote(quoteSnapshotId) {
      return getOrderSnapshotByQuoteSnapshotId(db, quoteSnapshotId);
    },
    persistExecutionPlan(record) {
      return insertExecutionPlanRecord(db, record);
    },
    readExecutionPlan(planId) {
      return getExecutionPlanRecord(db, planId);
    },
    readExecutionPlanBySnapshot(snapshotId) {
      return getExecutionPlanBySnapshotId(db, snapshotId);
    },
    readExecutionPlanByTaskId(taskId) {
      return getExecutionPlanByTaskId(db, taskId);
    },
    listOpenExecutionPlans() {
      return listOpenExecutionPlanRecords(db);
    },
    assignExecutionTaskProvider(taskId, providerId, stamp = null) {
      return persistAssignedProvider(db, taskId, providerId, currentProviderRegistry(), stamp);
    },
    setExecutionTaskPlannedEffort(taskId, plannedEffortMinutes) {
      return persistPlannedEffort(db, taskId, plannedEffortMinutes);
    },
    assignExecutionTaskExecutor(taskId, personId) {
      return persistAssignedExecutor(
        db,
        taskId,
        personId,
        listPeople(db),
        currentEligibility(),
      );
    },
    startExecutionTask(taskId) {
      return persistTaskStart(
        db,
        taskId,
        new Date().toISOString(),
        listPeople(db),
        currentEligibility(),
        currentProviderRegistry(),
      );
    },
    claimAndStartExecutionTask(taskId, personId, stamp = null) {
      return persistClaimAndStart(
        db,
        taskId,
        personId,
        stamp?.boundAt ?? new Date().toISOString(),
        listPeople(db),
        currentEligibility(),
        currentProviderRegistry(),
        stamp,
      );
    },
    leaveExecutionWork(taskId, personId, at) {
      return persistWorkLeave(db, taskId, personId, at);
    },
    bindUniqueExecutionProvider(taskId, stamp) {
      return persistUniqueProviderBinding(db, taskId, currentProviderRegistry(), stamp);
    },
    readTaskDossier(taskId) {
      return storeReadTaskDossier(db, taskId);
    },
    addTaskDossierEntry(taskId, kind, body, actor, createdAt, reasonCode) {
      return storeAddTaskDossierEntry(db, taskId, kind, body, actor, createdAt, reasonCode);
    },
    transitionTaskIssue(taskId, entryId, action, actor, occurredAt) {
      return storeTransitionTaskIssue(db, taskId, entryId, action, actor, occurredAt);
    },
    addTaskArtifact(taskId, input, actor, uploadedAt) {
      return storeAddTaskArtifact(db, taskId, input, actor, uploadedAt, documentsRoot);
    },
    linkTaskArtifact(taskId, artifactId, actor, linkedAt) {
      return storeLinkTaskArtifact(db, taskId, artifactId, actor, linkedAt);
    },
    markTaskArtifactUsed(taskId, artifactId, actor, usedAt) {
      return storeMarkTaskArtifactUsed(db, taskId, artifactId, actor, usedAt);
    },
    readTaskArtifactDownload(artifactId) {
      return storeReadTaskArtifactDownload(db, artifactId, documentsRoot);
    },
    readJobFileArchive(jobId) {
      return storeReadJobFileArchive(db, jobId);
    },
    addJobArtifact(jobId, input, actor, uploadedAt) {
      return storeAddJobArtifact(db, jobId, input, actor, uploadedAt, documentsRoot);
    },
    materialReadinessContext() {
      return readMaterialReadinessContext(db);
    },
    readMaterialReadiness() {
      return readMaterialReadinessMode(db);
    },
    setMaterialReadinessMode(mode, actorId, updatedAt) {
      return applyMaterialReadinessMode(db, mode, updatedAt, actorId);
    },
    confirmExecutionMaterial(input) {
      const record = getExecutionPlanByTaskId(db, input.taskId);
      const task = record?.tasks.find((item) => item.taskId === input.taskId) ?? null;
      const existing = readMaterialReadinessContext(db).confirmations;
      const result = confirmMaterialReadiness({
        task,
        resourceId: input.resourceId,
        status: input.status,
        confirmedBy: input.confirmedBy,
        confirmedAt: input.confirmedAt,
        existing,
      });
      if (!result.ok) {
        return result;
      }
      if (!result.unchanged) {
        upsertMaterialConfirmation(db, result.confirmation);
      }
      return {
        ok: true,
        confirmation: result.confirmation,
        alreadyApplied: result.unchanged,
      };
    },
    readJobMaterialPreparation(jobId) {
      const job = projectJobOverview(
        jobOverviewItems(db, currentProviderRegistry(), currentEligibility(), currentOrganizationId()),
      ).jobs.find((item) => item.jobId === jobId);
      if (!job) {
        return null;
      }
      const record = job.planId ? getExecutionPlanRecord(db, job.planId) : null;
      return readJobMaterialPreparation(db, currentOrganizationId(), jobId, record);
    },
    decideJobMaterial(input) {
      const job = projectJobOverview(
        jobOverviewItems(db, currentProviderRegistry(), currentEligibility(), currentOrganizationId()),
      ).jobs.find((item) => item.jobId === input.jobId);
      if (!job) {
        return { ok: false, error: "job_not_found" };
      }
      const record = job.planId ? getExecutionPlanRecord(db, job.planId) : null;
      if (!record) {
        return { ok: false, error: "plan_missing" };
      }
      return recordJobMaterialDecision(db, {
        ...input, record, organizationId: currentOrganizationId(),
      });
    },
    listJobMaterialRequests() {
      return listJobMaterialRequests(db, currentOrganizationId());
    },
    externalProductionContext() {
      return externalProductionProjection(db);
    },
    readExternalProductionHandoff() {
      return readExternalProductionHandoffMode(db);
    },
    setExternalProductionHandoffMode(mode, actorId, updatedAt) {
      return writeExternalProductionHandoffMode(db, mode, updatedAt, actorId);
    },
    listExternalProductionProviders() {
      return listExternalProductionProviders(db);
    },
    createExternalProductionProvider(name, actorId, createdAt) {
      return createStoredExternalProductionProvider(db, name, createdAt, actorId);
    },
    updateExternalProductionProvider(providerId, patch) {
      return updateStoredExternalProductionProvider(db, providerId, patch);
    },
    markExecutionTaskExternal(taskId, actorId, markedAt) {
      return persistMarkTaskExternal(db, taskId, actorId, markedAt);
    },
    assignExternalProductionProvider(taskId, providerId) {
      return persistAssignExternalProvider(db, taskId, providerId);
    },
    handOffExternalExecutionTask(taskId, actorId, handedOffAt) {
      return persistHandOffExternalTask(db, taskId, actorId, handedOffAt);
    },
    recordExternalExecutionReturn(taskId, actorId, returnedAt) {
      return persistRecordExternalReturn(db, taskId, actorId, returnedAt);
    },
    listOperatorCandidates() {
      return listOperatorCandidates(db);
    },
    setOperatorPin(personId, pin, confirmPin) {
      return setOperatorPin(db, personId, pin, confirmPin);
    },
    identifyOperator(personId, pin) {
      return identifyOperator(db, personId, pin);
    },
    createDevOperatorSession(env) {
      return createDevOperatorSession(db, env);
    },
    resolveOperatorSession(rawToken) {
      return resolveOperatorSession(db, rawToken);
    },
    logoutOperatorSession(rawToken) {
      logoutOperatorSession(db, rawToken);
    },
    personHasOperatorPin(personId) {
      return personHasOperatorPin(db, personId);
    },
    getOperatorTaskInbox(personId) {
      const person = getPerson(db, personId);
      if (!person || person.status !== "ACTIVE") {
        return null;
      }
      const people = listPeople(db);
      const eligibility = currentEligibility();
      const openPlans = listOpenExecutionPlanRecords(db);
      const organizationId = currentOrganizationId();
      const plans = openPlans.map((record) => {
        const snapshot = getAcceptedProductionSnapshot(db, record.plan.sourceSnapshotId);
        const jobId = resolveExecutionPlanJobIdForInbox(
          db,
          organizationId,
          record.plan.sourceSnapshotId,
        );
        const order = jobId ? getOrderSnapshot(db, jobId) : null;
        return {
          record,
          snapshot,
          customerDisplayName: order?.customer?.displayName ?? null,
          jobId,
        };
      });
      return projectOperatorTaskInbox({
        currentOperator: person,
        people,
        eligibility,
        plans,
        providerRegistry: currentProviderRegistry(),
        material: readMaterialReadinessContext(db),
      });
    },
    activeWorkTaskId(personId) {
      return readActiveWorkTaskId(db, personId);
    },
    listPeople() {
      return listPeople(db);
    },
    getPerson(personId) {
      return getPerson(db, personId);
    },
    listPeopleRegistry() {
      return readPeopleRegistry(db);
    },
    listSkills() {
      return listSkills(db);
    },
    peopleEligibilityContext() {
      return currentEligibility();
    },
    readEligibility(capabilityId) {
      const context = readPeopleEligibilityContext(db);
      const input = {
        capabilityId: capabilityId as Parameters<
          typeof resolveEligiblePeople
        >[0]["capabilityId"],
        people: listPeople(db),
        ...context,
      };
      return {
        eligiblePeople: resolveEligiblePeople(input),
        diagnoses: diagnoseEligibility(input),
      };
    },
    createSkill(input) {
      return persistCreatedSkill(db, input);
    },
    renameSkill(skillId, displayLabel) {
      return persistRenamedSkill(db, skillId, displayLabel);
    },
    retireSkill(skillId) {
      return persistRetiredSkill(db, skillId, new Date().toISOString());
    },
    assignPersonSkill(personId, skillId) {
      return persistAssignedPersonSkill(db, personId, skillId);
    },
    retirePersonSkill(personId, skillId) {
      return persistRetiredPersonSkill(db, personId, skillId, new Date().toISOString());
    },
    updatePerson(personId, patch) {
      return persistUpdatedPerson(db, personId, patch);
    },
    materializeTrustedWorkforce() {
      if (bootstrapPolicy) {
        return;
      }
      ensureTrustedWorkforce(db);
    },
    listCustomers() {
      return listCustomers(db);
    },
    getCustomer(customerId) {
      return getCustomer(db, customerId);
    },
    getSellerProfile() {
      return getSellerProfile(db, { syntheticLocalSeed: bootstrapPolicy === null });
    },
    updateSellerProfile(input) {
      const current = readSellerProfile(db);
      const updated = current ? updateSellerProfile(current, input) : initializeSellerProfile(input);
      if (updated.ok && !updated.alreadyApplied) persistSellerProfile(db, updated.profile);
      return updated;
    },
    saveSellerProfile(input, actor, expectedVersion) {
      return saveSellerProfile(db, input, actor, expectedVersion);
    },
    readSellerProfileVersion() {
      return readSellerProfileVersionNumber(db);
    },
    listSellerProfileVersions() {
      return listSellerProfileVersions(db);
    },
    readOfferingPolicy() {
      return readEffectiveOfferingPolicy(db);
    },
    listOfferingPolicyVersions() {
      return listOfferingPolicyVersions(db);
    },
    saveOfferingPolicy(input, actor, expectedVersion) {
      return saveOfferingPolicy(db, input, actor, expectedVersion);
    },
    readLatestPriceApproval(requestId, productCode, variantId = null) {
      return readLatestPriceApproval(db, currentOrganizationId(), requestId, productCode, variantId);
    },
    readPriceApproval(approvalId) {
      return readPriceApproval(db, currentOrganizationId(), approvalId);
    },
    listPriceApprovals(options) {
      return listPriceApprovals(db, currentOrganizationId(), options);
    },
    listPriceApprovalEvents(approvalId) {
      return listPriceApprovalEvents(db, approvalId);
    },
    requestPriceApproval(input, actor) {
      const { requestId, productCode, variantId, ...rest } = input;
      return requestPriceApproval(
        db,
        {
          ...rest,
          subject: {
            kind: "PRODUCT_QUOTE",
            organizationId: currentOrganizationId(),
            requestId,
            productCode,
            ...(variantId ? { variantId } : {}),
          },
        },
        actor,
      );
    },
    decidePriceApproval(approvalId, decision, reason, actor) {
      return decidePriceApproval(db, currentOrganizationId(), approvalId, decision, reason, actor);
    },
    readOperationalServicesAdmin() {
      return readOperationalServicesAdmin(db);
    },
    updateOrganizationServiceOffer(capabilityId, offerMode) {
      return persistOrganizationServiceOffer(db, capabilityId, offerMode);
    },
    listJobOverview() {
      return projectJobOverview(
        jobOverviewItems(
          db,
          currentProviderRegistry(),
          currentEligibility(),
          currentOrganizationId(),
        ),
      );
    },
    readAssemblyOrder(orderSnapshotId) {
      return readAssemblyOrder(db, currentOrganizationId(), orderSnapshotId);
    },
    readAssemblyProductionBySnapshot(snapshotId) {
      return readAssemblyProductionBySnapshot(db, currentOrganizationId(), snapshotId);
    },
    readAssemblyProductionForOrder(orderSnapshotId) {
      return readAssemblyProductionByOrder(db, currentOrganizationId(), orderSnapshotId);
    },
    saveAssemblyProduction(snapshot) {
      if (snapshot.organizationId !== currentOrganizationId()) {
        return;
      }
      persistAssemblyProduction(db, snapshot);
    },
    updateJobPlanning(jobId, patch, updatedAt) {
      const organizationId = currentOrganizationId();
      const product = getOrderSnapshot(db, jobId);
      const assembly = product
        ? null
        : readAssemblyOrder(db, organizationId, jobId);
      if (!product && !assembly) {
        return { ok: false, error: "not_found" };
      }
      const kind = product ? "PRODUCT" : "ASSEMBLY";
      const items = jobOverviewItems(
        db,
        currentProviderRegistry(),
        currentEligibility(),
        organizationId,
      );
      const job = items.find((item) => item.jobId === jobId && item.kind === kind);
      if (!job) {
        return { ok: false, error: "not_found" };
      }
      if (!planningMetadataIsEditable(job.stage)) {
        return { ok: false, error: "planning_readonly" };
      }
      const hasPriority = Object.prototype.hasOwnProperty.call(patch, "priority");
      const hasTargetDate = Object.prototype.hasOwnProperty.call(patch, "targetDate");
      if (!hasPriority && !hasTargetDate) {
        return { ok: false, error: "invalid_payload" };
      }
      const current = readJobPlanningMetadata(db, organizationId, jobId, kind);
      let priority = current?.priority ?? "STANDARD";
      let targetDate = current?.targetDate ?? null;
      if (hasPriority) {
        const parsed = parseOperationalPriority(patch.priority);
        if (!parsed.ok) {
          return { ok: false, error: parsed.error };
        }
        priority = parsed.priority;
      }
      if (hasTargetDate) {
        const parsed = parseTargetDate(patch.targetDate);
        if (!parsed.ok) {
          return { ok: false, error: parsed.error };
        }
        targetDate = parsed.targetDate;
      }
      if (current && current.priority === priority && current.targetDate === targetDate) {
        return { ok: true, alreadyApplied: true };
      }
      const metadata: JobPlanningMetadata = {
        organizationId,
        jobId,
        jobKind: kind,
        priority,
        targetDate,
        createdAt: current?.createdAt ?? updatedAt,
        updatedAt,
      };
      writeJobPlanningMetadata(db, metadata);
      return { ok: true, alreadyApplied: false };
    },
    listQuoteOverview() {
      return commercialQuoteOverview(db, currentOrganizationId());
    },
    readAssemblyQuoteRecord(quoteSnapshotId) {
      const organizationId = currentOrganizationId();
      const quote = readAssemblyQuote(db, organizationId, quoteSnapshotId);
      if (!quote) {
        return null;
      }
      const siblings = listAssemblyQuotes(db, organizationId).filter(
        (item) => item.assemblyId === quote.assemblyId,
      );
      const superseded = supersededAssemblyQuoteIds(siblings).has(quote.quoteSnapshotId);
      const order = readAssemblyOrderByQuote(db, organizationId, quote.quoteSnapshotId);
      const production = order
        ? readAssemblyProductionByOrder(db, organizationId, order.orderSnapshotId)
        : null;
      return {
        item: assemblyQuoteOverviewItem(db, quote, order, superseded),
        quote,
        order,
        production,
        superseded,
        confirmedChildren: quote.members.flatMap((member) => {
          const child = readConfirmedChild(db, organizationId, member.confirmedTruthId);
          return child ? [child] : [];
        }),
      };
    },
    listRequestOverview() {
      return projectRequestOverview(requestOverviewItems(db, currentOrganizationId()));
    },
    listCustomerRegistry() {
      const requests = requestOverviewItems(db, currentOrganizationId());
      const quotes = commercialQuoteOverview(db, currentOrganizationId()).quotes;
      const jobs = jobOverviewItems(
        db,
        currentProviderRegistry(),
        currentEligibility(),
        currentOrganizationId(),
      );
      const historicalWorks = countHistoricalWorksByCustomer(db);
      const logos = listActiveCustomerLogos(db);
      return projectCustomerRegistry(
        listCustomers(db).map((customer) =>
          projectCustomerRegistryItem({
            customer,
            requests: requestsForCustomer(requests, customer.customerId),
            quotes: quotesForCustomer(quotes, customer.customerId),
            jobs: jobsForCustomer(jobs, customer.customerId),
            historicalWorkCount: historicalWorks.get(customer.customerId) ?? 0,
            logo: logos.get(customer.customerId) ?? null,
          }),
        ),
      );
    },
    readCustomerWorkspace(customerId) {
      const customer = getCustomer(db, customerId);
      if (!customer) {
        return null;
      }
      const latestLogo = readLatestCustomerLogoRevision(db, customerId);
      return projectCustomerWorkspace({
        customer,
        requests: requestsForCustomer(requestOverviewItems(db, currentOrganizationId()), customerId),
        quotes: quotesForCustomer(
          commercialQuoteOverview(db, currentOrganizationId()).quotes,
          customerId,
        ),
        jobs: jobsForCustomer(
          jobOverviewItems(
            db,
            currentProviderRegistry(),
            currentEligibility(),
            currentOrganizationId(),
          ),
          customerId,
        ),
        historicalWorkCount: countHistoricalWorksByCustomer(db).get(customerId) ?? 0,
        logo: customerLogoRef(latestLogo),
        logoRevision: latestLogo?.revision ?? 0,
      });
    },
    readCommercialRequest(requestId) {
      return getCommercialRequest(db, requestId);
    },
    readRequestDetail(requestId) {
      const request = getCommercialRequest(db, requestId);
      if (!request) {
        return null;
      }
      const organizationId = currentOrganizationId();
      const quotes = decorateQuotesWithCommercial(
        db,
        organizationId,
        requestCommercialQuoteItems(db, organizationId, request.requestId),
      );
      const policyResolution = resolveStoredCommercialPolicy(db);
      return projectRequestDetail({
        request,
        customerDisplayName: getCustomer(db, request.customerId)?.displayName ?? null,
        quotes,
        attachments: listCommercialRequestAttachments(db, request.requestId),
        serviceOffer: readOrganizationServiceOffer(db),
        installationFacts: getInstallationFacts(db, request.requestId),
        installationEvidence: siteInstallationEvidenceFromRows(readActiveCostEvidence(db)),
        hasLinkedQuotes: requestHasLinkedQuotes(db, request.requestId),
        ...(policyResolution.ok ? { commercialPolicy: policyResolution.policy } : {}),
        assemblies: requestAssemblyWork(db, organizationId, request.requestId),
        commercial: projectStoredCommercialView(db, organizationId, request.requestId, true, true),
        variants: openVariantStages(db, request.requestId),
      });
    },
    readRequestAssemblyWork(requestId) {
      return requestAssemblyWork(db, currentOrganizationId(), requestId);
    },
    listRequestAttachments(requestId) {
      const request = getCommercialRequest(db, requestId);
      if (!request) {
        return null;
      }
      return listCommercialRequestAttachments(db, requestId).map(projectRequestAttachment);
    },
    createRequestAttachment(requestId, input) {
      const request = getCommercialRequest(db, requestId);
      if (!request) {
        return { ok: false, error: "not_found" };
      }
      if (!canUploadRequestAttachment(request.status)) {
        return { ok: false, error: "request_cancelled" };
      }
      const originalFileName = input.originalFileName.trim();
      if (!originalFileName || input.bytes.byteLength === 0) {
        return { ok: false, error: "invalid_file" };
      }
      if (input.bytes.byteLength > MAX_REQUEST_ATTACHMENT_BYTES) {
        return { ok: false, error: "file_too_large" };
      }
      let stored: { storageKey: string; sha256: string } | null = null;
      try {
        stored = writeRequestAttachmentBytes({
          requestId,
          bytes: input.bytes,
          documentsRoot,
        });
        const attachment: CommercialRequestAttachment = {
          attachmentId: generateAttachmentId(),
          requestId,
          originalFileName,
          mimeType: input.mimeType && input.mimeType.trim() ? input.mimeType.trim() : null,
          sizeBytes: input.bytes.byteLength,
          storageKey: stored.storageKey,
          sha256: stored.sha256,
          createdAt: new Date().toISOString(),
        };
        insertCommercialRequestAttachment(db, attachment);
        return { ok: true, attachment: projectRequestAttachment(attachment) };
      } catch {
        if (stored) {
          removeRequestAttachmentFile(requestId, stored.storageKey, documentsRoot);
        }
        return { ok: false, error: "storage_unavailable" };
      }
    },
    readRequestAttachmentDownload(requestId, attachmentId) {
      const request = getCommercialRequest(db, requestId);
      if (!request) {
        return { ok: false, error: "not_found" };
      }
      const attachment = getCommercialRequestAttachment(db, attachmentId);
      if (!attachment || attachment.requestId !== requestId) {
        return { ok: false, error: "not_found" };
      }
      const bytes = readRequestAttachmentBytes(
        requestId,
        attachment.storageKey,
        documentsRoot,
      );
      if (!bytes) {
        return { ok: false, error: "file_missing" };
      }
      if (!attachmentIntegrityMatches(bytes, attachment.sha256)) {
        return { ok: false, error: "file_corrupt" };
      }
      return { ok: true, attachment, bytes };
    },
    createCommercialRequest(customerId, title, description) {
      const customer = getCustomer(db, customerId);
      if (!customer) {
        return { ok: false, error: "customer_unavailable" };
      }
      return persistCreatedCommercialRequest(db, customer, title, description);
    },
    updateCommercialRequest(requestId, patch) {
      return persistUpdatedCommercialRequest(db, requestId, patch);
    },
    updateInstallationFacts(requestId, patch, expectedVersion) {
      return persistUpdatedInstallationFacts(db, requestId, patch, expectedVersion);
    },
    updateInstallationManualPrice(requestId, netPrice, isOwner) {
      return persistInstallationManualPrice(db, requestId, netPrice, isOwner);
    },
    linkRequestQuote(requestId, quoteSnapshotId) {
      return persistCommercialRequestQuoteLink(db, requestId, quoteSnapshotId);
    },
    createPerson(displayName, options) {
      return persistCreatedPerson(db, displayName, options);
    },
    createWorkcenter(input) {
      establishOrganizationProviderAuthority();
      return persistCreatedWorkcenter(db, input);
    },
    updateWorkcenter(workcenterId, patch) {
      establishOrganizationProviderAuthority();
      return persistUpdatedWorkcenter(db, workcenterId, patch);
    },
    createMachine(input) {
      establishOrganizationProviderAuthority();
      return persistCreatedMachine(db, input);
    },
    updateMachine(machineId, patch) {
      establishOrganizationProviderAuthority();
      return persistUpdatedMachine(db, machineId, patch);
    },
    renamePerson(personId, displayName) {
      return persistRenamedPerson(db, personId, displayName);
    },
    retirePerson(personId) {
      return persistRetiredPerson(db, personId, new Date().toISOString());
    },
    createCustomer(displayName, profile) {
      return persistCreatedCustomer(db, displayName, profile);
    },
    updateCustomer(customerId, patch) {
      return persistUpdatedCustomer(db, customerId, patch);
    },
    renameCustomer(customerId, displayName) {
      return persistRenamedCustomer(db, customerId, displayName);
    },
    retireCustomer(customerId) {
      return persistRetiredCustomer(db, customerId, new Date().toISOString());
    },
    completeExecutionTask(taskId, input, actorPersonId = null) {
      return persistTaskComplete(
        db,
        taskId,
        new Date().toISOString(),
        input,
        actorPersonId,
      );
    },
    qualityControlProjection(planId, viewerIsOwner) {
      return {
        ...readQualityControlForPlan(db, planId),
        viewerIsOwner,
      };
    },
    recordQualityFail(taskId, actorPersonId, note, recordedAt) {
      return persistQualityFail(db, taskId, actorPersonId, note, recordedAt);
    },
    recordQualityPass(taskId, actorPersonId, note, recordedAt) {
      return persistQualityPass(db, taskId, actorPersonId, note, recordedAt);
    },
    closeQualityReworkEpisode(taskId, correctionNote, closedBy, closedAt) {
      return persistQualityCorrectionClose(
        db,
        taskId,
        correctionNote,
        closedBy,
        closedAt,
      );
    },
    startMachineRun(taskId, personId) {
      return persistMachineRunStart(
        db,
        taskId,
        personId,
        new Date().toISOString(),
        listPeople(db),
        currentEligibility(),
      );
    },
    stopMachineRun(machineRunId, personId) {
      return persistMachineRunStop(
        db,
        machineRunId,
        personId,
        new Date().toISOString(),
        listPeople(db),
      );
    },
    readInventory() {
      return readInventoryProjection(db);
    },
    readInventoryItem(resourceId) {
      return readInventoryItem(db, resourceId);
    },
    recordInventoryAdjustment(resourceId, quantityDelta, note) {
      return persistInventoryAdjustment(
        db,
        resourceId,
        quantityDelta,
        new Date().toISOString(),
        note,
      );
    },
    listActiveCostEvidence() {
      return resourcesReuse.evidence();
    },
    resourcesAdministration() {
      return resourcesReuse.admin();
    },
    supersedeCostEvidence(evidenceRowId, amount, note, extras) {
      const result = persistSupersededCostEvidence(
        db,
        evidenceRowId,
        amount,
        note,
        extras,
      );
      if (result.ok) {
        resourcesReuse.applySuccessfulWrite(result.evidence, evidenceRowId);
      }
      return result;
    },
    createInitialCostEvidence(input) {
      const result = persistInitialCostEvidence(db, input);
      if (result.ok) {
        resourcesReuse.applySuccessfulWrite(result.evidence);
      }
      return result;
    },
    close() {
      db.close();
    },
    assemblyPlane() {
      return {
        organizationId: planeIdentity?.organizationId ?? "single-plane",
        db,
      };
    },
    assertBoundPlaneIdentity(expected) {
      assertPlaneIdentity(readOperationalPlaneIdentity(db), expected);
    },
  };
}

/** Cereri reads the same product and assembly offers as the request detail. */
function requestOverviewItems(db: SqliteDatabase, organizationId: string) {
  const assemblyQuotesByRequest = groupByRequest(assemblyQuoteOverviewItems(db, organizationId));
  return listCommercialRequests(db).map((request) => {
    const quotes = decorateQuotesWithCommercial(db, organizationId, [
      ...linkedQuoteOverviewItems(db, request.requestId),
      ...(assemblyQuotesByRequest.get(request.requestId) ?? []),
    ]);
    const ledger = readCommercialLedger(db, request.requestId, request.updatedAt);
    return projectRequestOverviewItem({
      request,
      customerDisplayName: getCustomer(db, request.customerId)?.displayName ?? null,
      quotes,
      assemblies: requestAssemblyWork(db, organizationId, request.requestId),
      ledger: {
        state: ledger.state,
        revision: ledger.revision,
        closedAt: ledger.closedAt,
        reopenedAt: ledger.reopenedAt,
      },
      variants: openVariantStages(db, request.requestId),
    });
  });
}

function groupByRequest(items: readonly QuoteOverviewItem[]): Map<string, QuoteOverviewItem[]> {
  const grouped = new Map<string, QuoteOverviewItem[]>();
  for (const item of items) {
    if (!item.requestId) {
      continue;
    }
    grouped.set(item.requestId, [...(grouped.get(item.requestId) ?? []), item]);
  }
  return grouped;
}

function requestAssemblyWork(db: SqliteDatabase, organizationId: string, requestId: string) {
  return listRequestAssemblies(db, organizationId, requestId).map((definition) => {
    const quote = readLatestAssemblyQuote(db, organizationId, definition.assemblyId);
    const order = quote
      ? readAssemblyOrderByQuote(db, organizationId, quote.quoteSnapshotId)
      : null;
    const production = order
      ? readAssemblyProductionByOrder(db, organizationId, order.orderSnapshotId)
      : null;
    const execution = production ? getExecutionPlanBySnapshotId(db, production.snapshotId) : null;
    return projectRequestAssemblyWork({
      definition,
      quote,
      order,
      production,
      executionPlanId: execution?.plan.planId ?? null,
    });
  });
}

function quoteOverviewItems(db: SqliteDatabase) {
  return listQuoteSnapshots(db).map((quote) => {
    const requestLink = getCommercialRequestQuoteLinkByQuote(db, quote.quoteSnapshotId);
    return projectQuoteOverviewItem({
      quote,
      acceptance: getQuoteAcceptanceBySnapshotId(db, quote.quoteSnapshotId),
      order: getOrderSnapshotByQuoteSnapshotId(db, quote.quoteSnapshotId),
      requestId: requestLink?.requestId ?? null,
      requestReference: requestLink
        ? commercialRequestReference(requestLink.requestId)
        : null,
    });
  });
}

/** One commercial history for Oferte, Clienți and Cereri: every frozen snapshot of both kinds, once. */
function commercialQuoteOverview(db: SqliteDatabase, organizationId: string) {
  return projectQuoteOverview(
    decorateQuotesWithCommercial(db, organizationId, [
      ...quoteOverviewItems(db),
      ...assemblyQuoteOverviewItems(db, organizationId),
    ]),
  );
}

/** Product quotes keep their link order first, so the request's existing OPEN_QUOTE target is unchanged. */
function requestCommercialQuoteItems(
  db: SqliteDatabase,
  organizationId: string,
  requestId: string,
): QuoteOverviewItem[] {
  return [
    ...linkedQuoteOverviewItems(db, requestId),
    ...assemblyQuoteOverviewItems(db, organizationId).filter(
      (item) => item.requestId === requestId,
    ),
  ];
}

function assemblyQuoteOverviewItems(db: SqliteDatabase, organizationId: string) {
  const quotes = listAssemblyQuotes(db, organizationId);
  const superseded = supersededAssemblyQuoteIds(quotes);
  return quotes.map((quote) =>
    assemblyQuoteOverviewItem(
      db,
      quote,
      readAssemblyOrderByQuote(db, organizationId, quote.quoteSnapshotId),
      superseded.has(quote.quoteSnapshotId),
    ),
  );
}

function assemblyQuoteOverviewItem(
  db: SqliteDatabase,
  quote: AssemblyQuoteSnapshot,
  order: AssemblyOrderSnapshot | null,
  superseded: boolean,
): QuoteOverviewItem {
  const request = quote.requestId ? getCommercialRequest(db, quote.requestId) : null;
  const customer = request ? getCustomer(db, request.customerId) : null;
  return projectAssemblyQuoteOverviewItem({
    quote,
    order,
    customer: customer
      ? { customerId: customer.customerId, displayName: customer.displayName }
      : null,
    requestReference: request ? commercialRequestReference(request.requestId) : null,
    superseded,
  });
}

function jobOverviewItems(
  db: SqliteDatabase,
  providerRegistry: WorkcenterRegistry,
  eligibility: PeopleEligibilityContext | null,
  organizationId: string,
) {
  const people = listPeople(db);
  const external = externalProductionProjection(db);
  const activeIssueCountByJob = readActiveIssueCountByJobId(db);
  const productJobs = listOrderSnapshots(db).map((order) => {
    const release = getAcceptedProductionSnapshotByOrder(db, order.orderSnapshotId);
    const record = release
      ? getExecutionPlanBySnapshotId(db, release.snapshotId)
      : null;
    const requestLink = getCommercialRequestQuoteLinkByQuote(db, order.sourceQuoteSnapshotId);
    const planning = readJobPlanningMetadata(db, organizationId, order.orderSnapshotId, "PRODUCT");
    return projectJobOverviewItem({
      order,
      release,
      organizationId,
      requestId: requestLink?.requestId ?? null,
      planning,
      activeIssueCount: activeIssueCountByJob.get(order.orderSnapshotId) ?? 0,
      planView: record
        ? projectExecutionPlanView(
            record,
            people,
            release,
            eligibility,
            null,
            providerRegistry,
            readMaterialReadinessContext(db),
            external,
            {
              ...readQualityControlForPlan(db, record.plan.planId),
              viewerIsOwner: false,
            },
          )
        : null,
    });
  });
  const assemblyJobs = listAssemblyOrders(db, organizationId).map((order) => {
    const release = readAssemblyProductionByOrder(db, organizationId, order.orderSnapshotId);
    const record = release
      ? getExecutionPlanBySnapshotId(db, release.snapshotId)
      : null;
    const request = order.requestId ? getCommercialRequest(db, order.requestId) : null;
    const customer = request ? getCustomer(db, request.customerId) : null;
    const planning = readJobPlanningMetadata(
      db,
      organizationId,
      order.orderSnapshotId,
      "ASSEMBLY",
    );
    return projectAssemblyJobOverviewItem({
      orderSnapshotId: order.orderSnapshotId,
      organizationId,
      requestId: order.requestId,
      activeIssueCount: activeIssueCountByJob.get(order.orderSnapshotId) ?? 0,
      label: order.label,
      createdAt: order.createdAt,
      members: order.members.map((member) => ({
        role: member.role,
        inscription: member.inscription,
      })),
      customer: customer
        ? { customerId: customer.customerId, displayName: customer.displayName }
        : null,
      releaseSnapshotId: release?.snapshotId ?? null,
      planning,
      planView: record
        ? projectExecutionPlanView(
            record,
            people,
            null,
            eligibility,
            null,
            providerRegistry,
            readMaterialReadinessContext(db),
            external,
            {
              ...readQualityControlForPlan(db, record.plan.planId),
              viewerIsOwner: false,
            },
          )
        : null,
    });
  });
  return [...productJobs, ...assemblyJobs];
}

function assertExistingPlaneIdentity(
  db: SqliteDatabase,
  expected: { planeId: string; organizationId: string },
) {
  const current = readOperationalPlaneIdentity(db);
  assertPlaneIdentity(current, expected);
  return current;
}

function linkedQuoteOverviewItems(db: SqliteDatabase, requestId: string) {
  return listCommercialRequestQuoteLinks(db, requestId).flatMap((link) => {
    const quote = getQuoteSnapshot(db, link.quoteSnapshotId);
    if (!quote) {
      return [];
    }
    return [
      projectQuoteOverviewItem({
        quote,
        acceptance: getQuoteAcceptanceBySnapshotId(db, quote.quoteSnapshotId),
        order: getOrderSnapshotByQuoteSnapshotId(db, quote.quoteSnapshotId),
        requestId,
        requestReference: commercialRequestReference(requestId),
      }),
    ];
  });
}
