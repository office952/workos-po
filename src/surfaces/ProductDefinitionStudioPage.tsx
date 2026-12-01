import { useState } from "react";
import { asRecord, asString } from "../adapters/record";
import { AdminLayout } from "../admin/AdminLayout";
import { getJson, postJson, TransportError } from "../api/http";
import { Button } from "../components/Button";
import { InlineAlert } from "../components/InlineAlert";
import { LoadingFloor } from "../components/LoadingFloor";
import { invalidateResources } from "../data/resourceCache";
import { resourceKeys } from "../data/resourceKeys";
import { useResource } from "../data/useResource";
import "../styles/surfaces/product-studio.css";

type Construct = {
  typeId: string;
  label: string;
  description: string;
  fixedAttributes: { id: string; label: string; kind: string }[];
};

type FixedValue = { id: string; value: string | number };

type DefinitionRow = {
  definitionId: string;
  code: string;
  version: number;
  status: string;
  label: string;
  components: { typeId: string; label: string }[];
  fixedValues: FixedValue[];
};

const STACK = [
  "PLEXIGLAS_FACE",
  "LIGHTING_FRONT_LED",
  "ALUMINIUM_VOLUME",
  "ACM_CASSETTE_BODY",
  "FOREX_BACK",
  "STEEL_INTERNAL_FRAME",
] as const;

const GUIDANCE = "Definești un produs din componentele pe care motorul le calculează deja.";

