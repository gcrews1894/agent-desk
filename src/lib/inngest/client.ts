import { Inngest, EventSchemas } from "inngest";

type Events = {
  "agent/run.requested": {
    data: {
      runId: string;
      agentId: string;
      taskId?: string | null;
      ownerId: string;
      input?: unknown;
      trigger?: "manual" | "cron" | "plugin" | "chat";
    };
  };
  "agent/run.cancelled": {
    data: { runId: string };
  };
  "memory/extract.requested": {
    data: { runId: string };
  };
  "knowledge/embed.requested": {
    data: { docId: string };
  };
  "github/event.received": {
    data: { ownerId: string; eventType: string; payload: unknown };
  };
};

export const inngest = new Inngest({
  id: "agent-desk",
  schemas: new EventSchemas().fromRecord<Events>(),
});

export type AgentDeskEvents = Events;
