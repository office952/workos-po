import { describe, expect, it } from "vitest";
import { CUT_SHEET_CNC_ID } from "../processes/catalog.js";
import { composeProductProcesses } from "../processes/composition.js";
import { LIGHTED_VOLUMETRIC_SIGNS_FAMILY_ID, SIGN_PANELS_FAMILY_ID } from "./catalog.js";
import { compileAggregate, compileDefinition, confirmReviewedDefinition } from "./compiler.js";
import { seededDisplayLabelCatalog } from "./displayMetadata.js";
import { freezeProductionInput } from "../production/snapshot.js";
import {
  assessOrganizationProductEdition,
  buildOrganizationProductEdition,
} from "./organizationProductDefinition.js";

const forexInput = {
  code: "org-panou-forex",
  version: "1",
  label: "Panou plat Forex",
  componentTypeIds: ["FOREX_BACK"],
  fixedValues: {
    "back.materialFamily": "forex",
    "back.thicknessMm": 10,
  },
};

describe("organization product definitions", () => {
  it("compiles a flat Forex panel that is not a renamed canonical family", () => {
    const built = buildOrganizationProductEdition(forexInput);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    expect(built.edition.template.familyId).not.toBe(LIGHTED_VOLUMETRIC_SIGNS_FAMILY_ID);
    expect(built.edition.template.familyId).not.toBe(SIGN_PANELS_FAMILY_ID);
    expect(built.edition.template.components.map((item) => item.typeId)).toEqual(["FOREX_BACK"]);
    const assessed = assessOrganizationProductEdition(built.edition);
    expect(assessed.ok).toBe(true);
    const composition = composeProductProcesses(built.edition.template, {
      "root.inscription": "Panou sintetic",
      "back.confirmedAreaMm2": 250000,
      "back.materialFamily": "forex",
      "back.thicknessMm": 10,
    });
    expect(composition.nodes.some((node) => node.processId === CUT_SHEET_CNC_ID)).toBe(true);
    expect(composition.nodes.some((node) => node.processId.includes("LETTER"))).toBe(false);
    const definition = compileDefinition(built.edition.template, built.edition.formSchema, {
      templateCode: built.edition.template.code,
      values: { "root.inscription": "Panou sintetic", "back.confirmedAreaMm2": 250000 },
    });
    const truth = confirmReviewedDefinition(definition, definition.reviewId);
    if (!("status" in truth)) {
      throw new Error("definition was not ready");
    }
    const aggregate = compileAggregate(
      truth,
      built.edition.template,
      built.edition.formSchema,
      seededDisplayLabelCatalog(),
    );
    expect(aggregate.familyLabel).toBe("Panou plat Forex");
    expect(aggregate.quantities.some((item) => item.unit === "m2" && item.value > 0)).toBe(true);
    const frozen = freezeProductionInput(aggregate, composition);
    const cut = frozen.operations.find((operation) => operation.processId === CUT_SHEET_CNC_ID);
    expect(cut?.resourceDemands.some((demand) => demand.unit === "m2" && demand.quantity > 0)).toBe(true);
  });

  it("refuses a component the engine does not know", () => {
    const built = buildOrganizationProductEdition({
      ...forexInput,
      componentTypeIds: ["UNKNOWN_PANEL"],
    });
    expect(built.ok).toBe(false);
  });

  it("refuses a thickness the material registry cannot resolve", () => {
    const built = buildOrganizationProductEdition({
      ...forexInput,
      fixedValues: { "back.materialFamily": "forex", "back.thicknessMm": 5 },
    });
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    expect(assessOrganizationProductEdition(built.edition).ok).toBe(false);
  });
});