export function ProductDefinitionStudioPage() {
  const studio = useResource("product-definitions", loadStudio);
  const [mode, setMode] = useState<"compose" | string>("compose");
  const [sourceCode, setSourceCode] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [fixedValues, setFixedValues] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const constructs = studio.data?.constructs ?? [];
  const definitions = studio.data?.definitions ?? [];
  const inspected = definitions.find((item) => item.definitionId === mode) ?? null;
  const focus = constructs.find((item) => item.typeId === focusId) ?? null;
  const shownTypes = inspected
    ? inspected.components.map((item) => item.typeId)
    : selected;

  function toggle(typeId: string) {
    setFocusId(typeId);
    setSelected((current) => current.includes(typeId) ? current.filter((item) => item !== typeId) : [...current, typeId]);
  }

  function inspect(definition: DefinitionRow) {
    setMode(definition.definitionId);
    setFocusId(definition.components[0]?.typeId ?? null);
    setMessage(null);
    setError(null);
  }

  function startNew(from?: DefinitionRow) {
    setMode("compose");
    setLabel(from?.label ?? "");
    setSelected(from?.components.map((item) => item.typeId) ?? []);
    setFocusId(from?.components[0]?.typeId ?? null);
    const next: Record<string, string> = {};
    for (const value of from?.fixedValues ?? []) {
      next[value.id] = String(value.value);
    }
    setSourceCode(from?.status === "PUBLISHED" ? from.code : null);
    setFixedValues(next);
    setMessage(null);
    setError(null);
  }

  async function createDefinition() {
    if (pending || !label.trim() || selected.length === 0) {
      return;
    }
    setPending(true);
    setMessage(null);
    setError(null);
    try {
      const body = asRecord(await postJson("/api/admin/product-definitions", {
        label: label.trim(),
        code: sourceCode ?? undefined,
        componentTypeIds: selected,
        fixedValues: fixedPayload(constructs, selected, fixedValues),
      }));
      const definition = asRecord(body?.definition);
      setMessage(`${asString(definition?.label) ?? "Definiția"} este în lucru. O publici din bibliotecă, după ce motorul o acceptă.`);
      setSourceCode(null);
      setMode("compose");
      invalidateResources("product-definitions");
    } catch (caught) {
      setError(caught instanceof TransportError ? issueText(caught.body) : "Definiția nu a putut fi salvată.");
    } finally {
      setPending(false);
    }
  }

  async function publish(definitionId: string) {
    setPending(true);
    setMessage(null);
    setError(null);
    try {
      const body = asRecord(await postJson(`/api/admin/product-definitions/${encodeURIComponent(definitionId)}/publish`, {}));
      const definition = asRecord(body?.definition);
      setMessage(`${asString(definition?.label) ?? "Definiția"} este publicată și poate fi aleasă pentru o lucrare nouă.`);
      invalidateResources("product-definitions", resourceKeys.catalog());
    } catch (caught) {
      setError(caught instanceof TransportError ? issueText(caught.body) : "Publicarea a fost refuzată.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AdminLayout current="product-definitions" title="Definiții de produs" lead={GUIDANCE}>
      {studio.status === "loading" ? <LoadingFloor label="Se încarcă definițiile" variant="admin" /> : null}
      {studio.status === "error" ? <InlineAlert tone="error" title="Definițiile nu au putut fi citite">Reîncearcă din pagina de administrare.</InlineAlert> : null}
      <div className="pdef">
        {message ? <InlineAlert tone="success" title="Definiție">{message}</InlineAlert> : null}
        {error ? <InlineAlert tone="error" title="Motorul nu acceptă definiția">{error}</InlineAlert> : null}
        <div className="pdef-bench">
          <section className="pdef-library" aria-labelledby="pdef-library">
            <header><h2 id="pdef-library">Bibliotecă</h2></header>
            <button type="button" className="pdef-libitem" aria-current={mode === "compose" ? "true" : undefined} onClick={() => startNew()}>
              <strong>Definiție nouă</strong>
              <span>Compui din componentele suportate</span>
            </button>
            {definitions.map((definition) => (
              <button
                key={definition.definitionId}
                type="button"
                className="pdef-libitem"
                aria-current={mode === definition.definitionId ? "true" : undefined}
                onClick={() => inspect(definition)}
              >
                <strong>{definition.label}</strong>
                <span>{statusLabel(definition.status)} · versiunea {definition.version}</span>
              </button>
            ))}
          </section>
          <section className="pdef-stage" aria-labelledby="pdef-stage">
            <header><h2 id="pdef-stage">{stageTitle(inspected)}</h2></header>
            {inspected ? null : (
              <div className="pdef-parts" role="group" aria-label="Componente">
                {constructs.map((construct) => (
                  <button
                    key={construct.typeId}
                    type="button"
                    className="pdef-part"
                    aria-pressed={selected.includes(construct.typeId)}
                    onClick={() => toggle(construct.typeId)}
                  >
                    <strong>{construct.label}</strong>
                    <span>{selected.includes(construct.typeId) ? "În compoziție" : "Adaugă"}</span>
                  </button>
                ))}
              </div>
            )}
            <CompositionPlate
              constructs={constructs}
              typeIds={shownTypes}
              fixedValues={inspected ? Object.fromEntries(inspected.fixedValues.map((item) => [item.id, String(item.value)])) : fixedValues}
            />
          </section>
          <aside className="pdef-inspector" aria-labelledby="pdef-inspector">
            <header><h2 id="pdef-inspector">{inspected ? "Proprietăți" : "Inspector"}</h2></header>
            {inspected ? (
              <div className="pdef-props">
                <div className="pdef-readonly"><span>Produs</span><strong>{inspected.label}</strong></div>
                <div className="pdef-readonly"><span>Stare</span><strong>{statusLabel(inspected.status)} · versiunea {inspected.version}</strong></div>
                {inspected.fixedValues.map((value) => (
                  <div className="pdef-readonly" key={value.id}>
                    <span>{attributeLabel(constructs, value.id)}</span>
                    <strong>{String(value.value)}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="pdef-props">
                <label>
                  <span>Denumirea produsului</span>
                  <input value={label} onChange={(event) => setLabel(event.target.value)} required />
                </label>
                {focus ? <p className="pdef-help">{focus.description}</p> : <p className="pdef-help">Alege o componentă. Proprietățile ei apar aici, nu lângă bifă.</p>}
                {focus?.fixedAttributes.map((attribute) => (
                  <label key={attribute.id}>
                    <span>{focus.label} · {attribute.label}</span>
                    <input
                      inputMode={attribute.kind === "thickness" ? "decimal" : "text"}
                      value={fixedValues[attribute.id] ?? (attribute.kind === "thickness" ? "10" : "")}
                      onChange={(event) => setFixedValues((current) => ({ ...current, [attribute.id]: event.target.value }))}
                    />
                  </label>
                ))}
              </div>
            )}
            <div className="pdef-actions">
              {inspected?.status === "DRAFT" && studio.data?.canEdit ? (
                <Button type="button" disabled={pending} onClick={() => void publish(inspected.definitionId)}>Publică versiunea</Button>
              ) : null}
              {inspected?.status === "PUBLISHED" && studio.data?.canEdit ? (
                <Button type="button" variant="secondary" onClick={() => startNew(inspected)}>Versiune nouă</Button>
              ) : null}
              {inspected ? null : (
                <Button type="button" disabled={pending || !studio.data?.canEdit || !label.trim() || selected.length === 0} onClick={() => void createDefinition()}>
                  Salvează în lucru
                </Button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </AdminLayout>
  );
}

function CompositionPlate({
  constructs,
  typeIds,
  fixedValues,
}: {
  constructs: Construct[];
  typeIds: string[];
  fixedValues: Record<string, string>;
}) {
  const plates = STACK.flatMap((typeId) => {
    if (!typeIds.includes(typeId)) {
      return [];
    }
    const construct = constructs.find((item) => item.typeId === typeId);
    return construct ? [construct] : [];
  });
  return (
    <figure className="pdef-plate">
      {plates.length === 0 ? (
        <figcaption>Compoziția apare aici după ce alegi cel puțin o componentă. Desenul arată rolul, nu o cotă.</figcaption>
      ) : (
        <>
          <svg viewBox="0 0 360 220" role="img" aria-label={plates.map((item) => item.label).join(", ")}>
            {plates.map((plate, index) => {
              const height = plates.length === 1 ? 112 : 40;
              const gap = plates.length === 1 ? 0 : 10;
              const span = plates.length * height + (plates.length - 1) * gap;
              const y = (220 - span) / 2 + index * (height + gap);
              const inset = index * 10;
              const thickness = plate.fixedAttributes.find((item) => item.kind === "thickness");
              const thicknessValue = thickness ? fixedValues[thickness.id] : "";
              return (
                <g key={plate.typeId}>
                  <rect x={40 + inset} y={y} width={280 - inset * 2} height={height} fill="var(--color-surface)" stroke="var(--color-border-strong)" />
                  <text x={180} y={y + height / 2 - (thicknessValue ? 6 : 0)} textAnchor="middle" fill="var(--color-text-primary)" fontSize="15" fontFamily="IBM Plex Sans, Segoe UI, sans-serif">
                    {plate.label}
                  </text>
                  {thicknessValue ? (
                    <text x={180} y={y + height / 2 + 16} textAnchor="middle" fill="var(--color-text-secondary)" fontSize="12" fontFamily="IBM Plex Sans, Segoe UI, sans-serif">
                      {thicknessValue} mm
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
          <figcaption>Straturile urmează rolul componentei, din față spre spate. Nu este un desen cotat.</figcaption>
        </>
      )}
    </figure>
  );
}

async function loadStudio(): Promise<{ canEdit: boolean; constructs: Construct[]; definitions: DefinitionRow[] }> {
  const payload = asRecord(await getJson("/api/admin/product-definitions"));
  return {
    canEdit: payload?.canEdit === true,
    constructs: readConstructs(payload?.constructs),
    definitions: readDefinitions(payload?.definitions),
  };
}

function readConstructs(value: unknown): Construct[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const record = asRecord(item);
    const typeId = asString(record?.typeId);
    const label = asString(record?.label);
    const description = asString(record?.description);
    if (!typeId || !label || !description) {
      return [];
    }
    const fixedAttributes = Array.isArray(record?.fixedAttributes)
      ? record.fixedAttributes.flatMap((attribute) => {
          const row = asRecord(attribute);
          const id = asString(row?.id);
          const attributeLabel = asString(row?.label);
          const kind = asString(row?.kind);
          return id && attributeLabel && kind ? [{ id, label: attributeLabel, kind }] : [];
        })
      : [];
    return [{ typeId, label, description, fixedAttributes }];
  });
}

function readDefinitions(value: unknown): DefinitionRow[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const record = asRecord(item);
    const definitionId = asString(record?.definitionId);
    const code = asString(record?.code);
    const label = asString(record?.label);
    const status = asString(record?.status);
    const version = typeof record?.version === "number" ? record.version : null;
    if (!definitionId || !code || !label || !status || version === null) {
      return [];
    }
    const components = Array.isArray(record?.components)
      ? record.components.flatMap((component) => {
          const row = asRecord(component);
          const typeId = asString(row?.typeId);
          const componentLabel = asString(row?.label);
          return typeId && componentLabel ? [{ typeId, label: componentLabel }] : [];
        })
      : [];
    const fixedValues = Array.isArray(record?.fixedValues)
      ? record.fixedValues.flatMap((entry) => {
          const row = asRecord(entry);
          const id = asString(row?.id);
          const raw = row?.value;
          if (!id || (typeof raw !== "string" && typeof raw !== "number")) {
            return [];
          }
          return [{ id, value: raw }];
        })
      : [];
    return [{ definitionId, code, version, status, label, components, fixedValues }];
  });
}

function fixedPayload(constructs: Construct[], selected: string[], values: Record<string, string>): Record<string, string | number> {
  const payload: Record<string, string | number> = {};
  for (const construct of constructs) {
    if (!selected.includes(construct.typeId)) {
      continue;
    }
    for (const attribute of construct.fixedAttributes) {
      const raw = values[attribute.id] ?? (attribute.kind === "thickness" ? "10" : "");
      payload[attribute.id] = attribute.kind === "thickness" ? Number(raw) : raw;
    }
  }
  return payload;
}

function attributeLabel(constructs: Construct[], id: string): string {
  for (const construct of constructs) {
    const attribute = construct.fixedAttributes.find((item) => item.id === id);
    if (attribute) {
      return `${construct.label} · ${attribute.label}`;
    }
  }
  return "Proprietate";
}

function stageTitle(definition: DefinitionRow | null): string {
  if (!definition) {
    return "Componente suportate";
  }
  switch (definition.status) {
    case "DRAFT":
      return "Compoziție în lucru";
    case "PUBLISHED":
      return "Compoziția publicată";
    case "SUPERSEDED":
      return "Compoziție păstrată";
    default:
      return "Compoziție";
  }
}

function statusLabel(status: string): string {
  switch (status) {
    case "DRAFT":
      return "În lucru";
    case "PUBLISHED":
      return "Publicată";
    case "SUPERSEDED":
      return "Înlocuită, păstrată";
    default:
      return "Stare necunoscută";
  }
}

function issueText(body: unknown): string {
  const record = asRecord(body);
  const issues = record?.issues;
  if (!Array.isArray(issues) || issues.length === 0) {
    return "Publicarea unei definiții pe care motorul nu o poate calcula este refuzată.";
  }
  return issues.flatMap((issue) => {
    const message = asString(asRecord(issue)?.message);
    return message ? [message] : [];
  }).join(" ");
}
