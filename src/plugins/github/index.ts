import type { AgentDeskPlugin } from "../types";

/**
 * GitHub App plugin — wired in Phase 3.
 * Will provide:
 *   - OAuth install flow (App-level installation)
 *   - Webhook receiver: issues, pull_request, push events
 *   - Agent tools: list_issues, comment_issue, open_issue, search_code, etc.
 */
export const githubPlugin: AgentDeskPlugin = {
  id: "github",
  label: "GitHub",
  description: "Sync issues and PRs, and let agents read/write your repos.",
  status: "coming_soon",
};
