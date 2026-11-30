import { membershipRoleLabel } from "../adapters/cloudSessionAdapter";
import {
  presentCompanyIdentity,
  presentOfferingAdmin,
  type CompanyIdentityModel,
} from "../adapters/commercialFinancialAdapter";
import { AdminLayout, ExternalMark } from "../admin/AdminLayout";
import { fetchCompanyIdentity, fetchOfferingPolicyAdmin } from "../api/commercialFinancial";
import { Button } from "../components/Button";
import { resourceKeys } from "../data/resourceKeys";
import {
  loadCommercialPolicyAdmin,
  loadExternalProductionAdmin,
  loadFormulasAdmin,
  loadMaterialReadinessAdmin,
  loadOperationalServicesAdmin,
  loadOrganizationAccessAdmin,
  loadPeopleAdmin,
  loadProductEnablementAdmin,
  loadTechnicalSettingsAdmin,
  loadWorkcentersAdmin,
} from "../data/routeLoaders";
import { useResource } from "../data/useResource";
import { administrationDomains } from "../layout/administrationNav";
import {
  administrationAccessLabel,
  administrationAccessMode,
  administrationDestinationState,
  presentCompanyState,
  type AdministrationMapFacts,
} from "../presentation/administrationMap";
import { capabilityAllows, sessionCapabilities, sessionHasCapability } from "../presentation/capabilityAccess";
import { parseAppRoute } from "../routing/appRoute";
import { routeCapability } from "../routing/routeCapability";
import { useCloudSession } from "../session/CloudSessionContext";
import { useOrganizationOperatingPicture } from "./useOrganizationOperatingPicture";

/**
 * R3 · Wave 3 · the hub is the company map: the company first, then five domains on rows. Each
 * destination says what it is for, what it holds now (a server read restated, never inferred) and
 * whether the actor changes it here or only consults it. „Necesită atenție” appears only for a fact
 * the server reported (a read that failed, no product offered for new work).
 */
