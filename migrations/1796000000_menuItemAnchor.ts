import { Client } from "@datocms/cli/lib/cma-client-node";

export default async function (client: Client) {
  const itemTypes = await client.itemTypes.list();
  const menuItem = itemTypes.find(
    (itemType) => itemType.api_key === "menu_item",
  );
  if (!menuItem) throw new Error("blocco menu_item non trovato");

  const fields = await client.fields.list(menuItem.id);
  if (fields.some((field) => field.api_key === "anchor")) {
    console.log("`anchor` già presente su menu_item");
    return;
  }

  const pointsTo = fields.find((field) => field.api_key === "points_to");

  console.log(
    'Create Single-line string field "Ancora" (`anchor`) in block "Menu item" (`menu_item`)',
  );
  await client.fields.create(menuItem.id, {
    label: "Ancora",
    api_key: "anchor",
    field_type: "string",
    hint: "Id della sezione a cui portare dentro la pagina, senza il cancelletto. Vuoto apre la pagina dall'inizio.",
    appearance: { addons: [], editor: "single_line", parameters: {} },
    position: pointsTo ? pointsTo.position + 1 : fields.length,
  });
}
