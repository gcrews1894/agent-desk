import Anthropic from "@anthropic-ai/sdk";
import { serverEnv } from "@/lib/env";

let _client: Anthropic | null = null;

export function getAnthropic() {
  if (!_client) {
    if (!serverEnv.ANTHROPIC_API_KEY) {
      throw new Error("ANTHROPIC_API_KEY is not set");
    }
    _client = new Anthropic({ apiKey: serverEnv.ANTHROPIC_API_KEY });
  }
  return _client;
}

export const DEFAULT_MODELS = {
  opus: "claude-opus-4-7",
  sonnet: "claude-sonnet-4-6",
  haiku: "claude-haiku-4-5-20251001",
} as const;

export type ModelKey = keyof typeof DEFAULT_MODELS;

export function resolveModel(key: ModelKey | string) {
  if (key in DEFAULT_MODELS) return DEFAULT_MODELS[key as ModelKey];
  return key;
}
