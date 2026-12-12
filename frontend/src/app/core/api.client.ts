/**
 * FILE: ApiClient: one typed method per backend endpoint. Pages call these instead of using HttpClient directly.
 * Every URL is API_BASE + path; the interceptor adds auth. Response shapes match backend/src/services/contract.ts.
 */
import {
  HttpClient,
  HttpErrorResponse,
  HttpParams,
} from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type {
  AdminEventRow,
  AdminOrganizationRow,
  AdminOverview,
  AdminReport,
  TicketVerification,
  UploadedFile,
  DashboardSummary,
  EventAnalytics,
  EventRecord,
  LandingPageConfig,
  Organization,
  ParticipantRecord,
  PublicEventBundle,
  RegistrationConfirmation,
  RegistrationFormField,
  RegistrationFormSchema,
  TicketCategory,
} from "../../shared/models";
import { API_BASE } from "./api.config";

/**
 * WHAT:  Event plus organization name/logo for the home page cards.
 * WHY:   GET /public/events returns both together.
 * WHERE: home.ts
 */
export interface PublicEventDirectoryItem extends EventRecord {
  organizationName: string;
  organizationLogoUrl: string;
}

/**
 * WHAT:  Turns any thrown error into one readable message (uses the backend { error: { message, details } } format).
 * WHY:   Every page shows consistent error text and network failures get a friendly message.
 * WHERE: All pages in catch blocks.
 */
export function extractApiErrorMessage(
  err: unknown,
  fallback = "An unexpected error occurred.",
): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as
      | {
          error?: {
            message?: string;
            details?:
              | Array<{ field?: string; message?: string }>
              | Record<string, string>;
          };
        }
      | undefined;
    if (body?.error?.message) {
      const details = body.error.details;
      if (Array.isArray(details) && details.length) {
        const first = details[0];
        return first.field
          ? `${first.field}: ${first.message}`
          : first.message || body.error.message;
      }
      if (details && !Array.isArray(details)) {
        const first = Object.entries(details)[0];
        if (first) return `${first[0]}: ${first[1]}`;
      }
      return body.error.message;
    }
    if (err.status === 0) {
      return "Unable to reach the server. Please check your connection.";
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

/**
 * WHAT:  Returns { field: message } from a validation error.
 * WHY:   Lets forms mark individual inputs.
 * WHERE: Forms.
 */
export function extractFieldErrors(err: unknown): Record<string, string> {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as
      | {
          error?: {
            details?:
              | Array<{ field?: string; message?: string }>
              | Record<string, string>;
          };
        }
      | undefined;
    if (Array.isArray(body?.error?.details)) {
      return Object.fromEntries(
        body.error.details
          .filter((item) => item.field)
          .map((item) => [item.field!, item.message ?? "Invalid value"]),
      );
    }
    if (body?.error?.details && typeof body.error.details === "object")
      return body.error.details;
  }
  return {};
}

@Injectable({ providedIn: "root" })
/**
 * WHAT:  Typed wrapper around all REST endpoints.
 * WHY:   Keeps URLs and shapes in one file.
 * WHERE: Injected everywhere.
 */
export class ApiClient {
  private readonly http = inject(HttpClient);

  // Public contact form and admin inbox
  /**
   * WHAT:  POST /public/contact.
   * WHY:   Home page contact form.
   * WHERE: home.ts
   */
  submitContactMessage(payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<{ success: boolean; message: string; id: string }> {
    return firstValueFrom(
      this.http.post<{ success: boolean; message: string; id: string }>(
        `${API_BASE}/public/contact`,
        payload,
      ),
    );
  }

  /**
   * WHAT:  GET /admin/contact-messages.
   * WHY:   Admin inbox.
   * WHERE: admin-dashboard.ts
   */
  getAdminContactMessages(): Promise<{
    messages: Array<{
      id: string;
      name: string;
      email: string;
      subject: string;
      message: string;
      status: "new" | "read" | "replied" | "archived";
      createdAt: string;
    }>;
    total: number;
    unread: number;
  }> {
    return firstValueFrom(
      this.http.get<any>(`${API_BASE}/admin/contact-messages`),
    );
  }

  /**
   * WHAT:  PATCH /admin/contact-messages/:id/status.
   * WHY:   Mark read/archived.
   * WHERE: admin-dashboard.ts
   */
  updateAdminContactMessageStatus(
    id: string,
    status: "read" | "replied" | "archived",
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.patch(`${API_BASE}/admin/contact-messages/${id}/status`, {
        status,
      }),
    );
  }

