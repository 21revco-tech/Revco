import type { AvailabilityStatus } from "@/types/revco";

export interface SeedMotorcycle {
  slug: string;
  brand: string;
  model: string;
  year: number;
  engine_cc: number;
  kilometres: number;
  owners: number;
  registration_number: string;
  registration_state: string;
  colour: string;
  condition: string;
  asking_price: number;
  description: string;
  inspection_status: string;
  inspection_notes: string;
  availability_status: AvailabilityStatus;
  is_published: boolean;
  is_featured: boolean;
  images: Array<{ url: string; alt_text: string; is_primary?: boolean }>;
}

/**
 * Curated initial showcase catalog for local bootstrap.
 * Note: Inspection notes explicitly indicate admin-editable records
 * rather than fabricated third-party certifications.
 */
export const INITIAL_SEED_MOTORCYCLES: SeedMotorcycle[] = [
  {
    slug: "2024-suzuki-hayabusa-gsx1300r",
    brand: "Suzuki",
    model: "Hayabusa GSX1300R",
    year: 2024,
    engine_cc: 1340,
    kilometres: 2850,
    owners: 1,
    registration_number: "TS 09 (Masked — Full Reg. on Request)",
    registration_state: "Telangana",
    colour: "Metallic Matte Black / Brushed Silver",
    condition: "Mint — Showroom Condition",
    asking_price: 1685000,
    description:
      "Third-generation Suzuki Hayabusa GSX1300R presented in gloss jet black and brushed metallic silver with crimson micro-accents. Single-owner machine featuring Suzuki Intelligent Ride System (S.I.R.S.), bi-directional quick shifter, Brembo Stylema calipers, and complete factory keys and service booklet. Garage-kept and carefully maintained.",
    inspection_status: "Pending Admin Record",
    inspection_notes:
      "Detailed multi-point mechanical & documentation dossier is maintained by the REVCO inspection team and can be updated directly inside the Admin Portal prior to client handover.",
    availability_status: "available",
    is_published: true,
    is_featured: true,
    images: [
      {
        url: "/images/bike-hayabusa-1.jpg",
        alt_text: "2024 Suzuki Hayabusa GSX1300R front three-quarter studio view",
        is_primary: true,
      },
      {
        url: "/images/hayabusa-intro.jpg",
        alt_text: "2024 Suzuki Hayabusa GSX1300R dramatic profile view",
      },
      {
        url: "/images/editorial-inspection.jpg",
        alt_text: "Precision braking and hardware finish detail",
      },
    ],
  },
  {
    slug: "2024-ducati-panigale-v4-s",
    brand: "Ducati",
    model: "Panigale V4 S",
    year: 2024,
    engine_cc: 1103,
    kilometres: 1920,
    owners: 1,
    registration_number: "MH 01 (Masked — Full Reg. on Request)",
    registration_state: "Maharashtra",
    colour: "Ducati Racing Red / Exposed Carbon",
    condition: "Concours / Collector Grade",
    asking_price: 3150000,
    description:
      "Flagship Ducati Panigale V4 S powered by the Desmosedici Stradale 1,103 cc V4 engine. Equipped with Ohlins Smart EC 2.0 electronic suspension, forged aluminum Marchesini wheels, Ducati carbon aero winglets, and lithium-ion battery. Immaculate bodywork with full authorized service documentation.",
    inspection_status: "Pending Admin Record",
    inspection_notes:
      "Inspection notes and diagnostic telemetry entries are editable by authorized REVCO administrators in the Admin Portal.",
    availability_status: "available",
    is_published: true,
    is_featured: true,
    images: [
      {
        url: "/images/bike-panigale-1.jpg",
        alt_text: "2024 Ducati Panigale V4 S front three-quarter studio portrait",
        is_primary: true,
      },
      {
        url: "/images/hero-showroom.jpg",
        alt_text: "2024 Ducati Panigale V4 S gallery composition",
      },
      {
        url: "/images/editorial-inspection.jpg",
        alt_text: "Ducati precision caliper and engineering detail",
      },
    ],
  },
  {
    slug: "2023-bmw-motorrad-s-1000-rr",
    brand: "BMW Motorrad",
    model: "S 1000 RR",
    year: 2023,
    engine_cc: 999,
    kilometres: 4100,
    owners: 1,
    registration_number: "KA 01 (Masked — Full Reg. on Request)",
    registration_state: "Karnataka",
    colour: "Alpine White / Obsidian Carbon / Crimson Accent",
    condition: "Mint — Showroom Condition",
    asking_price: 2290000,
    description:
      "BMW S 1000 RR featuring BMW ShiftCam inline-four engineering, Dynamic Damping Control (DDC), M Chassis kit geometry, Pro riding modes, and aerodynamic front winglets. Presented in Alpine White with carbon trim and crimson highlights, accompanied by spare keys and dealership records.",
    inspection_status: "Pending Admin Record",
    inspection_notes:
      "Admin-managed inspection log ready to be populated after physical workshop check.",
    availability_status: "available",
    is_published: true,
    is_featured: true,
    images: [
      {
        url: "/images/bike-s1000rr-1.jpg",
        alt_text: "2023 BMW S 1000 RR studio portrait",
        is_primary: true,
      },
      {
        url: "/images/editorial-inspection.jpg",
        alt_text: "Superbike hardware close-up",
      },
    ],
  },
  {
    slug: "2024-kawasaki-ninja-zx-10r-stealth",
    brand: "Kawasaki",
    model: "Ninja ZX-10R",
    year: 2024,
    engine_cc: 998,
    kilometres: 3400,
    owners: 1,
    registration_number: "DL 03 (Masked — Full Reg. on Request)",
    registration_state: "Delhi NCR",
    colour: "Metallic Spark Black / Graphite Carbon",
    condition: "Excellent — Well Maintained",
    asking_price: 1640000,
    description:
      "Finished in stealth Metallic Spark Black with integrated aerodynamic winglets, Showa Balance Free Front Fork, Ohlins electronic steering damper, Brembo M50 monobloc calipers, and TFT instrumentation with smartphone connectivity. Clean single-owner track-bred liter-class superbike.",
    inspection_status: "Pending Admin Record",
    inspection_notes:
      "Awaiting final administrator verification entry via REVCO Admin Portal.",
    availability_status: "available",
    is_published: true,
    is_featured: false,
    images: [
      {
        url: "/images/bike-zx10r-1.jpg",
        alt_text: "2024 Kawasaki Ninja ZX-10R Metallic Black studio view",
        is_primary: true,
      },
      {
        url: "/images/editorial-inspection.jpg",
        alt_text: "Precision Brembo and chassis detail",
      },
    ],
  },
  {
    slug: "2023-aprilia-rsv4-factory-1100",
    brand: "Aprilia",
    model: "RSV4 Factory 1100",
    year: 2023,
    engine_cc: 1099,
    kilometres: 2600,
    owners: 1,
    registration_number: "TS 08 (Masked — Full Reg. on Request)",
    registration_state: "Telangana",
    colour: "Stealth Matte Black / Racing Red",
    condition: "Concours / Collector Grade",
    asking_price: 2875000,
    description:
      "Italian 65-degree V4 superbike with Ohlins Smart EC 2.0 semi-active suspension, forged aluminum wheels, APRC six-axis electronics suite, and MotoGP-derived double-wall fairing aerodynamics. Presented in stealth matte black and crimson red livery.",
    inspection_status: "Pending Admin Record",
    inspection_notes:
      "Inspection details will be updated directly by REVCO technical specialists.",
    availability_status: "reserved",
    is_published: true,
    is_featured: false,
    images: [
      {
        url: "/images/bike-rsv4-1.jpg",
        alt_text: "2023 Aprilia RSV4 Factory 1100 dark studio portrait",
        is_primary: true,
      },
      {
        url: "/images/editorial-inspection.jpg",
        alt_text: "Engineering detail photograph",
      },
    ],
  },
  {
    slug: "2023-mv-agusta-f3-rr",
    brand: "MV Agusta",
    model: "F3 RR",
    year: 2023,
    engine_cc: 798,
    kilometres: 1450,
    owners: 1,
    registration_number: "MH 02 (Masked — Full Reg. on Request)",
    registration_state: "Maharashtra",
    colour: "Metallic Silver / Pure White / Racing Red",
    condition: "Concours / Collector Grade",
    asking_price: 2150000,
    description:
      "Collector-grade Italian supersport masterpiece featuring a counter-rotating crankshaft inline-triple engine, sculpted triple organ-pipe exhaust, carbon aero package, and bespoke metallic silver and racing red finish. Exceptionally low kilometres.",
    inspection_status: "Pending Admin Record",
    inspection_notes:
      "Inspection record managed exclusively via the REVCO Admin Portal.",
    availability_status: "available",
    is_published: true,
    is_featured: true,
    images: [
      {
        url: "/images/bike-mvagusta-1.jpg",
        alt_text: "2023 MV Agusta F3 RR studio photograph",
        is_primary: true,
      },
      {
        url: "/images/editorial-inspection.jpg",
        alt_text: "Italian engineering finish detail",
      },
    ],
  },
];
