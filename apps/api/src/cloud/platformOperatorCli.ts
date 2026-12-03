import { fileURLToPath } from "node:url";
import { rejectArgvPassword, readProvisionPassword } from "./devProvisionCli.js";
import { normalizeEmail, resetCloudLoginAttemptGuard } from "./controlPlane.js";
import {
  assertCloudProvisionNotProduction,
  openProvisionedControlPlane,
  ProvisionConflictError,
} from "./provision.js";
import { grantPlatformOperator, organizationMembershipCount } from "./platformOperator.js";

function readArg(argv: readonly string[], name: string): string {
  const index = argv.indexOf(`--${name}`);
  const value = index >= 0 ? argv[index + 1] : undefined;
  if (!value || value.startsWith("--")) {
    throw new Error(`Missing --${name}`);
  }
  return value;
}

/**
 * Privileged operational bootstrap for the first platform operator.
 * Not callable by an organization user. Refuses production. Password is read from stdin.
 * The account must have no organization membership.
 */
export async function runPlatformOperatorBootstrapCli(
  argv: readonly string[] = process.argv,
  input: NodeJS.ReadableStream & {
    isTTY?: boolean;
    setRawMode?: (mode: boolean) => void;
  } = process.stdin,
): Promise<void> {
  rejectArgvPassword(argv);
  if (!argv.includes("--confirm-platform-bootstrap")) {
    throw new ProvisionConflictError("confirm_required");
  }
  assertCloudProvisionNotProduction();
  const cloudRoot = readArg(argv, "root");
  const email = normalizeEmail(readArg(argv, "email"));
  const password = await readProvisionPassword(argv, input);
  const controlPlane = openProvisionedControlPlane(cloudRoot);
  try {
    let user = controlPlane.getUserByEmail(email);
    if (!user) {
      user = await controlPlane.createUser({ email, password });
    } else {
      const verified = await controlPlane.verifyLogin(email, password);
      if (!verified.ok) {
        throw new ProvisionConflictError(verified.error);
      }
      user = verified.user;
    }
    if (organizationMembershipCount(controlPlane.db, user.userId) > 0) {
      throw new ProvisionConflictError("operator_must_be_distinct");
    }
    const granted = grantPlatformOperator(controlPlane.db, user.userId);
    console.log(granted.alreadyGranted ? "already_granted" : "granted");
    console.log(`platformOperator: ${user.email}`);
  } finally {
    controlPlane.close();
    resetCloudLoginAttemptGuard();
  }
}

const invokedDirectly = process.argv[1]
  ? fileURLToPath(import.meta.url) === process.argv[1] ||
    process.argv[1].replaceAll("\\", "/").endsWith("platformOperatorCli.ts")
  : false;

if (invokedDirectly) {
  await runPlatformOperatorBootstrapCli();
}
