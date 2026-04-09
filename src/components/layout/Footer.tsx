import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram, faXTwitter } from "@fortawesome/free-brands-svg-icons";
import { faShareNodes, faStar, faFutbol } from "@fortawesome/free-solid-svg-icons";

import Image from "next/image";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full flex flex-col items-center py-12 px-6 md:px-12 gap-6 bg-surface border-t border-white/5 mt-auto">
      <div className="w-full max-w-[1440px] flex flex-col md:flex-row justify-between items-center gap-8 mx-auto">
        <Link href="/" className="flex items-center gap-3 group">
          <Image
            src="/logo.png"
            alt="TitanOS Logo"
            width={40}
            height={40}
            className="object-contain group-hover:scale-105 transition-transform duration-300" />
          
          <span className="text-2xl font-black text-on-surface uppercase font-headline tracking-tighter italic group-hover:text-primary transition-colors">
            TitanOS
          </span>
        </Link>

        <div className="flex gap-8 md:hidden">
          <FontAwesomeIcon icon={faShareNodes} className="text-xl text-on-surface-variant hover:text-primary transition-colors cursor-pointer" />
          <FontAwesomeIcon icon={faStar} className="text-xl text-on-surface-variant hover:text-primary transition-colors cursor-pointer" />
          <FontAwesomeIcon icon={faFutbol} className="text-xl text-on-surface-variant hover:text-primary transition-colors cursor-pointer" />
        </div>

        <div className="flex flex-wrap justify-center gap-6 md:gap-10">
          {[
            { label: "Privacy Policy", href: "#" },
            { label: "Terms of Service", href: "#" },
            { label: "Member Portal", href: "/auth/login" },
          ].map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-xs uppercase tracking-widest text-on-surface-variant font-bold hover:text-primary transition-colors duration-300"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex gap-4">
          <Link href="#" className="w-10 h-10 flex items-center justify-center bg-surface-container rounded-full text-on-surface hover:bg-primary hover:shadow-[0_0_15px_rgba(229,62,62,0.4)] transition-all duration-300">
            <FontAwesomeIcon icon={faXTwitter} className="text-lg text-inherit" />
          </Link>
          <Link href="#" className="w-10 h-10 flex items-center justify-center bg-surface-container rounded-full text-on-surface hover:bg-primary hover:shadow-[0_0_15px_rgba(229,62,62,0.4)] transition-all duration-300">
            <FontAwesomeIcon icon={faInstagram} className="text-lg text-inherit" />
          </Link>
        </div>
      </div>

      <div className="text-center mt-6 pt-6 border-t border-white/5 w-full max-w-[1440px]">
        <p className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">
          © {currentYear} TitanOS. THE ELITE FUTURIST.
        </p>
      </div>
    </footer>
  );
}