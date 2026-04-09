"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { getEffectiveRole } from "@/features/auth/auth.types";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";

function DashboardAdminGate({ children }: {children: React.ReactNode;}) {
  const { auth, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated || !auth.user) return;
    if (getEffectiveRole(auth.user) !== "ADMIN") {
      router.replace("/account/profile");
    }
  }, [isAuthenticated, auth.user, router]);

  if (!isAuthenticated || !auth.user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-background text-neutral-400">
        <p className="text-xs font-headline uppercase tracking-widest">Loading…</p>
      </div>);

  }

  if (getEffectiveRole(auth.user) !== "ADMIN") {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-background text-neutral-400">
        <p className="text-xs font-headline uppercase tracking-widest">Redirecting…</p>
      </div>);

  }

  return <>{children}</>;
}

export default function DashboardLayout({ children }: {children: React.ReactNode;}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <DashboardAdminGate>
      <div className="relative flex min-h-screen h-dvh overflow-hidden bg-background text-on-surface">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,_rgba(255,84,80,0.07)_0%,_transparent_40%),radial-gradient(circle_at_90%_0%,_rgba(111,214,221,0.07)_0%,_transparent_35%)]" />
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="relative z-10 flex flex-1 flex-col overflow-hidden bg-surface-dim/95 lg:ml-0">
          <TopBar onMenuClick={() => setSidebarOpen(true)} />

          <div className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-6 md:p-8">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,_rgba(255,84,80,0.04)_0%,_transparent_55%)]" />
            <div className="relative z-10 mx-auto max-w-7xl min-h-full">{children}</div>
          </div>
        </main>
      </div>
    </DashboardAdminGate>);

}
