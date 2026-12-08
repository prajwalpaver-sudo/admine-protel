import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import AdminShell from "@/components/portal/AdminShell";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  pendingComponent: () => (
    <div className="grid min-h-screen place-items-center bg-background">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading the admin portal…
      </div>
    </div>
  ),
  component: AdminShell,
});