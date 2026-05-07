import { Kanban, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Kanban boards where your agents pull work from."
        actions={
          <Button size="sm">
            <Plus className="size-4" /> New project
          </Button>
        }
      />
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <Kanban className="text-muted-foreground size-8" />
            <div>
              <p className="text-sm font-medium">Kanban lands in Phase 1.</p>
              <p className="text-muted-foreground text-xs">
                Default Inbox project will be created automatically on first sign-in.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
