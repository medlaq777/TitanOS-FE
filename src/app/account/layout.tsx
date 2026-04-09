"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { AccountSidebar } from "@/components/account/AccountSidebar";
import { TopBar } from "@/components/dashboard/TopBar";

function AccountAuthGate({ children }: {children: React.ReactNode;}) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/auth/login?from=/account/profile");
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-background text-neutral-400">
        <p className="text-xs font-headline uppercase tracking-widest">Authenticating…</p>
      </div>);

  }

  return <>{children}</>;
}

export default function AccountLayout({ children }: {children: React.ReactNode;}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <AccountAuthGate>
      <div className="relative flex min-h-screen h-dvh overflow-hidden bg-background text-on-surface">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,_rgba(111,214,221,0.07)_0%,_transparent_40%),radial-gradient(circle_at_90%_0%,_rgba(255,84,80,0.06)_0%,_transparent_35%)]" />
        <AccountSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="relative z-10 flex flex-1 flex-col overflow-hidden bg-surface-dim/95 lg:ml-0">
          <TopBar onMenuClick={() => setSidebarOpen(true)} />

          <div className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-6 md:p-8">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,_rgba(111,214,221,0.05)_0%,_transparent_55%)]" />
            <div className="relative z-10 mx-auto max-w-7xl min-h-full">{children}</div>
          </div>
        </main>
      </div>
    </AccountAuthGate>);

}
