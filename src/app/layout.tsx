import type { Metadata } from "next";
import "./globals.css";
import { REVCO_BRAND } from "@/lib/constants";
import { SmoothScroll } from "@/components/SmoothScroll";

export const metadata: Metadata = {
  metadataBase: new URL(REVCO_BRAND.websiteUrl),
  title: {
    default: "REVCO — The Art of Performance | Luxury Superbike Marketplace",
    template: "%s | REVCO",
  },
  description: REVCO_BRAND.statement,
  keywords: [
    "REVCO",
    "luxury superbikes India",
    "pre-owned superbikes",
    "Suzuki Hayabusa",
    "Ducati Panigale V4",
    "BMW S 1000 RR",
    "inspected performance motorcycles",
  ],
  openGraph: {
    title: "REVCO — The Art of Performance",
    description: REVCO_BRAND.statement,
    url: REVCO_BRAND.websiteUrl,
    siteName: "REVCO",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#18181A] text-white antialiased selection:bg-[#D7192D] selection:text-white">
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
