import { readdirSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import {
  readScopedDocumentBytes,
  removeScopedDocumentFile,
  writeScopedDocumentBytes,
} from "../requests/attachmentStorage.js";

export type StoredObject = {
  storageKey: string;
  sha256: string;
};

export type PutObjectInput = {
  scopeSegments: readonly string[];
  bytes: Uint8Array;
  documentsRoot: string;
  maxBytes?: number;
  declaredType?: string | null;
  allowedTypes?: readonly string[] | null;
};

export class ObjectStoreError extends Error {
  readonly code: "file_too_large" | "invalid_type" | "hosted_storage_not_configured" | "object_storage_unknown";

  constructor(code: ObjectStoreError["code"]) {
    super(code);
    this.name = "ObjectStoreError";
    this.code = code;
  }
}

/**
 * File bytes are stored through this contract. The business engine keeps metadata
 * in the organization plane and asks the store for the bytes.
 * `local` is the current documents directory.
 * `hosted` is reserved and fails closed: no cloud account and no simulated provider.
 */
export interface ObjectStore {
  put(input: PutObjectInput): StoredObject;
  read(scopeSegments: readonly string[], storageKey: string, documentsRoot: string): Uint8Array | null;
  remove(scopeSegments: readonly string[], storageKey: string, documentsRoot: string): void;
  discardIncomplete(documentsRoot: string, olderThanMs: number, now?: number): number;
}

class LocalObjectStore implements ObjectStore {
  put(input: PutObjectInput): StoredObject {
    if (input.maxBytes !== undefined && input.bytes.byteLength > input.maxBytes) {
      throw new ObjectStoreError("file_too_large");
    }
    if (input.allowedTypes && input.allowedTypes.length > 0) {
      const declared = input.declaredType?.trim().toLowerCase() ?? "";
      if (!input.allowedTypes.some((type) => type.toLowerCase() === declared)) {
        throw new ObjectStoreError("invalid_type");
      }
    }
    this.discardIncomplete(input.documentsRoot, 60 * 60 * 1000);
    const stored = writeScopedDocumentBytes({
      scopeSegments: input.scopeSegments,
      bytes: input.bytes,
      documentsRoot: input.documentsRoot,
    });
    return { storageKey: stored.storageKey, sha256: stored.sha256 };
  }

  read(scopeSegments: readonly string[], storageKey: string, documentsRoot: string): Uint8Array | null {
    return readScopedDocumentBytes(scopeSegments, storageKey, documentsRoot);
  }

  remove(scopeSegments: readonly string[], storageKey: string, documentsRoot: string): void {
    removeScopedDocumentFile(scopeSegments, storageKey, documentsRoot);
  }

  discardIncomplete(documentsRoot: string, olderThanMs: number, now = Date.now()): number {
    return discardTempFiles(documentsRoot, olderThanMs, now);
  }
}

export function createObjectStore(env: NodeJS.ProcessEnv = process.env): ObjectStore {
  const mode = env.WORKOS_OBJECT_STORAGE?.trim() || "local";
  if (mode === "local") {
    return new LocalObjectStore();
  }
  if (mode === "hosted") {
    throw new ObjectStoreError("hosted_storage_not_configured");
  }
  throw new ObjectStoreError("object_storage_unknown");
}

function discardTempFiles(directory: string, olderThanMs: number, now: number): number {
  let removed = 0;
  let names: string[];
  try {
    names = readdirSync(directory);
  } catch {
    return 0;
  }
  for (const name of names) {
    const path = join(directory, name);
    let info: ReturnType<typeof statSync>;
    try {
      info = statSync(path);
    } catch {
      continue;
    }
    if (info.isDirectory()) {
      removed += discardTempFiles(path, olderThanMs, now);
      continue;
    }
    if (name.startsWith(".tmp-") && now - info.mtimeMs >= olderThanMs) {
      try {
        unlinkSync(path);
        removed += 1;
      } catch {
        // A file still being written stays until the next sweep.
      }
    }
  }
  return removed;
}
