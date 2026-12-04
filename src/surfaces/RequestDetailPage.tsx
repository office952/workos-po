import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { CommercialRequestTransport } from "../api/types";
import { InlineAlert } from "../components/InlineAlert";
import { RequestProductSelection } from "../components/RequestProductSelection";
import { RequestJournal } from "./requests/RequestJournal";
import { presentQuoteVariant } from "../adapters/quoteVariantAdapter";
import { createRequestVariant, setRequestVariantLifecycle } from "../api/quoteVariants";
import { variantHref } from "./requests/RequestVariants";
import { requestVariantsKey, useRequestVariants } from "./requests/requestVariantsData";
import { LoadingFloor } from "../components/LoadingFloor";
import { SurfacePanel } from "../components/SurfacePanel";
import { invalidateResources, writeResource } from "../data/resourceCache";
import { resourceKeys } from "../data/resourceKeys";
import { loadJobList, loadRequestDetail } from "../data/routeLoaders";
import { useResource } from "../data/useResource";
import { SlicePage } from "../layout/SlicePage";
import {
  EMPTY_COMMERCIAL_DECISION_DRAFT,
  type CommercialDecisionDraft,
} from "../presentation/commercialClosureUi";
import { formatShortDay, formatTimestamp } from "../presentation/format";
import {
  branchFilterParam,
  filterBranches,
  parseBranchFilter,
  presentCommercialBranches,
  type BranchFilter,
  type CommercialBranch,
} from "../presentation/requestCommercialBranches";
import { clientHref, configuratorVariantHref, requestHref } from "../routing/appRoute";
import { hrefPath, originBack } from "../routing/originBack";
import {
  readConfiguratorSession,
  writeConfiguratorSession,
} from "../session/configuratorSession";
import { CommercialObject } from "./requests/CommercialObject";
import { RequestOfferPreview } from "./requests/RequestOfferPreview";
import { ObligationsPanel } from "./requests/ObligationsPanel";
import { RequestMoreMenu, type RequestMenuAction } from "./requests/RequestMoreMenu";
import { CommercialLedger } from "./requests/CommercialLedger";
import { BranchDetail } from "./requests/BranchDetail";
import { CommercialCloseDialog } from "./requests/closure/CommercialCloseDialog";
import { CommercialDecisionPanel } from "./requests/closure/CommercialDecisionPanel";
import { CommercialReopenDialog } from "./requests/closure/CommercialReopenDialog";
import { CommercialResumeDialog } from "./requests/closure/CommercialResumeDialog";
import { useCommercialClosure } from "./requests/closure/useCommercialClosure";
import { usePreviewHistory } from "../routing/usePreviewHistory";
import { navigate } from "../routing/navigate";
import { RequestAttachmentsSection } from "./RequestAttachmentsSection";
import { InstallationObligationAlerts, RequestInstallationSection } from "./RequestInstallationSection";
import "../styles/surfaces/commercial.css";
import "../styles/surfaces/request-branches.css";
import "../styles/surfaces/commercial-state.css";
import "../styles/surfaces/commercial-closure.css";
import "../styles/surfaces/request-journey.css";

type RequestDetailPageProps = {
  requestId: string;
  /**
   * The current query is the only state of this page: the selected branch (?ramura=), the
   * filter (?filtru=) and an offer previewed over the page (?oferta= and &foaie=comanda).
   */
  search?: string;
};

