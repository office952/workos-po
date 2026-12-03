import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  completeCloudSecondFactor,
  fetchCloudSession,
  loginCloud,
  logoutCloud,
  switchCloudOrganization,
} from "../api/cloudSession";
import type {
  CloudLoginPresentation,
  CloudSessionPresentation,
} from "../adapters/cloudSessionAdapter";
import { invalidateAfterCloudBoundaryChange } from "../data/invalidation";
import {
  clearCloudAuthenticatedMark,
  consumeCloudSessionExpiredMark,
  rememberCloudAuthenticated,
} from "./cloudAuth";
import { clearConfiguratorSession } from "./configuratorSession";
import { clearClientsRegistryMemory } from "./clientsRegistryMemory";
import { clearRegistryMemory } from "./registryMemory";
import { CLIENT_DOCUMENTS_MEMORY_KEY, CLIENT_HISTORY_MEMORY_KEY, CLIENT_PHOTOS_MEMORY_KEY, CLIENT_REQUESTS_MEMORY_KEY, CLIENT_WORKS_MEMORY_KEY, JOBS_MEMORY_KEY, REQUESTS_MEMORY_KEY } from "./registryMemoryKeys";
import { cloudSessionScope, readRememberedCloudScope, rememberCloudScope } from "./cloudSessionScope";
import {
  advanceCloudBoundaryVersion,
  restoreCloudUnauthorizedExpiry,
  setCloudForbiddenHandler,
  setCloudUnauthorizedHandler,
  suppressCloudUnauthorizedExpiry,
} from "./sessionExpiryBridge";

const emptySession: CloudSessionPresentation = {
  mode: "single_plane",
  authConfigured: true,
  user: null,
  organization: null,
  memberships: [],
};

type CloudSessionState = CloudSessionPresentation & {
  ready: boolean;
  unavailable: boolean;
  sessionExpired: boolean;
  login: (
    email: string,
    password: string,
    organizationId?: string,
  ) => Promise<CloudLoginPresentation>;
  completeSecondFactor: (challengeToken: string, code: string) => Promise<CloudLoginPresentation>;
  logout: () => Promise<void>;
  switchOrganization: (organizationId: string) => Promise<CloudLoginPresentation>;
  refresh: () => Promise<void>;
};

const CloudSessionContext = createContext<CloudSessionState | null>(null);

function forgetOrganizationBoundState(): void {
  advanceCloudBoundaryVersion();
  invalidateAfterCloudBoundaryChange();
  clearConfiguratorSession();
  clearClientsRegistryMemory();
  clearRegistryMemory(REQUESTS_MEMORY_KEY, JOBS_MEMORY_KEY, CLIENT_HISTORY_MEMORY_KEY, CLIENT_WORKS_MEMORY_KEY, CLIENT_PHOTOS_MEMORY_KEY, CLIENT_DOCUMENTS_MEMORY_KEY, CLIENT_REQUESTS_MEMORY_KEY);
}

export function CloudSessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [session, setSession] = useState<CloudSessionPresentation>(emptySession);
  const scopeRef = useRef<string | null | undefined>(undefined);

  const applySession = useCallback((current: CloudSessionPresentation) => {
    const nextScope = cloudSessionScope(current);
    const previousScope = scopeRef.current === undefined ? readRememberedCloudScope() : scopeRef.current;
    if (previousScope !== nextScope) {
      forgetOrganizationBoundState();
    }
    scopeRef.current = nextScope;
    rememberCloudScope(nextScope);
    setSession(current);
    if (current.user && current.organization) {
      restoreCloudUnauthorizedExpiry();
      rememberCloudAuthenticated();
      setSessionExpired(false);
    }
  }, []);

  const markSessionExpired = useCallback(() => {
    if (scopeRef.current !== null) {
      scopeRef.current = null;
      rememberCloudScope(null);
      forgetOrganizationBoundState();
    }
    setSessionExpired(true);
    setSession((current) => ({
      ...current,
      user: null,
      organization: null,
    }));
  }, []);

  const refresh = useCallback(async () => {
    const current = await fetchCloudSession();
    applySession(current);
    if (
      current.mode === "cloud" &&
      (!current.user || !current.organization) &&
      consumeCloudSessionExpiredMark()
    ) {
      setSessionExpired(true);
    }
    setUnavailable(false);
    setReady(true);
  }, [applySession]);

  useEffect(() => {
    let cancelled = false;
    void fetchCloudSession()
      .then((current) => {
        if (cancelled) {
          return;
        }
        applySession(current);
        if (
          current.mode === "cloud" &&
          (!current.user || !current.organization) &&
          consumeCloudSessionExpiredMark()
        ) {
          setSessionExpired(true);
        }
        setUnavailable(false);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setUnavailable(true);
          setReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [applySession]);

  useEffect(() => {
    setCloudUnauthorizedHandler(() => {
      markSessionExpired();
    });
    return () => {
      setCloudUnauthorizedHandler(null);
    };
  }, [markSessionExpired]);

  useEffect(() => {
    // V1: a role change or a withdrawn capability shows up as 403; re-read the session.
    setCloudForbiddenHandler(() => {
      void refresh().catch(() => undefined);
    });
    return () => {
      setCloudForbiddenHandler(null);
    };
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string, organizationId?: string) => {
      const result = await loginCloud(email, password, organizationId);
      if (result.ok) {
        applySession(result.session);
        setUnavailable(false);
        setSessionExpired(false);
      } else if ("mfaRequired" in result && result.mfaRequired) {
        setSessionExpired(false);
      }
      return result;
    },
    [applySession],
  );

  const completeSecondFactor = useCallback(
    async (challengeToken: string, code: string) => {
      const result = await completeCloudSecondFactor(challengeToken, code);
      if (result.ok) {
        applySession(result.session);
        setUnavailable(false);
        setSessionExpired(false);
      }
      return result;
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    suppressCloudUnauthorizedExpiry();
    setSessionExpired(false);
    try {
      await logoutCloud();
    } catch {
      restoreCloudUnauthorizedExpiry();
      throw new Error("cloud_logout_failed");
    }
    clearCloudAuthenticatedMark();
    scopeRef.current = null;
    rememberCloudScope(null);
    forgetOrganizationBoundState();
    const current = await fetchCloudSession().catch(() => emptySession);
    applySession(current);
  }, [applySession]);

  const switchOrganization = useCallback(
    async (organizationId: string) => {
      const result = await switchCloudOrganization(organizationId);
      if (result.ok) {
        applySession(result.session);
      }
      return result;
    },
    [applySession],
  );

  const value = useMemo(
    () => ({
      ...session,
      ready,
      unavailable,
      sessionExpired,
      login,
      completeSecondFactor,
      logout,
      switchOrganization,
      refresh,
    }),
    [session, ready, unavailable, sessionExpired, login, completeSecondFactor, logout, switchOrganization, refresh],
  );

  return <CloudSessionContext.Provider value={value}>{children}</CloudSessionContext.Provider>;
}

export function useCloudSession(): CloudSessionState {
  const value = useContext(CloudSessionContext);
  if (!value) {
    throw new Error("CloudSessionProvider missing");
  }
  return value;
}
