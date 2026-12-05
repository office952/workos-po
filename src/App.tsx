import { useEffect, useState, type ReactNode } from "react";
import type { HealthPresentation } from "./adapters/healthAdapter";
import { loadResource } from "./data/resourceCache";
import { resourceKeys } from "./data/resourceKeys";
import { loadHealthPresentation } from "./data/routeLoaders";
import type { AccountAreaProps } from "./layout/AccountArea";
import { AppShell } from "./layout/AppShell";
import { PageRegion } from "./layout/PageRegion";
import { StateNotice } from "./components/StateNotice";
import { RouteLoadingPage } from "./layout/RouteLoadingPage";
import { presentRouteChrome } from "./layout/routeChrome";
import { safeHrefAfterOrganizationSwitch } from "./routing/organizationSwitchLocation";
import {
  canonicalLocation,
  parseAppRoute,
  parseJobContext,
  parsePlanContext,
  parseJobSheetSection,
  parseJobsView,
  parseOperationalReturn,
  parseSpineContext,
  readVariantId,
  parseFileContext,
  parseTaskContext,
  parsePublicAccountRoute,
  type AppRoute,
} from "./routing/appRoute";
import { routeCapability } from "./routing/routeCapability";
import { AccountSecurityPage } from "./surfaces/AccountSecurityPage";
import { PublicAccountPage } from "./surfaces/PublicAccountPage";
import {
  activeNavigationGuard,
  navigate,
  readAppLocation,
  sameOriginNavigation,
  type AppLocation,
} from "./routing/navigate";
import {
  entryIndex,
  isNavigateDispatch,
  notePopNavigation,
  settleArrival,
  trackScrollPositions,
} from "./routing/navigationMemory";
import {
  isAuthEntryPath,
  resolveCloudAuthGate,
  resolvePostAuthenticationPath,
} from "./session/cloudAuth";
import { CloudSessionProvider, useCloudSession } from "./session/CloudSessionContext";
import { cloudSessionScope } from "./session/cloudSessionScope";
import { configuratorContextKey } from "./session/configuratorSession";
import { AtelierPage } from "./surfaces/AtelierPage";
import { AuthGatePage } from "./surfaces/AuthGatePage";
import { CatalogPage } from "./surfaces/CatalogPage";
import { AssemblyPage } from "./surfaces/AssemblyPage";
import { ClientDetailPage } from "./surfaces/ClientDetailPage";
import { ClientsPage } from "./surfaces/ClientsPage";
import { ConfiguratorPage, readAssemblyMemberRole } from "./surfaces/ConfiguratorPage";
import { FailClosedPage } from "./surfaces/FailClosedPage";
import { FoundationProofPage } from "./surfaces/FoundationProofPage";
import { JobDetailPage } from "./surfaces/JobDetailPage";
import { JobsPage } from "./surfaces/JobsPage";
import { AssemblyQuotePage } from "./surfaces/AssemblyQuotePage";
import { QuoteSnapshotPage } from "./surfaces/QuoteSnapshotPage";
import { QuotesPage } from "./surfaces/QuotesPage";
import { RequestDetailPage } from "./surfaces/RequestDetailPage";
import { RequestsPage } from "./surfaces/RequestsPage";
import { NewRequestPage } from "./surfaces/NewRequestPage";
import { CommercialAdminPage } from "./surfaces/CommercialAdminPage";
import { OfferingPolicyAdminPage } from "./surfaces/OfferingPolicyAdminPage";
import { CompanyAdminPage } from "./surfaces/CompanyAdminPage";
import { ResourcesAdminPage } from "./surfaces/ResourcesAdminPage";
import { ExternalProductionAdminPage } from "./surfaces/ExternalProductionAdminPage";
import { MaterialReadinessAdminPage } from "./surfaces/MaterialReadinessAdminPage";
import { OperationalServicesAdminPage } from "./surfaces/OperationalServicesAdminPage";
import { FormulasAdminPage } from "./surfaces/FormulasAdminPage";
import { TechnicalAdminPage } from "./surfaces/TechnicalAdminPage";
import { PeopleAdminPage } from "./surfaces/PeopleAdminPage";
import { WorkcentersAdminPage } from "./surfaces/WorkcentersAdminPage";
import { ProductEnablementAdminPage } from "./surfaces/ProductEnablementAdminPage";
import { ProductDefinitionStudioPage } from "./surfaces/ProductDefinitionStudioPage";
import { PlatformAdminPage } from "./surfaces/PlatformAdminPage";
import { AccessAdminPage } from "./surfaces/AccessAdminPage";
import { AdminHomePage } from "./surfaces/AdminHomePage";
import { StartPage } from "./surfaces/StartPage";
import { ThemeSync } from "./theme/ThemeControl";

