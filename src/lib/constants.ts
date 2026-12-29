export type ServiceCategory =
  | "Cosmetic Dentistry"
  | "General Dentistry"
  | "Orthodontics"
  | "Prosthodontics";

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  "Cosmetic Dentistry",
  "General Dentistry",
  "Orthodontics",
  "Prosthodontics",
];

export type AppointmentStatus =
  | "PENDING_APPROVAL"
  | "PENDING_DEPOSIT"
  | "CONFIRMED"
  | "RESCHEDULED"
  | "COMPLETED"
  | "NO_SHOW"
  | "CANCELLED"
  | "EXPIRED";

export type PatientType = "NEW" | "RETURNING";

export interface ServiceItem {
  id: number;
  category: ServiceCategory;
  name: string;
  description: string;
  duration_minutes: number;
  buffer_minutes: number;
  price_label: string;
  is_active: boolean;
  sort_order: number;
}

export interface AppointmentRow {
  id: number;
  reference_code: string;
  service_id: number | null;
  service_name: string;
  service_category: string;
  duration_minutes: number;
  buffer_minutes: number;
  price_label: string;
  patient_type: PatientType;
  patient_name: string;
  patient_phone: string;
  patient_fb: string;
  appointment_date: string;
  start_time: string;
  status: AppointmentStatus;
  deposit_required: boolean;
  deposit_amount: number;
  payment_ref_no: string | null;
  payment_screenshot: string | null;
  payment_deadline: string | null;
  concern_notes: string | null;
  admin_notes: string | null;
  privacy_consent: boolean;
  created_at: string;
  updated_at: string;
}

export interface BlockedSlotRow {
  id: number;
  block_date: string;
  start_time: string;
  end_time: string;
  reason: string;
  created_at: string;
}

export interface HeroSlide {
  src: string;
  tag: string;
  caption: string;
}

export interface ClinicConfig {
  clinicName: string;
  baseAddress: string;
  unitDetail: string;
  landmark: string;
  mobile: string;
  landline: string;
  facebookUrl: string;
  messengerHandle: string;
  openTime: string; // "09:30"
  closeTime: string; // "16:30"
  closedDay: number; // 6 = Saturday
  lunchEnabled: boolean;
  lunchStart: string; // "12:00"
  lunchEnd: string; // "13:00"
  depositEnabled: boolean;
  depositAmount: number;
  depositHoldHours: number;
  gcashAccountName: string;
  gcashAccountNumber: string;
  bdoAccountName: string;
  bdoAccountNumber: string;
  gcashQrUrl: string | null;
  bdoQrUrl: string | null;
  specialistName: string;
  specialistRole: string;
  specialistBio: string;
}

export const CLINIC_STATIC = {
  name: "The Tooth Clinic",
  tagline: "Cosmetic, Aesthetic & Family Dental Care in Iligan City",
  city: "Iligan City, Philippines",
  baseAddress: "Chere Building, Del Pilar St., Brgy. Poblacion, Iligan City 9200",
  landmark: "Right across from Iligan City Public Plaza, just above Iligan Datavision",
  googleMapsUrl:
    "https://www.google.com/maps/search/?api=1&query=The+Tooth+Clinic+Chere+Building+Del+Pilar+St+Iligan+City",
  mobile: "0926 302 2780",
  mobileRaw: "09263022780",
  landline: "(063) 225-4352",
  facebookUrl: "https://www.facebook.com/TheToothClinic",
  messengerUrl: "https://m.me/TheToothClinic",
  slotStepMinutes: 30,
  maxActivePendingPerPhone: 2,
} as const;

