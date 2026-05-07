import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    redirect("/dashboard");
  }

  const params = await searchParams;

  return (
    <div className="bg-grid relative flex min-h-svh items-center justify-center p-6">
      <div className="bg-background/80 absolute inset-0 backdrop-blur-sm" />
      <div className="relative w-full max-w-sm">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="bg-primary/20 ring-primary/30 size-7 rounded-md ring-1" />
            <span className="font-mono text-sm tracking-tight">agent-desk</span>
          </Link>
        </div>
        <LoginForm initialError={params.error} nextPath={params.next} />
      </div>
    </div>
  );
}
