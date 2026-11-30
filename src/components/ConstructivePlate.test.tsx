import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConstructivePlate } from "./ConstructivePlate";

const items = [
  { id: "FACE", label: "Față", note: "Plexiglas 3 mm opal" },
  { id: "VOLUME", label: "Volum", note: "Aluminiu 0,6 mm" },
  { id: "BACK", label: "Spate", note: "Forex 10 mm" },
  { id: "LIGHTING", label: "Electrică / iluminare" },
];

function figure(container: HTMLElement): HTMLElement {
  const element = container.querySelector("figure.tsec");
  if (!(element instanceof HTMLElement)) throw new Error("plate not rendered");
  return element;
}

describe("ConstructivePlate front-lit section", () => {
  it("draws the BACK machining of the configuration with lateral screws", () => {
    const { container } = render(<ConstructivePlate items={items} back={{ profile: "GROOVED", label: "Cu canal" }} />);
    expect(figure(container).dataset.backProfile).toBe("GROOVED");
    expect(screen.getByText("Spate: cu canal.")).toBeTruthy();
    expect(screen.getByText("Schemă de principiu — fără scară.")).toBeTruthy();
    expect(container.querySelectorAll(".tsec__screw")).not.toHaveLength(0);
    expect(screen.getByText("șurub autofiletant lateral")).toBeTruthy();
    expect(container.querySelector(".tsec__break")).toBeNull();
  });

  it("does not present either machining as confirmed when none is chosen", () => {
    const { container } = render(<ConstructivePlate items={items} back={{ profile: null, label: null }} />);
    expect(figure(container).dataset.backProfile).toBe("unknown");
    expect(screen.getByText(/Prelucrarea spatelui nu este aleasă/)).toBeTruthy();
    expect(container.querySelector("svg.tsec__svg .tsec__screw")).toBeNull();
    expect(container.querySelectorAll(".tsec__unknown-zone").length).toBeGreaterThan(0);
  });

  it("switches catalog views locally without selecting a part", () => {
    const onSelect = vi.fn();
    const { container } = render(
      <ConstructivePlate
        items={items}
        onSelect={onSelect}
        backViews={[
          { profile: "FLAT", label: "Fără canal", note: null },
          { profile: "GROOVED", label: "Cu canal", note: "Selectabilă în schemă, fără pregătire tehnologică." },
        ]}
      />,
    );
    expect(figure(container).dataset.backProfile).toBe("FLAT");
    const grooved = screen.getByRole("button", { name: "Cu canal" });
    expect(grooved.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(grooved);
    expect(figure(container).dataset.backProfile).toBe("GROOVED");
    expect(grooved.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Selectabilă în schemă, fără pregătire tehnologică.")).toBeTruthy();
    expect(onSelect).not.toHaveBeenCalled();
  });
});
