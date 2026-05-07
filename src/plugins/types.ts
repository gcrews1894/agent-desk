/**
 * AgentDeskPlugin describes everything a plugin contributes to the app:
 * an OAuth/install flow, tools agents can call, optional webhook handlers,
 * cron triggers, and UI surfaces.
 *
 * For Phase 0 we only define the shape and a registry; concrete plugins
 * (github, gcal) implement install/tools/webhook handlers in Phase 3+.
 */

import type { Inngest } from "inngest";

export type PluginStatus = "available" | "coming_soon";

export type PluginConnectionRecord = {
  id: string;
  ownerId: string;
  provider: string;
  externalAccount: string | null;
  credentials: unknown;
  scopes: string[];
};

export type PluginInstallContext = {
  ownerId: string;
  redirectUrl: string;
};

export type PluginInstallResult = {
  authorizeUrl?: string;
  done?: boolean;
};

export type PluginToolDefinition = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (
    input: unknown,
    ctx: { connection: PluginConnectionRecord; ownerId: string },
  ) => Promise<unknown>;
};

export type PluginWebhookHandler = (req: Request, ctx: { inngest: Inngest }) => Promise<Response>;

export type AgentDeskPlugin = {
  id: string;
  label: string;
  description: string;
  status: PluginStatus;

  install?: (ctx: PluginInstallContext) => Promise<PluginInstallResult>;
  uninstall?: (connection: PluginConnectionRecord) => Promise<void>;
  tools?: PluginToolDefinition[];
  webhook?: PluginWebhookHandler;
};
