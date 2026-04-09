"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt, faMedal } from "@fortawesome/free-solid-svg-icons";
import { faGoogle, faApple } from "@fortawesome/free-brands-svg-icons";

const AUTH_BG = "/images/auth-stadium-sunset.png";

function safeReturnPath(from: string | null): string | null {
  if (!from) return null;
  const t = from.trim();
  if (!t.startsWith("/") || t.startsWith("//")) return null;
  if (t.includes("://")) return null;
  return t;
}

function LoginPageInner() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const router = useRouter();
  const searchParams = useSearchParams();
  const { auth, login } = useAuth();
  const { isLoading, error } = auth;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = await login({ email, password });
    if (result.success && typeof window !== "undefined") {
      const raw = localStorage.getItem("titan_user");
      const role = raw ? (JSON.parse(raw) as { role?: string }).role : undefined;
      const returnTo = safeReturnPath(searchParams.get("from"));
      if (role === "ADMIN") {
        router.push("/dashboard");
      } else if (returnTo) {
        router.push(returnTo);
      } else {
        router.push("/account/profile");
      }
    }
  };

  return (
    <main className="relative min-h-screen w-full pt-[72px]">
      <div className="pointer-events-none fixed inset-0 z-0">
        <Image
          src={AUTH_BG}
          alt=""
          fill
          priority
          className="object-cover object-[center_22%] sm:object-[center_30%] lg:object-center"
          sizes="100vw" />
        
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/50 via-[#0d0e14]/82 to-[#121318]/96" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,rgba(251,146,60,0.18),transparent_55%)]" />
        <div className="absolute inset-0 bg-gradient-to-tr from-orange-600/5 via-transparent to-violet-950/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-72px)] max-w-6xl flex-col justify-center gap-10 px-5 py-10 lg:flex-row lg:items-center lg:gap-16 lg:px-10">
        <section className="hidden max-w-lg flex-1 lg:block">
          <span className="mb-4 block font-headline text-xs font-bold uppercase tracking-[0.35em] text-primary drop-shadow-sm">
            FC TitanOS
          </span>
          <h2 className="font-headline text-5xl font-black leading-[0.92] tracking-tighter text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.5)] xl:text-6xl">
            Log in to <br />
            your account
          </h2>
          <p className="mt-6 max-w-sm font-body text-base leading-relaxed text-white/80">
            Community, FanZone, Shop, and Club News — Everything you need ! signup now.
          </p>
        </section>

        <section className="w-full max-w-md shrink-0 lg:max-w-[26rem]">
          <p className="mb-5 text-center font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-primary lg:hidden">
            Sign in
          </p>
          <div className="border border-white/10 bg-[#121318]/50 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl md:p-10">
            <div className="mb-10">
              <h1 className="mb-2 font-headline text-4xl font-extrabold tracking-tighter text-on-surface md:text-5xl">
                Welcome back
              </h1>
              <p className="font-body text-sm tracking-wide text-on-surface-variant">
                Enter your email and password to continue.
              </p>
            </div>
            <form className="space-y-8" onSubmit={handleSubmit}>
              {error &&
              <div className="border border-red-500/25 bg-red-500/10 p-3 text-center text-sm font-medium text-red-300">
                  {error}
                </div>
              }
              <div className="group">
                <label
                  className="mb-2 block text-xs font-medium text-on-surface-variant transition-colors group-focus-within:text-primary"
                  htmlFor="email">
                  
                  Email
                </label>
                <input
                  className="w-full border-0 border-b border-white/15 bg-transparent px-0 py-3 font-body text-lg text-on-surface placeholder:text-on-surface-variant/45 focus:border-primary focus:outline-none focus:ring-0"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  type="email"
                  required />
                
              </div>
              <div className="group">
                <div className="mb-2 flex items-center justify-between">
                  <label
                    className="block text-xs font-medium text-on-surface-variant transition-colors group-focus-within:text-primary"
                    htmlFor="password">
                    
                    Password
                  </label>
                  <a
                    className="text-xs font-medium text-on-surface-variant transition-colors hover:text-primary"
                    href="#">
                    
                    Forgot password?
                  </a>
                </div>
                <input
                  className="w-full border-0 border-b border-white/15 bg-transparent px-0 py-3 font-body text-lg text-on-surface placeholder:text-on-surface-variant/45 focus:border-primary focus:outline-none focus:ring-0"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  type="password"
                  required />
                
              </div>
              <div className="flex items-center justify-between py-2">
                <label className="group flex cursor-pointer items-center">
                  <input
                    className="h-5 w-5 rounded-none border-0 bg-surface-container-high text-primary focus:ring-0 focus:ring-offset-0"
                    type="checkbox" />
                  
                  <span className="ml-3 text-sm text-on-surface-variant transition-colors group-hover:text-on-surface">
                    Remember me
                  </span>
                </label>
              </div>
              <button
                className="flex w-full items-center justify-center gap-3 border-0 bg-gradient-to-r from-orange-500/90 via-primary-container to-primary-container py-5 font-headline text-base font-bold tracking-wide text-on-primary shadow-[0_0_32px_rgba(251,146,60,0.25)] transition-all active:scale-[0.98] disabled:opacity-50"
                type="submit"
                disabled={isLoading}>
                
                {isLoading ? "Signing in..." : "Sign in"}
                <FontAwesomeIcon icon={faBolt} className="h-5 w-5" />
              </button>
            </form>
            <div className="relative my-12 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <span className="relative bg-[#121318]/80 px-6 text-xs text-on-surface-variant backdrop-blur-sm">
                Or continue with
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <button
                type="button"
                className="flex items-center justify-center bg-white/5 py-4 transition-colors hover:bg-white/10">
                
                <FontAwesomeIcon icon={faGoogle} className="h-6 w-6 text-on-surface-variant transition-colors hover:text-on-surface" />
              </button>
              <button
                type="button"
                className="flex items-center justify-center bg-white/5 py-4 transition-colors hover:bg-white/10">
                
                <FontAwesomeIcon icon={faApple} className="h-6 w-6 text-on-surface-variant transition-colors hover:text-on-surface" />
              </button>
              <button
                type="button"
                className="flex items-center justify-center bg-white/5 py-4 transition-colors hover:bg-white/10">
                
                <FontAwesomeIcon icon={faMedal} className="h-6 w-6 text-on-surface-variant transition-colors hover:text-on-surface" />
              </button>
            </div>
            <div className="mt-12 text-center">
              <p className="text-sm text-on-surface-variant">
                No account yet?{" "}
                <Link className="font-semibold text-primary underline-offset-4 hover:underline" href="/auth/register">
                  Create one — it{"'"}s free
                </Link>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>);

}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="relative flex min-h-screen w-full items-center justify-center pt-[72px]">
          <p className="font-body text-sm text-on-surface-variant">Loading…</p>
        </main>
      }
    >
      <LoginPageInner />
    </Suspense>
  );
}