  // Uploads
  /**
   * WHAT:  POST /uploads (multipart "file") -> { url }.
   * WHY:   Banner, logo, gallery, speaker/section images. Goes to Cloudinary when configured.
   * WHERE: event-editor.ts, page-builder.ts, organization-profile.ts
   */
  uploadImage(file: File): Promise<{ url: string }> {
    const form = new FormData();
    form.append("file", file);
    return firstValueFrom(
      this.http.post<{ url: string }>(`${API_BASE}/uploads`, form),
    );
  }

  /**
   * WHAT:  POST /uploads for a file field on the public form.
   * WHY:   Requires an organization token on the backend, so public file fields are not usable yet.
   * WHERE: landing-renderer.ts
   */
  uploadPublicFormFile(
    slug: string,
    fieldKey: string,
    file: File,
  ): Promise<{ file: UploadedFile }> {
    const form = new FormData();
    form.append("fieldKey", fieldKey);
    form.append("file", file);
    return firstValueFrom(
      this.http.post<{ file: UploadedFile }>(
        `${API_BASE}/public/events/${slug}/uploads`,
        form,
      ),
    );
  }

  /**
   * WHAT:  POST /events/:id/verify-ticket { code } -> check-in result.
   * WHY:   Organizers verify a scanned QR/code against the database.
   * WHERE: event-manage.ts "Verify ticket" card.
   */
  verifyTicket(eventId: string, code: string): Promise<TicketVerification> {
    return firstValueFrom(
      this.http.post<TicketVerification>(
        `${API_BASE}/events/${eventId}/verify-ticket`,
        { code },
      ),
    );
  }

  /**
   * WHAT:  GET /admin/reports?status= -> moderation queue.
   * WHY:   Admin sees real visitor reports linked to events.
   * WHERE: admin-dashboard.ts Reports panel.
   */
  getAdminReports(
    status = "all",
  ): Promise<{ reports: AdminReport[]; total: number; pending: number }> {
    return firstValueFrom(
      this.http.get<{ reports: AdminReport[]; total: number; pending: number }>(
        `${API_BASE}/admin/reports`,
        { params: { status, limit: 50 } },
      ),
    );
  }

  /** PATCH /admin/reports/:id - mark a report as reviewing or dismissed. */
  reviewAdminReport(
    id: string,
    status: "reviewing" | "dismissed",
    note?: string,
  ): Promise<void> {
    return firstValueFrom(
      this.http.patch<void>(`${API_BASE}/admin/reports/${id}`, {
        status,
        note,
      }),
    );
  }

  /** POST /admin/reports/:id/takedown - take the reported event down and resolve its reports. */
  takedownReportedEvent(id: string, reason: string): Promise<void> {
    return firstValueFrom(
      this.http.post<void>(`${API_BASE}/admin/reports/${id}/takedown`, {
        reason,
      }),
    );
  }

  // Dashboard
  /**
   * WHAT:  GET /dashboard/summary.
   * WHY:   Dashboard cards.
   * WHERE: dashboard.ts
   */
  getDashboardSummary(): Promise<{ summary: DashboardSummary }> {
    return firstValueFrom(
      this.http.get<{ summary: DashboardSummary }>(
        `${API_BASE}/dashboard/summary`,
      ),
    );
  }

  /**
   * WHAT:  GET /dashboard/events?period=.
   * WHY:   Upcoming/past list.
   * WHERE: dashboard.ts
   */
  getDashboardEvents(
    period: "upcoming" | "past",
  ): Promise<{ events: EventRecord[] }> {
    return firstValueFrom(
      this.http.get<{ events: EventRecord[] }>(`${API_BASE}/dashboard/events`, {
        params: { period },
      }),
    );
  }

