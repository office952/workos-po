import type { CommercialPolicyAdminTransport } from "../adapters/commercialPolicyAdapter";
import type { CompanyIdentityModel, OfferingAdminModel } from "../adapters/commercialFinancialAdapter";
import type { ExternalProductionAdmin } from "../adapters/externalProductionAdapter";
import type { FormulasAdminTransport } from "../adapters/formulasAdapter";
import type { MaterialReadinessAdmin } from "../adapters/materialReadinessAdapter";
import type { OrganizationAccessAdminTransport } from "../adapters/organizationAccessAdapter";
import type { PeopleAdminTransport } from "../adapters/peopleAdapter";
import type { ProductEnablementAdminTransport } from "../adapters/productEnablementAdapter";
import type { TechnicalSettingsAdminTransport } from "../adapters/technicalSettingsAdapter";
import type { WorkcentersAdminTransport } from "../adapters/workcentersAdapter";
import type { OperationalServicesAdminTransport } from "../api/types";
import type { AdministrationNavItem, AdministrationRailId } from "../layout/administrationNav";

/**
 * Wave 3 · the administration map: what each destination currently holds and what the actor may do
 * there. Every line restates a server read (mode, source, version, counts); nothing is evaluated or
 * inferred. A read that was not made, was refused or failed shows no state rather than a guess.
 */
export type AdministrationAccessMode = "edit" | "read" | "none" | "separate";

export type AdministrationStateTone = "settled" | "attention" | "neutral";

export type AdministrationDestinationState = {
  text: string;
  tone: AdministrationStateTone;
};

export type AdministrationMapFacts = {
  company?: CompanyIdentityModel | null;
  products?: ProductEnablementAdminTransport | null;
  services?: OperationalServicesAdminTransport | null;
  commercial?: CommercialPolicyAdminTransport | null;
  technical?: TechnicalSettingsAdminTransport | null;
  formulas?: FormulasAdminTransport | null;
  people?: PeopleAdminTransport | null;
  workcenters?: WorkcentersAdminTransport | null;
  offering?: OfferingAdminModel | null;
  materials?: MaterialReadinessAdmin | null;
  external?: ExternalProductionAdmin | null;
  access?: OrganizationAccessAdminTransport | null;
};

export function administrationAccessMode(
  item: Pick<AdministrationNavItem, "external" | "writeCapability" | "readNeedsWrite" | "dataReadCapability">,
  gate: { reads: (capability: string) => boolean; writes: (capability: string) => boolean },
  readCapability: string | null,
): AdministrationAccessMode {
  if (item.external) return "separate";
  if (readCapability && !gate.reads(readCapability)) return "none";
  if (item.dataReadCapability && !gate.reads(item.dataReadCapability)) return "none";
  const canWrite = item.writeCapability !== null && gate.writes(item.writeCapability);
  if (item.readNeedsWrite && !canWrite) return "none";
  return canWrite ? "edit" : "read";
}

export function administrationAccessLabel(mode: AdministrationAccessMode): string {
  switch (mode) {
    case "edit":
      return "Modifici aici";
    case "read":
      return "Doar consultare";
    case "none":
      return "Indisponibil pentru rolul tău";
    case "separate":
      return "Spațiu de lucru separat";
    default: {
      const exhaustive: never = mode;
      return exhaustive;
    }
  }
}

function count(value: number, one: string, many: string): string {
  return value === 1 ? `1 ${one}` : `${value} ${many}`;
}

function settled(text: string): AdministrationDestinationState {
  return { text, tone: "settled" };
}

function attention(text: string): AdministrationDestinationState {
  return { text, tone: "attention" };
}

function neutral(text: string): AdministrationDestinationState {
  return { text, tone: "neutral" };
}

export function presentCompanyState(company: CompanyIdentityModel): AdministrationDestinationState {
  if (!company.configured) {
    return attention("Necompletate · ofertele nu pot fi înghețate");
  }
  if (company.completenessStatus !== "COMPLETE" && company.missingRequiredLabels.length > 0) {
    return attention(`Lipsesc: ${company.missingRequiredLabels.join(", ")}`);
  }
  return settled(company.version > 0 ? `Complete · versiunea ${company.version}` : company.completenessLabel);
}