export function RequestDetailPage({ requestId, search = window.location.search }: RequestDetailPageProps) {
  const query = new URLSearchParams(search);
  const previewId = query.get("oferta");
  const previewSheet = query.get("foaie") === "comanda" ? "comanda" : "oferta";
  const requestedKey = query.get("ramura");
  const filter = parseBranchFilter(query.get("filtru"));

  function hrefWith(mutate: (params: URLSearchParams) => void): string {
    const params = new URLSearchParams(search);
    mutate(params);
    const next = params.toString();
    return `${requestHref(requestId)}${next ? `?${next}` : ""}`;
  }

  const preview = usePreviewHistory(
    (id) =>
      hrefWith((params) => {
        params.delete("foaie");
        if (id) params.set("oferta", id);
        else params.delete("oferta");
      }),
    previewId,
  );
  // Closing the preview returns focus to the control that opened it.
  const lastPreview = useRef<string | null>(null);
  useEffect(() => {
    if (previewId) {
      lastPreview.current ??= previewId;
      return;
    }
    const previous = lastPreview.current;
    lastPreview.current = null;
    if (previous) document.querySelector<HTMLElement>(`[data-preview-opener="${CSS.escape(previous)}"]`)?.focus();
  }, [previewId]);

  const request = useResource(resourceKeys.request(requestId), () => loadRequestDetail(requestId));
  const jobs = useResource(resourceKeys.jobs(), loadJobList);
  const detail = request.data;
  const quotedProductLabel = detail?.linkedOffers.find((offer) => offer.kind === "PRODUCT" && !offer.superseded)?.productLabel
    ?? detail?.linkedOffers.find((offer) => offer.kind === "PRODUCT")?.productLabel
    ?? null;
  const variants = useRequestVariants(requestId);
  const variantRows = useMemo(() => variants.data ?? [], [variants.data]);
  const branches = useMemo(
    () => presentCommercialBranches({
      offers: detail?.linkedOffers ?? [],
      assemblies: detail?.assemblies ?? [],
      jobs: jobs.data?.jobs ?? [],
      jobsStatus: jobs.status === "error" ? "error" : jobs.status === "success" ? "ready" : "pending",
      session: readConfiguratorSession(),
      requestId,
      customerId: detail?.customerId ?? null,
      journey: detail?.journey ?? null,
      openVariants: detail
        ? variantRows
            .filter((variant) => variant.quoteSnapshotId === null)
            .map((variant) => ({
              variantId: variant.variantId,
              requestId: variant.requestId,
              customerId: detail.customerId,
              productCode: variant.productCode,
              indexLabel: variant.indexLabel,
              title: variant.inscription ?? variant.productLabel,
              subtitle: variant.inscription ? variant.productLabel : null,
              stateLabel: variant.stateLabel,
              needsAction: variant.needsAction,
              actionLabel: variant.actionLabel,
              href: variantHref(variant, detail.customerId),
              priceLabel:
                variant.priceVisible && variant.grossPrice !== null && variant.currency
                  ? `${variant.grossPrice.toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${variant.currency}`
                  : null,
              notes: variant.notes,
              alternativeOfLabel: variant.alternativeOfIndexLabel,
              lifecycle: variant.lifecycle,
              registeredAt: variant.updatedAt,
            }))
        : [],
    }),
    [detail, jobs.data, jobs.status, requestId, variantRows],
  );
  const all = branches.branches;
  const visible = filterBranches(all, filter);
  const selected = requestedKey ? (visible.find((branch) => branch.key === requestedKey) ?? null) : null;
  const staleSelection = Boolean(detail && requestedKey && !all.some((branch) => branch.key === requestedKey));
  const journey = detail?.journey ?? null;
  const commercial = detail?.commercial ?? null;
  const [deciding, setDeciding] = useState(false);
  const rail = all.length > 0 && ((deciding && commercial !== null) || selected !== null);
  const [draft, setDraft] = useState<CommercialDecisionDraft>(EMPTY_COMMERCIAL_DECISION_DRAFT);
  const [closeOpen, setCloseOpen] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [resumeTarget, setResumeTarget] = useState<{ quoteSnapshotId: string; label: string } | null>(null);
  const [reopenReason, setReopenReason] = useState("");
  const [resumeReason, setResumeReason] = useState("");
  const closure = useCommercialClosure({
    requestId,
    customerId: detail?.customerId ?? null,
    commercial,
    onDetail: (next) => writeResource(resourceKeys.request(requestId), next),
  });
  const canCreateQuote = commercial?.canCreateQuote !== false;
  const openVariantCount = variantRows.filter((variant) => variant.quoteSnapshotId === null && variant.lifecycle === "ACTIVE").length;

  async function addLedgerAlternative(variantId: string): Promise<void> {
    if (!detail) return;
    const source = variantRows.find((item) => item.variantId === variantId);
    if (!source) return;
    const result = await createRequestVariant(detail.requestId, { copyFromVariantId: source.variantId });
    const created = result.ok ? presentQuoteVariant((result.body as { variant?: unknown } | null)?.variant) : null;
    if (!created) return;
    invalidateResources(requestVariantsKey(detail.requestId), resourceKeys.request(detail.requestId));
    navigate(configuratorVariantHref({ customerId: detail.customerId, requestId: detail.requestId, productCode: created.productCode }, created.variantId));
  }

  async function setLedgerLifecycle(variantId: string, lifecycle: "ACTIVE" | "WITHDRAWN"): Promise<void> {
    if (!detail) return;
    const source = variantRows.find((item) => item.variantId === variantId);
    if (!source) return;
    await setRequestVariantLifecycle(detail.requestId, source.variantId, {
      expectedVersion: source.version,
      lifecycle,
    });
    invalidateResources(requestVariantsKey(detail.requestId), resourceKeys.request(detail.requestId));
  }

  const menuActions: RequestMenuAction[] = [];
  if (commercial && !deciding) {
    if (commercial.state === "CLOSED" && commercial.canReopen) {
      menuActions.push({ key: "reopen", label: "Redeschide urmărirea comercială", onSelect: () => setReopenOpen(true) });
    }
    if (commercial.state === "OPEN" && (commercial.canSaveDecisions || commercial.canClose)) {
      menuActions.push({ key: "close", label: "Încheie urmărirea comercială", onSelect: enterDecisions });
    }
  }

  function enterDecisions(): void {
    if (commercial && commercial.unresolvedQuoteSnapshotIds.length === 0) {
      setCloseOpen(true);
      return;
    }
    setDeciding(true);
  }

  function cancelDecisions(): void {
    setDeciding(false);
    setDraft(EMPTY_COMMERCIAL_DECISION_DRAFT);
    closure.setError(null);
  }

  function toggleQuote(quoteSnapshotId: string): void {
    setDraft((current) => {
      if (current.selected[quoteSnapshotId]) {
        const selected = { ...current.selected };
        delete selected[quoteSnapshotId];
        return { ...current, selected };
      }
      return {
        ...current,
        selected: { ...current.selected, [quoteSnapshotId]: "NOT_PURSUED" },
      };
    });
  }

  async function persistDecisions(close: boolean): Promise<void> {
    if (close) {
      setCloseOpen(true);
      return;
    }
    if (await closure.saveDecisions(draft, false)) {
      cancelDecisions();
    }
  }

  async function confirmClose(): Promise<void> {
    const ok = commercial && commercial.unresolvedQuoteSnapshotIds.length === 0 && Object.keys(draft.selected).length === 0
      ? await closure.closeOfferless(draft.closeReason)
      : await closure.saveDecisions(draft, true);
    if (ok) {
      setCloseOpen(false);
      cancelDecisions();
    }
  }

  // The first selection is a step the Back button can undo; moving between branches is not.
  const pushedSelection = useRef(false);
  const [focusOnMount] = useState(requestedKey !== null);
  function select(key: string): void {
    if (key === requestedKey) return;
    const mode = requestedKey ? "replace" : "push";
    if (mode === "push") pushedSelection.current = true;
    navigate(hrefWith((params) => params.set("ramura", key)), mode);
  }
  function clearSelection(): void {
    const key = requestedKey;
    if (pushedSelection.current) {
      pushedSelection.current = false;
      window.history.back();
    } else {
      navigate(hrefWith((params) => params.delete("ramura")), "replace");
    }
    if (key) {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLElement>(`[data-branch-key="${CSS.escape(key)}"]`)?.focus();
      });
    }
  }
  function changeFilter(next: BranchFilter): void {
    pushedSelection.current = false;
    const keepsSelection = requestedKey ? filterBranches(all, next).some((branch) => branch.key === requestedKey) : false;
    navigate(
      hrefWith((params) => {
        const value = branchFilterParam(next);
        if (value) params.set("filtru", value);
        else params.delete("filtru");
        if (!keepsSelection) params.delete("ramura");
      }),
      "replace",
    );
  }
  function activate(branch: CommercialBranch): void {
    if (branch.primaryAction) navigate(branch.primaryAction.href, "push");
  }
  function onRailKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.key === "Escape" && selected && !previewId) {
      event.preventDefault();
      clearSelection();
    }
  }

  const createdLabel = formatTimestamp(detail?.createdAt ?? null);
  const headerTitle = detail?.title?.trim() || detail?.reference || "Cerere";
  // N-018 · opened from the client page, the way back is that page on the same tab; after a
  // direct link it is the request list.
  // Selecting a branch pushes an entry of this same request; that entry is never "the way back".
  const back = originBack(
    { href: "/cereri", label: "Toate cererile" },
    (originHref) => hrefPath(originHref) !== hrefPath(requestHref(requestId)),
  );
  const position = selected ? visible.findIndex((branch) => branch.key === selected.key) : -1;

  useEffect(() => {
    if (!detail) {
      return;
    }
    const stored = readConfiguratorSession();
    writeConfiguratorSession({
      ...stored,
      customerId: detail.customerId,
      requestId: detail.requestId,
      customerLabel: detail.customerDisplayName,
      requestLabel: detail.reference || detail.title,
    });
  }, [detail]);

  return (
    <SlicePage
      contextLabel="Cerere"
      currentHref={requestHref(requestId)}
      workspace="object"
      surface="cereri-detail"
      headerVariant="pilot-compact"
      eyebrow={detail?.reference ? `Cerere · ${detail.reference}` : "Cerere"}
      title={headerTitle}
      meta={
        detail ? (
          <>
            {detail.customerId && detail.customerDisplayName ? (
              <a className="text-link" href={clientHref(detail.customerId)}>
                {detail.customerDisplayName}
              </a>
            ) : (
              <span>{detail.customerDisplayName ?? "Fără client"}</span>
            )}
            {createdLabel ? <span>Înregistrată {createdLabel}</span> : null}
            {journey ? (
              <span className="request-phase" data-testid="request-commercial-status" data-phase={journey.phase}>
                <span className="request-phase__mark" aria-hidden="true" />
                {phaseText(journey.phase, journey.phaseLabel, journey.phaseAt)}
              </span>
            ) : null}
            {journey?.administrativeNote ? (
              <span className="request-phase__note" data-testid="request-administrative-status">
                {journey.administrativeNote}
              </span>
            ) : null}
          </>
        ) : undefined
      }
      action={<RequestMoreMenu actions={menuActions} />}
    >
      <div className="commercial-toolbar request-detail__toolbar">
        <div className="commercial-toolbar__context">
          <a className="text-link" href={back.href} onClick={back.onClick}>{back.text}</a>
        </div>
      </div>
      {request.status === "error" && !detail ? (
        <InlineAlert tone="error" title="Cererea nu a putut fi citită">
          Identitatea cererii nu este disponibilă.
        </InlineAlert>
      ) : null}
      {detail ? (
        <>
          <CommercialObject detail={detail} />
          {detail.installationObligation ? (
            <InstallationObligationAlerts obligation={detail.installationObligation} placement="page" />
          ) : null}
          {commercial ? <CommercialStatusBanner commercial={commercial} administrativeLabel={detail.statusLabel} /> : null}
          {journey && !deciding ? (
            <ObligationsPanel
              journey={journey}
              requestId={requestId}
              variantStep={openVariantCount > 0 && detail.nextAction === "OPEN_REQUEST" ? detail.nextActionLabel : null}
            />
          ) : null}
          {staleSelection ? (
            <InlineAlert tone="pending" title="Ramura din adresă nu mai este în această cerere">
              Registrul arată ofertele actuale ale cererii; alege din nou ramura.
            </InlineAlert>
          ) : null}
          <div
            className="request-workspace"
            data-branch-open={selected && !deciding ? "true" : undefined}
            data-deciding={deciding || undefined}
            data-rail={rail || undefined}
          >
            {all.length === 0 ? (
              <section className="ledger ledger--empty" data-testid="request-branches-empty">
                <p className="branch-detail__kicker">Ramuri comerciale · 0</p>
                <h2 className="branch-detail__title">Cererea nu are încă oferte</h2>
                <p>
                  Fiecare ofertă apare aici pe un rând, recunoscută după înscripția ei, cu produsul, starea comercială și fișa lucrării.
                </p>
              </section>
            ) : (
              <CommercialLedger
                branches={all}
                visible={visible}
                filter={filter}
                selectedKey={selected?.key ?? null}
                focusSelectedOnMount={focusOnMount}
                onFilter={changeFilter}
                onSelect={select}
                onActivate={activate}
                onClear={clearSelection}
                selecting={deciding}
                selectedQuoteIds={new Set(Object.keys(draft.selected))}
                offers={detail.linkedOffers}
                onToggleQuote={toggleQuote}
              />
            )}
            {rail ? (
              <aside
                id="branch-detail"
                className="request-rail"
                aria-label={selected && !deciding ? `Ramura ${selected.indexLabel} ${selected.title}` : "Decizii comerciale"}
                data-open={selected ? "true" : undefined}
                onKeyDown={onRailKeyDown}
              >
                {deciding && commercial ? (
                  <CommercialDecisionPanel
                    commercial={commercial}
                    offers={detail.linkedOffers}
                    draft={draft}
                    busy={closure.busy}
                    error={closure.error}
                    conflict={closure.conflict}
                    onDraft={setDraft}
                    onSave={() => void persistDecisions(false)}
                    onSaveAndClose={() => void persistDecisions(true)}
                    onCancel={cancelDecisions}
                  />
                ) : selected ? (
                  <BranchDetail
                    branch={selected}
                    total={all.length}
                    previous={visible[position - 1] ?? null}
                    next={visible[position + 1] ?? null}
                    onSelect={select}
                    onClose={clearSelection}
                    onPreview={(quoteSnapshotId) => preview.open(quoteSnapshotId)}
                    onRetryJobs={jobs.status === "error" ? () => invalidateResources(resourceKeys.jobs()) : null}
                    onResume={
                      commercial?.availableActions.includes("RESUME_OFFER")
                        ? (quoteSnapshotId, label) => setResumeTarget({ quoteSnapshotId, label })
                        : undefined
                    }
                    canWork={canCreateQuote}
                    sourceVariantId={
                      selected.variantId ??
                      variantRows.find((item) =>
                        selected.quotes.some((quote) => quote.quoteSnapshotId === item.quoteSnapshotId),
                      )?.variantId ??
                      null
                    }
                    onAddAlternative={(variantId) => void addLedgerAlternative(variantId)}
                    onSetLifecycle={(variantId, lifecycle) => void setLedgerLifecycle(variantId, lifecycle)}
                  />
                ) : null}
              </aside>
            ) : null}
          </div>
          {branches.local.length > 0 && variantRows.length === 0 ? (
            <ul className="branch-local" aria-label="Configurări locale">
              {branches.local.map((item) => (
                <li key={item.sessionKey}>
                  <p>
                    <strong>{item.title}</strong>
                    <span>{item.detail}</span>
                  </p>
                  <a className="text-link" href={item.href}>Continuă configurarea</a>
                </li>
              ))}
            </ul>
          ) : null}
          {detail.nextAction === "CHOOSE_PRODUCT" && canCreateQuote ? (
            <RequestProductSelection key={detail.requestId} customerId={detail.customerId} requestId={detail.requestId} />
          ) : null}
          {detail.canStartAdditionalWork && canCreateQuote ? (
            <RequestProductSelection
              key={`${detail.requestId}:additional`}
              customerId={detail.customerId}
              requestId={detail.requestId}
              mode="additional"
              existingLabel={detail.assemblies[0]?.label ?? quotedProductLabel}
            />
          ) : null}
          <div className="request-context">
            <SurfacePanel title="Ce dorește clientul" label="Ce dorește clientul">
              <p>{detail.description || "Fără descriere."}</p>
            </SurfacePanel>
            <RequestAttachmentsSection
              requestId={detail.requestId}
              attachments={detail.attachments}
              canUploadAttachments={detail.canUploadAttachments}
            />
            <RequestInstallationSection detail={detail} />
          </div>
          {variants.status === "success" ? (
            <RequestJournal requestId={detail.requestId} canWrite={canCreateQuote} variants={variantRows} />
          ) : null}
        </>
      ) : request.status !== "error" ? (
        <SurfacePanel title="Ce dorește clientul" label="Ce dorește clientul" busy>
          <LoadingFloor variant="facts" label="Se citește cererea" />
        </SurfacePanel>
      ) : null}
      {closeOpen && commercial ? (
        <CommercialCloseDialog
          offerless={(detail?.linkedOffers.length ?? 0) === 0}
          outstandingCount={commercial.outstandingAcceptedWithoutOrder.length}
          orderedCount={detail?.linkedOffers.filter((offer) => offer.orderSnapshotId).length ?? 0}
          acceptedWithoutOrderCount={commercial.outstandingAcceptedWithoutOrder.length}
          busy={closure.busy}
          error={closure.error}
          reason={draft.closeReason}
          onReason={(closeReason) => setDraft((current) => ({ ...current, closeReason }))}
          onConfirm={() => void confirmClose()}
          onDismiss={() => {
            if (!closure.busy) setCloseOpen(false);
          }}
        />
      ) : null}
      {reopenOpen && commercial ? (
        <CommercialReopenDialog
          busy={closure.busy}
          error={closure.error}
          reason={reopenReason}
          onReason={setReopenReason}
          onConfirm={async () => {
            if (await closure.reopen(reopenReason)) {
              setReopenOpen(false);
              setReopenReason("");
            }
          }}
          onDismiss={() => {
            if (!closure.busy) setReopenOpen(false);
          }}
        />
      ) : null}
      {resumeTarget && commercial ? (
        <CommercialResumeDialog
          offerLabel={resumeTarget.label}
          busy={closure.busy}
          error={closure.error}
          reason={resumeReason}
          onReason={setResumeReason}
          onConfirm={async () => {
            if (await closure.resume(resumeTarget.quoteSnapshotId, resumeReason)) {
              setResumeTarget(null);
              setResumeReason("");
            }
          }}
          onDismiss={() => {
            if (!closure.busy) setResumeTarget(null);
          }}
        />
      ) : null}
      {previewId ? (() => {
        const offers = detail?.linkedOffers ?? [];
        const index = offers.findIndex((offer) => offer.quoteSnapshotId === previewId);
        return (
          <RequestOfferPreview
            offerId={previewId}
            sheet={previewSheet}
            position={{ index, count: offers.length }}
            onSheet={(sheet) =>
              navigate(
                hrefWith((params) => {
                  if (sheet === "comanda") params.set("foaie", "comanda");
                  else params.delete("foaie");
                }),
                "replace",
              )}
            onMove={(delta) => {
              const next = offers[index + delta];
              if (next) preview.open(next.quoteSnapshotId);
            }}
            onClose={preview.close}
          />
        );
      })() : null}
    </SlicePage>
  );
}

