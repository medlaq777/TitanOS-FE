"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGoogle, faApple } from "@fortawesome/free-brands-svg-icons";
import { useAuth } from "@/contexts/AuthContext";

const AUTH_BG = "/images/auth-stadium-sunset.png";

type ToastType = "success" | "error";

interface ToastState {
  type: ToastType;
  message: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fullName = useMemo(() => `${firstName} ${lastName}`.trim(), [firstName, lastName]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setToast(null);

    if (!acceptTerms) {
      setToast({ type: "error", message: "Please accept the terms to continue." });
      return;
    }

    if (password !== confirmPassword) {
      setToast({ type: "error", message: "Your passwords do not match. Try again." });
      return;
    }

    const [derivedFirstName, ...restName] = fullName.split(" ").filter(Boolean);
    const derivedLastName = restName.join(" ");

    setIsSubmitting(true);
    const result = await register({
      email,
      password,
      firstName: derivedFirstName || undefined,
      lastName: derivedLastName || undefined,
      role: "USER"
    });
    setIsSubmitting(false);

    if (!result.success) {
      setToast({ type: "error", message: result.error ?? "Registration failed." });
      return;
    }

    setToast({ type: "success", message: "You are registered! Opening sign in..." });
    setTimeout(() => {
      router.push("/auth/login");
    }, 900);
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
          <span className="mb-6 inline-block bg-primary px-3 py-1 font-headline text-[10px] font-bold tracking-[0.2em] text-on-primary-fixed">
            Free fan account
          </span>
          <h2 className="font-headline text-5xl font-bold leading-tight tracking-tighter text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.5)]">
            Create your account
          </h2>
          <p className="mt-6 max-w-md font-body text-sm leading-relaxed text-white/80">
            One sign-up for match updates, the shop, and your supporter profile. Quick and free.
          </p>
          <ul className="mt-10 space-y-3 font-body text-sm leading-relaxed text-white/75">
            <li className="flex gap-2">
              <span className="text-primary">·</span>
              <span>Browse fixtures and club events from the same account.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">·</span>
              <span>Shop products and track orders when your club enables them.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">·</span>
              <span>Manage your profile and loyalty details in one place.</span>
            </li>
          </ul>
        </section>

        <section className="w-full max-w-md shrink-0 lg:max-w-[26rem]">
          <p className="mb-5 text-center font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-primary lg:hidden">
            Sign up
          </p>
          <div className="border border-white/10 bg-[#121318]/50 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl md:p-10">
            <div className="mb-10">
              <h1 className="mb-2 font-headline text-4xl font-bold tracking-tighter text-on-surface">Create account</h1>
              <p className="font-body text-sm text-on-surface-variant">Takes about a minute. Use your real email so we can reach you.</p>
            </div>
            <form className="space-y-8" onSubmit={handleSubmit}>
              {toast &&
              <div
                className={`border px-4 py-3 text-sm font-medium ${
                toast.type === "success" ?
                "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" :
                "border-red-500/30 bg-red-500/10 text-red-300"}`
                }>
                
                  {toast.message}
                </div>
              }
              <div className="group">
                <label className="mb-1 block text-xs font-medium text-on-surface-variant">Full name</label>
                <input
                  className="w-full border-0 border-b border-white/15 bg-transparent py-3 font-body text-on-surface placeholder:text-on-surface-variant/45 focus:border-primary focus:outline-none focus:ring-0"
                  placeholder="Alex Taylor"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const [nextFirstName, ...rest] = raw.split(" ").filter(Boolean);
                    setFirstName(nextFirstName ?? "");
                    setLastName(rest.join(" "));
                  }}
                  required />
                
              </div>
              <div className="group">
                <label className="mb-1 block text-xs font-medium text-on-surface-variant">Email</label>
                <input
                  className="w-full border-0 border-b border-white/15 bg-transparent py-3 font-body text-on-surface placeholder:text-on-surface-variant/45 focus:border-primary focus:outline-none focus:ring-0"
                  placeholder="you@example.com"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required />
                
              </div>
              <div className="group">
                <label className="mb-1 block text-xs font-medium text-on-surface-variant">Password</label>
                <input
                  className="w-full border-0 border-b border-white/15 bg-transparent py-3 font-headline text-on-surface placeholder:text-on-surface-variant/45 focus:border-primary focus:outline-none focus:ring-0"
                  placeholder="••••••••"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required />
                
              </div>
              <div className="group">
                <label className="mb-1 block text-xs font-medium text-on-surface-variant">Confirm password</label>
                <input
                  className="w-full border-0 border-b border-white/15 bg-transparent py-3 font-headline text-on-surface placeholder:text-on-surface-variant/45 focus:border-primary focus:outline-none focus:ring-0"
                  placeholder="••••••••"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required />
                
              </div>
              <div className="flex items-start gap-3 py-2">
                <input
                  className="mt-1 h-4 w-4 rounded-none border-outline-variant bg-surface-container-highest text-primary focus:ring-0"
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)} />
                
                <label className="font-body text-sm leading-snug text-on-surface-variant">
                  I agree to the{" "}
                  <a className="text-on-surface underline" href="#">
                    terms of use
                  </a>{" "}
                  and{" "}
                  <a className="text-on-surface underline" href="#">
                    privacy policy
                  </a>
                  .
                </label>
              </div>
              <button
                className="w-full bg-gradient-to-r from-orange-500/90 via-primary to-primary-container py-5 font-headline text-base font-bold tracking-wide text-on-primary-fixed shadow-[0_0_28px_rgba(251,146,60,0.2)] transition-all active:scale-[0.98] disabled:opacity-60"
                type="submit"
                disabled={isSubmitting}>
                
                {isSubmitting ? "Creating account..." : "Create account"}
              </button>
            </form>
            <div className="mt-12">
              <div className="mb-8 flex items-center gap-4">
                <div className="h-px flex-1 bg-white/10" />
                <span className="font-body text-xs text-on-surface-variant">Or sign up with</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  className="flex items-center justify-center gap-3 bg-white/5 py-4 transition-colors hover:bg-white/10">
                  
                  <FontAwesomeIcon icon={faGoogle} className="h-5 w-5 text-on-surface-variant" />
                  <span className="font-body text-sm font-medium text-on-surface-variant">Google</span>
                </button>
                <button
                  type="button"
                  className="flex items-center justify-center gap-3 bg-white/5 py-4 transition-colors hover:bg-white/10">
                  
                  <FontAwesomeIcon icon={faApple} className="h-5 w-5 text-on-surface-variant" />
                  <span className="font-body text-sm font-medium text-on-surface-variant">Apple</span>
                </button>
              </div>
            </div>
            <div className="mt-12 text-center">
              <p className="font-body text-sm text-on-surface-variant">
                Already have an account?{" "}
                <Link className="font-semibold text-primary hover:underline" href="/auth/login">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>);

}
