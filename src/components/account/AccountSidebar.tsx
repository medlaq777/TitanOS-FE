"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUser,
  faReceipt,
  faIdCard,
  faCalendarCheck,
  faSignOutAlt,
  faTimes,
  faArrowLeft,
  type IconDefinition } from
"@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/contexts/AuthContext";
import { hasRouteAccess, AccountRoute } from "@/lib/permissions";
import { getEffectiveRole } from "@/features/auth/auth.types";

interface NavItem {
  label: string;
  href: string;
  accessRoute: AccountRoute;
  icon: IconDefinition;
}

const ACCOUNT_NAV: NavItem[] = [
{ label: "Profile", href: "/account/profile", accessRoute: "/account/profile", icon: faUser },
{ label: "My Orders", href: "/account/orders", accessRoute: "/account/orders", icon: faReceipt },
{ label: "My Events", href: "/account/events", accessRoute: "/account/events", icon: faCalendarCheck },
{ label: "My Loyalty Program", href: "/account/loyalty", accessRoute: "/account/loyalty", icon: faIdCard }];


interface AccountSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AccountSidebar({ isOpen, onClose }: AccountSidebarProps) {
  const pathname = usePathname();
  const { auth, logout } = useAuth();
  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const role = isMounted && auth.user ? getEffectiveRole(auth.user) : undefined;

  const visibleItems = ACCOUNT_NAV.filter((item) =>
  role ? hasRouteAccess(role, item.accessRoute) : false
  );

  const handleLogout = async () => {
    await logout();
    window.location.href = "/auth/login";
  };

  return (
    <>
      {isOpen &&
      <div
        className="fixed inset-0 bg-black/50 z-30 lg:hidden"
        onClick={onClose} />

      }

      <aside
        className={`
          fixed inset-y-0 left-0 w-72 bg-surface-container-low/95 glass-panel border-r border-outline-variant/30
          flex flex-col z-40 shadow-2xl transition-transform duration-300 ease-in-out
          lg:static lg:translate-x-0
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}>
        
        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-tertiary via-primary to-transparent opacity-50 pointer-events-none" />

        <div className="p-6 border-b border-outline-variant/30 flex items-center justify-between lg:justify-start gap-3">
          <Link href="/" className="flex items-center gap-3 group">
            <Image src="/logo.png" alt="TitanOS" width={24} height={24} className="object-contain group-hover:scale-105 transition-transform duration-300" />
            <span className="font-headline font-black text-xl tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-tertiary to-on-surface italic">
              ACCOUNT
            </span>
          </Link>
          <button className="lg:hidden text-neutral-400 hover:text-white" onClick={onClose} aria-label="Close sidebar">
            <FontAwesomeIcon icon={faTimes} className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="group flex items-center gap-3 px-4 py-2 rounded-md text-xs font-medium text-neutral-500 hover:text-white hover:bg-surface-container-highest/60 transition-all">
            
            <FontAwesomeIcon icon={faArrowLeft} className="w-3 h-3" />
            <span className="tracking-wide uppercase">Back to dashboard</span>
          </Link>
          {role === "ADMIN" ?
          <Link
            href="/dashboard"
            onClick={onClose}
            className="group flex items-center gap-3 px-4 py-2 rounded-md text-xs font-medium text-primary hover:bg-primary/10 transition-all">
            
              <span className="tracking-wide uppercase">Admin dashboard</span>
            </Link> :
          null}

          {visibleItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`
                  group flex items-center gap-4 px-4 py-3 rounded-md text-sm font-medium
                  transition-all duration-200
                  ${
                isActive ?
                "bg-primary/15 text-primary border border-primary/30 shadow-[0_0_20px_rgba(255,84,80,0.16)]" :
                "text-neutral-400 border border-transparent hover:bg-surface-container-highest/60 hover:border-outline-variant/25 hover:text-white"}
                `
                }>
                
                <FontAwesomeIcon
                  icon={item.icon}
                  className={`w-4 h-4 flex-shrink-0 transition-colors duration-200 ${
                  isActive ? "text-primary" : "text-neutral-500 group-hover:text-neutral-300"}`
                  } />
                
                <span className="tracking-wide uppercase text-xs">{item.label}</span>
              </Link>);

          })}
        </nav>

        <div className="p-4 border-t border-outline-variant/30">
          <button
            onClick={handleLogout}
            className="w-full group flex items-center gap-4 px-4 py-3 rounded-md text-sm font-medium text-error border border-transparent hover:bg-error/10 hover:border-error/20 transition-all duration-200">
            
            <FontAwesomeIcon icon={faSignOutAlt} className="w-4 h-4 text-error/80 group-hover:text-error" />
            <span className="tracking-wide uppercase text-xs">Terminate Session</span>
          </button>
        </div>
      </aside>
    </>);

}
