import { existsSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

export class ProductionStaticRootError extends Error {
  readonly code = "production_static_root_missing" as const;

  constructor() {
    super("production_static_root_missing");
    this.name = "ProductionStaticRootError";
  }
}

/** Directory the API may serve. Production must pass `assertProductionStaticRoot` before the lease. */
export function resolveStaticRoot(env: NodeJS.ProcessEnv): string | undefined {
  const configured = env.WORKOS_STATIC_ROOT?.trim();
  if (configured) {
    return resolve(configured);
  }
  if (env.NODE_ENV === "production") {
    return resolve(process.cwd(), "dist");
  }
  return undefined;
}

/**
 * A production process serves the built frontend from the same origin.
 * The check runs before the runtime lease and does not print the path.
 */
export function assertProductionStaticRoot(env: NodeJS.ProcessEnv): string {
  const root = resolveStaticRoot(env);
  if (!root) {
    throw new ProductionStaticRootError();
  }
  const indexPath = join(root, "index.html");
  try {
    if (!existsSync(indexPath) || !statSync(indexPath).isFile()) {
      throw new ProductionStaticRootError();
    }
  } catch (error) {
    if (error instanceof ProductionStaticRootError) {
      throw error;
    }
    throw new ProductionStaticRootError();
  }
  return root;
}
