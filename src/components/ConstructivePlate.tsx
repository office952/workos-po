import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  backProfileLine,
  layoutCalloutColumn,
  layoutCalloutRow,
  plateCaption,
  plateDescription,
  plateKind,
  plateParts,
  plateTitle,
  type BackProfile,
  type BackProfileView,
  type ConstructivePart,
  type ConstructiveRole,
  type PlateItem,
} from "../presentation/constructivePlate";
import "../styles/surfaces/constructive-plate.css";

type ConstructivePlateProps = {
  items: readonly PlateItem[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Cartouche rows, e.g. scale and the last server state. */
  cartouche?: readonly (readonly [string, ReactNode])[];
  /** "board" fills a workbench stage; "sheet" is the catalog reference. */
  variant?: "board" | "sheet";
  /** BACK machining of this configuration, as the server holds it; null when not chosen. */
  back?: { profile: BackProfile | null; label: string | null };
  /** Catalog only: BACK machinings the definition offers, shown one at a time. Never written anywhere. */
  backViews?: readonly BackProfileView[];
};

type Point = readonly [number, number];
type Mapper = {
  vertical: boolean;
  pt: (d: number, s: number) => Point;
  rect: (d0: number, s0: number, d1: number, s1: number) => { x: number; y: number; width: number; height: number };
};
/** `drop`: the leader first runs down to this height, so it does not cross a joint on its way out. */
type Anchor = { id: string; x: number; y: number; drop?: number };
type Drawn = { body: ReactNode; anchors: Anchor[]; height: number; calloutTop: number; calloutLeft: number; callouts?: ReactNode };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function mapper(vertical: boolean, ox: number, oy: number): Mapper {
  const pt = (d: number, s: number): Point => (vertical ? [ox + s, oy + d] : [ox + d, oy + s]);
  return {
    vertical,
    pt,
    rect: (d0, s0, d1, s1) => {
      const [x0, y0] = pt(d0, s0);
      const [x1, y1] = pt(d1, s1);
      return { x: Math.min(x0, x1), y: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0) };
    },
  };
}

/** Break line across a plate where the section is cut short. */
function breakPath(m: Mapper, d0: number, d1: number, s: number): string {
  const mid = (d0 + d1) / 2;
  const points: Point[] = [m.pt(d0 - 4, s), m.pt(mid - 3, s), m.pt(mid - 1, s - 4), m.pt(mid + 1, s + 4), m.pt(mid + 3, s), m.pt(d1 + 4, s)];
  return `M${points.map(([x, y]) => `${x} ${y}`).join(" L")}`;
}

function useBoardWidth(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setWidth(Math.round(element.clientWidth));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width > 0 ? width : 720];
}

function partState(part: ConstructivePart, selectedId: string | null): "selected" | "dimmed" | "normal" {
  if (!selectedId) return "normal";
  return part.id === selectedId ? "selected" : "dimmed";
}

function Part({ part, selectedId, onSelect, children }: { part: ConstructivePart; selectedId: string | null; onSelect?: (id: string) => void; children: ReactNode }) {
  return (
    <g
      className="tsec__part"
      data-state={partState(part, selectedId)}
      data-missing={(part.missing ?? 0) > 0 || undefined}
      onClick={onSelect ? () => onSelect(part.id) : undefined}
    >
      <title>{part.label}</title>
      {children}
    </g>
  );
}

type Box = readonly [number, number, number, number];

