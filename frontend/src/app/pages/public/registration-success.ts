/**
 * FILE: Registration success page: shows confirmation details and lets the visitor download/print the pass.
 */
import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ApiClient, extractApiErrorMessage } from '../../core/api.client';
import type { RegistrationConfirmation } from '../../../shared/models';

/**
 * WHAT:  Success page component.
 * WHY:   Loads GET /public/registrations/:code (masked e-mail, no private data).
 * WHERE: Route "/registration/:registrationCode/success".
 */
@Component({
  selector: 'app-registration-success',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Success page component. Why: Loads GET /public/registrations/:code (masked e-mail, no private data). Used at: Route "/registration/:registrationCode/success". -->
    

<div class="min-h-screen w-full overflow-x-clip bg-gradient-to-br from-slate-50 via-white to-violet-50/40 px-3 py-5 sm:px-6 sm:py-8 lg:px-8 lg:py-12">

  <div class="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6">

    <!-- Navigation Header -->
    <header class="no-print flex min-w-0 items-center justify-between gap-2 sm:gap-4">

      <a routerLink="/" class="group flex min-w-0 items-center gap-2.5">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-700 text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
          <mat-icon>event</mat-icon>
        </span>

        <span class="truncate font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          EventForge
        </span>
      </a>

      <a
        routerLink="/"
        class="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-slate-600 transition-colors duration-200 hover:bg-violet-50 hover:text-violet-700 sm:px-3 sm:text-xs"
      >
        <mat-icon class="text-base">explore</mat-icon>
        <span>Browse More Events</span>
      </a>

    </header>

    @if (loading()) {

      <!-- Loading State -->
      <div class="animate-pulse space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:space-y-6 sm:rounded-3xl sm:p-7 md:p-8">

        <div class="h-5 w-36 max-w-full rounded-lg bg-slate-200 sm:w-40"></div>

        <div class="h-8 w-3/4 max-w-md rounded-lg bg-slate-200 sm:h-10"></div>

        <div class="h-32 rounded-xl bg-slate-100 sm:h-36"></div>

        <div class="h-24 rounded-xl bg-slate-100"></div>

        <div class="h-28 rounded-xl bg-slate-100 sm:h-32"></div>

      </div>

    } @else if (errorMessage()) {

      <!-- Error State -->
      <div class="animate-[fadeIn_.4s_ease-out] rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:rounded-3xl sm:p-8 md:p-12">

        <!-- Error Icon -->
        <div class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 sm:mb-6 sm:h-20 sm:w-20">
          <mat-icon class="text-3xl text-rose-500 sm:text-4xl">event_busy</mat-icon>
        </div>

        <span class="mb-4 inline-flex items-center justify-center rounded-full bg-rose-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-rose-600">
          Confirmation unavailable
        </span>

        <h1 class="font-display text-xl font-bold text-slate-900 sm:text-2xl md:text-3xl">
          Confirmation Not Found
        </h1>

        <p class="mx-auto mt-3 max-w-sm break-words text-sm leading-relaxed text-slate-500">
          {{ errorMessage() }}
        </p>

        <a
          routerLink="/"
          class="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-800 hover:shadow-md active:scale-[0.98] sm:mt-7 sm:w-auto"
        >
          <mat-icon class="text-lg">home</mat-icon>
          <span>Return Home</span>
        </a>

      </div>

    } @else if (confirmation(); as conf) {

      <!-- Confirmation Card -->
      <main class="animate-[fadeIn_.5s_ease-out] min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/40 sm:rounded-3xl">

        <!-- Success Header -->
        <section class="print-light relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950 px-4 py-7 text-white sm:px-7 sm:py-9 md:px-8 md:py-10">

          <div class="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl"></div>

          <div class="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-indigo-400/10 blur-3xl"></div>

          <div class="relative z-10 flex min-w-0 flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">

            <!-- Event Details -->
            <div class="min-w-0 space-y-3">

              <div class="inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 sm:text-[11px]">
                <mat-icon class="shrink-0 text-base">check_circle</mat-icon>
                <span>Registration Confirmed</span>
              </div>

              <h1 class="break-words font-display text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                {{ conf.eventName }}
              </h1>

              <p class="break-words text-sm leading-relaxed text-slate-300">
                Hosted by
                <span class="font-semibold text-white">{{ conf.organizationName }}</span>
              </p>

            </div>

            <!-- Registration ID -->
            <div class="w-full min-w-0 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm sm:w-auto sm:min-w-48 sm:max-w-56">

              <p class="text-[10px] font-semibold uppercase tracking-widest text-slate-300">
                Registration ID
              </p>

              <p class="mt-1 break-all font-mono text-sm font-bold tracking-wider text-white sm:text-base">
                {{ conf.registrationCode }}
              </p>

            </div>

          </div>

          <!-- Registration Status -->
          <div class="relative z-10 mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-white/10 pt-5 text-xs text-slate-300 sm:mt-8">

            <span class="inline-flex items-center gap-1.5">
              <mat-icon class="text-base text-emerald-400">verified</mat-icon>
              Successfully registered
            </span>

            <span class="inline-flex items-center gap-1.5">
              <mat-icon class="text-base">confirmation_number</mat-icon>
              Free admission
            </span>

          </div>

        </section>

        <!-- Main Confirmation Content -->
        <div class="space-y-6 p-3.5 sm:space-y-7 sm:p-6 md:p-8">

          <!-- Digital Entry Pass -->
          <section class="min-w-0 overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/80 to-white">

            <!-- Pass Header -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 px-3.5 py-3.5 sm:px-5 sm:py-4">

              <div class="flex min-w-0 items-center gap-2.5">

                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                  <mat-icon class="text-lg">confirmation_number</mat-icon>
                </span>

                <div class="min-w-0">
                  <h2 class="text-xs font-bold text-slate-900 sm:text-sm">
                    Your Digital Entry Pass
                  </h2>

                  <p class="mt-0.5 text-[10px] text-slate-500">
                    Free admission ticket
                  </p>
                </div>

              </div>

              <span class="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-emerald-700">
                Confirmed
              </span>

            </div>

            <!-- Pass Content -->
            <div class="grid grid-cols-1 items-center gap-6 p-4 sm:p-5 md:grid-cols-12 md:gap-5 md:p-6">

              <!-- Participant Information -->
              <div class="min-w-0 space-y-4 md:col-span-7">

                <div class="min-w-0">
                  <p class="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Participant
                  </p>

                  <h3 class="mt-1 break-words font-display text-xl font-bold text-slate-900 sm:text-2xl">
                    {{ conf.participantName }}
                  </h3>
                </div>

                <div class="min-w-0">
                  <p class="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Ticket Category
                  </p>

                  <p class="mt-1 break-words text-sm font-semibold text-violet-700">
                    {{ conf.ticketCategoryName }}
                  </p>
                </div>

                <!-- Schedule & Venue -->
                <div class="space-y-3 border-t border-violet-100 pt-3">

                  <div class="flex min-w-0 items-start gap-2.5">

                    <mat-icon class="mt-0.5 shrink-0 text-lg text-violet-600">calendar_month</mat-icon>

                    <div class="min-w-0">
                      <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Event Schedule
                      </p>

                      <p class="mt-1 break-words text-xs font-semibold leading-relaxed text-slate-700">
                        {{ eventDay(conf.eventDate) }} · {{ conf.startTime }} – {{ conf.endTime }}
                      </p>
                    </div>

                  </div>

                  <div class="flex min-w-0 items-start gap-2.5">

                    <mat-icon class="mt-0.5 shrink-0 text-lg text-violet-600">location_on</mat-icon>

                    <div class="min-w-0">
                      <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        {{ conf.mode === 'online' ? 'Online Event' : 'Event Venue' }}
                      </p>

                      <p class="mt-1 break-words text-xs font-semibold leading-relaxed text-slate-700">
                        {{ conf.venueOrLocation }}
                      </p>
                    </div>

                  </div>

                </div>

              </div>

              <!-- QR Code -->
              <div class="flex min-w-0 flex-col items-center justify-center gap-3 border-t border-violet-100 pt-5 md:col-span-5 md:border-l md:border-t-0 md:pl-5 md:pt-0">

                @if (conf.qrCodeDataUrl) {
                  <div class="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition-transform duration-200 hover:scale-[1.02]">

                    <img
                      [src]="conf.qrCodeDataUrl"
                      alt="Registration QR Code"
                      referrerpolicy="no-referrer"
                      class="qr-image h-36 w-36 object-contain sm:h-40 sm:w-40"
                    />

                  </div>
                }

                <p class="max-w-xs text-center text-[10px] leading-relaxed text-slate-500">
                  Present this QR code at event entry.
                </p>

                <!-- ACTION downloadTicket(): Builds a text ticket and downloads it. Why: Offline copy of the registration. -->
                <button
                  type="button"
                  (click)="downloadTicket(conf)"
                  class="no-print inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-800 hover:shadow-md active:scale-[0.98] sm:w-auto"
                >
                  <mat-icon class="text-base">download</mat-icon>
                  <span>Download QR Ticket</span>
                </button>

              </div>

            </div>
          </section>

          <!-- Email Status -->
          <section class="no-print rounded-xl border border-slate-200 bg-white p-3.5 sm:p-5">

            <div class="flex min-w-0 items-start gap-3">

              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <mat-icon>mail</mat-icon>
              </div>

              <div class="min-w-0 flex-1 space-y-2">

                <h3 class="text-sm font-bold text-slate-900">
                  Confirmation Email Status
                </h3>

                @if (conf.emailDeliveryStatus === 'sent') {

                  <div class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                    <mat-icon class="text-sm">check_circle</mat-icon>
                    Email sent
                  </div>

                  <p class="break-words text-xs leading-relaxed text-slate-600">
                    A confirmation email was sent to {{ conf.participantEmail }}.
                  </p>

                } @else if (conf.emailDeliveryStatus === 'sandbox_recorded') {

                  <div class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                    <mat-icon class="text-sm">info</mat-icon>
                    Sandbox recorded
                  </div>

                  <p class="break-words text-xs leading-relaxed text-slate-600">
                    Confirmation email for {{ conf.participantEmail }} was recorded in the server notification outbox (SMTP sandbox mode).
                  </p>

                } @else {

                  <div class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                    <mat-icon class="text-sm">schedule</mat-icon>
                    Delivery pending
                  </div>

                  <p class="text-xs leading-relaxed text-slate-600">
                    Your registration is safely confirmed. Email delivery encountered a temporary provider error and is logged for retry.
                  </p>

                }

              </div>

            </div>

          </section>

          <!-- Registration Summary -->
          <section class="min-w-0 space-y-3">

            <div class="flex flex-wrap items-center justify-between gap-2">

              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900">
                  Registration Summary
                </h3>

                <p class="mt-1 text-xs text-slate-500">
                  Review your submitted registration details.
                </p>
              </div>

              <span class="text-[9px] font-semibold uppercase tracking-wider text-slate-400 sm:text-[10px]">
                Your responses
              </span>

            </div>

            <div class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">

              <!-- LIST: renders one block for every ans in conf.answers (track keeps rows stable on updates) -->
              @for (ans of conf.answers; track ans.id) {
                <div class="flex min-w-0 flex-col justify-between gap-1.5 px-3.5 py-3.5 sm:flex-row sm:items-center sm:gap-6 sm:px-5">

                  <span class="text-xs font-medium leading-relaxed text-slate-500">
                    {{ ans.fieldLabel }}
                  </span>

                  <span class="break-words text-xs font-semibold leading-relaxed text-slate-900 sm:max-w-[60%] sm:text-right">
                    {{ formatValue(ans.value) }}
                  </span>

                </div>
              }

            </div>

          </section>

          <!-- Bottom Actions -->
          <footer class="no-print flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">

            <a
              [routerLink]="['/event', conf.eventSlug]"
              class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold text-slate-600 transition-colors duration-200 hover:bg-violet-50 hover:text-violet-700 sm:justify-start"
            >
              <mat-icon class="text-base">arrow_back</mat-icon>
              <span>Back to Event Page</span>
            </a>

            <!-- ACTION printPass(): Opens the browser print dialog. Why: Printable pass. -->
            <button
              type="button"
              (click)="printPass()"
              class="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-5 py-3 text-xs font-bold text-slate-700 transition-all duration-200 hover:bg-slate-200 active:scale-[0.98] sm:w-auto"
            >
              <mat-icon class="text-base">print</mat-icon>
              <span>Print Confirmation</span>
            </button>

          </footer>

        </div>
      </main>
    }

  </div>
</div>


  `,
})
export class RegistrationSuccess implements OnInit {
  private readonly api = inject(ApiClient);

  readonly registrationCode = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly confirmation = signal<RegistrationConfirmation | null>(null);

  /**
   * WHAT:  Loads the confirmation by code.
   * WHY:   Page can be reopened from the e-mail link.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    try {
      const res = await this.api.getRegistrationConfirmation(this.registrationCode());
      this.confirmation.set(res.confirmation);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * WHAT:  Formats answers (arrays, numbers, empty) for display.
   * WHY:   Answers can be of several types.
   * WHERE: Template.
   */
  /** Event date as YYYY-MM-DD (the API sends a full ISO timestamp). */
  protected eventDay(value: string): string {
    return String(value ?? '').slice(0, 10);
  }

  protected formatValue(val: string | string[] | number | null): string {
    if (val === null || val === undefined || val === '') return '—';
    if (Array.isArray(val)) return val.join(', ');
    return String(val);
  }

  /**
   * WHAT:  Builds a text ticket and downloads it.
   * WHY:   Offline copy of the registration.
   * WHERE: Download button.
   */
  protected async downloadTicket(conf: RegistrationConfirmation): Promise<void> {
    // Draws the whole ticket (event, holder, ticket type, code and QR) on a canvas and saves it as a PNG.
    const qr = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('QR image could not be loaded'));
      img.src = conf.qrCodeDataUrl;
    }).catch(() => null);
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 1000;
    const g = canvas.getContext('2d');
    if (!g) return;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 720, 1000);
    g.fillStyle = '#6d28d9';
    g.fillRect(0, 0, 720, 150);
    g.fillStyle = '#ffffff';
    g.font = 'bold 34px Arial, sans-serif';
    g.fillText(this.fit(g, conf.eventName, 640), 40, 70);
    g.font = '22px Arial, sans-serif';
    g.fillText(`${conf.organizationName}`, 40, 112);
    g.fillStyle = '#0f172a';
    const rows: [string, string][] = [
      ['Participant', conf.participantName], ['Ticket', conf.ticketCategoryName],
      ['Date', `${String(conf.eventDate).slice(0, 10)}  ${conf.startTime} - ${conf.endTime}`],
      ['Venue', conf.venueOrLocation || (conf.mode === 'online' ? 'Online' : '')],
    ];
    let y = 215;
    for (const [label, value] of rows) {
      g.fillStyle = '#64748b';
      g.font = '18px Arial, sans-serif';
      g.fillText(label.toUpperCase(), 40, y);
      g.fillStyle = '#0f172a';
      g.font = 'bold 26px Arial, sans-serif';
      g.fillText(this.fit(g, value, 640), 40, y + 34);
      y += 88;
    }
    if (qr) {
      g.imageSmoothingEnabled = false; // keeps the QR modules crisp so phones can scan the saved PNG
      g.drawImage(qr, 200, y + 10, 320, 320);
    }
    g.fillStyle = '#0f172a';
    g.font = 'bold 28px monospace';
    g.textAlign = 'center';
    g.fillText(conf.registrationCode, 360, y + 375);
    g.fillStyle = '#64748b';
    g.font = '16px Arial, sans-serif';
    g.fillText('Show this QR code at the entrance. It is checked against the registration database.', 360, y + 410);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${conf.registrationCode}-ticket.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Revoking straight away cancels the download in some browsers (Firefox, mobile Safari).
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  }

  /** Shortens text with an ellipsis so it fits a canvas width. */
  private fit(g: CanvasRenderingContext2D, text: string, width: number): string {
    let out = text ?? '';
    while (out.length > 1 && g.measureText(out).width > width) out = out.slice(0, -2) + '…';
    return out;
  }

  /**
   * WHAT:  Opens the browser print dialog.
   * WHY:   Printable pass.
   * WHERE: Print button.
   */
  protected printPass(): void {
    // Print on the next frame so Angular has finished rendering; browsers ignore print() called mid-change-detection in some cases.
    setTimeout(() => window.print(), 0);
  }
}
