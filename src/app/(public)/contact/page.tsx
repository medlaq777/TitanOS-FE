import type { ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEnvelope, faPhone, faMapMarkerAlt, faClock } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";

function Line({ children }: { children: ReactNode }) {
  return <p className="font-body text-on-surface-variant">{children}</p>;
}

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CLUB_CONTACT_EMAIL?.trim();
  const phone = process.env.NEXT_PUBLIC_CLUB_CONTACT_PHONE?.trim();
  const address = process.env.NEXT_PUBLIC_CLUB_CONTACT_ADDRESS?.trim();
  const hours = process.env.NEXT_PUBLIC_CLUB_CONTACT_HOURS?.trim();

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
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Contact</span>
          </div>
          <h1 className="headline mb-6 text-6xl font-black leading-none tracking-tighter md:text-8xl">
            GET IN{" "}
            <span className="bg-gradient-to-b from-primary to-primary-container bg-clip-text text-transparent">TOUCH</span>
          </h1>
          <p className="mx-auto max-w-2xl font-body text-lg uppercase leading-relaxed tracking-wide text-on-surface-variant md:text-2xl">
            Details below are optional env-based values. TitanOS API does not include a contact endpoint.
          </p>
        </div>
      </section>

      <section className="bg-surface py-24">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="mb-16 text-center">
            <span className="mb-4 block text-xs font-bold uppercase tracking-[0.4em] text-primary">Reach out</span>
            <h2 className="headline text-4xl font-black uppercase tracking-tighter">Contact information</h2>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div className="bg-surface-container-low p-8 text-center transition-colors group-hover:bg-surface-container-high">
              <FontAwesomeIcon icon={faEnvelope} className="mb-4 text-3xl text-primary" />
              <h3 className="headline mb-2 text-xl font-bold uppercase">Email</h3>
              {email ? (
                <Line>
                  <a href={`mailto:${email}`} className="text-primary underline-offset-4 hover:underline">
                    {email}
                  </a>
                </Line>
              ) : (
                <Line>Set NEXT_PUBLIC_CLUB_CONTACT_EMAIL</Line>
              )}
            </div>

            <div className="bg-surface-container-low p-8 text-center">
              <FontAwesomeIcon icon={faPhone} className="mb-4 text-3xl text-primary" />
              <h3 className="headline mb-2 text-xl font-bold uppercase">Phone</h3>
              {phone ? <Line>{phone}</Line> : <Line>Set NEXT_PUBLIC_CLUB_CONTACT_PHONE</Line>}
            </div>

            <div className="bg-surface-container-low p-8 text-center">
              <FontAwesomeIcon icon={faMapMarkerAlt} className="mb-4 text-3xl text-primary" />
              <h3 className="headline mb-2 text-xl font-bold uppercase">Address</h3>
              {address ? (
                <Line>{address.split("\n").map((line) => <span key={line} className="block">{line}</span>)}</Line>
              ) : (
                <Line>Set NEXT_PUBLIC_CLUB_CONTACT_ADDRESS</Line>
              )}
            </div>

            <div className="bg-surface-container-low p-8 text-center">
              <FontAwesomeIcon icon={faClock} className="mb-4 text-3xl text-primary" />
              <h3 className="headline mb-2 text-xl font-bold uppercase">Hours</h3>
              {hours ? (
                <Line>{hours.split("\n").map((line) => <span key={line} className="block">{line}</span>)}</Line>
              ) : (
                <Line>Set NEXT_PUBLIC_CLUB_CONTACT_HOURS</Line>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-surface-container-low py-24">
        <div className="mx-auto max-w-4xl px-6 md:px-12">
          <div className="mb-16 text-center">
            <h2 className="headline mb-4 text-4xl font-black uppercase tracking-tighter">Message form</h2>
            <p className="font-body text-lg text-on-surface-variant">
              Static UI only — connect this form to your mail provider or backend. TitanOS API has no contact route.
            </p>
          </div>

          <form className="bg-surface p-8 md:p-12">
            <div className="mb-8 grid grid-cols-1 gap-8 md:grid-cols-2">
              <div>
                <label className="mb-2 block font-body font-bold uppercase tracking-wide text-on-surface">Name</label>
                <input
                  type="text"
                  className="w-full border border-outline-variant bg-surface-container-low px-4 py-3 font-body text-on-surface transition-colors focus:border-primary focus:outline-none"
                  placeholder="Your name"
                  disabled
                />
              </div>
              <div>
                <label className="mb-2 block font-body font-bold uppercase tracking-wide text-on-surface">Email</label>
                <input
                  type="email"
                  className="w-full border border-outline-variant bg-surface-container-low px-4 py-3 font-body text-on-surface transition-colors focus:border-primary focus:outline-none"
                  placeholder="you@example.com"
                  disabled
                />
              </div>
            </div>

            <div className="mb-8">
              <label className="mb-2 block font-body font-bold uppercase tracking-wide text-on-surface">Subject</label>
              <input
                type="text"
                className="w-full border border-outline-variant bg-surface-container-low px-4 py-3 font-body text-on-surface transition-colors focus:border-primary focus:outline-none"
                placeholder="Subject"
                disabled
              />
            </div>

            <div className="mb-8">
              <label className="mb-2 block font-body font-bold uppercase tracking-wide text-on-surface">Message</label>
              <textarea
                rows={6}
                className="w-full resize-none border border-outline-variant bg-surface-container-low px-4 py-3 font-body text-on-surface transition-colors focus:border-primary focus:outline-none"
                placeholder="Your message"
                disabled
              />
            </div>

            <button
              type="submit"
              disabled
              className="w-full cursor-not-allowed bg-gradient-to-r from-primary/50 to-primary-container/50 py-4 px-8 font-headline text-sm font-black uppercase tracking-widest text-on-primary-fixed/80"
            >
              Connect this form to submit
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