/** Upright section through a front-lit letter: face on top, back at the bottom, never rotated. */
function channel(parts: readonly ConstructivePart[], w: number, uid: string, selectedId: string | null, onSelect: ((id: string) => void) | undefined, profile: BackProfile | null): Drawn {
  const find = (role: ConstructiveRole) => parts.find((part) => part.role === role);
  const face = find("face");
  const volume = find("volume");
  const back = find("back");
  const light = find("lighting");
  const narrow = w < 560;
  const column = narrow ? 34 : clamp(w * 0.28, 190, 260);
  const area = w - 48 - column - (narrow ? 0 : 40);
  const W = narrow ? clamp(area, 200, 460) : clamp(area * 0.92, 240, 620);
  const H = clamp(W * 0.42, 128, 240);
  const tF = clamp(W * 0.032, 9, 14);
  const tW = clamp(W * 0.012, 4, 6);
  const tB = clamp(W * 0.07, 20, 30);
  const lipF = tF * 0.3;
  const lipB = tB * 0.27;
  const rise = light ? clamp(H * 0.3, 34, 60) : 0;
  const ox = 24 + (narrow ? 4 : (area - W) / 2);
  const oy = 24 + (light ? rise + 14 : 8);
  const X = (x: number) => ox + x;
  const Y = (y: number) => oy + y;
  const pts = (list: readonly (readonly [number, number])[]) => list.map(([x, y]) => `${X(x)},${Y(y)}`).join(" ");
  const box = ([x0, y0, x1, y1]: Box) => ({ x: X(x0), y: Y(y0), width: x1 - x0, height: y1 - y0 });
  const mirror = (x: number) => W - x;

  const grooved = profile === "GROOVED";
  const cantEnd = grooved ? H - lipB : H;
  const plexi: [number, number][] = [[0, 0], [W, 0], [W, lipF], [W - tW, lipF], [W - tW, tF], [tW, tF], [tW, lipF], [0, lipF]];
  const forex: [number, number][] = grooved
    ? [[tW, H - tB], [W - tW, H - tB], [W - tW, H - lipB], [W, H - lipB], [W, H], [0, H], [0, H - lipB], [tW, H - lipB]]
    : [[tW, H - tB], [W - tW, H - tB], [W - tW, H], [tW, H]];
  const glueR = clamp(tF * 0.55, 5, 8);
  const screwY = grooved ? (H - tB + H - lipB) / 2 : H - tB / 2;
  const shank = Math.min(tB * 0.95, W * 0.08);
  const ledW = clamp(W * 0.15, 40, 76);
  const ledH = clamp(tB * 0.4, 7, 11);
  const ledY = H - tB - ledH;
  const domeR = ledW * 0.22;
  const domeH = Math.min(ledH * 0.8, 8);
  const source = ledY - domeH - 3;
  const spread = W / 2 - tW - 16;
  const inner = (narrow ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1]).map((k) => W / 2 + k * spread);
  const count = clamp(Math.round(W / 46), 5, 12);
  const above = Array.from({ length: count }, (_, index) => ((index + 0.5) * W) / count);

  const screw = (side: "left" | "right") => {
    const at = (x: number) => (side === "left" ? x : mirror(x));
    const ticks = [];
    for (let x = tW + 2; x < tW + shank - 1; x += 2.6) ticks.push(x);
    return (
      <g key={side} className="tsec__screw">
        <rect {...box([Math.min(at(-3.4), at(0)), screwY - 4.5, Math.max(at(-3.4), at(0)), screwY + 4.5])} rx="1" className="tsec__screw-head" />
        <rect {...box([Math.min(at(0), at(tW + shank)), screwY - 1.5, Math.max(at(0), at(tW + shank)), screwY + 1.5])} className="tsec__screw-shank" />
        {ticks.map((x) => (
          <line key={x} x1={X(at(x))} y1={Y(screwY - 1.5)} x2={X(at(x + 1.3))} y2={Y(screwY + 1.5)} className="tsec__screw-thread" />
        ))}
      </g>
    );
  };

  const unknownJoint = (side: "left" | "right"): Box => {
    const reach = tW + tB * 0.9;
    return side === "left" ? [-6, H - tB - 6, reach, H + 6] : [W - reach, H - tB - 6, W + 6, H + 6];
  };

  const anchors: Anchor[] = [];
  const anchor = (part: ConstructivePart | undefined, x: number, y: number, drop?: number) => {
    if (part) anchors.push({ id: part.id, x: X(x), y: Y(y), drop: drop === undefined ? undefined : Y(drop) });
  };
  anchor(face, W * 0.86, tF * 0.55);
  anchor(volume, W - tW / 2, lipF + (cantEnd - lipF) * 0.4);
  anchor(light, W / 2 + ledW / 2, ledY + ledH / 2);
  anchor(back, W * 0.7, H - tB * 0.4, H + 14);

  const body = (
    <>
      <rect {...box([tW, tF, W - tW, H - tB])} className="tsec__void" />
      {face ? (
        <Part part={face} selectedId={selectedId} onSelect={onSelect}>
          <polygon points={pts(plexi)} className="tsec__cut" fill={`url(#${uid}-face)`} />
        </Part>
      ) : null}
      {volume ? (
        <Part part={volume} selectedId={selectedId} onSelect={onSelect}>
          <rect {...box([0, lipF, tW, cantEnd])} className="tsec__cut tsec__solid tsec__cut--thin" />
          <rect {...box([W - tW, lipF, W, cantEnd])} className="tsec__cut tsec__solid tsec__cut--thin" />
        </Part>
      ) : null}
      {face && volume ? (
        <g className="tsec__glue" aria-hidden="true">
          <path d={`M${X(tW)} ${Y(tF)} h${glueR} A${glueR} ${glueR} 0 0 1 ${X(tW)} ${Y(tF + glueR)} Z`} />
          <path d={`M${X(W - tW)} ${Y(tF)} h${-glueR} A${glueR} ${glueR} 0 0 0 ${X(W - tW)} ${Y(tF + glueR)} Z`} />
        </g>
      ) : null}
      {back ? (
        <Part part={back} selectedId={selectedId} onSelect={onSelect}>
          <polygon points={pts(forex)} className="tsec__cut" fill={`url(#${uid}-back)`} />
        </Part>
      ) : null}
      {volume && back && profile ? [screw("left"), screw("right")] : null}
      {back && !profile ? (
        <g className="tsec__unknown">
          {(["left", "right"] as const).map((side) => {
            const rect = box(unknownJoint(side));
            return (
              <g key={side}>
                <rect {...rect} className="tsec__unknown-zone" />
                <text x={rect.x + rect.width / 2} y={rect.y + rect.height / 2 + 4} textAnchor="middle" className="tsec__unknown-mark">?</text>
              </g>
            );
          })}
        </g>
      ) : null}
      {light ? (
        <Part part={light} selectedId={selectedId} onSelect={onSelect}>
          <g className="tsec__light tsec__light--inner">
            {inner.map((x) => (
              <line key={x} x1={X(W / 2)} y1={Y(source)} x2={X(x)} y2={Y(tF + 5)} markerEnd={`url(#${uid}-ray)`} />
            ))}
          </g>
          <g className="tsec__light tsec__light--out">
            {above.map((x) => (
              <line key={x} x1={X(x)} y1={Y(-6)} x2={X(x)} y2={Y(-6 - rise)} markerEnd={`url(#${uid}-ray)`} />
            ))}
          </g>
          <rect {...box([W / 2 - ledW / 2, ledY, W / 2 + ledW / 2, H - tB])} rx="1.5" className="tsec__led" />
          <path d={`M${X(W / 2 - domeR)} ${Y(ledY)} A${domeR} ${domeH} 0 0 1 ${X(W / 2 + domeR)} ${Y(ledY)} Z`} className="tsec__led-dome" />
        </Part>
      ) : null}
    </>
  );

  const byId = new Map(parts.map((part) => [part.id, part]));
  if (narrow) {
    const bx = X(W) + 22;
    const rows = layoutCalloutColumn(anchors, 26);
    const listTop = Math.max(Y(H) + 30, ...rows.map((row) => row.y + 24));
    let cursor = listTop;
    const list = parts.map((part) => {
      const lines = 1 + (part.note ? 1 : 0) + ((part.missing ?? 0) > 0 || part.detail ? 1 : 0);
      const y = cursor;
      cursor += lines * LINE + 12;
      return (
        <g key={part.id} className="tsec__callout-group" data-state={partState(part, selectedId)}>
          <Bubble part={part} x={35} y={y} selectedId={selectedId} onSelect={onSelect} />
          <CalloutText part={part} x={53} y={y} width={w - 53 - 24} />
        </g>
      );
    });
    const callouts = (
      <g>
        {rows.map((row) => {
          const part = byId.get(row.id);
          const point = anchors.find((item) => item.id === row.id);
          if (!part || !point) return null;
          return (
            <g key={row.id} className="tsec__callout-group" data-state={partState(part, selectedId)}>
              <path d={`M${point.x} ${point.y} V${point.drop ?? point.y} H${bx - 18} V${row.y} H${bx - 11}`} className="tsec__leader" />
              <circle cx={point.x} cy={point.y} r="2" className="tsec__leader-dot" />
              <Bubble part={part} x={bx} y={row.y} selectedId={selectedId} onSelect={onSelect} />
            </g>
          );
        })}
        {list}
      </g>
    );
    return { body, anchors, height: cursor + 4, calloutTop: 0, calloutLeft: 0, callouts };
  }

  const cx = w - 24 - column + 11;
  const textWidth = w - 24 - (cx + 18);
  const gap = columnGap(parts, textWidth);
  const rows = layoutCalloutColumn(anchors, gap);
  const callouts = (
    <g>
      {rows.map((row) => {
        const part = byId.get(row.id);
        const point = anchors.find((item) => item.id === row.id);
        if (!part || !point) return null;
        return (
          <g key={row.id} className="tsec__callout-group" data-state={partState(part, selectedId)}>
            <path d={`M${point.x} ${point.y} V${point.drop ?? point.y} H${cx - 22} V${row.y} H${cx - 11}`} className="tsec__leader" />
            <circle cx={point.x} cy={point.y} r="2" className="tsec__leader-dot" />
            <Bubble part={part} x={cx} y={row.y} selectedId={selectedId} onSelect={onSelect} />
            <CalloutText part={part} x={cx + 18} y={row.y} width={textWidth} />
          </g>
        );
      })}
    </g>
  );
  const lastRow = Math.max(0, ...rows.map((row) => row.y));
  return { body, anchors, height: Math.max(Y(H) + 34, lastRow + gap), calloutTop: 0, calloutLeft: 0, callouts };
}