  /**
   * WHAT:  GET /dashboard/recent-registrations.
   * WHY:   Activity widget.
   * WHERE: dashboard.ts
   */
  getRecentRegistrations(): Promise<{ registrations: ParticipantRecord[] }> {
    return firstValueFrom(
      this.http.get<{ registrations: ParticipantRecord[] }>(
        `${API_BASE}/dashboard/recent-registrations`,
      ),
    );
  }

  // Events
  /**
   * WHAT:  GET /events.
   * WHY:   Events list.
   * WHERE: events-list.ts
   */
  listEvents(): Promise<{ events: EventRecord[] }> {
    return firstValueFrom(
      this.http.get<{ events: EventRecord[] }>(`${API_BASE}/events`),
    );
  }

  /**
   * WHAT:  GET /events/:id.
   * WHY:   Load one event.
   * WHERE: event-editor, event-manage, form-builder.
   */
  getEvent(eventId: string): Promise<{ event: EventRecord }> {
    return firstValueFrom(
      this.http.get<{ event: EventRecord }>(`${API_BASE}/events/${eventId}`),
    );
  }

  /**
   * WHAT:  POST /events -> { event, publishWarning? }.
   * WHY:   Create step; pass publish:true to go live immediately.
   * WHERE: event-editor.ts
   */
  createEvent(
    payload: Record<string, unknown>,
  ): Promise<{ event: EventRecord; publishWarning?: string }> {
    return firstValueFrom(
      this.http.post<{ event: EventRecord; publishWarning?: string }>(
        `${API_BASE}/events`,
        payload,
      ),
    );
  }

  /**
   * WHAT:  PATCH /events/:id.
   * WHY:   Edit details/media/slug.
   * WHERE: event-editor, event-manage, page-builder.
   */
  updateEvent(
    eventId: string,
    payload: Record<string, unknown>,
  ): Promise<{ event: EventRecord }> {
    return firstValueFrom(
      this.http.patch<{ event: EventRecord }>(
        `${API_BASE}/events/${eventId}`,
        payload,
      ),
    );
  }

  /**
   * WHAT:  DELETE /events/:id.
   * WHY:   Soft delete.
   * WHERE: event-manage.ts
   */
  deleteEvent(eventId: string): Promise<{ success: boolean }> {
    return firstValueFrom(
      this.http.delete<{ success: boolean }>(`${API_BASE}/events/${eventId}`),
    );
  }

  /**
   * WHAT:  POST /events/:id/cancel.
   * WHY:   Irreversible cancel.
   * WHERE: event-manage.ts
   */
  cancelEvent(eventId: string): Promise<{ event: EventRecord }> {
    return firstValueFrom(
      this.http.post<{ event: EventRecord }>(
        `${API_BASE}/events/${eventId}/cancel`,
        {},
      ),
    );
  }

  /**
   * WHAT:  POST /events/:id/publish.
   * WHY:   Make the event public.
   * WHERE: event-manage.ts
   */
  publishEvent(
    eventId: string,
    slug?: string,
  ): Promise<{ event: EventRecord }> {
    return firstValueFrom(
      this.http.post<{ event: EventRecord }>(
        `${API_BASE}/events/${eventId}/publish`,
        slug ? { slug } : {},
      ),
    );
  }

  /**
   * WHAT:  POST /events/:id/unpublish.
   * WHY:   Hide the event.
   * WHERE: event-manage.ts
   */
  unpublishEvent(eventId: string): Promise<{ event: EventRecord }> {
    return firstValueFrom(
      this.http.post<{ event: EventRecord }>(
        `${API_BASE}/events/${eventId}/unpublish`,
        {},
      ),
    );
  }

