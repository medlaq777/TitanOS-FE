import Link from "next/link";
import { Button } from "@/components/ui/button";
import Image from "next/image";

export function Hero() {
  return (
    <section className="relative flex min-h-[82dvh] md:min-h-screen items-end overflow-hidden bg-surface pt-20 pb-12 md:pb-24 px-4 sm:px-6 md:px-12">
      <div className="absolute inset-0 z-0">
        <Image
          className="object-cover object-[center_62%] opacity-[0.58] sm:object-[center_55%] md:object-center md:opacity-[0.62]"
          src="/images/hero-home.png"
          alt="Football stadium at night with the pitch, stands, and city lights beyond"
          fill
          priority
          sizes="100vw" />
        
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/35 to-transparent md:from-background/85 md:via-background/25" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-transparent to-transparent md:from-background/30" />
      </div>

      <div className="relative z-10 w-full max-w-5xl">
        <div className="mb-3 inline-flex items-center gap-2 border-l-4 border-primary bg-primary/10 px-3 py-1 md:mb-4 md:px-4">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary md:text-xs">
            Fixtures & club hub
          </span>
        </div>
        <h1 className="font-headline text-[clamp(2.5rem,10vw,8rem)] font-black uppercase leading-[0.92] tracking-tighter md:leading-none">
          FC{" "}
          <span className="bg-gradient-to-b from-primary to-primary-container bg-clip-text text-transparent">
            TITANOS
          </span>
        </h1>
        <p className="font-body mt-4 max-w-2xl text-sm leading-relaxed text-on-surface-variant sm:text-base md:mt-6 md:text-lg lg:text-xl">
          Your club online: fixtures, events, news, and the shop — all in one place.
        </p>
        <div className="mt-8 flex w-full max-w-xl flex-col gap-3 sm:max-w-none sm:flex-row sm:flex-wrap sm:gap-4 md:mt-10">
          <Button
            asChild
            className="w-full rounded-none bg-gradient-to-br from-primary to-primary-container px-8 py-4 font-headline text-sm font-black uppercase tracking-widest text-on-primary-fixed shadow-[0_0_30px_#E53E3E33] transition-all duration-300 hover:shadow-[0_0_45px_#E53E3E66] sm:w-auto md:px-12 md:py-5 md:text-xl">
            
            <Link href="/auth/register">Sign up free</Link>
          </Button>
          <Button
            asChild
            variant="secondary"
            className="w-full rounded-none bg-surface-container-highest px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest transition-colors hover:bg-surface-bright sm:w-auto md:px-12 md:py-5 md:text-xl">
            
            <Link href="/articles">Latest news</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
