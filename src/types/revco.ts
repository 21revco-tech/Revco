export type AvailabilityStatus = "available" | "reserved" | "sold";

export type SubmissionStatus =
  | "new"
  | "reviewing"
  | "contacted"
  | "inspection_scheduled"
  | "acquired"
  | "declined";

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
  created_at: string;
  updated_at: string;
  images: MotorcycleImage[];
}

export interface SellerSubmission {
  id: string;
  reference_code: string;
  seller_name: string;
  phone: string;
  email: string;
  brand: string;
  model: string;
  year: number;
  engine_cc: number;
  kilometres: number;
  owners: number;
  expected_price: number;
  registration_details: string;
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
  availableMotorcycles: number;
  reservedMotorcycles: number;
  soldMotorcycles: number;
  totalSellerSubmissions: number;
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
