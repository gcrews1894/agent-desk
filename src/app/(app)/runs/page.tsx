import { Radio } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";

export default function RunsPage() {
  return (
    <>
      <PageHeader title="Runs" description="Every agent execution, streaming live." />
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <Radio className="text-muted-foreground size-8" />
            <div>
              <p className="text-sm font-medium">No runs yet.</p>
              <p className="text-muted-foreground text-xs">
                The streaming run viewer ships in Phase 2.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
