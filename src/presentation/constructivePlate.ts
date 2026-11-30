/** Presentation of component roles already named by the server. Not a measured drawing. */

export type ConstructiveRole = "face" | "volume" | "back" | "lighting" | "body" | "layer";

export type PlateItem = {
  id: string;
  label: string;
  /** Position shared with the part navigator, so a callout and its list row carry the same number. */
  n?: number;
  /** Fixed definition fact, e.g. the material named by the catalog. */
  note?: string | null;
  /** Values chosen in this configuration, as the schema labels them. */
  detail?: string | null;
  /** Server-reported missing facts for this part. */
  missing?: number;
};

export type ConstructivePart = PlateItem & {
  n: number;
  role: ConstructiveRole;
};

export type PlateKind = "channel" | "cassette" | "stack";

/** Reference of the BACK machining field in the server form schema and catalog capabilities. */
export const BACK_PROFILE_REF = "back.profile";

/** Server values of `back.profile`; the drawing only distinguishes them, it never chooses one. */
export type BackProfile = "FLAT" | "GROOVED";

export type BackProfileView = { profile: BackProfile; label: string; note: string | null };

export function backProfileOf(value: unknown): BackProfile | null {
  return value === "FLAT" || value === "GROOVED" ? value : null;
}

/** Options of the server field that the drawing can show, in server order. */
export function backProfileViews(options: readonly { value: string; label: string; note?: string | null }[]): BackProfileView[] {
  return options.flatMap((option) => {
    const profile = backProfileOf(option.value);
    return profile ? [{ profile, label: option.label, note: option.note ?? null }] : [];
  });
}

/** Line under the plate title naming the BACK machining being drawn. */
export function backProfileLine(profile: BackProfile | null, label: string | null): string {
  if (!profile) return "Prelucrarea spatelui nu este aleasă. Îmbinarea inferioară nu este desenată.";
  return `Spate: ${(label ?? profile).toLocaleLowerCase("ro-RO")}.`;
}

export function constructiveRole(id: string): ConstructiveRole {
  const key = id.toUpperCase();
  if (key.includes("LIGHT")) return "lighting";
  if (key.includes("VOLUME") || key.includes("RETURN")) return "volume";
  if (key.includes("BACK")) return "back";
  if (key.includes("ACM") || key.includes("CASSET") || key.includes("BODY")) return "body";
  if (key.includes("FACE")) return "face";
  return "layer";
}

export function plateParts(items: readonly PlateItem[]): ConstructivePart[] {
  return items.map((item, index) => ({ ...item, n: item.n ?? index + 1, role: constructiveRole(item.id) }));
}

export function plateKind(parts: readonly { role: ConstructiveRole }[]): PlateKind {
  if (parts.some((part) => part.role === "volume")) return "channel";
  if (parts.some((part) => part.role === "body")) return "cassette";
  if (parts.some((part) => part.role === "face") && parts.some((part) => part.role === "back")) return "cassette";
  return "stack";
}

export function plateTitle(kind: PlateKind): string {
  switch (kind) {
    case "channel":
      return "Secțiune constructivă";
    case "cassette":
      return "Secțiune prin muchia casetei";
    case "stack":
      return "Ordinea componentelor";
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

export function plateCaption(kind: PlateKind): string {
  switch (kind) {
    case "channel":
      return "Schemă de principiu — fără scară.";
    case "cassette":
      return "Schemă constructivă — fără scară. Profilul cadrului nu este definit.";
    case "stack":
      return "Schemă constructivă — fără scară.";
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

/** Accessible summary of what the drawing shows; selection itself happens in the part list. */
export function plateDescription(kind: PlateKind, parts: readonly ConstructivePart[], selectedId: string | null): string {
  const names = parts.map((part) => part.label).join(", ");
  const selected = parts.find((part) => part.id === selectedId);
  return `${plateTitle(kind)}, schemă fără scară: ${names}.${selected ? ` Selectat: ${selected.label}.` : ""}`;
}

export type CalloutAnchor = { id: string; x: number; y: number };
export type CalloutSlot = { id: string; x: number; level: number };

/**
 * Callouts sit in one row under the drawing, in anchor order. Leaders run down, across, then down;
 * leaders bending left step down from left to right, leaders bending right step down from right
 * to left, so no two leaders cross.
 */
export function layoutCalloutRow(anchors: readonly CalloutAnchor[], left: number, width: number): CalloutSlot[] {
  const sorted = [...anchors].sort((a, b) => a.x - b.x);
  const column = sorted.length > 0 ? width / sorted.length : width;
  const slots = sorted.map((anchor, index) => ({ id: anchor.id, x: left + column * index + 14, ax: anchor.x }));
  const leftward = slots.filter((slot) => slot.x < slot.ax);
  const rightward = slots.filter((slot) => slot.x >= slot.ax).reverse();
  const level = new Map<string, number>();
  leftward.forEach((slot, index) => level.set(slot.id, index));
  rightward.forEach((slot, index) => level.set(slot.id, index));
  return slots.map((slot) => ({ id: slot.id, x: slot.x, level: level.get(slot.id) ?? 0 }));
}

/** Vertical stack of callouts beside a portrait drawing; each row keeps its anchor height when it can. */
export function layoutCalloutColumn(anchors: readonly CalloutAnchor[], minGap: number): { id: string; y: number }[] {
  const sorted = [...anchors].sort((a, b) => a.y - b.y);
  let last = -Infinity;
  return sorted.map((anchor) => {
    const y = Math.max(anchor.y, last + minGap);
    last = y;
    return { id: anchor.id, y };
  });
}