function syncCanonicalLocation(): AppLocation {
  const next = canonicalLocation(window.location.pathname, window.location.search);
  if (next) {
    window.history.replaceState({}, "", next);
  }
  return readAppLocation();
}

function operatorContext(route: AppRoute): string {
  return presentRouteChrome(route).contextLabel;
}

function renderRoute(route: AppRoute, search: string): ReactNode {
  switch (route.name) {
    case "home":
      return <StartPage />;
    case "clients":
      return <ClientsPage search={search} />;
    case "client":
      return <ClientDetailPage customerId={route.customerId} search={search} />;
    case "requests":
      return <RequestsPage search={search} />;
    case "new-request":
      return <NewRequestPage key={search} />;
    case "request":
      return <RequestDetailPage requestId={route.requestId} search={search} />;
    case "catalog":
      return <CatalogPage />;
    case "assembly":
      return <AssemblyPage />;
    case "configurator": {
      const context = parseSpineContext(search);
      const assemblyId = new URLSearchParams(search).get("assembly");
      const memberRole = new URLSearchParams(search).get("role");
      const variantId = readVariantId(search);
      const step = new URLSearchParams(search).get("pas");
      return (
        <ConfiguratorPage
          key={`${configuratorContextKey({ ...context, assemblyId })}\u001f${variantId ?? ""}`}
          variantId={variantId}
          openReviewStep={step === "verificare"}
          customerId={context.customerId}
          requestId={context.requestId}
          productCode={context.productCode}
          assemblyId={assemblyId}
          memberRole={readAssemblyMemberRole(memberRole)}
          openPriceStep={step === "pret"}
        />
      );
    }
    case "quotes":
      return <QuotesPage search={search} />;
    case "assembly-quote":
      return <AssemblyQuotePage quoteSnapshotId={route.quoteSnapshotId} />;
    case "quote":
      return (
        <QuoteSnapshotPage
          productCode={route.productCode}
          quoteSnapshotId={route.quoteSnapshotId}
        />
      );
    case "jobs":
      return <JobsPage view={parseJobsView(search)} search={search} />;
    case "job":
      return <JobDetailPage jobId={route.jobId} taskId={parseTaskContext(search)} section={parseJobSheetSection(search)} fileId={parseFileContext(search)} />;
    case "planning":
      return <JobsPage view="resources" />;
    case "atelier":
      return (
        <AtelierPage
          jobId={parseJobContext(search)}
          returnTo={parseOperationalReturn(search)}
          planId={parsePlanContext(search)}
          taskId={parseTaskContext(search)}
        />
      );
    case "execution":
      // Defensive fallback; normal entry is replaced by canonicalLocation.
      return <AtelierPage planId={route.planId} taskId={parseTaskContext(search)} jobId={parseJobContext(search)} />;
    case "admin":
      return <AdminHomePage />;
    case "admin-resources":
      return <ResourcesAdminPage />;
    case "admin-services":
      return <OperationalServicesAdminPage />;
    case "admin-material-readiness":
      return <MaterialReadinessAdminPage />;
    case "admin-external-production":
      return <ExternalProductionAdminPage />;
    case "admin-commercial":
      return <CommercialAdminPage />;
    case "admin-offering":
      return <OfferingPolicyAdminPage />;
    case "admin-company":
      return <CompanyAdminPage />;
    case "admin-technical":
      return <TechnicalAdminPage />;
    case "admin-formulas":
      return <FormulasAdminPage />;
    case "admin-products":
      return <ProductEnablementAdminPage />;
    case "admin-product-definitions":
      return <ProductDefinitionStudioPage />;
    case "admin-access":
      return <AccessAdminPage />;
    case "admin-people":
      return <PeopleAdminPage />;
    case "admin-person":
      return <PeopleAdminPage personId={route.personId} />;
    case "admin-workcenters":
      return <WorkcentersAdminPage />;
    case "admin-workcenter":
      return <WorkcentersAdminPage workcenterId={route.workcenterId} />;
    case "admin-machine":
      return (
        <WorkcentersAdminPage
          workcenterId={route.workcenterId}
          machineId={route.machineId}
        />
      );
    case "foundation":
      return <FoundationProofPage />;
    case "account-security":
      return <AccountSecurityPage />;
    case "unknown":
      return (
        <PageRegion>
          <StateNotice
            kind="empty"
            title="Pagină inexistentă"
            reason="Această adresă nu există în aplicație."
            action={<a className="text-link" href="/">Înapoi la pagina principală</a>}
          />
        </PageRegion>
      );
    default: {
      const exhaustive: never = route;
      return exhaustive;
    }
  }
}

