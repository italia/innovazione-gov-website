import { showAllPages } from "@config/publishedRecords";
import type { SearchResult } from "@graphql/types";
import { Client } from "@opensearch-project/opensearch";
import type { Search_RequestBody } from "@opensearch-project/opensearch/api/index.js";
import type { APIRoute } from "astro";
import * as https from "https";

export const prerender = false;

const HOST = import.meta.env.OPENSEARCH_HOST;
const USERNAME = import.meta.env.OPENSEARCH_USERNAME;
const PASSWORD = import.meta.env.OPENSEARCH_PASSWORD;
const INDEX_NAME_PREFIX = import.meta.env.OPENSEARCH_INDEX_NAME;
const isProduction = import.meta.env.NODE_ENV === "production";

function createClient(): Client | null {
  if (!HOST || !USERNAME || !PASSWORD || !INDEX_NAME_PREFIX) {
    return null;
  }
  try {
    return new Client({
      node: HOST,
      auth: {
        username: USERNAME,
        password: PASSWORD,
      },
      ...(isProduction && {
        agent: new https.Agent({ rejectUnauthorized: false }),
      }),
    });
  } catch (error) {
    console.error(
      "OpenSearch client initialization failed:",
      (error as Error).message,
    );
    return null;
  }
}

const client = createClient();

const RISULTATI_MASSIMI = 25;

const PESI_PER_TIPO = [
  { filter: { match: { type: "page" } }, weight: 3 },
  { filter: { match: { type: "insight" } }, weight: 2 },
];

export const GET: APIRoute = async ({ url }) => {
  if (!showAllPages() || !client) {
    return new Response(JSON.stringify([]), { status: 200 });
  }

  const query = url.searchParams.get("query");
  const lang = url.searchParams.get("lang");
  const INDEX_NAME = INDEX_NAME_PREFIX + lang;

  if (!query || query.trim().length < 2) {
    return new Response(JSON.stringify([]), { status: 200 });
  }
  const searchBody: Search_RequestBody = {
    size: RISULTATI_MASSIMI,
    query: {
      function_score: {
        query: {
          bool: {
            must: [
              {
                multi_match: {
                  query: query,
                  fields: ["title^6", "description^2", "content"],
                  type: "best_fields",
                },
              },
            ],
            should: [
              { match_phrase: { title: { query: query, boost: 8 } } },
              { match_phrase: { description: { query: query, boost: 3 } } },
            ],
          },
        },
        functions: PESI_PER_TIPO,
        score_mode: "max",
        boost_mode: "multiply",
      },
    },
    highlight: {
      fields: {
        content: {
          fragment_size: 150,
          number_of_fragments: 1,
          pre_tags: [""],
          post_tags: [""],
        },
      },
    },
  };

  try {
    const response = await client.search({
      index: INDEX_NAME,
      body: searchBody,
    });

    const results: SearchResult[] = response.body.hits.hits.map((hit: any) => {
      const highlightSnippet = hit.highlight?.content?.[0];
      const abstract = (hit._source.description ?? "").trim();
      return {
        id: hit._id,
        title: hit._source.title,
        description: abstract || highlightSnippet || "",
        internalLink: hit._source.internalLink,
        externalLink: hit._source.externalLink,
        downloadLink: hit._source.downloadLink,
        type: hit._source.type,
        category: hit._source.category,
        isHighlighted: !abstract && !!highlightSnippet,
      };
    });

    return new Response(JSON.stringify(results), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error(
      `Error during search on OpenSearch (Index ${INDEX_NAME}):`,
      (error as Error).message,
    );

    return new Response(
      JSON.stringify({
        error: "Internal server error during search.",
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  }
};
