import type { AgentDeskPlugin } from "../types";

/**
 * Google Calendar plugin — wired in Phase 4.
 * Will provide:
 *   - OAuth (Google) install flow
 *   - Tools: list_events, create_event, find_free_time
 *   - Cron trigger source: schedule agents from #agent-tagged events
 */
export const gcalPlugin: AgentDeskPlugin = {
  id: "gcal",
  label: "Google Calendar",
  description: "Schedule agent runs from calendar events and post summaries back.",
  status: "coming_soon",
};
