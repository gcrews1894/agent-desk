import { CalendarDays, Github, Plug } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listPluginsForUI } from "@/plugins/registry";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  github: Github,
  gcal: CalendarDays,
};

export default function PluginsPage() {
  const plugins = listPluginsForUI();
  return (
    <>
      <PageHeader title="Plugins" description="Connect external services your agents can use." />
      <div className="grid grid-cols-1 gap-3 p-6 md:grid-cols-2 xl:grid-cols-3">
        {plugins.map((p) => {
          const Icon = ICONS[p.id] ?? Plug;
          return (
            <Card key={p.id}>
              <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-3">
                <div className="bg-secondary grid size-9 place-items-center rounded-md">
                  <Icon className="size-5" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-sm">{p.label}</CardTitle>
                  <CardDescription className="text-xs">{p.description}</CardDescription>
                </div>
                <Badge variant={p.status === "available" ? "outline" : "secondary"}>
                  {p.status === "available" ? "Available" : "Coming soon"}
                </Badge>
              </CardHeader>
              <CardContent className="pt-0">
                <Button size="sm" variant="outline" disabled>
                  Connect
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
