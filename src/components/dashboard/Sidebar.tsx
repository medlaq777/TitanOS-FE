"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHome,
  faUsers,
  faUser,
  faFutbol,
  faCalendarDays,
  faNewspaper,
  faUserGear,
  faSignOutAlt,
  faTimes,
  faIdCard,
  faBox,
  faFolderTree,
  faReceipt,
  faListUl,
  faPeopleGroup,
  faImages,
  type IconDefinition } from
"@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/contexts/AuthContext";
import { hasRouteAccess, DashboardRoute } from "@/lib/permissions";
import { getEffectiveRole } from "@/features/auth/auth.types";



interface NavItem {
  label: string;
  href: DashboardRoute;
  icon: IconDefinition;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}



const NAV_GROUPS: NavGroup[] = [
{
  heading: "Overview",
  items: [
  { label: "Dashboard", href: "/dashboard", icon: faHome }]

},
{
  heading: "People & loyalty",
  items: [
  { label: "Users", href: "/dashboard/users", icon: faUserGear },
  { label: "Loyalty program", href: "/dashboard/loyalty", icon: faIdCard }]

},
{
  heading: "Commerce",
  items: [
  { label: "Products", href: "/dashboard/products", icon: faBox },
  { label: "Categories", href: "/dashboard/categories", icon: faFolderTree },
  { label: "Orders", href: "/dashboard/orders", icon: faReceipt },
  { label: "Order items", href: "/dashboard/order-items", icon: faListUl }]

},
{
  heading: "Matchday",
  items: [
  { label: "Matches", href: "/dashboard/matches", icon: faFutbol },
  { label: "Events", href: "/dashboard/events", icon: faCalendarDays },
  { label: "Teams", href: "/dashboard/teams", icon: faPeopleGroup }]

},
{
  heading: "Content",
  items: [
  { label: "Articles", href: "/dashboard/articles", icon: faNewspaper },
  { label: "Galleries", href: "/dashboard/galleries", icon: faImages }]

}];




interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { auth, logout } = useAuth();
  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const role = isMounted && auth.user ? getEffectiveRole(auth.user) : undefined;

  const handleLogout = async () => {
    await logout();
    window.location.href = "/auth/login";
  };


  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
    role ? hasRouteAccess(role, item.href) : false
    )
  })).filter((group) => group.items.length > 0);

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
        
        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary via-tertiary to-transparent opacity-50 pointer-events-none" />

        <div className="p-6 border-b border-outline-variant/30 flex items-center justify-between lg:justify-start gap-3">
          <Link href="/" className="flex items-center gap-3 group">
            <Image src="/logo.png" alt="TitanOS" width={24} height={24} className="object-contain group-hover:scale-105 transition-transform duration-300" />
            <span className="font-headline font-black text-2xl tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-primary to-on-surface italic">
              TITANOS
            </span>
          </Link>
          <button className="lg:hidden text-neutral-400 hover:text-white" onClick={onClose} aria-label="Close sidebar">
            <FontAwesomeIcon icon={faTimes} className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-6 overflow-y-auto">
          {visibleGroups.map((group) =>
          <div key={group.heading}>
              <p className="px-4 mb-2 text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase">
                {group.heading}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                const isActive =
                item.href === "/dashboard" ?
                pathname === "/dashboard" :
                pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`
                        group flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium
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
                    
                      <span className="flex-1 min-w-0 tracking-wide uppercase text-xs truncate">{item.label}</span>
                      {isActive &&
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_10px_rgba(255,84,80,0.85)] shrink-0" />
                    }
                    </Link>);

              })}
              </div>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-outline-variant/30 space-y-1">
          <Link
            href="/account/profile"
            onClick={onClose}
            className="group flex items-center gap-4 px-4 py-3 rounded-md text-sm font-medium text-neutral-400 border border-transparent hover:bg-surface-container-highest/60 hover:border-outline-variant/25 hover:text-white transition-all duration-200">
            
            <FontAwesomeIcon icon={faUser} className="w-4 h-4 text-neutral-500 group-hover:text-neutral-300" />
            <span className="tracking-wide uppercase text-xs">Account</span>
          </Link>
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
