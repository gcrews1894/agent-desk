import { Bot, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AgentsPage() {
  return (
    <>
      <PageHeader
        title="Agents"
        description="Personalities, prompts, tools, and budgets."
        actions={
          <Button size="sm">
            <Plus className="size-4" /> New agent
          </Button>
        }
      />
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <Bot className="text-muted-foreground size-8" />
            <div>
              <p className="text-sm font-medium">No agents yet.</p>
              <p className="text-muted-foreground text-xs">
                Phase 1 wires up agent CRUD. Coming soon.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
