import React from "react";
import type { Metadata } from "next";
import { Globe, Instagram, MapPin, MessageCircle, Phone } from "lucide-react";
import { buildWhatsAppLink, REVCO_BRAND } from "@/lib/constants";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact REVCO",
  description:
    "Connect with the REVCO superbike concierge via phone, WhatsApp, Instagram @RevCo.In, or our private enquiry form.",
};

export default function ContactPage() {
  const showroomAddress = process.env.NEXT_PUBLIC_SHOWROOM_ADDRESS || "";
  const googleMapsEmbed = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL || "";
  const googleMapsLink = process.env.NEXT_PUBLIC_GOOGLE_MAPS_LINK || "";

  return (
    <div className="min-h-screen bg-[#18181A] text-white">
      <Navbar darkHero />

      <main className="pt-20">
        <section className="revco-card-metal relative border-b border-[#A5A5A5]/50 py-20 text-[#0A0A0A] lg:py-28">
          <div className="pointer-events-none absolute right-8 top-10 h-[3px] w-28 bg-[#D7192D] lg:right-14" />
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-8 bg-[#D7192D]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#242424]">
                REVCO Concierge
              </span>
            </div>
            <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-[#0A0A0A] sm:text-6xl">
              CONTACT REVCO.
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-[#242424] sm:text-base">
              Reach our performance motorcycle specialists directly for upcoming collection launch
              updates, bespoke sourcing, or confidential seller representation.
            </p>
          </div>
        </section>

        <section className="revco-graphite-surface py-14 lg:py-20">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-5">
                <div className="border border-[#A5A5A5]/25 bg-[#1B1B1E] p-8 text-white">
                  <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#D7192D]">
                    Official Channels
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-semibold">Direct Access</h2>

                  <div className="mt-8 space-y-4">
                    {REVCO_BRAND.phones.map((p, idx) => (
                      <a
                        key={p.tel}
                        href={`tel:${p.tel}`}
                        className="flex items-center justify-between border border-[#A5A5A5]/25 bg-[#242424] px-5 py-4 transition-colors hover:border-white"
                      >
                        <span className="flex items-center gap-3">
                          <Phone className="h-4 w-4 text-[#D7192D]" />
                          <span className="font-mono text-sm">{p.display}</span>
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                          Line 0{idx + 1}
                        </span>
                      </a>
                    ))}

                    <a
                      href={buildWhatsAppLink(
                        "Hello REVCO team, I am contacting you via www.revco.in."
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between bg-white px-5 py-4 text-[#0A0A0A] transition-colors hover:bg-[#D7192D] hover:text-white"
                    >
                      <span className="flex items-center gap-3 font-mono text-xs font-semibold uppercase tracking-[0.2em]">
                        <MessageCircle className="h-4 w-4 text-[#D7192D]" />
                        <span>Chat on WhatsApp</span>
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em]">
                        Instant
                      </span>
                    </a>

                    <a
                      href={REVCO_BRAND.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between border border-[#A5A5A5]/25 px-5 py-4 transition-colors hover:border-white"
                    >
                      <span className="flex items-center gap-3 text-sm">
                        <Instagram className="h-4 w-4 text-[#A5A5A5]" />
                        <span>{REVCO_BRAND.instagramHandle}</span>
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                        Instagram
                      </span>
                    </a>

                    <a
                      href={REVCO_BRAND.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between border border-[#A5A5A5]/25 px-5 py-4 transition-colors hover:border-white"
                    >
                      <span className="flex items-center gap-3 text-sm">
                        <Globe className="h-4 w-4 text-[#A5A5A5]" />
                        <span>{REVCO_BRAND.website}</span>
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                        Web
                      </span>
                    </a>
                  </div>
                </div>

                {/* Business Location & Google Maps */}
                <div className="border border-[#A5A5A5]/25 bg-[#1B1B1E] p-8 text-white">
                  <div className="flex items-center gap-2.5">
                    <MapPin className="h-5 w-5 text-[#D7192D]" />
                    <h3 className="font-display text-xl font-semibold">Showroom Location</h3>
                  </div>

                  {showroomAddress ? (
                    <p className="mt-3 text-sm leading-relaxed text-[#D2D2D5]">{showroomAddress}</p>
                  ) : (
                    <p className="mt-3 text-sm leading-relaxed text-[#A5A5A5]">
                      Private viewing details are shared upon appointment confirmation. Configure{" "}
                      <code className="text-white">NEXT_PUBLIC_SHOWROOM_ADDRESS</code> and{" "}
                      <code className="text-white">NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL</code> in{" "}
                      <code className="text-white">.env.local</code> when ready.
                    </p>
                  )}

                  {googleMapsEmbed ? (
                    <div className="mt-5 overflow-hidden border border-[#A5A5A5]/25">
                      <iframe
                        title="REVCO Location Map"
                        src={googleMapsEmbed}
                        className="h-64 w-full grayscale invert"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  ) : (
                    <div className="mt-5 flex h-40 flex-col items-center justify-center border border-dashed border-[#A5A5A5]/30 bg-[#242424]/70 p-6 text-center">
                      <MapPin className="h-5 w-5 text-[#A5A5A5]" />
                      <span className="mt-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[#A5A5A5]">
                        Google Maps Integration Ready
                      </span>
                    </div>
                  )}

                  {googleMapsLink && (
                    <a
                      href={googleMapsLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-block font-mono text-xs uppercase tracking-[0.2em] text-white underline decoration-[#D7192D] underline-offset-4"
                    >
                      Open in Google Maps
                    </a>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7">
                <ContactForm />
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
