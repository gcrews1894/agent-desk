import { CalendarClock, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function CronPage() {
  return (
    <>
      <PageHeader
        title="Cron"
        description="Schedule recurring agent jobs."
        actions={
          <Button size="sm">
            <Plus className="size-4" /> New schedule
          </Button>
        }
      />
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <CalendarClock className="text-muted-foreground size-8" />
            <div>
              <p className="text-sm font-medium">No schedules yet.</p>
              <p className="text-muted-foreground text-xs">
                Cron arrives in Phase 3, backed by Inngest scheduled functions.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