  /**
   * WHAT:  POST /events/:id/close-registrations.
   * WHY:   Stop new sign-ups.
   * WHERE: event-manage.ts
   */
  closeRegistrations(eventId: string): Promise<{ event: EventRecord }> {
    return firstValueFrom(
      this.http.post<{ event: EventRecord }>(
        `${API_BASE}/events/${eventId}/close-registrations`,
        {},
      ),
    );
  }

  /**
   * WHAT:  POST /events/:id/reopen-registrations.
   * WHY:   Allow sign-ups again.
   * WHERE: event-manage.ts
   */
  reopenRegistrations(eventId: string): Promise<{ event: EventRecord }> {
    return firstValueFrom(
      this.http.post<{ event: EventRecord }>(
        `${API_BASE}/events/${eventId}/reopen-registrations`,
        {},
      ),
    );
  }

  // Landing page builder
  /**
   * WHAT:  GET /events/:id/landing-page.
   * WHY:   Load page builder content.
   * WHERE: page-builder.ts
   */
  getLandingPage(
    eventId: string,
  ): Promise<{ landingPage: LandingPageConfig; event: EventRecord }> {
    return firstValueFrom(
      this.http.get<{ landingPage: LandingPageConfig; event: EventRecord }>(
        `${API_BASE}/events/${eventId}/landing-page`,
      ),
    );
  }

  /**
   * WHAT:  PUT /events/:id/landing-page.
   * WHY:   Save page builder content.
   * WHERE: page-builder.ts
   */
  saveLandingPage(
    eventId: string,
    config: LandingPageConfig,
  ): Promise<{ landingPage: LandingPageConfig }> {
    return firstValueFrom(
      this.http.put<{ landingPage: LandingPageConfig }>(
        `${API_BASE}/events/${eventId}/landing-page`,
        config,
      ),
    );
  }

  /**
   * WHAT:  POST /events/:id/landing-page/preview.
   * WHY:   Preview an unsaved draft.
   * WHERE: page-builder.ts
   */
  previewLandingPage(
    eventId: string,
    config: LandingPageConfig,
  ): Promise<{ preview: PublicEventBundle }> {
    return firstValueFrom(
      this.http.post<{ preview: PublicEventBundle }>(
        `${API_BASE}/events/${eventId}/landing-page/preview`,
        config,
      ),
    );
  }

  // Registration form builder
  /**
   * WHAT:  GET /events/:id/registration-form.
   * WHY:   Load form fields.
   * WHERE: form-builder.ts
   */
  getRegistrationForm(
    eventId: string,
  ): Promise<{ formSchema: RegistrationFormSchema }> {
    return firstValueFrom(
      this.http.get<{ formSchema: RegistrationFormSchema }>(
        `${API_BASE}/events/${eventId}/registration-form`,
      ),
    );
  }

  /**
   * WHAT:  PUT /events/:id/registration-form.
   * WHY:   Save form fields.
   * WHERE: form-builder.ts
   */
  saveRegistrationForm(
    eventId: string,
    fields: RegistrationFormField[],
  ): Promise<{ formSchema: RegistrationFormSchema }> {
    return firstValueFrom(
      this.http.put<{ formSchema: RegistrationFormSchema }>(
        `${API_BASE}/events/${eventId}/registration-form`,
        { fields },
      ),
    );
  }

  // Tickets & capacity
  /**
   * WHAT:  GET /events/:id/tickets.
   * WHY:   Ticket list and event capacity.
   * WHERE: ticket-manager.ts
   */
  getTickets(
    eventId: string,
  ): Promise<{ tickets: TicketCategory[]; event: EventRecord }> {
    return firstValueFrom(
      this.http.get<{ tickets: TicketCategory[]; event: EventRecord }>(
        `${API_BASE}/events/${eventId}/tickets`,
      ),
    );
  }

  /**
   * WHAT:  POST /events/:id/tickets.
   * WHY:   Add a ticket category.
   * WHERE: ticket-manager.ts
   */
  createTicket(
    eventId: string,
    payload: { name: string; description: string; quantity: number },
  ): Promise<{ ticket: TicketCategory; tickets: TicketCategory[] }> {
    return firstValueFrom(
      this.http.post<{ ticket: TicketCategory; tickets: TicketCategory[] }>(
        `${API_BASE}/events/${eventId}/tickets`,
        payload,
      ),
    );
  }

