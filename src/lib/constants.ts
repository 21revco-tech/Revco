export const REVCO_BRAND = {
  name: "REVCO",
  tagline: "THE ART OF PERFORMANCE.",
  subline: "Exceptional machines. Extraordinary journeys.",
  statement:
    "Connecting performance motorcycles buyers and sellers through our platform, featuring professionally inspected machines backed by reliability, transparency and confidence.",
  website: "www.revco.in",
  websiteUrl: "https://www.revco.in",
  instagramHandle: "@RevCo.In",
  instagramUrl: "https://www.instagram.com/RevCo.In/",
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
    deepBlack: "#111111",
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
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildBikeWhatsAppLink(brand: string, model: string, year: number, askingPrice?: number): string {
  const pricePart = askingPrice ? ` (${formatINR(askingPrice)})` : "";
  const msg = `Hello REVCO team, I am interested in the ${year} ${brand} ${model}${pricePart} listed on www.revco.in. Could you please share availability and private viewing details?`;
  return buildWhatsAppLink(msg);
}

export function slugifyBike(year: number, brand: string, model: string, suffix?: string): string {
  const base = `${year}-${brand}-${model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return suffix ? `${base}-${suffix}` : base;
}
