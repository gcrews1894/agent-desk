import { githubPlugin } from "./github";
import { gcalPlugin } from "./gcal";
import type { AgentDeskPlugin } from "./types";

const REGISTRY: AgentDeskPlugin[] = [githubPlugin, gcalPlugin];

export function listPlugins(): AgentDeskPlugin[] {
  return REGISTRY;
}

export function getPlugin(id: string): AgentDeskPlugin | undefined {
  return REGISTRY.find((p) => p.id === id);
}

export function listPluginsForUI() {
  return REGISTRY.map((p) => ({
    id: p.id,
    label: p.label,
    description: p.description,
    status: p.status,
  }));
}