  /**
   * WHAT:  PATCH /events/:id/tickets/:ticketId.
   * WHY:   Edit a ticket category.
   * WHERE: ticket-manager.ts
   */
  updateTicket(
    eventId: string,
    ticketId: string,
    payload: { name: string; description: string; quantity: number },
  ): Promise<{ ticket: TicketCategory; tickets: TicketCategory[] }> {
    return firstValueFrom(
      this.http.patch<{ ticket: TicketCategory; tickets: TicketCategory[] }>(
        `${API_BASE}/events/${eventId}/tickets/${ticketId}`,
        payload,
      ),
    );
  }

  /**
   * WHAT:  DELETE /events/:id/tickets/:ticketId.
   * WHY:   Remove an unused ticket.
   * WHERE: ticket-manager.ts
   */
  deleteTicket(
    eventId: string,
    ticketId: string,
  ): Promise<{ success: boolean }> {
    return firstValueFrom(
      this.http.delete<{ success: boolean }>(
        `${API_BASE}/events/${eventId}/tickets/${ticketId}`,
      ),
    );
  }

  /**
   * WHAT:  PUT /events/:id/capacity.
   * WHY:   Maximum seats and sale window.
   * WHERE: ticket-manager.ts
   */
  updateCapacity(
    eventId: string,
    payload: {
      maxRegistrations: number;
      registrationStartAt: string | null;
      registrationEndAt: string | null;
    },
  ): Promise<{ event: EventRecord }> {
    return firstValueFrom(
      this.http.put<{ event: EventRecord }>(
        `${API_BASE}/events/${eventId}/capacity`,
        payload,
      ),
    );
  }

  // Event management & participants
  /**
   * WHAT:  GET /events/:id/analytics.
   * WHY:   Counters and chart data.
   * WHERE: event-manage.ts
   */
  getEventAnalytics(
    eventId: string,
  ): Promise<{ analytics: EventAnalytics; event: EventRecord }> {
    return firstValueFrom(
      this.http.get<{ analytics: EventAnalytics; event: EventRecord }>(
        `${API_BASE}/events/${eventId}/analytics`,
      ),
    );
  }

  /**
   * WHAT:  GET /events/:id/participants with filters.
   * WHY:   Participant table.
   * WHERE: event-manage.ts
   */
  getParticipants(
    eventId: string,
    filters: {
      search?: string;
      ticketCategoryId?: string;
      from?: string;
      to?: string;
    },
  ): Promise<{ participants: ParticipantRecord[] }> {
    let params = new HttpParams();
    if (filters.search) params = params.set("search", filters.search);
    if (filters.ticketCategoryId)
      params = params.set("ticketCategoryId", filters.ticketCategoryId);
    if (filters.from) params = params.set("from", filters.from);
    if (filters.to) params = params.set("to", filters.to);
    return firstValueFrom(
      this.http.get<{ participants: ParticipantRecord[] }>(
        `${API_BASE}/events/${eventId}/participants`,
        { params },
      ),
    );
  }

  /**
   * WHAT:  GET /events/:id/participants/:rid.
   * WHY:   Detail drawer.
   * WHERE: event-manage.ts
   */
  getParticipantDetail(
    eventId: string,
    registrationId: string,
  ): Promise<{
    participant: ParticipantRecord;
    emailLogs: {
      id: string;
      provider: string;
      status: string;
      subject: string;
      error_message: string | null;
      created_at: string;
    }[];
  }> {
    return firstValueFrom(
      this.http.get<{
        participant: ParticipantRecord;
        emailLogs: {
          id: string;
          provider: string;
          status: string;
          subject: string;
          error_message: string | null;
          created_at: string;
        }[];
      }>(`${API_BASE}/events/${eventId}/participants/${registrationId}`),
    );
  }

