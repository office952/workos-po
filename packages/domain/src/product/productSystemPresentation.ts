import { projectProductCatalog } from "./catalogProjection.js";
import { projectComponentArchitecture } from "./componentProjection.js";
import {
  presentedTemplate,
  type DisplayLabelCatalog,
} from "./displayMetadata.js";
import type { OrganizationProductEdition } from "./organizationProductDefinition.js";
import { getFormSchemaForTemplate } from "./productRegistry.js";
import { projectProductSystemAdministration } from "./productSystemAdmin.js";

export function presentProductSystem(
  labels: DisplayLabelCatalog,
  organizationEditions: readonly OrganizationProductEdition[] = [],
) {
  return {
    catalog: projectProductCatalog(labels),
    components: projectComponentArchitecture(labels),
    admin: projectProductSystemAdministration(labels),
    template(code: string) {
      return (
        organizationEditions.find((edition) => edition.template.code === code)?.template ??
        presentedTemplate(code, labels)
      );
    },
    formSchema(code: string) {
      return (
        organizationEditions.find((edition) => edition.template.code === code)?.formSchema ??
        getFormSchemaForTemplate(code)
      );
    },
  };
}
