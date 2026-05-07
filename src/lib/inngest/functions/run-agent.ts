import { inngest } from "@/lib/inngest/client";

/**
 * Phase 2 will replace this stub with the real Claude Agent SDK runner.
 * For now it just transitions the run row through queued -> running -> succeeded
 * so we can test wiring end-to-end.
 */
export const runAgent = inngest.createFunction(
  { id: "agent-run", name: "Run agent on a task" },
  { event: "agent/run.requested" },
  async ({ event, step }) => {
    await step.run("mark-running", async () => {
      return { runId: event.data.runId, status: "running" as const };
    });

    await step.sleep("simulate-work", "1s");

    await step.run("mark-succeeded", async () => {
      return { runId: event.data.runId, status: "succeeded" as const };
    });

    return { ok: true, runId: event.data.runId };
  },
);