export const DEFAULT_CLINIC_CONFIG: ClinicConfig = {
  clinicName: CLINIC_STATIC.name,
  baseAddress: CLINIC_STATIC.baseAddress,
  unitDetail: "2nd Floor, Room 206",
  landmark: CLINIC_STATIC.landmark,
  mobile: CLINIC_STATIC.mobile,
  landline: CLINIC_STATIC.landline,
  facebookUrl: CLINIC_STATIC.facebookUrl,
  messengerHandle: "TheToothClinic",
  openTime: "09:30",
  closeTime: "16:30",
  closedDay: 6, // Saturday CLOSED
  lunchEnabled: true,
  lunchStart: "12:00",
  lunchEnd: "13:00",
  depositEnabled: false, // Mode A (Default — Request Approval, No Upfront Fee)
  depositAmount: 500,
  depositHoldHours: 4,
  gcashAccountName: "The Tooth Clinic",
  gcashAccountNumber: "0926 302 2780",
  bdoAccountName: "The Tooth Clinic",
  bdoAccountNumber: "Update BDO account in Admin",
  gcashQrUrl: null,
  bdoQrUrl: null,
  specialistName: "Dr. Judith & The Tooth Clinic Team",
  specialistRole: "Cosmetic, Restorative & Family Dentistry",
  specialistBio:
    "Trusted by Iligan City families and Northern Mindanao pageant titleholders for natural-looking direct composite veneers, gentle preventive care, orthodontics, and precision prosthodontics.",
};

export interface DefaultServiceSeed {
  category: ServiceCategory;
  name: string;
  description: string;
  duration_minutes: number;
  buffer_minutes: number;
  price_label: string;
  sort_order: number;
}

export const DEFAULT_SERVICES: DefaultServiceSeed[] = [
  // Cosmetic Dentistry
  {
    category: "Cosmetic Dentistry",
    name: "Teeth Whitening",
    description:
      "Shade evaluation, enamel sensitivity check, and clinical whitening treatment for natural brightness.",
    duration_minutes: 60,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 1,
  },
  {
    category: "Cosmetic Dentistry",
    name: "Direct Composite Veneer",
    description:
      "Chairside aesthetic composite veneer sculpting for refined tooth contour, shade harmony, and smile design.",
    duration_minutes: 60,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 2,
  },
  {
    category: "Cosmetic Dentistry",
    name: "Emax / Zirconia Veneer Assessment",
    description:
      "Custom ceramic Emax or Zirconia veneer consultation including bite, proportion, and shade planning.",
    duration_minutes: 60,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 3,
  },
  {
    category: "Cosmetic Dentistry",
    name: "Gum Contouring Assessment",
    description:
      "Aesthetic gingival sculpting evaluation to create a balanced, symmetrical gumline.",
    duration_minutes: 45,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 4,
  },
  // General Dentistry
  {
    category: "General Dentistry",
    name: "Dental Consultation & Check-up",
    description:
      "Comprehensive oral examination, gum health review, and transparent in-person treatment planning.",
    duration_minutes: 30,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 5,
  },
  {
    category: "General Dentistry",
    name: "Oral Prophylaxis / Cleaning",
    description:
      "Gentle ultrasonic scaling and polishing to remove plaque, tartar buildup, and surface stains.",
    duration_minutes: 45,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 6,
  },
  {
    category: "General Dentistry",
    name: "Tooth Filling / Pasta",
    description:
      "Tooth-colored composite restoration to repair cavities or minor chips seamlessly with natural anatomy.",
    duration_minutes: 60,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 7,
  },
  {
    category: "General Dentistry",
    name: "Tooth Extraction",
    description:
      "Clinical evaluation and gentle, comfort-first extraction for damaged or non-restorable teeth.",
    duration_minutes: 45,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 8,
  },
  {
    category: "General Dentistry",
    name: "Impacted Tooth Removal / Surgery",
    description:
      "Assessment and surgical planning for impacted wisdom teeth or unerupted teeth.",
    duration_minutes: 60,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 9,
  },
  // Orthodontics
  {
    category: "Orthodontics",
    name: "Orthodontics / Braces Consultation",
    description:
      "Alignment and bite evaluation for crossbite, crowding, or spacing with tailored orthodontic options.",
    duration_minutes: 45,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 10,
  },
  {
    category: "Orthodontics",
    name: "Monthly Braces Adjustment",
    description:
      "Scheduled wire tightening, bracket inspection, and elastomeric tie change for existing ortho patients.",
    duration_minutes: 30,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 11,
  },
  // Prosthodontics
  {
    category: "Prosthodontics",
    name: "Porcelain-Fused-to-Metal Crown / Bridge",
    description:
      "Durable metal-ceramic crown or fixed bridge assessment for dependable chewing strength and aesthetics.",
    duration_minutes: 45,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 12,
  },
  {
    category: "Prosthodontics",
    name: "Zirconia or Emax Crown / Bridge",
    description:
      "Metal-free, high-translucency Zirconia or Emax ceramic crown and bridge consultation.",
    duration_minutes: 45,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 13,
  },
  {
    category: "Prosthodontics",
    name: "Maryland Bridge Assessment",
    description:
      "Conservative resin-bonded bridge consultation to replace missing teeth with minimal tooth preparation.",
    duration_minutes: 45,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 14,
  },
  {
    category: "Prosthodontics",
    name: "Denture Assessment (incl. SR Ivocap)",
    description:
      "Precision complete or partial denture consultation including high-accuracy SR Ivocap dentures.",
    duration_minutes: 45,
    buffer_minutes: 15,
    price_label: "Upon assessment",
    sort_order: 15,
  },
];

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    src: "/images/clinic-lounge-mirror.jpg",
    tag: "2nd Floor, Rm 206 · Chere Building",
    caption: "A calm, backlit reception lounge designed to put every patient at ease.",
  },
  {
    src: "/images/clinic-reception.jpg",
    tag: "The Tooth Clinic · Poblacion",
    caption: "Sculptural modern interiors right across from Iligan City Public Plaza.",
  },
  {
    src: "/images/clinic-operatory-1.jpg",
    tag: "Sterile Operatory Suites",
    caption: "Modern ergonomic chairs, intraoral monitors, and strict chairside sterilization.",
  },
  {
    src: "/images/clinic-operatory-3.jpg",
    tag: "Private Treatment Sanctuary",
    caption: "Warm oak-slat suites crafted for relaxed cosmetic and family dentistry.",
  },
];

