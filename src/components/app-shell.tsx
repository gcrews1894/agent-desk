import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SidebarNav } from "@/components/sidebar-nav";
import { initials } from "@/lib/utils";

type Props = {
  children: React.ReactNode;
  user: { email?: string | null; displayName?: string | null };
};

export function AppShell({ children, user }: Props) {
  const display = user.displayName || user.email || "Operator";
  return (
    <div className="bg-background flex min-h-svh">
      <aside className="border-border/60 bg-card/40 hidden w-60 shrink-0 flex-col border-r md:flex">
        <div className="border-border/60 flex h-14 items-center gap-2 border-b px-4">
          <div className="bg-primary/30 ring-primary/40 size-6 rounded-md ring-1" />
          <Link href="/dashboard" className="font-mono text-sm tracking-tight">
            agent-desk
          </Link>
        </div>
        <SidebarNav />
        <div className="border-border/60 mt-auto border-t p-3">
          <div className="flex items-center gap-2">
            <div className="bg-secondary text-secondary-foreground grid size-8 place-items-center rounded-full font-mono text-xs">
              {initials(display)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs">{display}</div>
              <form action="/auth/sign-out" method="post">
                <Button
                  type="submit"
                  variant="link"
                  size="sm"
                  className="text-muted-foreground h-auto p-0 text-xs"
                >
                  Sign out
                </Button>
              </form>
            </div>
          </div>
        </div>
      </aside>
      <main className="bg-grid relative min-w-0 flex-1">
        <div className="bg-background/70 absolute inset-0 backdrop-blur-[1px]" />
        <div className="relative">{children}</div>
      </main>
    </div>
  );
}
