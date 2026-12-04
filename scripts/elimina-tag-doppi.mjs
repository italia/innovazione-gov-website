import { buildClient } from "@datocms/cma-client-node";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env" });

const to = buildClient({
  apiToken: process.env.DATOCMS_MANAGEMENT_API_TOKEN,
  environment: "website-astro-2026",
  requestTimeout: 120000,
});

const operazioni = [
  {
    elimina: "EFwRytjQT5KEglIaFjCYuQ",
    tieni: "fc5TPskFTFOW6q_9AAsQnA",
    slugFinale: null,
  },
  {
    elimina: "XpVWKoPWSQqA5977EJqI5Q",
    tieni: "fYFGnLIGTayMedAoO5x13g",
    slugFinale: "didattica-digitale",
  },
];

for (const operazione of operazioni) {
  const riferimenti = await to.items.references(operazione.elimina, {
    version: "current",
  });
  if (riferimenti.length > 0) {
    console.log(
      `  salto ${operazione.elimina}: ha ancora ${riferimenti.length} collegamenti`,
    );
    continue;
  }
  await to.items.destroy(operazione.elimina);
  console.log(`  eliminato ${operazione.elimina}`);

  if (!operazione.slugFinale) continue;
  await to.items.update(operazione.tieni, { slug: operazione.slugFinale });
  await to.items.publish(operazione.tieni);
  console.log(`  slug "${operazione.slugFinale}" su ${operazione.tieni}`);
}
