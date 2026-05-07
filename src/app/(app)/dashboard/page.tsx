import { Activity, Bot, Clock, ListChecks } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const STATS = [
  { label: "Active agents", value: "0", hint: "Create one to get started", icon: Bot },
  { label: "Tasks in flight", value: "0", hint: "Across all projects", icon: ListChecks },
  { label: "Runs today", value: "0", hint: "Successful + failed", icon: Activity },
  { label: "Next cron", value: "—", hint: "No scheduled jobs", icon: Clock },
];

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="What your agents are up to right now." />
      <div className="space-y-6 p-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {STATS.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.label}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                    {s.label}
                  </CardTitle>
                  <Icon className="text-muted-foreground size-4" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-semibold tabular-nums">{s.value}</div>
                  <p className="text-muted-foreground text-xs">{s.hint}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-sm">Activity feed</CardTitle>
              <CardDescription>Live agent thoughts &amp; tool calls.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-muted-foreground flex h-40 items-center justify-center rounded-md border border-dashed text-sm">
                Empty — kick off a run from the Agents page.
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Today&apos;s schedule</CardTitle>
              <CardDescription>Cron jobs queued up.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-muted-foreground flex h-40 items-center justify-center rounded-md border border-dashed text-sm">
                Nothing scheduled.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