/**
 * V1 Organization Access: a route the active role cannot use shows a calm "no access" state.
 * This only reflects the server capabilities; the API enforces them independently.
 */
function renderGuardedRoute(route: AppRoute, search: string, capabilities: readonly string[] | null): ReactNode {
  const needed = routeCapability(route);
  if (capabilities && needed && !capabilities.includes(needed)) {
    // The workshop lands on its own start page instead of the launchpad.
    if (route.name === "home" && capabilities.includes("execution.operate")) {
      return <AtelierPage jobId={null} returnTo={null} planId={null} taskId={null} />;
    }
    return (
      <PageRegion>
        <StateNotice
          kind="empty"
          title="Nu ai acces la această secțiune"
          reason="Rolul tău în organizație nu include această parte a aplicației. Dacă ai nevoie de ea, cere proprietarului organizației."
          action={<a className="text-link" href="/">Înapoi la pagina principală</a>}
        />
      </PageRegion>
    );
  }
  return renderRoute(route, search);
}

function presentAccount(cloud: ReturnType<typeof useCloudSession>): AccountAreaProps | null {
  if (cloud.mode !== "cloud" || !cloud.user || !cloud.organization) {
    return null;
  }
  return {
    organizationName: cloud.organization.displayName,
    userLabel: cloud.user.email,
    membershipRole: cloud.organization.membershipRole,
    memberships: cloud.memberships,
    currentOrganizationId: cloud.organization.organizationId,
    onSwitchOrganization: async (organizationId) => {
      const result = await cloud.switchOrganization(organizationId);
      if (result.ok) {
        const next = safeHrefAfterOrganizationSwitch(window.location.pathname, window.location.search);
        if (next) navigate(next, "replace", { bypassGuard: true });
      }
      return result;
    },
    onLogout: () => cloud.logout(),
  };
}

export function App() {
  return (
    <CloudSessionProvider>
      <ThemeSync />
      <AppRuntime />
    </CloudSessionProvider>
  );
}

