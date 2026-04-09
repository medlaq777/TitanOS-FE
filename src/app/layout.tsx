import { Providers } from "@/providers";
import type { Metadata } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["300", "400", "500", "600", "700"]
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600", "700"]
});

export const metadata: Metadata = {
  title: "TitanOS",
  description: "The elite futurist football club"
};

export default function RootLayout({
  children


}: {children: React.ReactNode;}) {
  return (
    <html lang="fr" className={`${spaceGrotesk.variable} ${inter.variable} dark`}>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet" />
        
      </head>
      <body className="bg-background text-on-surface font-body selection:bg-primary-container selection:text-on-primary-container min-h-[max(884px,100dvh)]">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>);

}