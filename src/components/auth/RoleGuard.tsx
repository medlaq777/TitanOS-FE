"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSyncExternalStore } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getEffectiveRole } from "@/features/auth/auth.types";
import { GuardedRoute, hasRouteAccess } from "@/lib/permissions";

interface RoleGuardProps {
  route: GuardedRoute;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleGuard({ route, children, fallback }: RoleGuardProps) {
  const { auth, isAuthenticated } = useAuth();
  const router = useRouter();
  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  useEffect(() => {
    if (isMounted && !isAuthenticated) {
      router.replace(`/auth/login?from=${encodeURIComponent(route)}`);
    }
  }, [isMounted, isAuthenticated, router, route]);

  if (!isMounted) return null;

  if (!isAuthenticated) return null;

  const effectiveRole = auth.user ? getEffectiveRole(auth.user) : null;
  const allowed = effectiveRole ? hasRouteAccess(effectiveRole, route) : false;

  if (!allowed) {
    return (
      fallback ??
      <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
          <div className="text-5xl font-headline font-black text-error tracking-tighter">403</div>
          <p className="text-neutral-400 text-sm tracking-wide uppercase font-headline">
            Access Restricted
          </p>
          <p className="text-neutral-500 text-xs max-w-xs">
            Your role ({effectiveRole}) does not have permission to view this module.
          </p>
        </div>);


  }

  return <>{children}</>;
}



export function useRoleCheck(route: GuardedRoute): boolean {
  const { auth, isAuthenticated } = useAuth();
  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  if (!isMounted) return false;
  if (!isAuthenticated || !auth.user) return false;
  return hasRouteAccess(getEffectiveRole(auth.user), route);
}