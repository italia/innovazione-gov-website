import { buildClient } from "@datocms/cma-client-node";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env" });

const to = buildClient({
  apiToken: process.env.DATOCMS_MANAGEMENT_API_TOKEN,
  environment: "website-astro-2026",
  requestTimeout: 120000,
});

const tipi = await to.itemTypes.list();
const tagType = tipi.find((t) => t.api_key === "tag").id;

const tags = [];
for await (const r of to.items.listPagedIterator({
  filter: { type: tagType },
  version: "current",
}))
  tags.push(r);

const perNome = new Map();
for (const t of tags) {
  const nome = String(t.name ?? "")
    .trim()
    .toLowerCase();
  if (!perNome.has(nome)) perNome.set(nome, []);
  perNome.get(nome).push(t);
}

for (const [nome, gruppo] of perNome) {
  if (gruppo.length < 2) continue;
  console.log(`\n=== ${nome} (${gruppo.length}) ===`);
  for (const t of gruppo) {
    const refs = await to.items.references(t.id, { version: "current" });
    const perTipo = {};
    for (const r of refs) {
      const key =
        tipi.find((x) => x.id === r.item_type.id)?.api_key ?? r.item_type.id;
      perTipo[key] = (perTipo[key] ?? 0) + 1;
    }
    console.log(
      `  ${t.id} | slug=${t.slug ?? "—"} | nome="${t.name}" | stato=${t.meta.status} | creato=${t.meta.created_at.slice(0, 10)} | refs=${refs.length} ${JSON.stringify(perTipo)}`,
    );
    for (const r of refs.slice(0, 12)) {
      const key = tipi.find((x) => x.id === r.item_type.id)?.api_key ?? "?";
      const titolo = r.title ?? r.name ?? r.slug ?? "";
      console.log(
        `      - ${key}: ${typeof titolo === "object" ? JSON.stringify(titolo).slice(0, 80) : titolo} (${r.id})`,
      );
    }
  }
}