function cassette(parts: readonly ConstructivePart[], w: number, uid: string, selectedId: string | null, onSelect?: (id: string) => void): Drawn {
  const skin = parts.find((part) => part.role === "body" || part.role === "face") ?? parts[0];
  const frame = parts.find((part) => part.role === "back" && part.id !== skin?.id);
  const vertical = w < 520;
  const ta = 12;
  const Ld = vertical ? 170 : clamp(w * 0.34, 160, 400);
  const Hf = vertical ? clamp(w - 48 - 170, 120, 200) : clamp(w * 0.28, 150, 300);
  const ox = vertical ? 24 : 24 + (w - 48 - Ld) / 2;
  const oy = 64;
  const m = mapper(vertical, ox, oy);
  const outline: Point[] = [[0, 0], [Ld, 0], [Ld, ta], [ta, ta], [ta, Hf], [0, Hf]];
  const fs1 = ta + 8 + clamp(Hf * 0.32, 48, 92);
  const anchors: Anchor[] = [];
  if (skin) {
    const [x, y] = m.pt(ta / 2, Hf);
    anchors.push({ id: skin.id, x, y });
  }
  if (frame) {
    const [x, y] = m.pt((ta + 8 + Ld - 8) / 2, fs1);
    anchors.push({ id: frame.id, x, y });
  }
  const body = (
    <>
      <rect {...m.rect(ta, ta, Ld, Hf)} className="tsec__void" />
      {skin ? (
        <Part part={skin} selectedId={selectedId} onSelect={onSelect}>
          <polygon points={outline.map(([d, s]) => m.pt(d, s).join(",")).join(" ")} className="tsec__cut" fill={`url(#${uid}-body)`} />
          <path d={breakPath(m, 0, ta, Hf)} className="tsec__break" />
        </Part>
      ) : null}
      {frame ? (
        <Part part={frame} selectedId={selectedId} onSelect={onSelect}>
          <rect {...m.rect(ta + 8, ta + 8, Ld - 8, fs1)} className="tsec__zone" />
        </Part>
      ) : null}
      <Axis m={m} start={-12} end={Ld + 12} span={Hf} />
    </>
  );
  return vertical
    ? { body, anchors, height: oy + Ld + 48, calloutTop: oy, calloutLeft: ox + Hf + 34 }
    : { body, anchors, height: oy + Hf + 40, calloutTop: oy + Hf, calloutLeft: 24 };
}

