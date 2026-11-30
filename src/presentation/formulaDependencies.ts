import type { FormulaAdminItem, FormulaAstTransport } from "../adapters/formulasAdapter";

/**
 * Wave 3 · AC-AI-02: what a formula „depinde de” and what uses it, read from the transported
 * expression tree. The tree is walked for its references only; nothing is evaluated here.
 */
export type FormulaReferenceKind = "measurement" | "setting" | "formula";

export type FormulaReference = {
  kind: FormulaReferenceKind;
  id: string;
  label: string;
};

/** Measurements the server allows in formulas, named for the operator (fallback: none shown raw). */
const MEASUREMENT_LABELS: Record<string, string> = {
  confirmedPerimeterMm: "Perimetru confirmat",
};

export type FormulaLabelBook = {
  settingLabel: (settingId: string) => string;
  formulaLabel: (formulaId: string) => string;
  measurementLabel: (inputId: string) => string;
};

export function formulaLabelBook(
  formulas: readonly Pick<FormulaAdminItem, "formulaId" | "label">[],
  settings: readonly { settingId: string; label: string }[],
): FormulaLabelBook {
  const formulaLabels = new Map(formulas.map((item) => [item.formulaId, item.label]));
  const settingLabels = new Map(settings.map((item) => [item.settingId, item.label]));
  return {
    settingLabel: (settingId) => settingLabels.get(settingId) ?? "Setare tehnică",
    formulaLabel: (formulaId) => formulaLabels.get(formulaId) ?? "Altă formulă",
    measurementLabel: (inputId) => MEASUREMENT_LABELS[inputId] ?? "Măsurătoare confirmată",
  };
}

export function formulaReferences(ast: FormulaAstTransport | null, book: FormulaLabelBook): FormulaReference[] {
  const found = new Map<string, FormulaReference>();
  const visit = (node: FormulaAstTransport | null): void => {
    if (!node) return;
    switch (node.kind) {
      case "NUMERIC_CONSTANT":
        return;
      case "CONFIG_REF":
        found.set(`setting:${node.settingId}`, { kind: "setting", id: node.settingId, label: book.settingLabel(node.settingId) });
        return;
      case "JOB_REF":
        found.set(`measurement:${node.inputId}`, {
          kind: "measurement",
          id: node.inputId,
          label: book.measurementLabel(node.inputId),
        });
        return;
      case "FORMULA_REF":
        found.set(`formula:${node.formulaId}`, { kind: "formula", id: node.formulaId, label: book.formulaLabel(node.formulaId) });
        return;
      case "CEIL":
        visit(node.operand);
        return;
      case "ADD":
      case "SUBTRACT":
      case "MULTIPLY":
      case "DIVIDE":
        visit(node.left);
        visit(node.right);
        return;
      default: {
        const exhaustive: never = node;
        return exhaustive;
      }
    }
  };
  visit(ast);
  return [...found.values()];
}

/** Formulas whose current expression refers to `formulaId`. */
export function formulasUsing(
  formulaId: string,
  formulas: readonly Pick<FormulaAdminItem, "formulaId" | "label" | "expression">[],
  book: FormulaLabelBook,
): FormulaReference[] {
  return formulas
    .filter((item) =>
      formulaReferences(item.expression, book).some((ref) => ref.kind === "formula" && ref.id === formulaId),
    )
    .map((item) => ({ kind: "formula", id: item.formulaId, label: item.label }));
}

export function formulaReferenceKindLabel(kind: FormulaReferenceKind): string {
  switch (kind) {
    case "measurement":
      return "măsurătoare";
    case "setting":
      return "setare tehnică";
    case "formula":
      return "formulă";
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}
