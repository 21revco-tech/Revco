import React from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SellThankYouClient } from "@/components/SellThankYouClient";

export const metadata: Metadata = {
  title: "Enquiry Submitted — Thank You",
  description:
    "Thank you for choosing REVCO. Your motorcycle submission has been received for private review.",
};

export default async function SellThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; submitted?: string }>;
}) {
  const params = await searchParams;
  const referenceCode = params.ref || undefined;
  const showInitialPopup = params.submitted === "1";

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar darkHero />
      <main className="pt-20">
        <SellThankYouClient
          referenceCode={referenceCode}
          showInitialPopup={showInitialPopup}
        />
      </main>
      <Footer />
    </div>
  );
}
