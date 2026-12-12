export type OrganizationStatus = 'active' | 'deactivated';

export type EventMode = 'online' | 'offline';
export type PublicationStatus = 'draft' | 'published' | 'unpublished' | 'cancelled' | 'taken_down';
export type RegistrationStatus = 'open' | 'closed';

export type LandingTemplateKey = 'editorial' | 'modern_dark' | 'minimal_clean';

export type LandingSectionType =
  | 'about'
  | 'schedule'
  | 'speakers'
  | 'sponsors'
  | 'venue'
  | 'faqs'
  | 'contact';

export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'file_upload';

export interface Organization {
  id: string;
  name: string;
  email: string;
  phone: string;
  logoUrl: string;
  description: string;
  status: OrganizationStatus;
  /** false while the signup OTP is still pending; missing on accounts created before OTP existed. */
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OtpChannel = 'email' | 'phone';

/** One verification step the account still needs (or has finished). `sentTo` is masked, e.g. a***@mail.com. */
export interface OtpChannelState {
  channel: OtpChannel;
  sentTo: string;
  verified: boolean;
}

/** What the verify page needs after signup, or after a login that was stopped because the account is unverified. */
export interface PendingVerification {
  email: string;
  channels: OtpChannelState[];
  resendAfterSeconds: number;
  /** "console" = the server has no SMTP settings, so the code is only printed in the backend terminal. */
  emailDelivery?: "smtp" | "console";
}

export interface EventRecord {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  venueOrLocation: string;
  mode: EventMode;
  organizerDetails: string;
  contactInformation: string;
  bannerUrl: string;
  eventLogoUrl: string;
  galleryImages: string[];
  promoVideoUrl: string;
  slug: string;
  publicationStatus: PublicationStatus;
  registrationStatus: RegistrationStatus;
  maxRegistrations: number;
  registrationStartAt: string | null;
  registrationEndAt: string | null;
  takedownReason: string | null;
  confirmedRegistrations: number;
  remainingSeats: number;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleItem {
  time: string;
  title: string;
  speaker: string;
  description: string;
}

export interface SpeakerItem {
  name: string;
  role: string;
  bio: string;
  photoUrl: string;
}

export interface SponsorItem {
  name: string;
  tier: string;
  websiteUrl: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface LandingSection {
  id: string;
  type: LandingSectionType;
  title: string;
  subtitle: string;
  content: string;
  imageUrl: string;
  order: number;
  isVisible: boolean;
  scheduleItems?: ScheduleItem[];
  speakers?: SpeakerItem[];
  sponsors?: SponsorItem[];
  faqs?: FaqItem[];
  venueAddress?: string;
  venueNotes?: string;
  contactEmail?: string;
  contactPhone?: string;
  contactHours?: string;
}

export interface LandingThemeSettings {
  primaryColor: string;
  backgroundStyle: 'light' | 'soft' | 'dark';
  fontFamily: 'Outfit' | 'Plus Jakarta Sans' | 'Playfair Display' | 'DM Sans' | 'Manrope';
  buttonStyle: 'rounded' | 'sharp' | 'soft';
}

export interface LandingPageConfig {
  id?: string;
  eventId: string;
  templateKey: LandingTemplateKey;
  heading: string;
  description: string;
  highlights: string[];
  theme: LandingThemeSettings;
  sections: LandingSection[];
  updatedAt?: string;
}

export interface FormValidationRules {
  minLength?: number | null;
  maxLength?: number | null;
  minValue?: number | null;
  maxValue?: number | null;
  maxFileSizeMb?: number | null;
}

export interface RegistrationFormField {
  id: string;
  key: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  order: number;
  placeholder: string;
  options: string[];
  validationRules: FormValidationRules;
}

export interface RegistrationFormSchema {
  id?: string;
  eventId: string;
  version: number;
  fields: RegistrationFormField[];
  updatedAt?: string;
}

export interface TicketCategory {
  id: string;
  eventId: string;
  name: string;
  description: string;
  quantity: number;
  confirmedCount: number;
  remainingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RegistrationAnswerRecord {
  id: string;
  fieldId: string;
  fieldKey: string;
  fieldLabel: string;
  fieldType: FormFieldType;
  value: string | string[] | number | null;
}

export interface ParticipantRecord {
  id: string;
  registrationCode: string;
  eventId: string;
  eventName?: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  registeredAt: string;
  status: 'confirmed' | 'cancelled';
  emailStatus: string;
  answers?: RegistrationAnswerRecord[];
}

export interface DashboardSummary {
  totalEvents: number;
  activeEvents: number;
  totalRegistrations: number;
}

export interface EventAnalytics {
  totalRegistrations: number;
  maxRegistrations: number;
  seatsRemaining: number;
  categoryCounts: {
    ticketCategoryId: string;
    name: string;
    quantity: number;
    confirmedCount: number;
    remainingCount: number;
  }[];
  registrationsOverTime: {
    date: string;
    count: number;
  }[];
}

export interface PublicEventBundle {
  event: {
    id: string;
    name: string;
    description: string;
    category: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    venueOrLocation: string;
    mode: EventMode;
    organizerDetails: string;
    contactInformation: string;
    bannerUrl: string;
    eventLogoUrl: string;
    galleryImages: string[];
    promoVideoUrl: string;
    slug: string;
    publicationStatus: PublicationStatus;
    registrationStatus: RegistrationStatus;
    maxRegistrations: number;
    registrationStartAt: string | null;
    registrationEndAt: string | null;
    confirmedRegistrations: number;
    remainingSeats: number;
  };
  organization: {
    name: string;
    logoUrl: string;
    description: string;
  };
  landingPage: LandingPageConfig;
  formSchema: RegistrationFormSchema;
  tickets: TicketCategory[];
  registrationEligibility: {
    isOpen: boolean;
    reason: string | null;
  };
}

export interface RegistrationConfirmation {
  registrationCode: string;
  eventName: string;
  eventSlug: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  venueOrLocation: string;
  mode: EventMode;
  organizationName: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  registeredAt: string;
  emailDeliveryStatus: string;
  qrCodeDataUrl: string;
  ticketUrl: string;
  answers: RegistrationAnswerRecord[];
}

/** A file uploaded into a registration form field (stored in Cloudinary). */
export interface UploadedFile { url: string; name: string; size: number; mimeType: string }

/** Result of checking a ticket QR/code against the database. */
export interface TicketVerification {
  valid: boolean; reason?: string; registrationCode?: string; participantName?: string; participantEmail?: string;
  ticketCategoryName?: string; status?: string; registeredAt?: string; eventName?: string;
}

export type ReportStatus = 'pending' | 'reviewing' | 'dismissed' | 'action_taken';

/** A visitor report about an event, shown in the admin moderation queue. */
export interface AdminReport {
  id: string; eventId: string; eventName: string; eventSlug: string; eventStatus: string; organizationName: string;
  category: string; reason: string; reporterEmail: string; status: ReportStatus; createdAt: string; reviewedAt: string | null; reviewNote: string;
}

export interface AdminOverview {
  totalOrganizations: number;
  activeOrganizations: number;
  totalEvents: number;
  publishedEvents: number;
  totalRegistrations: number;
  reportedEventsCount: number;
  pendingReports?: number;
}

export interface AdminOrganizationRow extends Organization {
  eventCount: number;
  registrationCount: number;
}

export interface AdminEventRow {
  id: string;
  name: string;
  slug: string;
  category: string;
  eventDate: string;
  publicationStatus: PublicationStatus;
  registrationStatus: RegistrationStatus;
  organizationId: string;
  organizationName: string;
  organizationStatus: OrganizationStatus;
  confirmedRegistrations: number;
  maxRegistrations: number;
  reportCount: number;
  takedownReason: string | null;
  createdAt: string;
}