function stack(parts: readonly ConstructivePart[], w: number, selectedId: string | null, onSelect?: (id: string) => void): Drawn {
  const shown = parts.slice(0, 6);
  const width = clamp(w * 0.5, 160, 420);
  const ox = (w - width) / 2;
  const oy = 56;
  const band = 26;
  const anchors = shown.map((part, index) => ({ id: part.id, x: ox + width * (0.15 + 0.7 * (index / Math.max(1, shown.length - 1))), y: oy + index * (band + 6) + band }));
  const body = (
    <>
      {shown.map((part, index) => (
        <Part key={part.id} part={part} selectedId={selectedId} onSelect={onSelect}>
          <rect x={ox} y={oy + index * (band + 6)} width={width} height={band} className="tsec__cut tsec__layer" />
        </Part>
      ))}
    </>
  );
  const bottom = oy + shown.length * (band + 6);
  return { body, anchors, height: bottom + 40, calloutTop: bottom, calloutLeft: 24 };
}

function Axis({ m, start, end, span }: { m: Mapper; start: number; end: number; span: number }) {
  const [fx, fy] = m.pt(start, m.vertical ? span / 2 : -18);
  const [bx, by] = m.pt(end, m.vertical ? span / 2 : -18);
  return m.vertical ? (
    <g className="tsec__axis">
      <text x={fx} y={fy - 34} textAnchor="middle">↑ față · spre privitor</text>
      <text x={bx} y={by + 26} textAnchor="middle">↓ spre perete</text>
    </g>
  ) : (
    <g className="tsec__axis">
      <text x={fx} y={fy - 14} textAnchor="start">← față · spre privitor</text>
      <text x={bx} y={by - 14} textAnchor="end">spre perete →</text>
    </g>
  );
}

