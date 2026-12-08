import { useState } from "react";
import { Outlet } from "@tanstack/react-router";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import SidebarNav from "@/components/portal/SidebarNav";
import Topbar from "@/components/portal/Topbar";
import { cn } from "@/lib/utils";

export default function AdminShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col bg-[#0B1B33] transition-[width] duration-300 lg:flex",
          collapsed ? "w-[76px]" : "w-[260px]",
        )}
      >
        <SidebarNav collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[272px] border-0 bg-[#0B1B33] p-0">
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className={cn("transition-[padding] duration-300", collapsed ? "lg:pl-[76px]" : "lg:pl-[260px]")}>
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1500px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}