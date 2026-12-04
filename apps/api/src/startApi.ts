import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { openProvisionedControlPlane } from "./cloud/provision.js";
import { createObjectStore } from "./documents/objectStore.js";
import { isCloudRootConfigured, resolveCloudRoot } from "./cloud/paths.js";
import { createRuntimeRegistry } from "./cloud/runtimeRegistry.js";
import { opsLog } from "./ops/log.js";
import { assertProductionCloudPublicOrigin } from "./ops/origin.js";
import { assertProductionStaticRoot, resolveStaticRoot } from "./ops/productionShape.js";
import {
  acquireCloudRuntimeLease,
  releaseCloudRuntimeLease,
  type CloudRuntimeLease,
} from "./ops/runtimeLease.js";
import { installProcessShutdown, shutdownApi } from "./serverLifecycle.js";

export class CloudConfigurationRequiredError extends Error {
  readonly code = "cloud_configuration_required" as const;

  constructor() {
    super("cloud_configuration_required");
    this.name = "CloudConfigurationRequiredError";
  }
}

export type StartedWorkosApi = {
  hostname: string;
  port: number;
  close: () => Promise<void>;
};

export function startWorkosApi(
  env: NodeJS.ProcessEnv = process.env,
  options: { installSignals?: boolean } = {},
): Promise<StartedWorkosApi> {
  const port = Number(env.PORT ?? 8787);
  const hostname = env.HOST ?? "127.0.0.1";
  const installSignals = options.installSignals ?? true;

  return new Promise((resolveStart, reject) => {
    let settled = false;
    const settleError = (error: unknown) => {
      if (settled) {
        return;
      }
      settled = true;
      reject(error);
    };

    if (!isCloudRootConfigured(env)) {
      settleError(new CloudConfigurationRequiredError());
      return;
    }

    const cloudRoot = resolveCloudRoot(env);
    let staticRoot: string | undefined;
    if (env.NODE_ENV === "production") {
      try {
        assertProductionCloudPublicOrigin(env);
        staticRoot = assertProductionStaticRoot(env);
        createObjectStore(env);
      } catch (error) {
        settleError(error);
        return;
      }
    } else {
      staticRoot = resolveStaticRoot(env);
    }

    let lease: CloudRuntimeLease;
    try {
      lease = acquireCloudRuntimeLease(cloudRoot, "api");
    } catch (error) {
      settleError(error);
      return;
    }

    let controlPlane;
    try {
      controlPlane = openProvisionedControlPlane(cloudRoot);
    } catch (error) {
      releaseCloudRuntimeLease(cloudRoot, lease);
      opsLog("error", "control_plane_open_failed", { code: "open_failed" });
      settleError(error);
      return;
    }

    const registry = createRuntimeRegistry();
    let released = false;
    const closeResources = () => {
      if (released) {
        return;
      }
      released = true;
      registry.closeAll();
      controlPlane.close();
      releaseCloudRuntimeLease(cloudRoot, lease);
    };

    let app;
    try {
      app = createApp({
        cloud: { controlPlane, registry },
        env,
        staticRoot,
      });
    } catch (error) {
      closeResources();
      settleError(error);
      return;
    }

    const server = serve(
      {
        fetch: app.fetch,
        hostname,
        port,
      },
      (info) => {
        if (settled) {
          closeResources();
          return;
        }
        settled = true;
        if (installSignals) {
          installProcessShutdown(server, closeResources);
        }
        opsLog("info", "api_startup", { mode: "cloud", port: info.port });
        console.log(`workos-final-api bound ${info.address}:${info.port}`);
        resolveStart({
          hostname: String(info.address),
          port: info.port,
          close: () => shutdownApi(server, closeResources),
        });
      },
    );
    server.once("error", (error) => {
      closeResources();
      settleError(error);
    });
  });
}
