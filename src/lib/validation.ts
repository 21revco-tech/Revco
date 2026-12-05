import { z } from "zod";

export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, "").trim();
}

export const motorcycleInputSchema = z.object({
  brand: z.string().min(2, "Brand is required").max(80).transform(sanitizeText),
  model: z.string().min(1, "Model is required").max(120).transform(sanitizeText),
  year: z.coerce.number().int().min(1990).max(2030),
  engine_cc: z.coerce.number().int().min(100).max(3000),
  kilometres: z.coerce.number().int().min(0).max(500000),
  owners: z.coerce.number().int().min(1).max(15),
  registration_number: z.string().max(40).optional().default("").transform(sanitizeText),
  registration_state: z.string().max(60).optional().default("").transform(sanitizeText),
  colour: z.string().min(2, "Colour is required").max(80).transform(sanitizeText),
  condition: z.string().min(2, "Condition is required").max(100).transform(sanitizeText),
  asking_price: z.coerce.number().int().min(10000).max(500000000),
  description: z.string().min(10, "Please provide a detailed description").max(5000).transform(sanitizeText),
  inspection_status: z.string().min(2).max(120).optional().default("Pending Admin Record").transform(sanitizeText),
  inspection_notes: z.string().max(2000).optional().default("").transform(sanitizeText),
  availability_status: z.enum(["available", "reserved", "sold"]).default("available"),
  is_published: z.boolean().default(true),
  is_featured: z.boolean().default(false),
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
  seller_name: z.string().min(2, "Full name is required").max(100).transform(sanitizeText),
  phone: z
    .string()
    .min(8, "Valid phone number is required")
    .max(24)
    .transform(sanitizeText),
  email: z.string().email("Valid email address is required").max(120),
  brand: z.string().min(2, "Motorcycle brand is required").max(80).transform(sanitizeText),
  model: z.string().min(1, "Model is required").max(120).transform(sanitizeText),
  year: z.coerce.number().int().min(1990).max(2030),
  engine_cc: z.coerce.number().int().min(100).max(3000),
  kilometres: z.coerce.number().int().min(0).max(500000),
  owners: z.coerce.number().int().min(1).max(15),
  expected_price: z.coerce.number().int().min(10000).max(500000000),
  registration_details: z.string().min(2, "Registration details are required").max(140).transform(sanitizeText),
  condition: z.string().min(2, "Condition is required").max(100).transform(sanitizeText),
  description: z.string().min(10, "Please describe the motorcycle history and upgrades").max(4000).transform(sanitizeText),
  image_urls: z.array(z.string().min(1)).max(12).optional().default([]),
});

export const customerEnquirySchema = z.object({
  motorcycle_id: z.string().nullable().optional().default(null),
  motorcycle_label: z.string().max(180).optional().default("General Showroom Enquiry").transform(sanitizeText),
  customer_name: z.string().min(2, "Your name is required").max(100).transform(sanitizeText),
  phone: z.string().min(8, "Valid phone number is required").max(24).transform(sanitizeText),
  email: z.string().email("Valid email address is required").max(120),
  message: z.string().min(5, "Please enter a brief message").max(3000).transform(sanitizeText),
  source: z.enum(["bike_detail", "contact_page"]).optional().default("bike_detail"),
});

export const testRideSchema = z.object({
  motorcycle_id: z.string().nullable().optional().default(null),
  motorcycle_label: z.string().min(2).max(180).transform(sanitizeText),
  customer_name: z.string().min(2, "Your name is required").max(100).transform(sanitizeText),
  phone: z.string().min(8, "Valid phone number is required").max(24).transform(sanitizeText),
  email: z.string().email("Valid email address is required").max(120),
  preferred_date: z.string().min(4, "Preferred date is required").max(40).transform(sanitizeText),
  preferred_time: z.string().max(40).optional().default("").transform(sanitizeText),
  riding_experience: z.string().max(200).optional().default("").transform(sanitizeText),
  notes: z.string().max(1500).optional().default("").transform(sanitizeText),
});

export const adminLoginSchema = z.object({
  email: z.string().email("Enter a valid admin email"),
  password: z.string().min(6, "Enter your password"),
});
