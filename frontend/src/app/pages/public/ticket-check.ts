/**
 * FILE: Ticket check page: opened when someone scans a ticket QR code with a phone camera.
 */
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnInit,
  signal,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { RouterLink } from "@angular/router";
import { ApiClient } from "../../core/api.client";

/**
 * WHAT:  Shows whether a scanned ticket is valid (no personal data).
 * WHY:   Phone cameras open the link in the QR code; the answer always comes from the database.
 * WHERE: Route "/ticket/:registrationCode".
 */
@Component({
  selector: "app-ticket-check",
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    
<div
  class="flex min-h-dvh w-full items-center justify-center overflow-x-hidden bg-gradient-to-br from-slate-50 via-white to-violet-50/60 px-4 py-8 sm:px-6 lg:px-8"
>
  <div
    class="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-200/60 transition-all duration-300"
  >
    <!-- Top accent -->
    <div class="h-1.5 w-full bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-500"></div>

    <div class="p-6 text-center sm:p-8">

      <!-- BRAND -->
      <div class="mb-7 flex items-center justify-center gap-2">
        <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-md shadow-violet-200">
          <mat-icon class="!h-5 !w-5 !text-xl">confirmation_number</mat-icon>
        </div>
        <span class="text-lg font-extrabold tracking-tight text-slate-900">
          Event<span class="text-violet-600">Forge</span>
        </span>
      </div>

      @if (loading()) {
        <!-- LOADING STATE -->
        <div class="py-7">
          <div class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-50">
            <mat-icon class="!h-10 !w-10 !text-4xl text-violet-600 motion-safe:animate-pulse">
              qr_code_scanner
            </mat-icon>
          </div>

          <h1 class="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Verifying ticket
          </h1>

          <p class="mt-2 text-sm leading-6 text-slate-500">
            Please wait while we check your ticket details.
          </p>

          <div class="mx-auto mt-6 h-1.5 w-32 overflow-hidden rounded-full bg-slate-100">
            <div class="h-full w-1/2 rounded-full bg-violet-600 motion-safe:animate-pulse"></div>
          </div>
        </div>

      } @else if (failed()) {
        <!-- CONNECTION ERROR -->
        <div class="py-5">
          <div class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-50 ring-8 ring-amber-50/50">
            <mat-icon class="!h-10 !w-10 !text-4xl text-amber-500">
              cloud_off
            </mat-icon>
          </div>

          <span class="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-700 ring-1 ring-amber-100">
            Connection issue
          </span>

          <h1 class="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Could not check ticket
          </h1>

          <p class="mx-auto mt-3 max-w-xs text-sm leading-6 text-slate-500">
            We couldn't verify your ticket right now. Please check your internet connection and scan the ticket again.
          </p>
        </div>

      } @else if (result(); as r) {
        @if (r.valid) {
          <!-- VALID TICKET -->
          <div class="py-4">
            <div class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 ring-8 ring-emerald-50/50">
              <mat-icon class="!h-10 !w-10 !text-4xl text-emerald-600">
                verified
              </mat-icon>
            </div>

            <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-700 ring-1 ring-emerald-100">
              <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
              Verification successful
            </span>

            <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Valid ticket
            </h1>

            <p class="mt-2 text-sm text-slate-500">
              This ticket has been successfully verified.
            </p>

            <!-- EVENT DETAILS -->
            <div class="mt-7 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-left sm:p-5">
              <div class="flex items-start gap-3">
                <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <mat-icon>event</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Event name
                  </p>
                  <p class="mt-1 break-words text-base font-bold leading-6 text-slate-900">
                    {{ r.eventName }}
                  </p>
                </div>
              </div>

              <div class="my-4 border-t border-dashed border-slate-200"></div>

              <div class="flex items-start gap-3">
                <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <mat-icon>confirmation_number</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Ticket category
                  </p>
                  <p class="mt-1 break-words text-sm font-bold text-violet-700">
                    {{ r.ticketCategoryName }}
                  </p>
                </div>
              </div>
            </div>
          </div>

        } @else {
          <!-- INVALID TICKET -->
          <div class="py-5">
            <div class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-rose-50 ring-8 ring-rose-50/50">
              <mat-icon class="!h-10 !w-10 !text-4xl text-rose-500">
                gpp_bad
              </mat-icon>
            </div>

            <span class="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-rose-700 ring-1 ring-rose-100">
              <span class="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
              Verification failed
            </span>

            <h1 class="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Ticket not valid
            </h1>

            <p class="mx-auto mt-3 max-w-xs text-sm leading-6 text-slate-500">
              {{
                r.status === "cancelled"
                  ? "This registration was cancelled."
                  : "No active registration was found for this code."
              }}
            </p>
          </div>
        }

        <!-- REGISTRATION CODE -->
        <div class="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4">
          <p class="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Registration code
          </p>
          <p class="break-all font-mono text-xs font-bold tracking-wider text-slate-700 sm:text-sm">
            {{ registrationCode() }}
          </p>
        </div>
      }

      <!-- FOOTER -->
      <div class="mt-7 border-t border-slate-100 pt-5">
        <a
          routerLink="/"
          class="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-violet-200 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 active:scale-[0.98]"
        >
          <mat-icon class="!h-5 !w-5 !text-xl">home</mat-icon>
          Back to EventForge
        </a>

        <p class="mt-4 text-[10px] font-medium tracking-wide text-slate-400">
          SECURE TICKET VERIFICATION · EVENTFORGE
        </p>
      </div>

    </div>
  </div>
</div>

  `,
})
export class TicketCheck implements OnInit {
  private readonly api = inject(ApiClient);

  readonly registrationCode = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly result = signal<{
    valid: boolean;
    status?: string;
    eventName?: string;
    ticketCategoryName?: string;
  } | null>(null);

  async ngOnInit(): Promise<void> {
    try {
      this.result.set(
        await this.api.verifyTicketPublic(this.registrationCode()),
      );
    } catch {
      this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