export interface ClinicalCaseItem {
  id: string;
  category: ServiceCategory;
  title: string;
  subtitle: string;
  src: string;
}

export const CLINICAL_CASES: ClinicalCaseItem[] = [
  {
    id: "veneers-smile",
    category: "Cosmetic Dentistry",
    title: "Composite Veneers Smile Design",
    subtitle: "Natural shade harmony and symmetrical smile enhancement.",
    src: "/images/case-veneers-smile.jpg",
  },
  {
    id: "veneers-arch",
    category: "Cosmetic Dentistry",
    title: "Full-Arch Composite Veneers",
    subtitle: "Refined tooth contour and brighter enamel aesthetics.",
    src: "/images/case-veneers-arch.jpg",
  },
  {
    id: "veneers-2unit",
    category: "Cosmetic Dentistry",
    title: "2-Unit Composite Veneers",
    subtitle: "Seamless restoration of fractured anterior central incisors.",
    src: "/images/case-veneers-2unit.jpg",
  },
  {
    id: "composite-filling",
    category: "General Dentistry",
    title: "Aesthetic Composite Restoration",
    subtitle: "Tooth-colored molar pasta blending cleanly with natural grooves.",
    src: "/images/case-filling.jpg",
  },
  {
    id: "ortho-crossbite",
    category: "Orthodontics",
    title: "Orthodontic Crossbite Correction",
    subtitle: "Guided arch alignment restoring balanced occlusion and confidence.",
    src: "/images/case-orthodontics.jpg",
  },
  {
    id: "ivocap-denture",
    category: "Prosthodontics",
    title: "SR Ivocap Precision Dentures",
    subtitle: "High-precision prosthodontic fit with lifelike aesthetics and comfort.",
    src: "/images/case-ivocap-denture.jpg",
  },
];