function phaseText(phase: string, label: string, at: string | null): string {
  const day = phase === "CLOSED" || phase === "REOPENED" ? formatShortDay(at) : null;
  return day ? `${label} · ${day}` : label;
}

function CommercialStatusBanner({
  commercial,
  administrativeLabel,
}: {
  commercial: CommercialRequestTransport;
  administrativeLabel: string;
}) {
  if (commercial.state !== "CLOSED") {
    if (!commercial.reopenedAt) return null;
    const when = formatTimestamp(commercial.reopenedAt);
    return (
      <section className="cclose-banner" data-tone="reopened" data-testid="commercial-reopened-banner">
        <p>
          <strong>Notă · Redeschisă</strong>
          {when ? ` · ${when}` : null}
          {commercial.reopenedBy?.displayName ? ` · ${commercial.reopenedBy.displayName}` : null}
        </p>
        {commercial.reopenReason ? <p>{commercial.reopenReason}</p> : null}
      </section>
    );
  }
  return (
    <section className="cclose-banner" data-testid="commercial-closed-banner">
      <p>
        <strong>{commercial.stateLabel}</strong>
        {commercial.closeReason ? ` · ${commercial.closeReason}` : null}
      </p>
      <p>
        Starea administrativă rămâne „{administrativeLabel}”. Comenzile, lucrările și producția existente nu se anulează.
        {commercial.outstandingAcceptedWithoutOrder.length > 0
          ? ` ${commercial.outstandingAcceptedWithoutOrder.length === 1 ? "O ofertă acceptată așteaptă comanda." : `${commercial.outstandingAcceptedWithoutOrder.length} oferte acceptate așteaptă comanda.`}`
          : null}
      </p>
    </section>
  );
}
