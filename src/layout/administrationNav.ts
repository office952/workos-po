/**
 * R3 · Administration navigation, variant B (WorkOS-N „13 · Administrare”).
 *
 * One taxonomy, named by goal: five domains, each owning existing destinations. Routes and the
 * owner of every configuration stay as they were; only the grouping and the labels shown to the
 * operator live here. The hub, the domain selector, the tabs and the phone sheet all read this list,
 * so there is no second menu to keep in sync.
 *
 * Wave 3: who sets the price, which optional modules run and who signs in are company rules, not
 * calculation or execution; they share „Cum funcționează firma”.
 */
export type AdministrationRailId =
  | "catalog"
  | "commercial"
  | "offering"
  | "company"
  | "resources"
  | "services"
  | "materials"
  | "technical"
  | "formulas"
  | "products"
  | "product-definitions"
  | "access"
  | "people"
  | "workcenters"
  | "external-production";

export type AdministrationDomainId = "company" | "offer" | "calculation" | "workshop" | "operation";

export type AdministrationNavItem = {
  id: AdministrationRailId;
  label: string;
  href: string;
  purpose: string;
  /** Catalog is a separate workspace: shown with an outward mark, never as an admin tab. */
  external: boolean;
  /**
   * The server capability that saves on this destination (`apps/api/src/cloud/routePolicy.ts`).
   * Only labels what the actor may do here; every write is authorized again by the API.
   */
  writeCapability: string | null;
  /** The destination's read itself needs the write capability (owner-only policies). */
  readNeedsWrite: boolean;
  /** The server read needs a narrower capability than the route itself. */
  dataReadCapability: string | null;
  selected: boolean;
  current: boolean;
  group: string;
};

export type AdministrationDomain = {
  id: AdministrationDomainId;
  index: string;
  label: string;
  description: string;
  items: AdministrationNavItem[];
};

type DomainDefinition = {
  id: AdministrationDomainId;
  label: string;
  description: string;
  items: readonly {
    id: AdministrationRailId;
    label: string;
    href: string;
    purpose: string;
    external?: boolean;
    writeCapability: string | null;
    readNeedsWrite?: boolean;
    dataReadCapability?: string;
  }[];
};