export const CLINIC_SPACE_GALLERY = [
  {
    src: "/images/clinic-lounge-mirror.jpg",
    title: "Reception & Mirror Lounge",
    caption: "Backlit architectural lounge with warm oak accents and serene seating.",
  },
  {
    src: "/images/clinic-lounge.jpg",
    title: "Patient Waiting Sanctuary",
    caption: "Soft architectural lighting and relaxed seating before your visit.",
  },
  {
    src: "/images/clinic-operatory-2.jpg",
    title: "Treatment Suite A",
    caption: "Carrara marble finish with dedicated hygiene and sterilization prep.",
  },
  {
    src: "/images/clinic-operatory-3.jpg",
    title: "Treatment Suite B",
    caption: "Private ergonomic suite equipped for cosmetic and restorative care.",
  },
  {
    src: "/images/clinic-hallway.jpg",
    title: "Private Suites Corridor",
    caption: "Frosted arched entries for patient comfort and clinical privacy.",
  },
];

export const SANCTUARY_CREDIBILITY_SLIDES = [
  {
    src: "/images/trust-miss-iligan-veneers.jpg",
    title: "4-Unit Composite Veneers",
    tag: "Miss Iligan 4th Runner-Up",
  },
  {
    src: "/images/trust-pageant-smile.jpg",
    title: "Miss Infinity Smile",
    tag: "Pageant Smile Design",
  },
  {
    src: "/images/trust-pageant-winners.jpg",
    title: "Regional Titleholders",
    tag: "Ms. Silka & Miss CDO Finalists",
  },
  {
    src: "/images/trust-ph-pride.jpg",
    title: "Stage-Ready Confidence",
    tag: "Trusted Cosmetic Care",
  },
  {
    src: "/images/clinic-team-patient.jpg",
    title: "Dr. Judith & Happy Patient",
    tag: "The Tooth Clinic · Iligan City",
  },
];

export const VERIFIED_PATIENT_STORY = {
  quote:
    "I used to lose my confidence whenever I had to smile or speak in front of people. I am truly thankful to The Tooth Clinic, especially Dr. Judith, for solving my dental concern and bringing back my confidence.",
  author: "Kevin V. Larrazabal",
  context: "Verified Patient Review · The Tooth Clinic Iligan",
};

export const STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string; description: string }
> = {
  PENDING_APPROVAL: {
    label: "Pending Approval",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    description:
      "Your appointment request has been received. Our front desk will review and confirm your slot shortly via SMS or Messenger.",
  },
  PENDING_DEPOSIT: {
    label: "Pending Deposit",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    description:
      "Your slot is temporarily held. Please settle the reservation deposit and upload your receipt before the timer expires.",
  },
  CONFIRMED: {
    label: "Confirmed",
    badgeClass: "bg-[#EAF2FA] text-[#0A5C87] border-[#C5DBF0]",
    description:
      "Your appointment is confirmed. Please arrive 10 minutes before your scheduled time at 2nd Floor, Room 206, Chere Building, Poblacion.",
  },
  RESCHEDULED: {
    label: "Rescheduled",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    description:
      "Your appointment schedule has been updated. Please review the new date and time shown below.",
  },
  COMPLETED: {
    label: "Completed",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    description: "Thank you for visiting The Tooth Clinic. We look forward to caring for your smile again.",
  },
  NO_SHOW: {
    label: "No-Show",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    description: "This appointment was marked as a no-show. You may book a new schedule anytime.",
  },
  CANCELLED: {
    label: "Cancelled",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    description: "This appointment has been cancelled and the time slot has been released.",
  },
  EXPIRED: {
    label: "Expired",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    description:
      "The 4-hour reservation hold expired before confirmation. Please submit a new appointment request to pick an open slot.",
  },
};

export function formatFullAddress(config: Pick<ClinicConfig, "baseAddress" | "unitDetail">): string {
  const unit = config.unitDetail.trim();
  return unit ? `${unit}, ${config.baseAddress}` : config.baseAddress;
}
