import { writeFileSync } from "node:fs";
import { buildClient } from "@datocms/cma-client-node";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env" });

const COMMIT = process.argv.includes("--commit");
const CARTELLA = process.argv.find((a) => a.startsWith("--backup="))?.slice(9);

const to = buildClient({
  apiToken: process.env.DATOCMS_MANAGEMENT_API_TOKEN,
  environment: "website-astro-2026",
  requestTimeout: 120000,
});

const fusioni = [
  {
    etichetta: "Attività internazionali",
    tieni: "fc5TPskFTFOW6q_9AAsQnA",
    elimina: "EFwRytjQT5KEglIaFjCYuQ",
  },
  {
    etichetta: "#DidatticaDigitale",
    tieni: "fYFGnLIGTayMedAoO5x13g",
    elimina: "XpVWKoPWSQqA5977EJqI5Q",
  },
];

const tipi = await to.itemTypes.list();
const apiKey = (id) => tipi.find((t) => t.id === id)?.api_key ?? id;
const campiPerTipo = new Map();
const campiDi = async (itemTypeId) => {
  if (!campiPerTipo.has(itemTypeId))
    campiPerTipo.set(itemTypeId, await to.fields.list(itemTypeId));
  return campiPerTipo.get(itemTypeId);
};

const sostituisciNidificato = (nodo, da, a) => {
  if (nodo === da) return a;
  if (Array.isArray(nodo)) {
    const sostituiti = nodo.map((v) => sostituisciNidificato(v, da, a));
    return sostituiti.every((v) => typeof v === "string")
      ? [...new Set(sostituiti)]
      : sostituiti;
  }
  if (!nodo || typeof nodo !== "object") return nodo;
  const copia = {};
  for (const [chiave, valore] of Object.entries(nodo)) {
    if (valore === da) copia[chiave] = a;
    else if (Array.isArray(valore) && valore.includes(da))
      copia[chiave] = [...new Set(valore.map((v) => (v === da ? a : v)))];
    else copia[chiave] = sostituisciNidificato(valore, da, a);
  }
  return copia;
};

for (const fusione of fusioni) {
  console.log(`\n=== ${fusione.etichetta} ===`);
  const riferimenti = await to.items.references(fusione.elimina, {
    version: "current",
  });

  for (const riferimento of riferimenti) {
    const record = await to.items.find(riferimento.id, { nested: true });
    if (CARTELLA)
      writeFileSync(
        `${CARTELLA}/backup-${record.id}.json`,
        JSON.stringify(record, null, 2),
      );

    const campi = await campiDi(record.item_type.id);
    const aggiornamento = {};
    for (const campo of campi) {
      const valore = record[campo.api_key];
      if (valore === undefined || valore === null) continue;
      if (!JSON.stringify(valore).includes(fusione.elimina)) continue;
      aggiornamento[campo.api_key] = sostituisciNidificato(
        valore,
        fusione.elimina,
        fusione.tieni,
      );
    }

    if (Object.keys(aggiornamento).length === 0) {
      console.log(
        `  ! nessun campo trovato su ${apiKey(record.item_type.id)} ${record.id}`,
      );
      continue;
    }
    console.log(
      `  ${COMMIT ? "aggiorno" : "[dry]"} ${apiKey(record.item_type.id)} ${record.id} → ${Object.keys(aggiornamento).join(", ")}`,
    );
    if (!COMMIT) continue;
    await to.items.update(record.id, aggiornamento);
    if (record.meta.status === "published") await to.items.publish(record.id);
  }
}
