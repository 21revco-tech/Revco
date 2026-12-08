import { z } from "zod";

export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, "").trim();
}

export function isValidPhoneNumber(value: string): boolean {
  const digits = value.replace(/[^0-9]/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

const requiredPhoneSchema = z
  .string()
  .min(10, "Enter a valid mobile number (at least 10 digits)")
  .max(24, "Phone number is too long")
  .transform(sanitizeText)
  .refine(isValidPhoneNumber, "Enter a valid 10–15 digit mobile number");

const optionalPhoneSchema = z
  .string()
  .max(24, "Alternate phone number is too long")
  .optional()
  .default("")
  .transform(sanitizeText)
  .refine((v) => v === "" || isValidPhoneNumber(v), "Alternate number must be 10–15 digits");

export const motorcycleInputSchema = z.object({
  brand: z.string().min(2, "Brand is required").max(80).transform(sanitizeText),
  model: z.string().min(1, "Model is required").max(120).transform(sanitizeText),
  year: z.coerce.number().int().min(1990, "Year must be 1990 or later").max(2030),
  registration_year: z
    .union([z.coerce.number().int().min(1990).max(2030), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  engine_cc: z.coerce.number().int().min(100, "Engine capacity must be at least 100 CC").max(3000),
  kilometres: z.coerce.number().int().min(0, "Kilometres cannot be negative").max(500000),
  fuel_type: z.string().min(2, "Fuel type is required").max(40).optional().default("Petrol").transform(sanitizeText),
  transmission: z
    .string()
    .min(2, "Transmission is required")
    .max(80)
    .optional()
    .default("6-Speed Manual")
    .transform(sanitizeText),
  owners: z.coerce.number().int().min(1, "At least 1 owner is required").max(15),
  registration_number: z.string().max(40).optional().default("").transform(sanitizeText),
  registration_state: z.string().max(80).optional().default("").transform(sanitizeText),
  registration_location: z.string().max(120).optional().default("").transform(sanitizeText),
  colour: z.string().max(80).optional().default("").transform(sanitizeText),
  condition: z.string().min(2, "Condition is required").max(100).transform(sanitizeText),
  asking_price: z.coerce.number().int().min(10000, "Asking price must be at least ₹10,000").max(500000000),
  insurance_validity: z.string().max(120).optional().default("").transform(sanitizeText),
  service_history: z.string().max(2000).optional().default("").transform(sanitizeText),
  additional_specifications: z.string().max(2000).optional().default("").transform(sanitizeText),
  description: z.string().min(10, "Please provide a detailed description (min 10 characters)").max(5000).transform(sanitizeText),
  primary_image: z.string().max(1000).optional().default("").transform(sanitizeText),
  inspection_status: z.string().min(2).max(120).optional().default("Pending Admin Record").transform(sanitizeText),
  inspection_notes: z.string().max(2000).optional().default("").transform(sanitizeText),
  availability_status: z.enum(["available", "reserved", "sold"]).default("available"),
  status: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED"]).optional(),
  is_published: z.boolean().optional(),
  is_featured: z.boolean().optional().default(false),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        alt_text: z.string().max(200).optional().default(""),
        sort_order: z.number().int().min(0).optional().default(0),
        is_primary: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
});

export const sellerSubmissionSchema = z.object({
  seller_name: z.string().min(2, "Seller full name is required").max(100).transform(sanitizeText),
  email: z.string().trim().email("Enter a valid email address").max(120),
  phone: requiredPhoneSchema,
  alternate_number: optionalPhoneSchema,
  city: z.string().min(2, "City is required").max(80).transform(sanitizeText),
  state: z.string().max(80).optional().default("").transform(sanitizeText),
  address: z.string().max(400).optional().default("").transform(sanitizeText),
  preferred_contact_method: z.enum(["Phone Call", "WhatsApp", "Email"]).default("Phone Call"),
  best_time_to_contact: z.string().max(100).optional().default("").transform(sanitizeText),
  brand: z.string().min(2, "Motorcycle brand is required").max(80).transform(sanitizeText),
  model: z.string().min(1, "Bike model is required").max(120).transform(sanitizeText),
  year: z.coerce.number().int().min(1990, "Manufacturing year must be 1990 or later").max(2030),
  registration_year: z
    .union([z.coerce.number().int().min(1990).max(2030), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  engine_cc: z.coerce.number().int().min(100, "Engine capacity must be at least 100 CC").max(3000),
  kilometres: z.coerce.number().int().min(0, "Kilometres driven cannot be negative").max(500000),
  fuel_type: z.string().min(2, "Fuel type is required").max(40).default("Petrol").transform(sanitizeText),
  transmission: z.string().min(2, "Transmission type is required").max(80).default("6-Speed Manual").transform(sanitizeText),
  owners: z.coerce.number().int().min(1, "Previous owners must be at least 1").max(15),
  registration_number: z.string().min(2, "Registration number is required").max(40).transform(sanitizeText),
  registration_details: z.string().max(140).optional().default("").transform(sanitizeText),
  expected_price: z.coerce.number().int().min(10000, "Expected selling price must be at least ₹10,000").max(500000000),
  insurance_validity: z.string().max(120).optional().default("").transform(sanitizeText),
  condition: z.string().min(2, "Bike condition is required").max(100).transform(sanitizeText),
  description: z.string().max(4000).optional().default("").transform(sanitizeText),
  image_urls: z.array(z.string().min(1)).max(12).optional().default([]),
});

export const customerEnquirySchema = z.object({
  motorcycle_id: z.string().nullable().optional().default(null),
  motorcycle_label: z.string().max(180).optional().default("General Showroom Enquiry").transform(sanitizeText),
  customer_name: z.string().min(2, "Your name is required").max(100).transform(sanitizeText),
  phone: requiredPhoneSchema,
  email: z.string().trim().email("Valid email address is required").max(120),
  message: z.string().min(5, "Please enter a brief message").max(3000).transform(sanitizeText),
  source: z.enum(["bike_detail", "contact_page"]).optional().default("bike_detail"),
});

export const testRideSchema = z.object({
  motorcycle_id: z.string().nullable().optional().default(null),
  motorcycle_label: z.string().min(2).max(180).transform(sanitizeText),
  customer_name: z.string().min(2, "Your name is required").max(100).transform(sanitizeText),
  phone: requiredPhoneSchema,
  email: z.string().trim().email("Valid email address is required").max(120),
  preferred_date: z.string().min(4, "Preferred date is required").max(40).transform(sanitizeText),
  preferred_time: z.string().max(40).optional().default("").transform(sanitizeText),
  riding_experience: z.string().max(200).optional().default("").transform(sanitizeText),
  notes: z.string().max(1500).optional().default("").transform(sanitizeText),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email"),
  password: z.string().min(6, "Enter your password"),
});
