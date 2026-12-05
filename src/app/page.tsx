import React from "react";
import { Navbar } from "@/components/Navbar";
import { HayabusaScrollExperience } from "@/components/HayabusaScrollExperience";
import { HomeStorySections } from "@/components/HomeStorySections";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#18181A] text-white">
      <Navbar darkHero />
      <main>
        <HayabusaScrollExperience />
        <HomeStorySections />
      </main>
      <Footer />
    </div>
  );
}
