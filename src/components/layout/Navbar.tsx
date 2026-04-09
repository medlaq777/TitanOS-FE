"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBars, faTimes } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import Image from "next/image";

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const { isAuthenticated, logout, auth } = useAuth();
  const isAdmin = auth.user?.role === "ADMIN";

  const handleLogout = async () => {
    await logout();
    setIsMenuOpen(false);
    window.location.href = "/auth/login";
  };

  const navLinks = [
  { href: "/", label: "Home" },
  { href: "/matches", label: "Matches" },
  { href: "/events", label: "Events" },
  { href: "/articles", label: "Articles" },
  { href: "/shop", label: "Shop" }];


  return (
    <nav className="fixed top-0 w-full z-50 px-6 md:px-12 py-5 bg-surface/80 backdrop-blur-xl shadow-[0_0_20px_rgba(229,62,62,0.07)] border-b border-white/5 transition-all">
      <div className="flex justify-between items-center max-w-[1440px] mx-auto w-full">
        <Link href="/" className="flex items-center gap-3 z-50 flex-shrink-0 group">
          <Image
            src="/logo.png"
            alt="TitanOS Logo"
            width={40}
            height={40}
            className="object-contain group-hover:scale-105 transition-transform duration-300" />
          
          <span className="text-2xl font-black tracking-tighter text-on-surface uppercase font-headline italic group-hover:text-primary transition-colors">
            TitanOS
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-10 absolute left-1/2 -translate-x-1/2">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`font-headline tracking-widest text-xs uppercase font-bold transition-all duration-300 pb-1 border-b-2 ${
                isActive ? "text-primary border-primary" : "text-on-surface-variant border-transparent hover:text-primary"}`
                }>
                
                {link.label}
              </Link>);

          })}
        </div>

        <div className="flex items-center gap-4 flex-shrink-0 z-50">
          <div className="hidden md:flex items-center gap-2">
            {isAuthenticated ?
            <>
                {isAdmin ?
              <Link href="/dashboard">
                    <Button
                  variant="ghost"
                  className="font-headline tracking-widest text-xs uppercase font-bold text-on-surface hover:text-primary hover:bg-transparent transition-all px-4 py-2">
                  
                      Admin
                    </Button>
                  </Link> :
              null}
                {!isAdmin ?
              <Link href="/account/profile">
                    <Button
                  variant="ghost"
                  className="font-headline tracking-widest text-xs uppercase font-bold text-on-surface hover:text-primary hover:bg-transparent transition-all px-4 py-2">
                  
                      Account
                    </Button>
                  </Link> :
              null}
                <Button
                onClick={() => void handleLogout()}
                className="bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary font-headline font-bold tracking-widest text-xs uppercase px-6 py-2 rounded-none transition-all duration-300 hover:shadow-[0_0_20px_#E53E3E55] active:scale-95">
                
                  Logout
                </Button>
              </> :

            <>
                <Link href="/auth/login">
                  <Button
                  variant="ghost"
                  className="font-headline tracking-widest text-xs uppercase font-bold text-on-surface hover:text-primary hover:bg-transparent transition-all px-4 py-2">
                  
                    Login
                  </Button>
                </Link>
                <Link href="/auth/register">
                  <Button className="bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary font-headline font-bold tracking-widest text-xs uppercase px-6 py-2 rounded-none transition-all duration-300 hover:shadow-[0_0_20px_#E53E3E55] active:scale-95">
                    Register
                  </Button>
                </Link>
              </>
            }
          </div>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden text-on-surface hover:text-primary transition-colors p-2"
            aria-label="Toggle menu"
            aria-expanded={isMenuOpen}>
            
            <FontAwesomeIcon icon={isMenuOpen ? faTimes : faBars} className="text-2xl" />
          </button>
        </div>
      </div>

      <div
        className={`absolute top-full left-0 w-full bg-surface/95 backdrop-blur-xl border-t border-white/10 shadow-2xl md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
        isMenuOpen ? "max-h-[480px] opacity-100" : "max-h-0 opacity-0"}`
        }>
        
        <div className="flex flex-col items-center py-8 gap-6 px-6">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`font-headline tracking-widest text-sm uppercase font-bold transition-colors w-full text-center py-2 ${
                isActive ? "text-primary" : "text-on-surface hover:text-primary"}`
                }
                onClick={() => setIsMenuOpen(false)}>
                
                {link.label}
              </Link>);

          })}
          <div className="flex flex-col w-full gap-4 mt-4 pt-6 border-t border-white/5">
            {isAuthenticated ?
            <>
                {isAdmin ?
              <Link href="/dashboard" className="w-full">
                    <Button
                  variant="ghost"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full font-headline tracking-widest text-sm uppercase font-bold text-on-surface hover:text-primary hover:bg-transparent transition-all py-6 rounded-none">
                  
                      Admin
                    </Button>
                  </Link> :
              null}
                {!isAdmin ?
              <Link href="/account/profile" className="w-full">
                    <Button
                  variant="ghost"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full font-headline tracking-widest text-sm uppercase font-bold text-on-surface hover:text-primary hover:bg-transparent transition-all py-6 rounded-none">
                  
                      Account
                    </Button>
                  </Link> :
              null}
                <Button
                onClick={() => void handleLogout()}
                className="w-full bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary font-headline font-bold tracking-widest text-sm uppercase py-6 rounded-none transition-all duration-300 hover:shadow-[0_0_20px_#E53E3E55]">
                
                  Logout
                </Button>
              </> :

            <>
                <Link href="/auth/login" className="w-full">
                  <Button
                  variant="ghost"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full font-headline tracking-widest text-sm uppercase font-bold text-on-surface hover:text-primary hover:bg-transparent transition-all py-6 rounded-none">
                  
                    Login
                  </Button>
                </Link>
                <Link href="/auth/register" className="w-full">
                  <Button
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary font-headline font-bold tracking-widest text-sm uppercase py-6 rounded-none transition-all duration-300 hover:shadow-[0_0_20px_#E53E3E55]">
                  
                    Register
                  </Button>
                </Link>
              </>
            }
          </div>
        </div>
      </div>
    </nav>);

}
