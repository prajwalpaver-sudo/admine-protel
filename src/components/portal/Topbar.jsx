import { useMemo } from "react";
import { useLocation } from "@tanstack/react-router";
import { Bell, LogOut, Menu, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { NAV_GROUPS, staffRoleLabel } from "@/components/portal/nav";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Topbar({ onMenu }) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

  const title = useMemo(() => {
    const match = NAV_GROUPS.flatMap((g) => g.items).find((item) =>
      item.to === "/" ? pathname === "/" : pathname.startsWith(item.to),
    );
    return match?.label || "Admin Portal";
  }, [pathname]);

  const initials = (user?.full_name || user?.email || "A")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </Button>

      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-[15px] font-semibold text-foreground">{title}</p>
        <p className="hidden truncate text-xs text-muted-foreground sm:block">
          SmartCity Connect · Municipal Administration
        </p>
      </div>

      <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 md:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        System operational
      </div>

      <Button variant="ghost" size="icon" className="relative text-muted-foreground" aria-label="Notifications">
        <Bell className="h-5 w-5" />
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary ring-2 ring-white" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2.5 rounded-full border border-border bg-white py-1 pl-1 pr-3 transition-colors hover:bg-muted">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
              {initials}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block max-w-[150px] truncate text-xs font-semibold leading-tight text-foreground">
                {user?.full_name || "Administrator"}
              </span>
              <span className="block text-[11px] leading-tight text-muted-foreground">{staffRoleLabel(user)}</span>
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="font-normal">
            <p className="text-sm font-semibold text-foreground">{user?.full_name || "Administrator"}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
              <ShieldCheck className="h-3 w-3" />
              {staffRoleLabel(user)}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive">
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}