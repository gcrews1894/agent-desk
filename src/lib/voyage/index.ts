import { serverEnv } from "@/lib/env";

export const VOYAGE_EMBEDDING_MODEL = "voyage-3";
export const VOYAGE_EMBEDDING_DIM = 1024;

type VoyageResponse = {
  data: { embedding: number[]; index: number }[];
  usage: { total_tokens: number };
};

export async function embed(input: string | string[], opts?: { inputType?: "document" | "query" }) {
  if (!serverEnv.VOYAGE_API_KEY) {
    throw new Error("VOYAGE_API_KEY is not set");
  }
  const inputs = Array.isArray(input) ? input : [input];
  const res = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${serverEnv.VOYAGE_API_KEY}`,
    },
    body: JSON.stringify({
      input: inputs,
      model: VOYAGE_EMBEDDING_MODEL,
      input_type: opts?.inputType ?? "document",
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Voyage embed failed (${res.status}): ${text}`);
  }
  const json = (await res.json()) as VoyageResponse;
  const sorted = json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
  return Array.isArray(input) ? sorted : sorted[0]!;
}