function fit(text: string, width: number, px: number): string {
  const max = Math.max(4, Math.floor(width / (px * 0.5)));
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** A long name breaks once at a word boundary instead of being cut. */
function labelLines(label: string, width: number): readonly string[] {
  const max = Math.max(4, Math.floor(width / (13 * 0.5)));
  if (label.length <= max) return [label];
  const cut = label.lastIndexOf(" ", max);
  if (cut <= 0) return [fit(label, width, 13)];
  return [label.slice(0, cut), fit(label.slice(cut + 1), width, 13)];
}

const LINE = 17;
const COLUMN_GAP = 58;

function columnGap(parts: readonly ConstructivePart[], width: number): number {
  return parts.some((part) => labelLines(part.label, width).length > 1) ? COLUMN_GAP + LINE : COLUMN_GAP;
}

function CalloutText({ part, x, y, width }: { part: ConstructivePart; x: number; y: number; width: number }) {
  const missing = part.missing ?? 0;
  const third = missing > 0 ? (missing === 1 ? "1 informație lipsă" : `${missing} informații lipsă`) : part.detail ?? null;
  const name = labelLines(part.label, width);
  const after = y + 4 + (name.length - 1) * LINE;
  return (
    <>
      {name.map((line, index) => (
        <text key={index} x={x} y={y + 4 + index * LINE} className="tsec__name">{line}</text>
      ))}
      {part.note ? <text x={x} y={after + LINE} className="tsec__note">{fit(part.note, width, 12)}</text> : null}
      {third ? (
        <text x={x} y={after + (part.note ? 2 * LINE : LINE)} className={missing > 0 ? "tsec__note tsec__note--warn" : "tsec__note tsec__note--value"}>
          {fit(third, width, 12)}
        </text>
      ) : null}
    </>
  );
}

function Bubble({ part, x, y, selectedId, onSelect }: { part: ConstructivePart; x: number; y: number; selectedId: string | null; onSelect?: (id: string) => void }) {
  return (
    <g className="tsec__callout" data-state={partState(part, selectedId)} onClick={onSelect ? () => onSelect(part.id) : undefined}>
      <circle cx={x} cy={y} r="11" className="tsec__bubble" />
      <text x={x} y={y + 4} textAnchor="middle" className="tsec__bubble-n">{part.n}</text>
    </g>
  );
}

function Callouts({ parts, drawn, w, selectedId, onSelect, vertical }: { parts: readonly ConstructivePart[]; drawn: Drawn; w: number; selectedId: string | null; onSelect?: (id: string) => void; vertical: boolean }) {
  const byId = new Map(parts.map((part) => [part.id, part]));
  if (vertical) {
    const cx = drawn.calloutLeft;
    const rows = layoutCalloutColumn(drawn.anchors, columnGap(parts, w - cx - 24));
    return (
      <g>
        {rows.map((row) => {
          const part = byId.get(row.id);
          const anchor = drawn.anchors.find((item) => item.id === row.id);
          if (!part || !anchor) return null;
          const elbow = cx - 22;
          return (
            <g key={row.id} className="tsec__callout-group" data-state={partState(part, selectedId)}>
              <path d={`M${anchor.x} ${anchor.y} H${elbow} V${row.y} H${cx - 11}`} className="tsec__leader" />
              <circle cx={anchor.x} cy={anchor.y} r="2" className="tsec__leader-dot" />
              <Bubble part={part} x={cx} y={row.y} selectedId={selectedId} onSelect={onSelect} />
              <CalloutText part={part} x={cx + 18} y={row.y} width={w - cx - 24} />
            </g>
          );
        })}
      </g>
    );
  }
  const width = w - 48;
  const slots = layoutCalloutRow(drawn.anchors, drawn.calloutLeft, width);
  const column = slots.length > 0 ? width / slots.length : width;
  const rowY = drawn.calloutTop + 34 + slots.length * 7;
  return (
    <g>
      {slots.map((slot) => {
        const part = byId.get(slot.id);
        const anchor = drawn.anchors.find((item) => item.id === slot.id);
        if (!part || !anchor) return null;
        const level = drawn.calloutTop + 14 + slot.level * 7;
        return (
          <g key={slot.id} className="tsec__callout-group" data-state={partState(part, selectedId)}>
            <path d={`M${anchor.x} ${anchor.y} V${level} H${slot.x} V${rowY - 11}`} className="tsec__leader" />
            <circle cx={anchor.x} cy={anchor.y} r="2" className="tsec__leader-dot" />
            <Bubble part={part} x={slot.x} y={rowY} selectedId={selectedId} onSelect={onSelect} />
            <CalloutText part={part} x={slot.x + 18} y={rowY} width={column - 26} />
          </g>
        );
      })}
    </g>
  );
}

type SwatchKind = ConstructiveRole | "void" | "missing" | "zone" | "glue" | "screw" | "light" | "unknown";

/** The legend shows each part the way the section draws it. */
function swatchKind(kind: ReturnType<typeof plateKind>, part: ConstructivePart): SwatchKind {
  if (kind === "cassette" && part.role === "face") return "body";
  if (kind === "cassette" && part.role === "back") return "zone";
  return part.role;
}

function SwatchShape({ role, uid }: { role: SwatchKind; uid: string }) {
  switch (role) {
    case "glue":
      return <path d="M9 2 h8 A8 8 0 0 1 9 10 Z" className="tsec__glue-mark" />;
    case "screw":
      return (
        <g className="tsec__screw">
          <rect x="3" y="2.5" width="3.4" height="9" rx="1" className="tsec__screw-head" />
          <rect x="6.4" y="5.5" width="18" height="3" className="tsec__screw-shank" />
        </g>
      );
    case "light":
      return (
        <g className="tsec__light tsec__light--out">
          <line x1="2" y1="7" x2="21" y2="7" />
          <path d="M20 3.5 L26 7 L20 10.5 Z" className="tsec__ray-head" />
        </g>
      );
    case "lighting":
      return (
        <>
          <rect x="4" y="7" width="20" height="5" rx="1.2" className="tsec__led" />
          <path d="M9.5 7 A4.5 4 0 0 1 18.5 7 Z" className="tsec__led-dome" />
        </>
      );
    case "unknown":
      return (
        <>
          <rect x="1.5" y="2" width="25" height="10" className="tsec__unknown-zone" />
          <text x="14" y="11" textAnchor="middle" className="tsec__unknown-mark">?</text>
        </>
      );
    case "face":
      return <rect x="1.5" y="2" width="25" height="10" className="tsec__cut" fill={`url(#${uid}-face)`} />;
    case "back":
      return <rect x="1.5" y="2" width="25" height="10" className="tsec__cut" fill={`url(#${uid}-back)`} />;
    case "body":
      return <rect x="1.5" y="2" width="25" height="10" className="tsec__cut" fill={`url(#${uid}-body)`} />;
    case "volume":
      return <rect x="1.5" y="2" width="25" height="10" className="tsec__cut tsec__solid" />;
    case "void":
      return <rect x="1.5" y="2" width="25" height="10" className="tsec__void tsec__void--swatch" />;
    case "missing":
      return <rect x="1.5" y="2" width="25" height="10" className="tsec__cut tsec__cut--missing" />;
    case "zone":
      return <rect x="1.5" y="2" width="25" height="10" className="tsec__zone" />;
    case "layer":
      return <rect x="1.5" y="2" width="25" height="10" className="tsec__cut tsec__layer" />;
    default: {
      const _exhaustive: never = role;
      return _exhaustive;
    }
  }
}

function Swatch({ role, uid }: { role: SwatchKind; uid: string }) {
  return (
    <svg width="28" height="14" aria-hidden="true" focusable="false" className="tsec__swatch">
      <SwatchShape role={role} uid={uid} />
    </svg>
  );
}

function LegendItem({ role, uid, children }: { role: SwatchKind; uid: string; children: ReactNode }) {
  return (
    <li>
      <Swatch role={role} uid={uid} />
      <span>{children}</span>
    </li>
  );
}

export function ConstructivePlate({ items, selectedId = null, onSelect, cartouche = [], variant = "board", back, backViews = [] }: ConstructivePlateProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [boardRef, w] = useBoardWidth();
  const [view, setView] = useState<BackProfile | null>(null);
  const parts = plateParts(items);
  if (parts.length === 0) return null;
  const kind = plateKind(parts);
  const shownView = backViews.length > 0 ? backViews.find((item) => item.profile === view) ?? backViews[0] : null;
  const profile = shownView ? shownView.profile : back?.profile ?? null;
  const profileLabel = shownView ? shownView.label : back?.label ?? null;
  const vertical = w < 520;
  const drawn = kind === "channel" ? channel(parts, w, uid, selectedId, onSelect, profile) : kind === "cassette" ? cassette(parts, w, uid, selectedId, onSelect) : stack(parts, w, selectedId, onSelect);
  let height = drawn.height;
  if (drawn.callouts === undefined) {
    const calloutRows = vertical ? 0 : 76 + parts.length * 7 + columnGap(parts, (w - 48) / parts.length - 26) - COLUMN_GAP;
    const gap = columnGap(parts, w - drawn.calloutLeft - 24);
    const columnBottom = vertical ? Math.max(...layoutCalloutColumn(drawn.anchors, gap).map((row) => row.y), 0) + gap : 0;
    height = Math.max(drawn.height + calloutRows, columnBottom);
  }
  const anyMissing = parts.some((part) => (part.missing ?? 0) > 0);
  const has = (role: ConstructiveRole) => parts.some((part) => part.role === role);
  const frontlit = kind === "channel";
  const backLine = frontlit && has("back") ? backProfileLine(profile, profileLabel) : null;
  const description = `${plateDescription(kind, parts, selectedId)}${backLine ? ` ${backLine}` : ""}`;
  return (
    <figure className="tsec" data-kind={kind} data-variant={variant} data-selected={selectedId ? "part" : "product"} data-back-profile={frontlit ? profile ?? "unknown" : undefined}>
      <header className="tsec__head">
        <div className="tsec__heading">
          <p className="tsec__title">{plateTitle(kind)}</p>
          <p className="tsec__caption">{plateCaption(kind)}</p>
          {backLine ? <p className="tsec__caption tsec__caption--profile">{backLine}</p> : null}
        </div>
        {frontlit && backViews.length > 1 ? (
          <div className="tsec__views">
            <div className="tsec__views-switch" role="group" aria-label="Prelucrare spate · vedere în schemă">
              {backViews.map((item) => (
                <button key={item.profile} type="button" className="tsec__view" aria-pressed={item.profile === profile} onClick={() => setView(item.profile)}>
                  {item.label}
                </button>
              ))}
            </div>
            <p className="tsec__views-note">{shownView?.note ?? "Doar vizualizare. Nu modifică definiția."}</p>
          </div>
        ) : null}
      </header>
      <div className="tsec__board" ref={boardRef} role="img" aria-label={description}>
        <svg className="tsec__svg" width={w} height={height} viewBox={`0 0 ${w} ${height}`} aria-hidden="true" focusable="false">
          <defs>
            <pattern id={`${uid}-face`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" className="tsec__hatch-bg" />
              <line x1="0" y1="0" x2="0" y2="6" className="tsec__hatch" />
            </pattern>
            <pattern id={`${uid}-back`} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" className="tsec__hatch-bg" />
              <circle cx="1.5" cy="1.5" r="0.8" className="tsec__dot" />
              <circle cx="4.5" cy="4.5" r="0.8" className="tsec__dot" />
            </pattern>
            <pattern id={`${uid}-body`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <rect width="5" height="5" className="tsec__hatch-bg" />
              <line x1="0" y1="0" x2="0" y2="5" className="tsec__hatch" />
              <line x1="2.5" y1="0" x2="2.5" y2="5" className="tsec__hatch tsec__hatch--fine" />
            </pattern>
            <marker id={`${uid}-arr`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 1.5 L9 5 L0 8.5 Z" className="tsec__arrow" />
            </marker>
            <marker id={`${uid}-ray`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 Z" className="tsec__ray-head" />
            </marker>
          </defs>
          {drawn.body}
          {drawn.callouts ?? <Callouts parts={parts} drawn={drawn} w={w} selectedId={selectedId} onSelect={onSelect} vertical={vertical} />}
        </svg>
      </div>
      <footer className="tsec__foot">
        <ul className="tsec__legend" aria-label="Legendă">
          {parts.filter((part) => part.role !== "lighting").map((part) => (
            <LegendItem key={part.id} role={swatchKind(kind, part)} uid={uid}>{part.note ?? part.label}</LegendItem>
          ))}
          {frontlit && has("face") && has("volume") ? <LegendItem role="glue" uid={uid}>adeziv</LegendItem> : null}
          {frontlit && profile && has("back") && has("volume") ? <LegendItem role="screw" uid={uid}>șurub autofiletant lateral</LegendItem> : null}
          {frontlit && !profile && has("back") ? <LegendItem role="unknown" uid={uid}>îmbinare spate nealeasă</LegendItem> : null}
          {!frontlit && kind !== "stack" ? <LegendItem role="void" uid={uid}>gol interior</LegendItem> : null}
          {has("lighting") ? <LegendItem role="lighting" uid={uid}>{frontlit ? "modul LED · simbol, nu cantitate" : "LED · simbol, fără poziție"}</LegendItem> : null}
          {frontlit && has("lighting") ? <LegendItem role="light" uid={uid}>lumină · convenție grafică</LegendItem> : null}
          {anyMissing ? <LegendItem role="missing" uid={uid}>contur întrerupt · informație lipsă</LegendItem> : null}
        </ul>
        {cartouche.length > 0 ? (
          <dl className="tsec__cartouche" aria-label="Cartuș planșă">
            {cartouche.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </footer>
    </figure>
  );
}