  /**
   * WHAT:  Downloads the participants CSV through a temporary link.
   * WHY:   Browser download of an authenticated file.
   * WHERE: event-manage.ts
   */
  async exportParticipantsCsv(
    eventId: string,
    slug: string,
    filters: {
      search?: string;
      ticketCategoryId?: string;
      from?: string;
      to?: string;
    },
  ): Promise<void> {
    let params = new HttpParams().set("format", "csv");
    if (filters.search) params = params.set("search", filters.search);
    if (filters.ticketCategoryId)
      params = params.set("ticketCategoryId", filters.ticketCategoryId);
    if (filters.from) params = params.set("from", filters.from);
    if (filters.to) params = params.set("to", filters.to);

    const blob = await firstValueFrom(
      this.http.get(`${API_BASE}/events/${eventId}/participants/export`, {
        params,
        responseType: "blob",
      }),
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-participants.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Public events & registration
  /**
   * WHAT:  GET /public/events.
   * WHY:   Home page directory.
   * WHERE: home.ts
   */
  listPublicEvents(): Promise<{ events: PublicEventDirectoryItem[] }> {
    return firstValueFrom(
      this.http.get<{ events: PublicEventDirectoryItem[] }>(
        `${API_BASE}/public/events`,
      ),
    );
  }

  /**
   * WHAT:  GET /public/events/:slug.
   * WHY:   Public event page.
   * WHERE: public-event.ts
   */
  getPublicEvent(slug: string): Promise<PublicEventBundle> {
    return firstValueFrom(
      this.http.get<PublicEventBundle>(`${API_BASE}/public/events/${slug}`),
    );
  }

  /**
   * WHAT:  POST /public/events/:slug/registrations.
   * WHY:   Visitor registers.
   * WHERE: landing-renderer.ts
   */
  submitRegistration(
    slug: string,
    payload: { ticketCategoryId: string; answers: Record<string, unknown> },
  ): Promise<{ confirmation: RegistrationConfirmation }> {
    return firstValueFrom(
      this.http.post<{ confirmation: RegistrationConfirmation }>(
        `${API_BASE}/public/events/${slug}/registrations`,
        payload,
      ),
    );
  }

  /**
   * WHAT:  GET /public/registrations/:code.
   * WHY:   Success page.
   * WHERE: registration-success.ts
   */
  getRegistrationConfirmation(
    registrationCode: string,
  ): Promise<{ confirmation: RegistrationConfirmation }> {
    return firstValueFrom(
      this.http.get<{ confirmation: RegistrationConfirmation }>(
        `${API_BASE}/public/registrations/${registrationCode}`,
        // The QR code links back to this same app, so tell the API which address the visitor is on.
        { params: { origin: window.location.origin } },
      ),
    );
  }

  /**
   * WHAT:  GET /public/registrations/:code/verify -> { valid, eventName?, ticketCategoryName? } (no personal data).
   * WHY:   The page opened by scanning a ticket QR with a phone camera.
   * WHERE: ticket-check.ts
   */
  verifyTicketPublic(
    registrationCode: string,
  ): Promise<{ valid: boolean; status?: string; eventName?: string; ticketCategoryName?: string }> {
    return firstValueFrom(
      this.http.get<{ valid: boolean; status?: string; eventName?: string; ticketCategoryName?: string }>(
        `${API_BASE}/public/registrations/${encodeURIComponent(registrationCode)}/verify`,
      ),
    );
  }

  /**
   * WHAT:  POST /public/events/:slug/report.
   * WHY:   Report button on public page.
   * WHERE: landing-renderer.ts
   */
  reportPublicEvent(
    slug: string,
    reason: string,
    reporterEmail: string,
    category?: string,
  ): Promise<{ success: boolean }> {
    return firstValueFrom(
      this.http.post<{ success: boolean }>(
        `${API_BASE}/public/events/${slug}/report`,
        { reason, reporterEmail, ...(category ? { category } : {}) },
      ),
    );
  }

  // Admin
  /**
   * WHAT:  GET /admin/overview.
   * WHY:   Admin cards.
   * WHERE: admin-dashboard.ts
   */
  getAdminOverview(): Promise<{ overview: AdminOverview }> {
    return firstValueFrom(
      this.http.get<{ overview: AdminOverview }>(`${API_BASE}/admin/overview`),
    );
  }

  /**
   * WHAT:  GET /admin/organizations.
   * WHY:   Organization table.
   * WHERE: admin-dashboard.ts
   */
  getAdminOrganizations(): Promise<{ organizations: AdminOrganizationRow[] }> {
    return firstValueFrom(
      this.http.get<{ organizations: AdminOrganizationRow[] }>(
        `${API_BASE}/admin/organizations`,
      ),
    );
  }

  /**
   * WHAT:  GET /admin/organizations/:id -> full profile plus all events of the organization.
   * WHERE: admin-dashboard.ts "View / edit" panel.
   */
  getAdminOrganization(id: string): Promise<{
    organization: Organization;
    events: { id: string; name: string; slug: string; eventDate: string; publicationStatus: string; registeredCount: number; maxRegistrations: number }[];
  }> {
    return firstValueFrom(this.http.get<any>(`${API_BASE}/admin/organizations/${id}`));
  }

  /**
   * WHAT:  PATCH /admin/organizations/:id (profile fields and verified flags).
   * WHERE: admin-dashboard.ts "View / edit" panel.
   */
  updateAdminOrganization(
    id: string,
    changes: Partial<{ name: string; email: string; phone: string; description: string; logoUrl: string; emailVerified: boolean; phoneVerified: boolean }>,
  ): Promise<{ organization: Organization }> {
    return firstValueFrom(
      this.http.patch<{ organization: Organization }>(`${API_BASE}/admin/organizations/${id}`, changes),
    );
  }

  /**
   * WHAT:  PATCH /admin/organizations/:id/status.
   * WHY:   Activate/deactivate.
   * WHERE: admin-dashboard.ts
   */
  updateOrganizationStatus(
    id: string,
    status: "active" | "deactivated",
  ): Promise<{ success: boolean }> {
    return firstValueFrom(
      this.http.patch<{ success: boolean }>(
        `${API_BASE}/admin/organizations/${id}/status`,
        {
          status,
          reason:
            status === "active"
              ? "Reactivated by platform administrator"
              : "Deactivated by platform administrator",
        },
      ),
    );
  }

  /**
   * WHAT:  POST /admin/events.
   * WHY:   Admin creates an event for an organization.
   * WHERE: admin-dashboard.ts
   */
  createAdminEvent(
    payload: Record<string, unknown>,
  ): Promise<{ event: EventRecord }> {
    return firstValueFrom(
      this.http.post<{ event: EventRecord }>(
        `${API_BASE}/admin/events`,
        payload,
      ),
    );
  }

  /**
   * WHAT:  GET /admin/events.
   * WHY:   Admin event table.
   * WHERE: admin-dashboard.ts
   */
  getAdminEvents(): Promise<{ events: AdminEventRow[] }> {
    return firstValueFrom(
      this.http.get<{ events: AdminEventRow[] }>(`${API_BASE}/admin/events`),
    );
  }

  /**
   * WHAT:  POST /admin/events/:id/takedown.
   * WHY:   Moderation.
   * WHERE: admin-dashboard.ts
   */
  takedownEvent(id: string, reason: string): Promise<{ success: boolean }> {
    return firstValueFrom(
      this.http.post<{ success: boolean }>(
        `${API_BASE}/admin/events/${id}/takedown`,
        { reason },
      ),
    );
  }

  /**
   * WHAT:  POST /admin/events/:id/restore.
   * WHY:   Undo takedown.
   * WHERE: admin-dashboard.ts
   */
  restoreEvent(id: string): Promise<{ success: boolean }> {
    return firstValueFrom(
      this.http.post<{ success: boolean }>(
        `${API_BASE}/admin/events/${id}/restore`,
        { reason: "Restored by platform administrator" },
      ),
    );
  }
}
