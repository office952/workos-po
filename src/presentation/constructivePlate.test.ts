import { describe, expect, it } from "vitest";
import {
  backProfileLine,
  backProfileOf,
  backProfileViews,
  constructiveRole,
  layoutCalloutColumn,
  layoutCalloutRow,
  plateCaption,
  plateDescription,
  plateKind,
  plateParts,
} from "./constructivePlate";

describe("constructive plate", () => {
  it("reads structural roles from the ids the server already uses", () => {
    expect(constructiveRole("FACE")).toBe("face");
    expect(constructiveRole("VOLUME")).toBe("volume");
    expect(constructiveRole("BACK")).toBe("back");
    expect(constructiveRole("LIGHTING")).toBe("lighting");
    expect(constructiveRole("ACM_BODY")).toBe("body");
    expect(constructiveRole("component:note")).toBe("layer");
  });

  it("chooses a section only when the roles support it", () => {
    const channel = plateParts([
      { id: "FACE", label: "Față" },
      { id: "VOLUME", label: "Volum" },
      { id: "BACK", label: "Spate" },
    ]);
    expect(plateKind(channel)).toBe("channel");
    expect(plateCaption("channel")).toBe("Schemă de principiu — fără scară.");
    expect(plateKind(plateParts([{ id: "FACE", label: "Corp casetă ACM" }, { id: "BACK", label: "Cadru intern" }]))).toBe("cassette");
    expect(plateKind(plateParts([{ id: "note", label: "Notă" }]))).toBe("stack");
  });

  it("keeps the navigator number on each part and names the selection", () => {
    const parts = plateParts([{ id: "FACE", label: "Față", n: 2 }, { id: "BACK", label: "Spate" }]);
    expect(parts.map((part) => part.n)).toEqual([2, 2]);
    expect(plateDescription("cassette", parts, "BACK")).toContain("Selectat: Spate.");
    expect(plateDescription("cassette", parts, null)).not.toContain("Selectat");
  });

  it("orders callouts like their anchors and staggers leaders so they do not cross", () => {
    const slots = layoutCalloutRow([
      { id: "BACK", x: 500, y: 0 },
      { id: "FACE", x: 100, y: 0 },
      { id: "VOLUME", x: 250, y: 0 },
      { id: "LIGHTING", x: 330, y: 0 },
    ], 20, 600);
    expect(slots.map((slot) => slot.id)).toEqual(["FACE", "VOLUME", "LIGHTING", "BACK"]);
    expect(slots.every((slot, index) => index === 0 || slot.x > slots[index - 1].x)).toBe(true);
    const levels = slots.map((slot) => slot.level);
    expect(new Set(levels.filter((_, index) => slots[index].x < [100, 250, 330, 500][index])).size).toBe(
      levels.filter((_, index) => slots[index].x < [100, 250, 330, 500][index]).length,
    );
  });

  it("draws only BACK machinings the server names and never guesses one", () => {
    expect(backProfileOf("FLAT")).toBe("FLAT");
    expect(backProfileOf("GROOVED")).toBe("GROOVED");
    expect(backProfileOf("")).toBeNull();
    expect(backProfileOf("METAL_FRAME")).toBeNull();
    expect(backProfileViews([
      { value: "FLAT", label: "Fără canal", note: null },
      { value: "GROOVED", label: "Cu canal", note: "Selectabilă în schemă, fără pregătire tehnologică." },
      { value: "OTHER", label: "Alt profil" },
    ])).toEqual([
      { profile: "FLAT", label: "Fără canal", note: null },
      { profile: "GROOVED", label: "Cu canal", note: "Selectabilă în schemă, fără pregătire tehnologică." },
    ]);
    expect(backProfileLine("GROOVED", "Cu canal")).toBe("Spate: cu canal.");
    expect(backProfileLine(null, null)).toMatch(/nu este aleasă/);
  });

  it("stacks portrait callouts without overlap", () => {
    const rows = layoutCalloutColumn([{ id: "a", x: 0, y: 10 }, { id: "b", x: 0, y: 20 }, { id: "c", x: 0, y: 200 }], 44);
    expect(rows).toEqual([{ id: "a", y: 10 }, { id: "b", y: 54 }, { id: "c", y: 200 }]);
  });
});
