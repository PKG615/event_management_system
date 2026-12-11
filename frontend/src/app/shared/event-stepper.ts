/**
 * FILE: Stepper shown on the event-creation screens: Details -> Page -> Form -> Tickets -> Manage.
 */
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { RouterLink, RouterLinkActive } from "@angular/router";
import type { EventRecord } from "../../shared/models";

/**
 * WHAT:  Creation progress stepper.
 * WHY:   Shows where the organizer is in the creation journey.
 * WHERE: event-editor, page-builder, form-builder, ticket-manager.
 */
@Component({
  selector: "app-event-stepper",
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (event(); as ev) {
      <div
        class="relative mb-5 w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md sm:mb-6"
      >
        <!-- Top Accent -->
        <div
          class="h-1 w-full bg-gradient-to-r from-violet-600 via-purple-500 to-indigo-500"
        ></div>

        <div class="space-y-5 p-3.5 sm:space-y-5 sm:p-5 lg:p-6">
          <!-- Event Header -->
          <div
            class="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"
          >
            <!-- Event Information -->
            <div class="min-w-0 flex-1">
              <!-- Event Metadata -->
              <div
                class="mb-3 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs font-medium text-slate-500"
              >
                <!-- Category -->
                <span
                  class="inline-flex min-h-7 items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-violet-700"
                >
                  <mat-icon class="!h-4 !w-4 !text-sm">category</mat-icon>
                  <span>{{ ev.category }}</span>
                </span>

                <span class="hidden text-slate-300 sm:inline">•</span>

                <!-- Event Date -->
                <span class="inline-flex items-center gap-1.5">
                  <mat-icon class="!h-4 !w-4 !text-sm">calendar_today</mat-icon>
                  <span class="tabular-nums">{{ ev.eventDate }}</span>
                </span>

                <span class="hidden text-slate-300 sm:inline">•</span>

                <!-- Publication Status -->
                <span
                  class="inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 py-1"
                  [class]="
                    ev.publicationStatus === 'published'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  "
                >
                  <span
                    class="h-1.5 w-1.5 shrink-0 rounded-full"
                    [class]="
                      ev.publicationStatus === 'published'
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                    "
                  ></span>

                  <span class="capitalize">
                    {{ ev.publicationStatus.replace("_", " ") }}
                  </span>
                </span>

                <span class="hidden text-slate-300 sm:inline">•</span>

                <!-- Registration Status -->
                <span
                  class="inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 py-1"
                  [class]="
                    ev.registrationStatus === 'open'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-slate-100 text-slate-600'
                  "
                >
                  <mat-icon class="!h-4 !w-4 !text-sm">
                    {{
                      ev.registrationStatus === "open" ? "how_to_reg" : "lock"
                    }}
                  </mat-icon>

                  <span>
                    {{
                      ev.registrationStatus === "open"
                        ? "Registrations Open"
                        : "Registrations Closed"
                    }}
                  </span>
                </span>
              </div>

              <!-- Event Name -->
              <h2
                class="break-words text-lg font-bold tracking-tight text-slate-900 sm:text-xl md:text-2xl"
              >
                {{ ev.name }}
              </h2>

              <p
                class="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm"
              >
                Manage your event setup, landing page and participants from one
                place.
              </p>
            </div>

            <!-- Header Actions -->
            <div
              class="flex w-full shrink-0 flex-col gap-2 sm:flex-row sm:items-center xl:w-auto"
            >
              @if (ev.publicationStatus === "published") {
                <a
                  [routerLink]="['/event', ev.slug]"
                  target="_blank"
                  class="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98] sm:w-auto"
                >
                  <mat-icon class="!h-5 !w-5 !text-lg">open_in_new</mat-icon>
                  <span>Public Page</span>
                </a>
              }

              <a
                [routerLink]="['/events', ev.id, 'manage']"
                class="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-md active:scale-[0.98] sm:w-auto"
              >
                <mat-icon class="!h-5 !w-5 !text-lg">tune</mat-icon>
                <span>Publish &amp; Manage</span>
                <mat-icon class="!h-4 !w-4 !text-base">arrow_forward</mat-icon>
              </a>
            </div>
          </div>

          <!-- Setup Navigation -->
          <div class="border-t border-slate-100 pt-4 sm:pt-5">
            <!-- Navigation Header -->
            <div class="mb-3 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <h3
                  class="text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Event Setup
                </h3>

                <p
                  class="mt-0.5 text-[11px] leading-relaxed text-slate-400 sm:text-xs"
                >
                  Navigate between configuration steps
                </p>
              </div>

              <mat-icon class="!h-5 !w-5 shrink-0 !text-lg text-slate-300">
                conversion_path
              </mat-icon>
            </div>

            <!-- Navigation Steps -->
            <nav
              class="-mx-1 flex items-center gap-2 overflow-x-auto overscroll-x-contain px-1 pb-3 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent"
              aria-label="Event setup steps"
            >
              <!-- Step 01: Details & Media -->
              <a
                [routerLink]="['/events', ev.id, 'edit']"
                routerLinkActive="!bg-violet-600 !text-white !border-violet-600 shadow-sm shadow-violet-200"
                class="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98] sm:px-3.5"
              >
                <span
                  class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-500 transition-colors group-hover:text-violet-600"
                >
                  01
                </span>
                <span>Details &amp; Media</span>
              </a>

              <!-- Step 02: Landing Page -->
              <a
                [routerLink]="['/events', ev.id, 'page-builder']"
                routerLinkActive="!bg-violet-600 !text-white !border-violet-600 shadow-sm shadow-violet-200"
                class="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98] sm:px-3.5"
              >
                <span
                  class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-500 transition-colors group-hover:text-violet-600"
                >
                  02
                </span>
                <span>Landing Page</span>
              </a>

              <!-- Step 03: Registration Form -->
              <a
                [routerLink]="['/events', ev.id, 'form-builder']"
                routerLinkActive="!bg-violet-600 !text-white !border-violet-600 shadow-sm shadow-violet-200"
                class="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98] sm:px-3.5"
              >
                <span
                  class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-500 transition-colors group-hover:text-violet-600"
                >
                  03
                </span>
                <span>Registration Form</span>
              </a>

              <!-- Step 04: Tickets & Capacity -->
              <a
                [routerLink]="['/events', ev.id, 'tickets']"
                routerLinkActive="!bg-violet-600 !text-white !border-violet-600 shadow-sm shadow-violet-200"
                class="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98] sm:px-3.5"
              >
                <span
                  class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-500 transition-colors group-hover:text-violet-600"
                >
                  04
                </span>
                <span>Tickets &amp; Capacity</span>
              </a>

              <!-- Step 05: Participants & Publish -->
              <a
                [routerLink]="['/events', ev.id, 'manage']"
                routerLinkActive="!bg-violet-600 !text-white !border-violet-600 shadow-sm shadow-violet-200"
                class="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98] sm:px-3.5"
              >
                <span
                  class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-500 transition-colors group-hover:text-violet-600"
                >
                  05
                </span>
                <span>Participants &amp; Publish</span>
              </a>
            </nav>
          </div>
        </div>
      </div>
    }
  `,
})
export class EventStepper {
  readonly event = input<EventRecord | null>(null);
}
