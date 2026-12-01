import type {
  ComponentCalculationContract,
  ComponentCalculationInput,
  ComponentCalculationResult,
} from "./componentContract.js";
import { resolveTypeResources } from "./componentTypes.js";
import { backManufacturingBlockLabel, planBackManufacturing } from "./backManufacturing.js";
import type { TechnicalMeasurement } from "./types.js";
import { squareMetersFromMm2 } from "./units.js";

export const BACK_COMPONENT_ID = "BACK";
export const BACK_AREA_FIELD = "back.confirmedAreaMm2";

const BACK_GAPS = [] as const;

function backResult(
  status: ComponentCalculationResult["status"],
  quantities: ComponentCalculationResult["quantities"],
  requirements: ComponentCalculationResult["requirements"],
  extraUnavailable: readonly string[] = [],
): ComponentCalculationResult {
  return {
    typeId: "FOREX_BACK",
    role: "BACK",
    status,
    quantities,
    requirements,
    unavailable: [...BACK_GAPS, ...extraUnavailable],
  };
}

export const forexBackContract: ComponentCalculationContract = {
  typeId: "FOREX_BACK",
  role: "BACK",
  profile: {
    measurement: "supplied_area_mm2",
    quantityUnit: "m2",
    independentCalculation: true,
    eic: "material",
    structuralGaps: BACK_GAPS,
  },
  collectMeasurements(values): TechnicalMeasurement[] {
    const area = values[BACK_AREA_FIELD];
    if (typeof area !== "number") {
      return [];
    }
    return [
      {
        componentId: BACK_COMPONENT_ID,
        fieldId: BACK_AREA_FIELD,
        value: area,
        unit: "mm2",
        source: "OPERATOR_MANUAL",
        confirmed: true,
      },
    ];
  },
  calculate(input: ComponentCalculationInput): ComponentCalculationResult {
    const support = input.values["back.supportKind"];
    const profile = input.values["back.profile"];
    if (support !== undefined || profile !== undefined) {
      const plan = planBackManufacturing(input.values, input.shared.confirmedAreaMm2);
      if (plan.status === "BLOCKED") {
        return backResult("UNAVAILABLE", [], [], [backManufacturingBlockLabel(plan.reason)]);
      }
      return backResult(
        "CALCULATED",
        [
          {
            componentId: BACK_COMPONENT_ID,
            id: "back_area",
            label: "Suprafață spate",
            value: plan.materialAreaM2,
            unit: "m2",
            basis: "confirmed_area",
          },
        ],
        [
          {
            componentId: BACK_COMPONENT_ID,
            resourceId: plan.resourceId,
            quantity: plan.materialAreaM2,
            unit: "m2",
          },
        ],
      );
    }
    const areaMm2 = input.shared.confirmedAreaMm2;
    if (typeof areaMm2 !== "number") {
      return backResult("MISSING_MEASUREMENT", [], []);
    }
    const squareMeters = squareMetersFromMm2(areaMm2);
    const resolved = resolveTypeResources("FOREX_BACK", input.values);
    const requirements = resolved.flatMap((item) =>
      item.status === "RESOLVED"
        ? [
            {
              componentId: BACK_COMPONENT_ID,
              resourceId: item.resourceId,
              quantity: squareMeters,
              unit: "m2" as const,
            },
          ]
        : [],
    );
    return backResult(
      "CALCULATED",
      [
        {
          componentId: BACK_COMPONENT_ID,
          id: "back_area",
          label: "Suprafață spate",
          value: squareMeters,
          unit: "m2",
          basis: "confirmed_area",
        },
      ],
      requirements,
      resolved.flatMap((item) => (item.status === "UNRESOLVED" ? [item.reason] : [])),
    );
  },
};
