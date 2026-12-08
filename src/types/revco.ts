export type AvailabilityStatus = "available" | "reserved" | "sold";

export type BikeStatus = "DRAFT" | "PUBLISHED" | "UNPUBLISHED";

export type SubmissionStatus =
  | "NEW"
  | "UNDER_REVIEW"
  | "CONTACTED"
  | "ACCEPTED"
  | "REJECTED";

export type PreferredContactMethod = "Phone Call" | "WhatsApp" | "Email";

export type EnquiryStatus = "new" | "contacted" | "in_progress" | "closed";

export type TestRideStatus = "pending" | "confirmed" | "completed" | "cancelled";

export interface MotorcycleImage {
  id: string;
  motorcycle_id: string;
  url: string;
  alt_text: string;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
}

export interface Motorcycle {
  id: string;
  slug: string;
  brand: string;
  model: string;
  year: number;
  registration_year: number | null;
  engine_cc: number;
  kilometres: number;
  fuel_type: string;
  transmission: string;
  owners: number;
  registration_number: string;
  registration_state: string;
  registration_location: string;
  colour: string;
  condition: string;
  asking_price: number;
  insurance_validity: string;
  service_history: string;
  additional_specifications: string;
  description: string;
  primary_image: string;
  inspection_status: string;
  inspection_notes: string;
  availability_status: AvailabilityStatus;
  status: BikeStatus;
  is_published: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  images: MotorcycleImage[];
}

export interface SellerSubmission {
  id: string;
  reference_code: string;
  seller_name: string;
  phone: string;
  alternate_number: string;
  email: string;
  city: string;
  state: string;
  address: string;
  preferred_contact_method: PreferredContactMethod;
  best_time_to_contact: string;
  brand: string;
  model: string;
  year: number;
  registration_year: number | null;
  engine_cc: number;
  kilometres: number;
  fuel_type: string;
  transmission: string;
  owners: number;
  expected_price: number;
  registration_number: string;
  registration_details: string;
  insurance_validity: string;
  condition: string;
  description: string;
  image_urls: string[];
  status: SubmissionStatus;
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerEnquiry {
  id: string;
  motorcycle_id: string | null;
  motorcycle_label: string;
  customer_name: string;
  phone: string;
  email: string;
  message: string;
  source: "bike_detail" | "contact_page";
  status: EnquiryStatus;
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface TestRideRequest {
  id: string;
  motorcycle_id: string | null;
  motorcycle_label: string;
  customer_name: string;
  phone: string;
  email: string;
  preferred_date: string;
  preferred_time: string;
  riding_experience: string;
  notes: string;
  status: TestRideStatus;
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: "super_admin" | "admin";
}

export interface DashboardMetrics {
  totalMotorcycles: number;
  publishedMotorcycles: number;
  draftMotorcycles: number;
  unpublishedMotorcycles: number;
  availableMotorcycles: number;
  reservedMotorcycles: number;
  soldMotorcycles: number;
  totalSellerSubmissions: number;
  newSellerSubmissions: number;
  newCustomerEnquiries: number;
  pendingTestRideRequests: number;
}

export interface MotorcycleFilters {
  search?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxYear?: number;
  minCc?: number;
  maxCc?: number;
  maxKm?: number;
  availability?: AvailabilityStatus | "all";
  sort?: "newest" | "price_asc" | "price_desc";
  includeUnpublished?: boolean;
  featuredOnly?: boolean;
}
