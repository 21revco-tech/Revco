import React from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StudioPreviewClient } from "@/components/StudioPreviewClient";

export const metadata: Metadata = {
  title: "3D Studio Inspector",
  description:
    "Interactive Three.js PBR studio viewer for inspecting the Suzuki Hayabusa GSX1300R GLB 3D model.",
};

export default function StudioPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white">
      <Navbar darkHero />
      <main className="pt-20">
        <StudioPreviewClient />
      </main>
      <Footer />
    </div>
  );
}