export function administrationDestinationState(
  id: AdministrationRailId,
  facts: AdministrationMapFacts,
): AdministrationDestinationState | null {
  switch (id) {
    case "company":
      return facts.company ? presentCompanyState(facts.company) : null;
    case "products": {
      const products = facts.products;
      if (!products) return null;
      const enabled = products.products.filter((item) => item.enabled).length;
      if (enabled === 0) return attention("Niciun produs pentru lucrări noi");
      return settled(`${enabled} din ${products.products.length} oferite pentru lucrări noi`);
    }
    case "services": {
      const installation = facts.services?.capabilities.find((item) => item.capabilityId === "SITE_INSTALLATION");
      if (!installation) return null;
      if (installation.offerMode === null) return neutral("Montaj: nicio alegere salvată · nu se oferă");
      if (installation.offerMode === "SERVICE_DISABLED") return neutral("Montaj: nu se oferă");
      return settled(`Montaj: ${installation.offerModeLabel}`);
    }
    case "commercial": {
      const commercial = facts.commercial;
      if (!commercial) return null;
      if (!commercial.resolutionOk) return attention("Valorile nu pot fi citite complet");
      return commercial.activeVersion === null
        ? neutral("Valorile sistemului · neconfirmate de firmă")
        : settled(`Versiunea ${commercial.activeVersion} activă`);
    }
    case "technical": {
      const technical = facts.technical;
      if (!technical) return null;
      if (!technical.resolutionOk) return attention("Unele setări nu pot fi folosite");
      return settled(count(technical.settings.length, "setare activă", "setări active"));
    }
    case "formulas": {
      const formulas = facts.formulas;
      if (!formulas) return null;
      if (!formulas.resolutionOk) return attention("Unele formule nu pot fi folosite");
      return settled(count(formulas.formulas.length, "formulă activă", "formule active"));
    }
    case "people": {
      const people = facts.people;
      if (!people) return null;
      const active = people.people.filter((person) => person.status === "ACTIVE");
      if (active.length === 0) return neutral("Nicio persoană · opțional, necesar pentru Atelier");
      const withPin = active.filter((person) => person.operatorPinConfigured).length;
      return settled(`${count(active.length, "persoană activă", "persoane active")} · ${withPin} cu PIN pentru Atelier`);
    }
    case "workcenters": {
      const workcenters = facts.workcenters;
      if (!workcenters) return null;
      const zones = workcenters.workcenters.filter((item) => item.lifecycle === "ACTIVE").length;
      const machines = workcenters.machines.filter((item) => item.lifecycle === "ACTIVE").length;
      if (zones === 0 && machines === 0) return neutral("Nicio zonă · opțional, necesar pentru Atelier");
      return settled(`${count(zones, "zonă", "zone")} · ${count(machines, "utilaj", "utilaje")}`);
    }
    case "offering": {
      const offering = facts.offering;
      if (!offering) return null;
      if (offering.openApprovals > 0) {
        return attention(`${offering.policy.modeLabel} · ${count(offering.openApprovals, "aprobare așteaptă", "aprobări așteaptă")}`);
      }
      return offering.policy.source === "ORGANIZATION"
        ? settled(`${offering.policy.modeLabel} · versiunea ${offering.policy.version}`)
        : neutral(`${offering.policy.modeLabel} · valoarea implicită`);
    }
    case "materials": {
      const materials = facts.materials;
      if (!materials) return null;
      if (materials.source === "CODE_DEFAULT") return neutral(`${materials.modeLabel} · valoarea implicită`);
      return materials.mode === "REQUIRED" ? settled("Obligatoriu la pornire") : neutral("Oprit de firmă");
    }
    case "external-production": {
      const external = facts.external;
      if (!external) return null;
      if (external.source === "CODE_DEFAULT") return neutral(`${external.modeLabel} · valoarea implicită`);
      if (external.mode === "DISABLED") return neutral("Oprit de firmă");
      const providers = external.providers.filter((provider) => provider.active).length;
      return providers === 0
        ? attention("Activ · niciun furnizor activ")
        : settled(`Activ · ${count(providers, "furnizor", "furnizori")}`);
    }
    case "access": {
      const access = facts.access;
      if (!access) return null;
      const members = access.members.filter((member) => member.active).length;
      const invitations = access.invitations.length;
      return settled(
        invitations > 0
          ? `${count(members, "cont activ", "conturi active")} · ${count(invitations, "invitație deschisă", "invitații deschise")}`
          : count(members, "cont activ", "conturi active"),
      );
    }
    case "resources":
    case "catalog":
    case "product-definitions":
      return null;
    default: {
      const exhaustive: never = id;
      return exhaustive;
    }
  }
}