const ADMINISTRATION_DOMAINS: readonly DomainDefinition[] = [
  {
    id: "company",
    label: "Firma",
    description: "Identitatea legală, fiscală și bancară de pe documente.",
    items: [
      {
        id: "company",
        label: "Date firmă",
        href: "/admin/company",
        purpose: "Denumire, CIF, registru, adresă și date bancare pentru oferte.",
        writeCapability: "org.settings.manage",
        dataReadCapability: "prices.client.read",
      },
    ],
  },
  {
    id: "offer",
    label: "Ce oferi",
    description: "Ce poate fi ales pentru lucrările noi.",
    items: [
      {
        id: "products",
        label: "Produse oferite",
        href: "/admin/products",
        purpose: "Alege produsele care apar pentru lucrări noi.",
        writeCapability: "org.settings.manage",
      },
      {
        id: "product-definitions",
        label: "Definiții de produs",
        href: "/admin/definitii-produs",
        purpose: "Creează o familie nouă din componentele cunoscute de motor.",
        writeCapability: "org.settings.manage",
      },
      {
        id: "services",
        label: "Servicii operaționale",
        href: "/admin/services",
        purpose: "Alege cum este oferit montajul la locație.",
        writeCapability: "resources.manage",
      },
      {
        id: "catalog",
        label: "Catalog",
        href: "/catalog",
        purpose: "Construcția, componentele și regulile produselor. Spațiu de lucru separat.",
        external: true,
        writeCapability: null,
      },
    ],
  },
  {
    id: "calculation",
    label: "Cum calculezi",
    description: "Valorile de pornire pentru oferte, costurile interne și calculul tehnic.",
    items: [
      {
        id: "commercial",
        label: "Valori comerciale",
        href: "/admin/commercial",
        purpose: "Adaosul, discountul și TVA-ul cu care pornesc ofertele noi.",
        writeCapability: "org.settings.manage",
        readNeedsWrite: true,
      },
      {
        id: "resources",
        label: "Costuri de producție",
        href: "/admin/resources",
        purpose: "Costul materialelor, manopera și tarifele operațiilor.",
        writeCapability: "costs.internal.manage",
      },
      {
        id: "technical",
        label: "Setări tehnice",
        href: "/admin/technical",
        purpose: "Valorile tehnice folosite de formule la lucrările noi.",
        writeCapability: "org.settings.manage",
      },
      {
        id: "formulas",
        label: "Formule de calcul",
        href: "/admin/formulas",
        purpose: "Cum se calculează cantitățile tehnice și din ce depind.",
        writeCapability: "org.settings.manage",
      },
    ],
  },
  {
    id: "workshop",
    label: "Echipa și atelierul",
    description: "Cine lucrează și pe ce zone și utilaje.",
    items: [
      {
        id: "people",
        label: "Oameni",
        href: "/admin/people",
        purpose: "Persoanele care pot lucra în producție. Nu toate au cont în aplicație.",
        writeCapability: "resources.manage",
      },
      {
        id: "workcenters",
        label: "Zone și utilaje",
        href: "/admin/workcenters",
        purpose: "Zonele de lucru, utilajele și ce operații pot găzdui.",
        writeCapability: "resources.manage",
      },
    ],
  },
  {
    id: "operation",
    label: "Cum funcționează firma",
    description: "Cine decide prețul, ce module opționale folosești și cine intră în aplicație.",
    items: [
      {
        id: "offering",
        label: "Reguli de ofertare",
        href: "/admin/offering",
        purpose: "Cine stabilește prețul și când este nevoie de aprobarea ta.",
        writeCapability: "org.settings.manage",
        readNeedsWrite: true,
      },
      {
        id: "materials",
        label: "Materiale execuție",
        href: "/admin/material-readiness",
        purpose: "Dacă pornirea unei sarcini cere materialele confirmate.",
        writeCapability: "org.settings.manage",
      },
      {
        id: "external-production",
        label: "Execuție externă",
        href: "/admin/external-production",
        purpose: "Dacă o sarcină poate fi predată unui furnizor din afara atelierului.",
        writeCapability: "org.settings.manage",
      },
      {
        id: "access",
        label: "Acces organizație",
        href: "/admin/access",
        purpose: "Conturile care se pot autentifica și rolul fiecăruia.",
        writeCapability: "org.access.manage",
      },
    ],
  },
];

export function administrationDomains(current: AdministrationRailId | null = null): AdministrationDomain[] {
  return ADMINISTRATION_DOMAINS.map((domain, index) => ({
    id: domain.id,
    index: String(index + 1).padStart(2, "0"),
    label: domain.label,
    description: domain.description,
    items: domain.items.map((item) => ({
      id: item.id,
      label: item.label,
      href: item.href,
      purpose: item.purpose,
      external: item.external === true,
      writeCapability: item.writeCapability,
      readNeedsWrite: item.readNeedsWrite === true,
      dataReadCapability: item.dataReadCapability ?? null,
      selected: item.id === current,
      current: item.id === current,
      group: domain.label,
    })),
  }));
}

/** The domain that owns a destination. */
export function administrationDomainOf(id: AdministrationRailId): AdministrationDomain {
  const domains = administrationDomains(id);
  const found = domains.find((domain) => domain.items.some((item) => item.id === id));
  if (!found) {
    throw new Error(`Unknown administration destination: ${id}`);
  }
  return found;
}

/** Kept for callers that only need the flat list (legacy name). */
export function administrationGroups(current: AdministrationRailId | null = null) {
  return administrationDomains(current);
}

export function administrationRailItems(current: AdministrationRailId): AdministrationNavItem[] {
  return administrationDomains(current).flatMap((domain) => domain.items);
}
