const SITE_URL =
  (process.env.NEXT_PUBLIC_SITE_URL || "https://www.revco.in").trim().replace(/\/+$/, "");

export const REVCO_BRAND = {
  name: "REVCO",
  tagline: "THE ART OF PERFORMANCE.",
  subline: "Exceptional machines. Extraordinary journeys.",
  statement:
    "Connecting performance motorcycle buyers and sellers through our platform, featuring professionally inspected machines backed by reliability, transparency and confidence.",
  philosophyMessage:
    "At REVCO, we believe a superbike is more than just a machine. It represents engineering, passion and performance.\nOur goal is to make buying and selling pre-owned superbikes a transparent, reliable and premium experience.\nEvery bike is carefully reviewed to help our customers make confident decisions.",
  website: SITE_URL.replace(/^https?:\/\//i, ""),
  websiteUrl: SITE_URL,
  showroomAddress: (process.env.NEXT_PUBLIC_SHOWROOM_ADDRESS || "").trim(),
  googleMapsEmbedUrl: (process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL || "").trim(),
  googleMapsLink: (process.env.NEXT_PUBLIC_GOOGLE_MAPS_LINK || "").trim(),
  email: "21rev.co@gmail.com",
  instagramHandle: "@revco26",
  instagramUrl: "https://www.instagram.com/revco26/",
  phones: [
    { display: "+91 97014 59085", tel: "+919701459085", whatsapp: "919701459085" },
    { display: "+91 75696 57901", tel: "+917569657901", whatsapp: "917569657901" },
  ],
  primaryPhone: "+91 97014 59085",
  primaryTel: "+919701459085",
  primaryWhatsapp: "919701459085",
  colors: {
    pureWhite: "#FFFFFF",
    metallicSilver: "#A5A5A5",
    deepBlack: "#0A0A0A",
    charcoalGrey: "#242424",
    racingRed: "#D7192D",
  },
} as const;

export const SUPERBIKE_BRANDS = [
  "Suzuki",
  "Ducati",
  "BMW Motorrad",
  "Kawasaki",
  "Aprilia",
  "MV Agusta",
  "Yamaha",
  "Honda",
  "Triumph",
  "KTM",
  "Harley-Davidson",
  "Indian Motorcycle",
] as const;

export const CONDITION_OPTIONS = [
  "Concours / Collector Grade",
  "Mint — Showroom Condition",
  "Excellent — Well Maintained",
  "Very Good — Minor Wear",
  "Good — Mechanically Sound",
] as const;

export const FUEL_TYPE_OPTIONS = ["Petrol", "Electric", "Hybrid"] as const;

export const TRANSMISSION_OPTIONS = [
  "6-Speed Manual",
  "6-Speed Manual with Quickshifter",
  "6-Speed Seamless / DCT",
  "5-Speed Manual",
  "Automatic / Direct Drive",
] as const;

export const PREFERRED_CONTACT_METHODS = [
  "Phone Call",
  "WhatsApp",
  "Email",
] as const;

export const INSPECTION_STATUS_OPTIONS = [
  "Pending Admin Record",
  "Inspection Scheduled",
  "Multi-Point Inspection Recorded",
  "Dealer Service History Verified",
] as const;

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-IN").format(num);
}

export function buildWhatsAppLink(message: string, phone: string = REVCO_BRAND.primaryWhatsapp): string {
  const digits = phone.replace(/[^0-9]/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildBikeWhatsAppLink(
  brand: string,
  model: string,
  year: number,
  listingRef?: string | number
): string {
  const refLine =
    typeof listingRef === "string" && listingRef.trim()
      ? `\nListing Reference: ${listingRef.trim().toUpperCase()}`
      : "";
  const msg = `Hello REVCO,\n\nI am interested in purchasing the ${brand} ${model} (${year}).${refLine}\n\nI would like to know more about its availability, condition and purchase details.\n\nPlease get in touch with me.\n\nThank you.`;
  return buildWhatsAppLink(msg);
}

export function slugifyBike(year: number, brand: string, model: string, suffix?: string): string {
  const base = `${year}-${brand}-${model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return suffix ? `${base}-${suffix}` : base;
}
