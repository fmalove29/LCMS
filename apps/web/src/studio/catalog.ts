import groups from "../../../../packages/design-tokens/catalog.json";
export const catalogGroups = groups;
export const slug = (label: string) => label.toLowerCase().replaceAll(" ", "-");
export const catalogItems = catalogGroups.flatMap((group) =>
  group.items.map((label) => ({ label, slug: slug(label), group: group.name })),
);
