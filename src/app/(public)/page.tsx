import { Hero } from "@/components/home/Hero";
import { HomeMatchTeaser } from "@/components/home/HomeMatchTeaser";
import { NewsSection } from "@/components/home/NewsSection";
import { RecentProductsSection } from "@/components/home/RecentProductsSection";
import { StatsSection } from "@/components/home/StatsSection";

export default function HomePage() {
  return (
    <main className="pt-0">
      <Hero />
      <NewsSection />
      <RecentProductsSection />
      <StatsSection />

      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] left-4 right-4 z-40 sm:left-auto sm:right-6 sm:bottom-6">
        <HomeMatchTeaser />
      </div>
    </main>
  );
}
