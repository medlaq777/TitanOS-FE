import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faNewspaper, faFutbol } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";

export default function ClubStoryPage() {
  return (
    <main className="pt-0">
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface px-6 md:px-12">
        <div className="absolute inset-0 z-0">
          <Image
            fill
            className="object-cover opacity-30"
            src="/images/stadium-mobile.jpg"
            alt=""
            sizes="(max-width: 768px) 100vw, 100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        </div>
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 border-l-4 border-primary bg-primary/10 px-4 py-1">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Club story</span>
          </div>
          <h1 className="headline mb-6 text-6xl font-black leading-none tracking-tighter md:text-8xl">
            YOUR{" "}
            <span className="bg-gradient-to-b from-primary to-primary-container bg-clip-text text-transparent">CLUB</span>
          </h1>
          <p className="mx-auto max-w-2xl font-body text-lg uppercase leading-relaxed tracking-wide text-on-surface-variant md:text-2xl">
            Editorial club story — live news, fixtures, and shop data are loaded from your TitanOS API on the rest of the site.
          </p>
        </div>
      </section>

      <section className="bg-surface py-24">
        <div className="mx-auto max-w-4xl px-6 md:px-12">
          <div className="mb-16 text-center">
            <span className="mb-4 block text-xs font-bold uppercase tracking-[0.4em] text-primary">Content</span>
            <h2 className="headline text-4xl font-black uppercase tracking-tighter">Replace with your narrative</h2>
          </div>

          <div className="space-y-12">
            <div className="bg-surface-container-low p-8 md:p-12">
              <h3 className="headline mb-6 text-3xl font-bold uppercase">About this template</h3>
              <p className="mb-6 font-body text-lg leading-relaxed text-on-surface-variant">
                There is no club-history endpoint in the bundled TitanOS API. Edit this page or add a CMS if you need
                long-form copy here.
              </p>
              <p className="font-body text-lg leading-relaxed text-on-surface-variant">
                Published articles and public match lists are loaded from the backend on the{" "}
                <Link href="/articles" className="text-primary underline-offset-4 hover:underline">
                  articles
                </Link>{" "}
                and{" "}
                <Link href="/matches" className="text-primary underline-offset-4 hover:underline">
                  matches
                </Link>{" "}
                pages.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-surface-container-low py-24">
        <div className="mx-auto max-w-3xl px-6 text-center md:px-12">
          <h2 className="headline mb-10 text-3xl font-black uppercase tracking-tighter">API-backed areas</h2>
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/articles"
              className="inline-flex items-center justify-center gap-2 border border-outline-variant/40 bg-surface px-8 py-4 font-headline text-xs font-bold uppercase tracking-widest transition-colors hover:border-primary/50"
            >
              <FontAwesomeIcon icon={faNewspaper} className="text-primary" />
              Latest news
              <FontAwesomeIcon icon={faArrowRight} className="text-neutral-500" />
            </Link>
            <Link
              href="/matches"
              className="inline-flex items-center justify-center gap-2 border border-outline-variant/40 bg-surface px-8 py-4 font-headline text-xs font-bold uppercase tracking-widest transition-colors hover:border-primary/50"
            >
              <FontAwesomeIcon icon={faFutbol} className="text-primary" />
              Fixtures
              <FontAwesomeIcon icon={faArrowRight} className="text-neutral-500" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