function AppRuntime() {
  const cloud = useCloudSession();
  const [location, setLocation] = useState(syncCanonicalLocation);

  useEffect(() => trackScrollPositions(), []);

  useEffect(() => {
    settleArrival();
  }, [location.pathname, location.search]);

  useEffect(() => {
    let held: string | null = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    let heldIndex = entryIndex(window.history.state);
    // N-018 · a held Back/Forward is undone with history.go and, once the page lets it go,
    // repeated with the same step, so the stack (and Forward) stays exactly as the browser had it.
    let undoing = false;
    let releasing = false;
    let releaseAfterUndo: (() => void) | null = null;
    function onPop(event: PopStateEvent): void {
      if (!isNavigateDispatch(event)) {
        if (undoing) {
          undoing = false;
          const release = releaseAfterUndo;
          releaseAfterUndo = null;
          release?.();
          return;
        }
        const guard = releasing ? null : activeNavigationGuard();
        releasing = false;
        const destination = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        if (guard && held && destination !== held) {
          const toIndex = entryIndex(event.state);
          if (toIndex !== null && heldIndex !== null && toIndex !== heldIndex) {
            const delta = heldIndex - toIndex;
            undoing = true;
            window.history.go(delta);
            const proceed = () => {
              const step = () => {
                releasing = true;
                window.history.go(-delta);
              };
              if (undoing) releaseAfterUndo = step;
              else step();
            };
            if (!guard(destination, proceed)) proceed();
            return;
          }
          // Entries this tab did not number: put the page back and continue as a new entry.
          window.history.pushState({}, "", held);
          const proceed = () => navigate(destination, "push", { bypassGuard: true });
          if (!guard(destination, proceed)) proceed();
          return;
        }
        notePopNavigation();
      }
      held = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      heldIndex = entryIndex(window.history.state);
      setLocation(syncCanonicalLocation());
    }
    function onClick(event: MouseEvent): void {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const anchor = target.closest("a");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }
      const href = sameOriginNavigation(anchor, event);
      if (href === null) {
        return;
      }
      event.preventDefault();
      navigate(href);
    }
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const gate = resolveCloudAuthGate(cloud);
  const publicAccountRoute = parsePublicAccountRoute(location.pathname);

  useEffect(() => {
    if (gate !== "authenticated" || publicAccountRoute) {
      return;
    }
    const landing = resolvePostAuthenticationPath(location.pathname, location.search);
    const current = `${location.pathname}${location.search}`;
    if (landing !== current) {
      navigate(landing, "replace");
    }
  }, [gate, location.pathname, location.search, publicAccountRoute]);

  // V1: invitation, password reset and email verification work with or without a session.
  if (publicAccountRoute) {
    return (
      <PublicAccountPage
        kind={publicAccountRoute}
        signedInEmail={gate === "authenticated" ? cloud.user?.email ?? null : null}
      />
    );
  }

  if (gate !== "authenticated") {
    return (
      <AuthGatePage
        kind={gate}
        returnPath={resolvePostAuthenticationPath(location.pathname, location.search)}
      />
    );
  }

  if (cloud.platformOperator && cloud.user) {
    const route = parseAppRoute(location.pathname);
    const ownSecurity = route.name === "account-security";
    return (
      <AppShell
        contextLabel="Administrare platformă"
        mode="slice"
        currentHref={ownSecurity ? "/cont/securitate" : "/platform"}
        capabilities={[]}
        account={{
          organizationName: "Administrare platformă",
          userLabel: cloud.user.email,
          memberships: [],
          currentOrganizationId: "",
          onLogout: () => cloud.logout(),
        }}
      >
        {ownSecurity ? <AccountSecurityPage /> : <PlatformAdminPage />}
      </AppShell>
    );
  }

  if (isAuthEntryPath(location.pathname)) {
    return (
      <AppShell
        contextLabel="WorkOS"
        mode="slice"
        currentHref="/"
        account={presentAccount(cloud)}
      >
        <RouteLoadingPage route={{ name: "home" }} />
      </AppShell>
    );
  }

  return (
    <AuthenticatedApp
      key={cloudSessionScope(cloud)}
      location={location}
      account={presentAccount(cloud)}
      capabilities={cloud.mode === "cloud" ? cloud.organization?.capabilities ?? null : null}
    />
  );
}

function AuthenticatedApp({
  location,
  account,
  capabilities,
}: {
  location: AppLocation;
  account: AccountAreaProps | null;
  capabilities: readonly string[] | null;
}) {
  const [health, setHealth] = useState<HealthPresentation | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready">("loading");

  useEffect(() => {
    let cancelled = false;
    void loadResource(resourceKeys.health(), loadHealthPresentation).then((presented) => {
      if (!cancelled) {
        setHealth(presented);
        setLoadState("ready");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const route = parseAppRoute(location.pathname);
  if (route.name === "foundation") {
    return <FoundationProofPage />;
  }

  const incompatible = loadState === "ready" && (!health || health.kind === "incompatible");

  return (
    <AppShell
      contextLabel={operatorContext(route)}
      mode="slice"
      currentHref={location.pathname}
      account={account}
      capabilities={capabilities}
    >
      {loadState === "loading" ? (
        <RouteLoadingPage route={route} />
      ) : incompatible ? (
        <FailClosedPage />
      ) : (
        renderGuardedRoute(route, location.search, capabilities)
      )}
    </AppShell>
  );
}