export function AdminHomePage() {
  const cloud = useCloudSession();
  const organizationName = cloud.organization?.displayName ?? null;
  const roleLabel = membershipRoleLabel(cloud.organization?.membershipRole);
  const owner = cloud.organization?.membershipRole === "owner";
  const role = owner ? "owner" : cloud.organization?.membershipRole === "member" ? "member" : "unknown";
  const { picture, retry } = useOrganizationOperatingPicture({ role });
  // Reads follow the route gate (no capability list never narrows); writes follow the action gate
  // (no capability list keeps the owner-only rule). Both only shape the UI; the API decides.
  const capabilities = sessionCapabilities(cloud);
  const reads = (capability: string) => cloud.ready && capabilityAllows(capabilities, capability);
  const writes = (capability: string) => sessionHasCapability(cloud, capability);

  // Reads beyond the operating picture are made only where the role may make them; they share the
  // cache of their own pages, so opening a destination afterwards does not read it again.
  const company = useResource(reads("prices.client.read") ? resourceKeys.companyIdentity() : null, async () =>
    presentCompanyIdentity(await fetchCompanyIdentity()),
  );
  const commercial = useResource(
    writes("org.settings.manage") ? resourceKeys.commercialAdmin() : null,
    loadCommercialPolicyAdmin,
  );
  const offering = useResource(writes("org.settings.manage") ? resourceKeys.offeringAdmin() : null, async () =>
    presentOfferingAdmin(await fetchOfferingPolicyAdmin()),
  );
  const technical = useResource(
    reads("org.settings.read") ? resourceKeys.technicalAdmin() : null,
    loadTechnicalSettingsAdmin,
  );
  const formulas = useResource(reads("org.settings.read") ? resourceKeys.formulasAdmin() : null, loadFormulasAdmin);
  const access = useResource(
    reads("org.access.read") ? resourceKeys.organizationAccessAdmin() : null,
    loadOrganizationAccessAdmin,
  );
  const people = useResource(resourceKeys.peopleAdmin(), loadPeopleAdmin);
  const workcenters = useResource(resourceKeys.workcentersAdmin(), loadWorkcentersAdmin);
  const products = useResource(resourceKeys.productEnablementAdmin(), loadProductEnablementAdmin);
  const services = useResource(resourceKeys.operationalServicesAdmin(), loadOperationalServicesAdmin);
  const materials = useResource(resourceKeys.materialReadinessAdmin(), loadMaterialReadinessAdmin);
  const external = useResource(resourceKeys.externalProductionAdmin(), loadExternalProductionAdmin);

  const facts: AdministrationMapFacts = {
    company: company.data,
    commercial: commercial.data,
    offering: offering.data,
    technical: technical.data,
    formulas: formulas.data,
    access: access.data,
    people: people.data,
    workcenters: workcenters.data,
    products: products.data,
    services: services.data,
    materials: materials.data,
    external: external.data,
  };
  const noProducts = picture.statusTone === "blocked";

  return (
    <AdminLayout
      current={null}
      title="Administrare"
      lead="Cum este configurată firma pentru lucrările noi. Ofertele și lucrările deja confirmate nu se schimbă."
    >
      {picture.loadFailed ? (
        <div className="adm-attention" role="status">
          <AttentionIcon />
          <p className="adm-attention__text">
            <strong>Unele setări nu s-au putut citi.</strong> Ce nu s-a citit nu este afișat ca lipsă.
          </p>
          <Button variant="secondary" onClick={retry}>
            {picture.retryLabel}
          </Button>
        </div>
      ) : noProducts ? (
        <div className="adm-attention" role="status">
          <AttentionIcon />
          <p className="adm-attention__text">
            <strong>Niciun produs nu este oferit pentru lucrări noi.</strong> {picture.lead}
          </p>
          <a className="adm-link-strong" href={picture.nextAction.href}>
            {picture.nextAction.label}
            <ArrowIcon />
          </a>
        </div>
      ) : null}

      <CompanyIdentityCard
        organizationName={organizationName}
        company={company.data ?? null}
        companyReadable={!cloud.ready || reads("prices.client.read")}
        roleLabel={roleLabel}
        roleNote={cloud.ready ? picture.roleNote : null}
      />

      <nav className="adm-map adm-map--studio" aria-label="Domeniile administrării">
        {administrationDomains().map((domain) => (
          <section key={domain.id} className="adm-domain" data-domain={domain.id} aria-labelledby={`adm-domain-${domain.id}`}>
            <span className="adm-domain__index" aria-hidden="true">
              {domain.index}
            </span>
            <div className="adm-domain__head">
              <h2 id={`adm-domain-${domain.id}`} className="adm-domain__title">
                {domain.label}
              </h2>
              <p className="adm-domain__description">{domain.description}</p>
            </div>
            <ul className="adm-dest-list">
              {domain.items.map((item) => {
                const mode = cloud.ready
                  ? administrationAccessMode(item, { reads, writes }, routeCapability(parseAppRoute(item.href)))
                  : null;
                const state = mode === "none" ? null : administrationDestinationState(item.id, facts);
                return (
                  <li key={item.id}>
                    <a className="adm-dest" href={item.href} data-mode={mode ?? undefined}>
                      <span className="adm-dest__label">
                        {item.label}
                        {item.external ? <ExternalMark /> : null}
                      </span>
                      <span className="adm-dest__purpose">{item.purpose}</span>
                      <span className="adm-dest__facts">
                        {state ? (
                          <span className="adm-dest__state" data-tone={state.tone}>
                            {state.text}
                          </span>
                        ) : null}
                        {mode ? (
                          <span className="adm-dest__mode" data-mode={mode}>
                            {administrationAccessLabel(mode)}
                          </span>
                        ) : null}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
      <p className="adm-note adm-note--quiet">{picture.historyNote}</p>
    </AdminLayout>
  );
}

function CompanyIdentityCard({
  organizationName,
  company,
  companyReadable,
  roleLabel,
  roleNote,
}: {
  organizationName: string | null;
  company: CompanyIdentityModel | null;
  companyReadable: boolean;
  roleLabel: string | null;
  roleNote: string | null;
}) {
  const values = company?.values ?? {};
  const name = values.legalName || organizationName || "Organizația ta";
  const brand = values.brand && values.brand !== values.legalName ? values.brand : null;
  const identifiers = [
    values.fiscalId ? `CIF ${values.fiscalId}` : null,
    values.tradeRegister ? values.tradeRegister : null,
    [values.address, values.locality].filter(Boolean).join(", ") || null,
  ].filter((part): part is string => Boolean(part));
  const state = company ? presentCompanyState(company) : null;
  return (
    <section className="adm-company" aria-labelledby="adm-company-name">
      <div className="adm-company__identity">
        <p className="adm-company__kicker">Firma</p>
        <h2 id="adm-company-name" className="adm-company__name">
          {name}
        </h2>
        {brand ? <p className="adm-company__brand">{brand}</p> : null}
        {identifiers.length > 0 ? (
          <p className="adm-company__ids">
            {identifiers.map((part) => (
              <span key={part}>{part}</span>
            ))}
          </p>
        ) : null}
        {state ? (
          <p className="adm-company__state" data-tone={state.tone}>
            Date pentru documente: {state.text}
          </p>
        ) : !companyReadable ? (
          <p className="adm-company__state" data-tone="neutral">
            Datele legale ale firmei nu sunt disponibile pentru rolul tău.
          </p>
        ) : null}
        {companyReadable ? (
          <a className="adm-link-strong adm-company__link" href="/admin/company">
            Date firmă
            <ArrowIcon />
          </a>
        ) : null}
      </div>
      {roleLabel || roleNote ? (
        <div className="adm-company__actor">
          {roleLabel ? (
            <p className="adm-company__role">
              <span className="adm-company__role-label">Rolul tău</span>
              <strong>{roleLabel}</strong>
            </p>
          ) : null}
          {roleNote ? <p className="adm-company__role-note">{roleNote}</p> : null}
        </div>
      ) : null}
    </section>
  );
}

function AttentionIcon() {
  return (
    <svg className="adm-icon" width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 2.5l6 10.5H2z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 7v3M8 11.6v.1" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg className="adm-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
