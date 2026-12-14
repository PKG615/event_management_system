//  FILE: Organization dashboard: summary cards, upcoming/past events and recent registrations.
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { RouterLink } from "@angular/router";
import { ApiClient, extractApiErrorMessage } from "../../core/api.client";
import { WorkspaceShell } from "../../shared/workspace-shell";
import type {
  DashboardSummary,
  EventRecord,
  ParticipantRecord,
} from "../../../shared/models";

/**
 * WHAT:  Dashboard component.
 * WHY:   Calls the three /dashboard endpoints in parallel.
 * WHERE: Route "/dashboard" (guarded).
 */
@Component({
  selector: "app-dashboard",
  imports: [RouterLink, MatIconModule, WorkspaceShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Dashboard component. Why: Calls the three /dashboard endpoints in parallel. Used at: Route "/dashboard" (guarded). -->

    <app-workspace-shell
      breadcrumb="Organization Overview"
      pageTitle="Dashboard"
    >
      <!-- ERROR MESSAGE -->
      @if (errorMessage()) {
        <!-- ORGANIZATION MANAGEMENT ERROR ALERT -->
        <div
          class="group relative mb-5 w-full min-w-0 overflow-hidden rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-orange-50/50 p-3 shadow-sm transition-all duration-300 hover:border-rose-300 hover:shadow-md sm:mb-6 sm:rounded-2xl sm:p-5"
        >
          <!-- Decorative Background -->
          <div
            class="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-rose-100/60 blur-3xl transition-transform duration-700 group-hover:scale-125"
          ></div>

          <div class="relative space-y-4">
            <!-- Main Alert -->
            <div
              class="flex min-w-0 flex-col gap-4 min-[600px]:flex-row min-[600px]:items-start min-[600px]:justify-between"
            >
              <div class="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
                <!-- Alert Icon -->
                <div
                  class="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 ring-1 ring-rose-200 transition-transform duration-300 group-hover:scale-105 sm:h-12 sm:w-12"
                >
                  <span
                    class="absolute inset-0 rounded-xl bg-rose-400/20 animate-ping [animation-duration:3s]"
                  ></span>
                  <mat-icon class="relative !text-2xl"
                    >domain_disabled</mat-icon
                  >
                </div>

                <!-- Alert Content -->
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="text-sm font-bold text-rose-900 sm:text-base">
                      Organization Management Issue
                    </h3>
                    <span
                      class="rounded-full border border-rose-200 bg-rose-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-700"
                    >
                      Attention Required
                    </span>
                  </div>

                  <p
                    class="mt-1.5 break-words text-xs leading-5 text-rose-700 [overflow-wrap:anywhere] sm:text-sm sm:leading-6"
                  >
                    {{ errorMessage() }}
                  </p>

                  <p class="mt-2 text-xs leading-5 text-slate-600">
                    The platform could not complete the requested organization
                    management operation. Please retry the request or review the
                    organization data before continuing.
                  </p>
                </div>

                <!-- Retry -->
                <button
                  type="button"
                  (click)="loadAll()"
                  class="hidden min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-rose-700 hover:shadow-md active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 min-[600px]:inline-flex"
                >
                  <mat-icon class="!h-4 !w-4 !text-base">refresh</mat-icon>
                  Retry
                </button>
              </div>

              <!-- Mobile Retry -->
              <button
                type="button"
                (click)="loadAll()"
                class="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all duration-200 hover:bg-rose-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 min-[600px]:hidden"
              >
                <mat-icon class="!h-4 !w-4 !text-base">refresh</mat-icon>
                Retry Organization Data
              </button>
            </div>

            <!-- Organization Management Information -->
            <div
              class="grid grid-cols-1 gap-2 border-t border-rose-100 pt-4 min-[400px]:grid-cols-2 min-[800px]:grid-cols-3"
            >
              <!-- Organization Accounts -->
              <div
                class="flex min-w-0 items-start gap-2.5 rounded-lg border border-rose-100/80 bg-white/70 p-3 transition-colors hover:bg-white"
              >
                <mat-icon class="shrink-0 !text-lg text-rose-500">
                  business
                </mat-icon>
                <div class="min-w-0">
                  <p class="text-xs font-bold text-slate-800">
                    Organization Accounts
                  </p>
                  <p class="mt-1 text-[11px] leading-4 text-slate-500">
                    Manage organization profiles, contact information and
                    account status.
                  </p>
                </div>
              </div>

              <!-- Event Management -->
              <div
                class="flex min-w-0 items-start gap-2.5 rounded-lg border border-rose-100/80 bg-white/70 p-3 transition-colors hover:bg-white"
              >
                <mat-icon class="shrink-0 !text-lg text-rose-500">
                  event_available
                </mat-icon>
                <div class="min-w-0">
                  <p class="text-xs font-bold text-slate-800">
                    Event Management
                  </p>
                  <p class="mt-1 text-[11px] leading-4 text-slate-500">
                    Monitor published events, event approvals and moderation
                    activities.
                  </p>
                </div>
              </div>

              <!-- Registration Monitoring -->
              <div
                class="flex min-w-0 items-start gap-2.5 rounded-lg border border-rose-100/80 bg-white/70 p-3 transition-colors hover:bg-white min-[400px]:col-span-2 min-[800px]:col-span-1"
              >
                <mat-icon class="shrink-0 !text-lg text-rose-500">
                  groups
                </mat-icon>
                <div class="min-w-0">
                  <p class="text-xs font-bold text-slate-800">
                    Registration Monitoring
                  </p>
                  <p class="mt-1 text-[11px] leading-4 text-slate-500">
                    Review attendee registrations, capacity and organization
                    activity.
                  </p>
                </div>
              </div>
            </div>

            <!-- Footer Information -->
            <div
              class="flex flex-col gap-2 border-t border-rose-100 pt-3 min-[600px]:flex-row min-[600px]:items-center min-[600px]:justify-between"
            >
              <p
                class="flex items-center gap-1.5 text-[10px] leading-4 text-slate-500 sm:text-xs"
              >
                <mat-icon class="!h-4 !w-4 !text-sm text-rose-500">
                  security
                </mat-icon>
                Organization administration and platform monitoring
              </p>

              <span
                class="inline-flex items-center gap-1.5 text-[10px] font-semibold text-rose-600 sm:text-xs"
              >
                <span
                  class="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500"
                ></span>
                Action required
              </span>
            </div>
          </div>
        </div>
      }

      <!-- DASHBOARD SUMMARY -->
      <!-- SECTION -->

      <section
        class="mb-6 w-full min-w-0 space-y-5 motion-safe:animate-[fadeInUp_0.6s_ease-out_both] sm:mb-8 sm:space-y-6"
      >
        <!-- OVERVIEW HEADER -->
        <div
          class="flex min-w-0 flex-col gap-4 min-[600px]:flex-row min-[600px]:items-end min-[600px]:justify-between"
        >
          <div class="min-w-0">
            <div
              class="mb-2 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1"
            >
              <span
                class="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-600"
              ></span>
              <p
                class="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-700 sm:text-xs"
              >
                Dashboard Overview
              </p>
            </div>

            <h2
              class="text-xl font-extrabold leading-tight tracking-tight text-slate-900 min-[400px]:text-2xl sm:text-3xl"
            >
              Your Event Performance
            </h2>

            <p
              class="mt-2 max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm sm:leading-6"
            >
              Get a clear picture of your event activity, published events,
              organization engagement and participant registrations from one
              centralized dashboard.
            </p>
          </div>

          <!-- Overview Context -->
          <div
            class="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm min-[600px]:shrink-0"
          >
            <span
              class="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"
            >
              <mat-icon class="!text-lg">analytics</mat-icon>
            </span>
            <div class="min-w-0">
              <p
                class="text-[10px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Workspace Insights
              </p>
              <p class="text-xs font-bold text-slate-700">
                Performance Summary
              </p>
            </div>
          </div>
        </div>

        <!-- STATISTICS GRID -->
        <div
          class="grid min-w-0 grid-cols-1 gap-3 min-[400px]:gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5"
        >
          @if (loading()) {
            @for (item of [1, 2, 3]; track item) {
              <div
                class="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm animate-pulse sm:rounded-2xl sm:p-5 lg:p-6"
              >
                <div class="flex items-center justify-between gap-3">
                  <div class="min-w-0 flex-1 space-y-2">
                    <div class="h-3 w-28 max-w-full rounded bg-slate-200"></div>
                    <div class="h-3 w-20 rounded bg-slate-100"></div>
                  </div>
                  <div
                    class="h-10 w-10 shrink-0 rounded-xl bg-slate-200 sm:h-12 sm:w-12"
                  ></div>
                </div>

                <div class="mt-6 h-9 w-24 rounded-lg bg-slate-200"></div>
                <div
                  class="mt-3 h-3 w-32 max-w-full rounded bg-slate-100"
                ></div>

                <div
                  class="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                >
                  <div class="h-full w-1/2 rounded-full bg-slate-200"></div>
                </div>
              </div>
            }
          } @else {
            <!-- TOTAL EVENTS -->
            <article
              class="group relative min-w-0 overflow-hidden rounded-xl border border-violet-100 bg-gradient-to-br from-white via-white to-violet-50/70 p-4 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl sm:rounded-2xl sm:p-5 lg:p-6 motion-safe:animate-[fadeInUp_0.6s_ease-out_0.1s_both]"
            >
              <!-- Background Decoration -->
              <div
                class="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-violet-100/70 blur-xl transition-transform duration-700 group-hover:scale-150"
              ></div>

              <div
                class="pointer-events-none absolute bottom-0 left-0 h-1 w-0 rounded-full bg-violet-500 transition-all duration-500 group-hover:w-full"
              ></div>

              <div class="relative">
                <div class="flex min-w-0 items-start justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                      <span
                        class="h-2 w-2 shrink-0 rounded-full bg-violet-500"
                      ></span>
                      <p
                        class="text-xs font-semibold leading-5 text-slate-500 sm:text-sm"
                      >
                        Total Events Created
                      </p>
                    </div>

                    <p
                      class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 transition-transform duration-300 origin-left group-hover:scale-105 sm:text-4xl"
                    >
                      {{ summary()?.totalEvents ?? 0 }}
                    </p>

                    <p
                      class="mt-1.5 text-[11px] font-medium leading-5 text-slate-500 sm:text-xs"
                    >
                      All events in your workspace
                    </p>
                  </div>

                  <span
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 ring-1 ring-violet-200/70 transition-all duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-violet-600 group-hover:text-white sm:h-12 sm:w-12 sm:rounded-2xl"
                  >
                    <mat-icon class="!text-xl sm:!text-2xl">event</mat-icon>
                  </span>
                </div>

                <div class="mt-5 border-t border-violet-100 pt-3">
                  <div class="flex items-center justify-between gap-2">
                    <span
                      class="text-[10px] font-semibold text-slate-500 sm:text-xs"
                    >
                      Workspace Activity
                    </span>
                    <span
                      class="text-[10px] font-bold text-violet-700 sm:text-xs"
                    >
                      Event Overview
                    </span>
                  </div>
                </div>
              </div>
            </article>

            <!-- ACTIVE EVENTS -->
            <article
              class="group relative min-w-0 overflow-hidden rounded-xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50/70 p-4 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl sm:rounded-2xl sm:p-5 lg:p-6 motion-safe:animate-[fadeInUp_0.6s_ease-out_0.2s_both]"
            >
              <div
                class="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-emerald-100/70 blur-xl transition-transform duration-700 group-hover:scale-150"
              ></div>

              <div
                class="pointer-events-none absolute bottom-0 left-0 h-1 w-0 rounded-full bg-emerald-500 transition-all duration-500 group-hover:w-full"
              ></div>

              <div class="relative">
                <div class="flex min-w-0 items-start justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                      <span
                        class="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                      ></span>
                      <p
                        class="text-xs font-semibold leading-5 text-slate-500 sm:text-sm"
                      >
                        Active Published Events
                      </p>
                    </div>

                    <p
                      class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 transition-transform duration-300 origin-left group-hover:scale-105 sm:text-4xl"
                    >
                      {{ summary()?.activeEvents ?? 0 }}
                    </p>

                    <p
                      class="mt-1.5 text-[11px] font-medium leading-5 text-slate-500 sm:text-xs"
                    >
                      Currently published events
                    </p>
                  </div>

                  <span
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200/70 transition-all duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white sm:h-12 sm:w-12 sm:rounded-2xl"
                  >
                    <mat-icon class="!text-xl sm:!text-2xl"
                      >event_available</mat-icon
                    >
                  </span>
                </div>

                <div class="mt-5 border-t border-emerald-100 pt-3">
                  <div class="flex items-center justify-between gap-2">
                    <span
                      class="text-[10px] font-semibold text-slate-500 sm:text-xs"
                    >
                      Publication
                    </span>
                    <span
                      class="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 sm:text-xs"
                    >
                      <span
                        class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
                      ></span>
                      Published Events
                    </span>
                  </div>
                </div>
              </div>
            </article>

            <!-- TOTAL REGISTRATIONS -->
            <article
              class="group relative min-w-0 overflow-hidden rounded-xl border border-orange-100 bg-gradient-to-br from-white via-white to-orange-50/70 p-4 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-orange-300 hover:shadow-xl sm:col-span-2 sm:rounded-2xl sm:p-5 lg:col-span-1 lg:p-6 motion-safe:animate-[fadeInUp_0.6s_ease-out_0.3s_both]"
            >
              <div
                class="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-orange-100/70 blur-xl transition-transform duration-700 group-hover:scale-150"
              ></div>

              <div
                class="pointer-events-none absolute bottom-0 left-0 h-1 w-0 rounded-full bg-orange-500 transition-all duration-500 group-hover:w-full"
              ></div>

              <div class="relative">
                <div class="flex min-w-0 items-start justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                      <span
                        class="h-2 w-2 shrink-0 rounded-full bg-orange-500"
                      ></span>
                      <p
                        class="text-xs font-semibold leading-5 text-slate-500 sm:text-sm"
                      >
                        Total Registrations
                      </p>
                    </div>

                    <p
                      class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 transition-transform duration-300 origin-left group-hover:scale-105 sm:text-4xl"
                    >
                      {{ summary()?.totalRegistrations ?? 0 }}
                    </p>

                    <p
                      class="mt-1.5 text-[11px] font-medium leading-5 text-slate-500 sm:text-xs"
                    >
                      Across all your events
                    </p>
                  </div>

                  <span
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700 ring-1 ring-orange-200/70 transition-all duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-orange-500 group-hover:text-white sm:h-12 sm:w-12 sm:rounded-2xl"
                  >
                    <mat-icon class="!text-xl sm:!text-2xl">groups</mat-icon>
                  </span>
                </div>

                <div class="mt-5 border-t border-orange-100 pt-3">
                  <div class="flex items-center justify-between gap-2">
                    <span
                      class="text-[10px] font-semibold text-slate-500 sm:text-xs"
                    >
                      Participant Activity
                    </span>
                    <span
                      class="text-[10px] font-bold text-orange-700 sm:text-xs"
                    >
                      Registration Overview
                    </span>
                  </div>
                </div>
              </div>
            </article>
          }
        </div>

        <!-- OVERVIEW INFORMATION -->
        <div
          class="grid min-w-0 grid-cols-1 gap-3 min-[600px]:grid-cols-2 min-[800px]:grid-cols-3 sm:gap-4"
        >
          <!-- EVENT MANAGEMENT -->
          <div
            class="group flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-all duration-300 hover:border-violet-200 hover:shadow-md sm:rounded-2xl sm:p-4"
          >
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 transition-transform duration-300 group-hover:scale-110"
            >
              <mat-icon class="!text-lg">event_note</mat-icon>
            </span>
            <div class="min-w-0">
              <h3 class="text-xs font-bold text-slate-800 sm:text-sm">
                Event Management
              </h3>
              <p class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                Organize event information, manage publishing activity and
                maintain your event workspace.
              </p>
            </div>
          </div>

          <!-- ORGANIZATION ENGAGEMENT -->
          <div
            class="group flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-all duration-300 hover:border-indigo-200 hover:shadow-md sm:rounded-2xl sm:p-4"
          >
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-transform duration-300 group-hover:scale-110"
            >
              <mat-icon class="!text-lg">business</mat-icon>
            </span>
            <div class="min-w-0">
              <h3 class="text-xs font-bold text-slate-800 sm:text-sm">
                Organization Workspace
              </h3>
              <p class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                Keep organization details, event ownership and workspace
                operations organized.
              </p>
            </div>
          </div>

          <!-- PARTICIPANT ENGAGEMENT -->
          <div
            class="group flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-all duration-300 hover:border-orange-200 hover:shadow-md min-[600px]:col-span-2 min-[800px]:col-span-1 sm:rounded-2xl sm:p-4"
          >
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600 transition-transform duration-300 group-hover:scale-110"
            >
              <mat-icon class="!text-lg">diversity_3</mat-icon>
            </span>
            <div class="min-w-0">
              <h3 class="text-xs font-bold text-slate-800 sm:text-sm">
                Participant Engagement
              </h3>
              <p class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                Monitor registration activity and understand participation
                across your events.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- EVENTS SECTION -->

      <section
        class="group/section mb-5 w-full min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg sm:mb-6 sm:rounded-2xl lg:mb-8 motion-safe:animate-[fade-in_0.6s_ease-out_both]"
      >
        <!-- SECTION HEADER -->
        <div
          class="relative overflow-hidden border-b border-slate-100 bg-gradient-to-br from-white via-white to-violet-50/60 p-3 sm:p-4 md:p-5"
        >
          <div
            class="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-violet-100/50 blur-3xl transition-transform duration-700 group-hover/section:scale-150"
          ></div>

          <div
            class="relative flex min-w-0 flex-col gap-4 min-[600px]:flex-row min-[600px]:items-center min-[600px]:justify-between"
          >
            <!-- TITLE -->
            <div class="min-w-0">
              <div
                class="mb-2 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-2.5 py-1"
              >
                <span
                  class="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-600"
                ></span>
                <p
                  class="text-[10px] font-bold uppercase tracking-[0.15em] text-violet-700 sm:text-xs"
                >
                  Event Management
                </p>
              </div>

              <h2
                class="text-xl font-extrabold tracking-tight text-slate-900 min-[400px]:text-2xl sm:text-3xl"
              >
                Your Events
              </h2>

              <p
                class="mt-1.5 max-w-xl text-xs leading-5 text-slate-500 sm:text-sm sm:leading-6"
              >
                Manage your entire event portfolio from one centralized
                workspace. Create engaging event pages, monitor registration
                activity, organize participants, and keep your event operations
                running smoothly.
              </p>

              <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span
                  class="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500 sm:text-xs"
                >
                  <mat-icon class="!h-4 !w-4 !text-sm text-violet-500"
                    >dashboard</mat-icon
                  >
                  Centralized workspace
                </span>

                <span
                  class="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500 sm:text-xs"
                >
                  <mat-icon class="!h-4 !w-4 !text-sm text-emerald-500"
                    >task_alt</mat-icon
                  >
                  Event operations
                </span>

                <span
                  class="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500 sm:text-xs"
                >
                  <mat-icon class="!h-4 !w-4 !text-sm text-indigo-500"
                    >analytics</mat-icon
                  >
                  Registration tracking
                </span>
              </div>
            </div>

            <!-- CREATE EVENT -->
            <a
              routerLink="/events/new"
              class="group/create relative inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-violet-200/70 transition-all duration-300 hover:-translate-y-0.5 hover:from-violet-700 hover:to-indigo-700 hover:shadow-lg active:scale-[0.98] min-[600px]:w-auto sm:px-5 sm:py-3 sm:text-sm"
            >
              <span
                class="absolute inset-0 translate-x-[-110%] bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover/create:translate-x-[110%]"
              ></span>
              <mat-icon
                class="relative transition-transform duration-300 group-hover/create:rotate-90"
                >add</mat-icon
              >
              <span class="relative">Create Event</span>
              <mat-icon class="relative !hidden !text-base min-[400px]:!block"
                >arrow_forward</mat-icon
              >
            </a>
          </div>
        </div>

        <!-- WORKSPACE GUIDANCE -->
        <div
          class="grid grid-cols-1 gap-3 border-b border-slate-100 bg-white p-3 sm:grid-cols-3 sm:p-4 md:p-5"
        >
          <div
            class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
          >
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600"
            >
              <mat-icon>edit_calendar</mat-icon>
            </div>
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 sm:text-sm">
                Create & Customize
              </p>
              <p class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                Set up event details, design your landing page, and prepare
                registration options.
              </p>
            </div>
          </div>

          <div
            class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
          >
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600"
            >
              <mat-icon>groups</mat-icon>
            </div>
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 sm:text-sm">
                Track Registrations
              </p>
              <p class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                Monitor confirmed participants and follow registration progress
                against event capacity.
              </p>
            </div>
          </div>

          <div
            class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
          >
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600"
            >
              <mat-icon>settings_suggest</mat-icon>
            </div>
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 sm:text-sm">
                Manage Operations
              </p>
              <p class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                Access event settings and participant management tools from each
                event workspace.
              </p>
            </div>
          </div>
        </div>

        <!-- FILTER TABS -->
        <div
          class="border-b border-slate-100 bg-white px-3 py-3 sm:px-4 md:px-5 sm:py-4"
        >
          <div
            class="flex flex-col gap-3 min-[600px]:flex-row min-[600px]:items-center min-[600px]:justify-between"
          >
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 sm:text-sm">
                Event Schedule
              </p>
              <p class="mt-0.5 text-[10px] leading-5 text-slate-400 sm:text-xs">
                Organize your events by schedule and quickly switch between
                planned activities and previously scheduled events.
              </p>
            </div>

            <div
              class="flex w-full items-center gap-1 rounded-xl bg-slate-100 p-1 min-[600px]:w-fit"
            >
              <button
                type="button"
                (click)="setPeriod('upcoming')"
                [class]="
                  period() === 'upcoming'
                    ? 'flex-1 min-[600px]:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg bg-white px-3 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-violet-700 shadow-sm ring-1 ring-slate-200/70 transition-all duration-300'
                    : 'flex-1 min-[600px]:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg px-3 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-500 transition-all duration-300 hover:bg-white/70 hover:text-slate-800'
                "
              >
                <mat-icon class="!h-4 !w-4 !text-base">upcoming</mat-icon>
                Upcoming
                <span
                  class="rounded-md px-1.5 py-0.5 text-[10px] font-bold transition-colors duration-300"
                  [class]="
                    period() === 'upcoming'
                      ? 'bg-violet-100 text-violet-700'
                      : 'bg-slate-200 text-slate-600'
                  "
                >
                  {{ upcomingEvents().length }}
                </span>
              </button>

              <button
                type="button"
                (click)="setPeriod('past')"
                [class]="
                  period() === 'past'
                    ? 'flex-1 min-[600px]:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg bg-white px-3 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-violet-700 shadow-sm ring-1 ring-slate-200/70 transition-all duration-300'
                    : 'flex-1 min-[600px]:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg px-3 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-500 transition-all duration-300 hover:bg-white/70 hover:text-slate-800'
                "
              >
                <mat-icon class="!h-4 !w-4 !text-base">history</mat-icon>
                Past
                <span
                  class="rounded-md px-1.5 py-0.5 text-[10px] font-bold transition-colors duration-300"
                  [class]="
                    period() === 'past'
                      ? 'bg-violet-100 text-violet-700'
                      : 'bg-slate-200 text-slate-600'
                  "
                >
                  {{ pastEvents().length }}
                </span>
              </button>
            </div>
          </div>
        </div>

        <!-- EVENTS LOADING -->
        @if (loading()) {
          <div class="space-y-3 p-3 sm:space-y-4 sm:p-4 md:p-5">
            <div class="space-y-1">
              <div class="h-4 w-40 animate-pulse rounded bg-slate-100"></div>
              <div
                class="h-3 w-64 max-w-full animate-pulse rounded bg-slate-100"
              ></div>
            </div>

            @for (item of [1, 2, 3]; track item) {
              <div
                class="overflow-hidden rounded-xl border border-slate-100 bg-white p-3 shadow-sm animate-pulse sm:rounded-2xl sm:p-5"
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0 flex-1 space-y-3">
                    <div class="h-3 w-24 rounded bg-violet-100"></div>
                    <div class="h-5 w-3/4 max-w-64 rounded bg-slate-200"></div>
                    <div class="h-3 w-40 max-w-full rounded bg-slate-100"></div>
                  </div>
                  <div
                    class="h-10 w-10 shrink-0 rounded-xl bg-slate-100 sm:h-12 sm:w-12"
                  ></div>
                </div>
                <div class="mt-5 h-2 w-full rounded-full bg-slate-100"></div>
                <div class="mt-5 flex gap-2">
                  <div class="h-10 w-28 rounded-lg bg-slate-100"></div>
                  <div class="h-10 w-24 rounded-lg bg-slate-100"></div>
                </div>
              </div>
            }
          </div>
        } @else if (displayedEvents().length === 0) {
          <!-- EMPTY STATE -->
          <div
            class="relative overflow-hidden px-4 py-10 text-center sm:px-6 sm:py-14 lg:py-16 motion-safe:animate-[fade-in_0.5s_ease-out_both]"
          >
            <div
              class="pointer-events-none absolute left-1/2 top-10 h-40 w-40 -translate-x-1/2 rounded-full bg-violet-50 blur-3xl"
            ></div>

            <div class="relative">
              <div
                class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100 text-violet-600 shadow-sm transition-transform duration-500 hover:rotate-6 hover:scale-110 sm:h-20 sm:w-20 sm:rounded-3xl"
              >
                <mat-icon class="!text-4xl sm:!text-5xl">event_busy</mat-icon>
              </div>

              <div
                class="mt-5 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1"
              >
                <mat-icon class="!h-3.5 !w-3.5 !text-sm text-slate-500"
                  >info_outline</mat-icon
                >
                <span class="text-[10px] font-semibold text-slate-600"
                  >Event workspace</span
                >
              </div>

              <h3
                class="mt-4 text-base font-extrabold text-slate-900 sm:text-xl"
              >
                {{
                  period() === "upcoming"
                    ? "No upcoming events scheduled"
                    : "No past events yet"
                }}
              </h3>

              <p
                class="mx-auto mt-2 max-w-md text-xs leading-6 text-slate-500 sm:text-sm"
              >
                {{
                  period() === "upcoming"
                    ? "You don't have any upcoming events in your workspace. Start planning your next event, configure its registration experience, and bring your audience together."
                    : "Your completed events will appear here. Use this section to revisit previous event information and access their management details."
                }}
              </p>

              <div
                class="mx-auto mt-5 grid max-w-md grid-cols-1 gap-2 text-left min-[400px]:grid-cols-2"
              >
                <div
                  class="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3"
                >
                  <mat-icon class="!text-lg text-violet-500">web</mat-icon>
                  <span class="text-[11px] font-medium text-slate-600"
                    >Customize landing pages</span
                  >
                </div>
                <div
                  class="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3"
                >
                  <mat-icon class="!text-lg text-emerald-500">groups</mat-icon>
                  <span class="text-[11px] font-medium text-slate-600"
                    >Manage attendees</span
                  >
                </div>
              </div>

              <a
                routerLink="/events/new"
                class="group mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-xs font-bold text-white shadow-md shadow-violet-100 transition-all duration-300 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-lg active:scale-95 min-[400px]:w-auto sm:px-6 sm:text-sm"
              >
                <mat-icon
                  class="transition-transform duration-300 group-hover:rotate-90"
                  >add</mat-icon
                >
                Create Your First Event
              </a>
            </div>
          </div>
        } @else {
          <!-- EVENT LIST INTRO -->
          <div
            class="border-b border-slate-100 bg-white px-3 py-4 sm:px-4 md:px-5"
          >
            <div class="flex flex-col gap-1">
              <h3 class="text-sm font-bold text-slate-800 sm:text-base">
                Your Event Portfolio
              </h3>
              <p
                class="max-w-2xl text-[11px] leading-5 text-slate-500 sm:text-xs"
              >
                Review your event schedules, publication status, and
                registration capacity. Select an event to customize its public
                page or access its management workspace.
              </p>
            </div>
          </div>

          <!-- EVENT LIST -->
          <div class="divide-y divide-slate-100">
            @for (ev of displayedEvents(); track ev.id) {
              <article
                class="group min-w-0 p-3 transition-all duration-300 ease-out hover:bg-violet-50/40 sm:p-4 md:p-5 lg:p-6 motion-safe:animate-[fade-in_0.5s_ease-out_both]"
              >
                <div
                  class="flex min-w-0 flex-col gap-4 sm:gap-5 xl:flex-row xl:items-center xl:justify-between"
                >
                  <!-- EVENT INFORMATION -->
                  <div class="min-w-0 flex-1">
                    <!-- EVENT BADGES -->
                    <div class="mb-3 flex flex-wrap items-center gap-2">
                      <span
                        class="inline-flex items-center rounded-lg bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700 transition-colors duration-300 group-hover:bg-violet-100 sm:text-[11px]"
                      >
                        {{ ev.category }}
                      </span>

                      <span
                        class="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500 sm:text-xs"
                      >
                        <mat-icon class="!h-4 !w-4 !text-sm"
                          >calendar_today</mat-icon
                        >
                        {{ ev.eventDate }}
                      </span>

                      <span
                        class="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500 sm:text-xs"
                      >
                        <mat-icon class="!h-4 !w-4 !text-sm">schedule</mat-icon>
                        {{ ev.startTime }}
                      </span>

                      <span
                        class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize sm:text-[11px]"
                        [class]="
                          ev.publicationStatus === 'published'
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                            : 'bg-amber-50 text-amber-700 ring-1 ring-amber-100'
                        "
                      >
                        <span
                          class="h-1.5 w-1.5 rounded-full"
                          [class]="
                            ev.publicationStatus === 'published'
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                          "
                        ></span>
                        {{ ev.publicationStatus.replace("_", " ") }}
                      </span>
                    </div>

                    <!-- EVENT NAME -->
                    <a
                      [routerLink]="['/events', ev.id, 'manage']"
                      class="block break-words text-sm font-extrabold leading-6 text-slate-900 transition-colors duration-300 hover:text-violet-700 sm:text-base lg:text-lg"
                    >
                      {{ ev.name }}
                    </a>

                    <p
                      class="mt-1 text-[11px] leading-5 text-slate-400 sm:text-xs"
                    >
                      Event workspace · Registration and attendee management
                    </p>

                    <!-- REGISTRATION PROGRESS -->
                    <div class="mt-4 w-full max-w-xl">
                      <div
                        class="mb-2 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span
                          class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 sm:text-xs"
                        >
                          <mat-icon class="!h-4 !w-4 !text-sm text-violet-500"
                            >groups</mat-icon
                          >
                          Registration Progress
                        </span>

                        <span
                          class="text-[10px] font-bold tabular-nums text-slate-700 sm:text-xs"
                        >
                          {{ ev.confirmedRegistrations }} /
                          {{ ev.maxRegistrations }} registrations
                        </span>
                      </div>

                      <div
                        class="h-2 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/60"
                      >
                        <div
                          class="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-indigo-400 transition-all duration-1000 ease-out group-hover:brightness-110"
                          [style.width.%]="
                            ev.maxRegistrations > 0
                              ? (ev.confirmedRegistrations /
                                  ev.maxRegistrations) *
                                  100 >
                                100
                                ? 100
                                : (ev.confirmedRegistrations /
                                    ev.maxRegistrations) *
                                  100
                              : 0
                          "
                        ></div>
                      </div>

                      <div class="mt-2 flex items-center justify-between gap-2">
                        <span class="text-[10px] text-slate-400">
                          Confirmed participants
                        </span>
                        <span class="text-[10px] font-semibold text-violet-600">
                          {{
                            ev.maxRegistrations > 0
                              ? (
                                  (ev.confirmedRegistrations /
                                    ev.maxRegistrations) *
                                  100
                                ).toFixed(0)
                              : 0
                          }}% capacity
                        </span>
                      </div>

                      <p class="mt-2 text-[10px] leading-4 text-slate-400">
                        Monitor confirmed sign-ups against the maximum
                        registration limit configured for this event.
                      </p>
                    </div>

                    <!-- EVENT MANAGEMENT FEATURES -->
                    <div
                      class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3"
                    >
                      <span
                        class="inline-flex items-center gap-1 text-[10px] text-slate-500 sm:text-xs"
                      >
                        <mat-icon class="!h-4 !w-4 !text-sm text-violet-500"
                          >web</mat-icon
                        >
                        Landing page
                      </span>
                      <span
                        class="inline-flex items-center gap-1 text-[10px] text-slate-500 sm:text-xs"
                      >
                        <mat-icon class="!h-4 !w-4 !text-sm text-emerald-500"
                          >how_to_reg</mat-icon
                        >
                        Registrations
                      </span>
                      <span
                        class="inline-flex items-center gap-1 text-[10px] text-slate-500 sm:text-xs"
                      >
                        <mat-icon class="!h-4 !w-4 !text-sm text-indigo-500"
                          >settings</mat-icon
                        >
                        Event settings
                      </span>
                    </div>
                  </div>

                  <!-- EVENT ACTIONS -->
                  <div
                    class="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0 xl:flex-col"
                  >
                    <div class="flex min-w-0 flex-col gap-1">
                      <a
                        [routerLink]="['/events', ev.id, 'page-builder']"
                        class="group/btn inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-violet-200 bg-white px-2.5 py-2.5 text-[10px] font-bold text-violet-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:shadow-sm active:scale-95 sm:rounded-xl sm:px-4 sm:text-xs"
                      >
                        <mat-icon
                          class="!h-4 !w-4 !text-base transition-transform duration-300 group-hover/btn:scale-110"
                          >web</mat-icon
                        >
                        <span class="truncate">Page Builder</span>
                      </a>
                      <p
                        class="hidden text-center text-[10px] leading-4 text-slate-400 xl:block"
                      >
                        Design your event page
                      </p>
                    </div>

                    <div class="flex min-w-0 flex-col gap-1">
                      <a
                        [routerLink]="['/events', ev.id, 'manage']"
                        class="group/btn inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-2.5 py-2.5 text-[10px] font-bold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-md active:scale-95 sm:rounded-xl sm:px-4 sm:text-xs"
                      >
                        <mat-icon
                          class="!h-4 !w-4 !text-base transition-transform duration-300 group-hover/btn:rotate-12"
                          >settings</mat-icon
                        >
                        <span>Manage</span>
                        <mat-icon
                          class="hidden !h-4 !w-4 !text-base transition-transform duration-300 group-hover/btn:translate-x-1 sm:block"
                          >arrow_forward</mat-icon
                        >
                      </a>
                      <p
                        class="hidden text-center text-[10px] leading-4 text-slate-400 xl:block"
                      >
                        Manage event operations
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            }
          </div>
        }

        <!-- SECTION FOOTER -->
        <div
          class="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div>
            <p
              class="text-[10px] font-semibold leading-5 text-slate-600 sm:text-xs"
            >
              Your central workspace for planning, publishing, and managing
              events.
            </p>
            <p class="text-[10px] leading-4 text-slate-400 sm:text-[11px]">
              Keep event information and registration capacity up to date for a
              smooth attendee experience.
            </p>
          </div>

          <span
            class="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 sm:text-xs"
          >
            <mat-icon class="!h-4 !w-4 !text-sm text-violet-500"
              >admin_panel_settings</mat-icon
            >
            Event Management Workspace
          </span>
        </div>
      </section>

      <!-- RECENT REGISTRATIONS -->

      <section
        class="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md"
      >
        <!-- HEADER -->
        <div
          class="flex min-w-0 items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-white to-violet-50/40 p-4 sm:p-5"
        >
          <div
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 transition-transform duration-300 hover:scale-105"
          >
            <mat-icon>groups</mat-icon>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2
                class="text-sm font-extrabold text-slate-900 sm:text-base md:text-lg"
              >
                Recent Registrations
              </h2>
              <span
                class="rounded-full border border-violet-100 bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700 sm:text-xs"
              >
                Latest activity
              </span>
            </div>
            <p class="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
              Track incoming participants, review ticket selections, and monitor
              the latest registration activity across your events.
            </p>
          </div>
        </div>

        <!-- INTRODUCTION -->
        <div
          class="grid grid-cols-1 gap-3 border-b border-slate-100 p-4 sm:grid-cols-3 sm:p-5"
        >
          <div
            class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
          >
            <mat-icon class="mt-0.5 shrink-0 text-lg text-violet-600"
              >person_search</mat-icon
            >
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 sm:text-sm">
                Participant Details
              </p>
              <p class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                Review attendee names and contact information for each
                registration.
              </p>
            </div>
          </div>

          <div
            class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
          >
            <mat-icon class="mt-0.5 shrink-0 text-lg text-violet-600"
              >confirmation_number</mat-icon
            >
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 sm:text-sm">
                Ticket Information
              </p>
              <p class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                Identify registration codes and the ticket categories selected
                by participants.
              </p>
            </div>
          </div>

          <div
            class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
          >
            <mat-icon class="mt-0.5 shrink-0 text-lg text-violet-600"
              >event_available</mat-icon
            >
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 sm:text-sm">
                Event Activity
              </p>
              <p class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                Keep track of which events are receiving registrations and when
                attendees signed up.
              </p>
            </div>
          </div>
        </div>

        <!-- LOADING STATE -->
        @if (loading()) {
          <div class="space-y-3 p-4 sm:p-5">
            <div class="mb-3 space-y-1">
              <div class="h-4 w-40 animate-pulse rounded bg-slate-100"></div>
              <div
                class="h-3 w-64 max-w-full animate-pulse rounded bg-slate-100"
              ></div>
            </div>

            @for (item of [1, 2, 3]; track item) {
              <div
                class="flex animate-pulse items-center gap-3 rounded-xl border border-slate-100 p-3 sm:p-4"
              >
                <div class="h-10 w-10 shrink-0 rounded-xl bg-slate-100"></div>
                <div class="min-w-0 flex-1 space-y-2">
                  <div class="h-3 w-2/5 rounded bg-slate-100"></div>
                  <div class="h-3 w-3/5 rounded bg-slate-100"></div>
                </div>
                <div class="h-6 w-20 rounded-lg bg-slate-100"></div>
              </div>
            }
          </div>
        } @else if (recentRegistrations().length === 0) {
          <!-- EMPTY STATE -->
          <div class="px-4 py-12 text-center sm:px-6 sm:py-14">
            <div
              class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600"
            >
              <mat-icon class="text-3xl">person_add</mat-icon>
            </div>

            <h3 class="mt-4 text-sm font-bold text-slate-800 sm:text-base">
              No registrations yet
            </h3>

            <p
              class="mx-auto mt-2 max-w-md text-xs leading-6 text-slate-500 sm:text-sm"
            >
              Your registration activity will appear here as people discover
              your events and complete their sign-up process. Once someone
              registers, you can review their contact details, ticket category,
              and registration reference from this section.
            </p>

            <div
              class="mx-auto mt-5 flex max-w-sm items-start gap-2 rounded-xl border border-violet-100 bg-violet-50/60 p-3 text-left"
            >
              <mat-icon class="mt-0.5 shrink-0 text-lg text-violet-600"
                >lightbulb</mat-icon
              >
              <p class="text-[11px] leading-5 text-violet-800 sm:text-xs">
                <span class="font-bold">Organizer tip:</span>
                Make sure your event information, registration details, and
                ticket availability are up to date before sharing your event.
              </p>
            </div>
          </div>
        } @else {
          <!-- REGISTRATION LIST INTRO -->
          <div
            class="flex flex-col gap-1 border-b border-slate-100 px-4 py-4 sm:px-5"
          >
            <h3 class="text-sm font-bold text-slate-800">
              Participant Activity Overview
            </h3>
            <p class="text-xs leading-5 text-slate-500 sm:text-sm">
              The following records show your latest registrations, including
              participant details, event information, ticket selections, and
              registration dates.
            </p>
          </div>

          <!-- MOBILE AND TABLET CARDS -->
          <div class="divide-y divide-slate-100 lg:hidden">
            @for (reg of recentRegistrations(); track reg.id) {
              <article
                class="min-w-0 space-y-4 p-4 transition-colors duration-200 hover:bg-violet-50/30 sm:p-5"
              >
                <!-- PARTICIPANT DETAILS -->
                <div class="flex min-w-0 items-start gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700"
                  >
                    <mat-icon>person</mat-icon>
                  </div>

                  <div class="min-w-0 flex-1">
                    <p
                      class="break-words text-sm font-bold leading-5 text-slate-900"
                    >
                      {{ reg.participantName }}
                    </p>
                    <p class="mt-1 break-all text-xs leading-5 text-slate-500">
                      {{ reg.participantEmail }}
                    </p>
                    <p class="mt-1 text-[10px] font-medium text-slate-400">
                      Registered participant
                    </p>
                  </div>

                  <span
                    class="max-w-[42%] shrink-0 break-all rounded-lg border border-violet-100 bg-violet-50 px-2.5 py-1.5 font-mono text-[10px] font-bold text-violet-700 sm:text-xs"
                  >
                    {{ reg.registrationCode }}
                  </span>
                </div>

                <!-- REGISTRATION INFORMATION -->
                <div
                  class="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3 sm:grid-cols-2 sm:gap-4 sm:p-4"
                >
                  <div class="min-w-0">
                    <p
                      class="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      Event
                    </p>
                    <a
                      [routerLink]="['/events', reg.eventId, 'manage']"
                      class="inline-flex min-h-6 max-w-full break-words text-xs font-bold leading-5 text-violet-700 transition-colors hover:text-violet-900 hover:underline sm:text-sm"
                    >
                      {{ reg.eventName }}
                    </a>
                    <p class="mt-1 text-[10px] leading-4 text-slate-400">
                      Open event management
                    </p>
                  </div>

                  <div class="min-w-0">
                    <p
                      class="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      Ticket Category
                    </p>
                    <p
                      class="break-words text-xs font-semibold leading-5 text-slate-700 sm:text-sm"
                    >
                      {{ reg.ticketCategoryName }}
                    </p>
                    <p class="mt-1 text-[10px] leading-4 text-slate-400">
                      Selected registration ticket
                    </p>
                  </div>

                  <div
                    class="min-w-0 border-t border-slate-200 pt-3 sm:col-span-2"
                  >
                    <p
                      class="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      Registered On
                    </p>
                    <div
                      class="flex items-center gap-2 text-xs font-semibold text-slate-600 sm:text-sm"
                    >
                      <mat-icon class="text-base text-slate-400"
                        >calendar_today</mat-icon
                      >
                      {{ reg.registeredAt.slice(0, 10) }}
                    </div>
                  </div>
                </div>
              </article>
            }
          </div>

          <!-- DESKTOP TABLE -->
          <div class="hidden overflow-x-auto lg:block">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr
                  class="border-b border-slate-100 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 xl:text-xs"
                >
                  <th class="whitespace-nowrap px-5 py-4">Registration ID</th>
                  <th class="px-5 py-4">Participant</th>
                  <th class="px-5 py-4">Event</th>
                  <th class="px-5 py-4">Ticket</th>
                  <th class="whitespace-nowrap px-5 py-4">Registered</th>
                </tr>
              </thead>

              <tbody class="divide-y divide-slate-100 text-sm">
                @for (reg of recentRegistrations(); track reg.id) {
                  <tr
                    class="transition-colors duration-200 hover:bg-violet-50/40"
                  >
                    <td class="whitespace-nowrap px-5 py-4">
                      <span
                        class="inline-flex rounded-lg border border-violet-100 bg-violet-50 px-2.5 py-1.5 font-mono text-xs font-bold text-violet-700"
                      >
                        {{ reg.registrationCode }}
                      </span>
                    </td>

                    <td class="min-w-0 px-5 py-4">
                      <p class="break-words font-bold text-slate-900">
                        {{ reg.participantName }}
                      </p>
                      <p class="mt-1 break-all text-xs text-slate-500">
                        {{ reg.participantEmail }}
                      </p>
                    </td>

                    <td class="max-w-[240px] px-5 py-4">
                      <a
                        [routerLink]="['/events', reg.eventId, 'manage']"
                        class="break-words font-semibold text-violet-700 transition-colors hover:text-violet-900 hover:underline"
                      >
                        {{ reg.eventName }}
                      </a>
                    </td>

                    <td class="max-w-[180px] px-5 py-4">
                      <span class="break-words text-slate-600">
                        {{ reg.ticketCategoryName }}
                      </span>
                    </td>

                    <td
                      class="whitespace-nowrap px-5 py-4 text-xs font-medium text-slate-500"
                    >
                      <span class="inline-flex items-center gap-2">
                        <mat-icon class="text-base text-slate-400"
                          >calendar_today</mat-icon
                        >
                        {{ reg.registeredAt.slice(0, 10) }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- FOOTER -->
          <div
            class="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div>
              <p class="text-[11px] font-semibold text-slate-600 sm:text-xs">
                Showing your latest participant registrations.
              </p>
              <p
                class="mt-1 text-[10px] leading-4 text-slate-400 sm:text-[11px]"
              >
                Use the event management link to review the associated event.
              </p>
            </div>

            <span
              class="inline-flex w-fit items-center gap-1.5 rounded-lg border border-violet-100 bg-violet-50 px-2.5 py-1.5 text-[11px] font-bold text-violet-700 sm:text-xs"
            >
              <mat-icon class="text-sm">groups</mat-icon>
              {{ recentRegistrations().length }} registrations
            </span>
          </div>
        }
      </section>
    </app-workspace-shell>
  `,
})
export class Dashboard implements OnInit {
  private readonly api = inject(ApiClient);

  protected readonly loading = signal(true);
  protected readonly errorMessage = signal("");
  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly upcomingEvents = signal<EventRecord[]>([]);
  protected readonly pastEvents = signal<EventRecord[]>([]);
  protected readonly recentRegistrations = signal<ParticipantRecord[]>([]);
  protected readonly period = signal<"upcoming" | "past">("upcoming");

  /**
   * WHAT:  Returns the events of the selected period.
   * WHY:   Tab switching without another request.
   * WHERE: Template.
   */
  protected displayedEvents(): EventRecord[] {
    return this.period() === "upcoming"
      ? this.upcomingEvents()
      : this.pastEvents();
  }

  /**
   * WHAT:  Switches Upcoming/Past.
   * WHY:   Loads the matching list.
   * WHERE: Tabs.
   */
  protected setPeriod(next: "upcoming" | "past"): void {
    this.period.set(next);
  }

  /**
   * WHAT:  Loads dashboard data.
   * WHY:   First render.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    await this.loadAll();
  }

  /**
   * WHAT:  Fetches summary, events and recent registrations together.
   * WHY:   Faster than sequential calls.
   * WHERE: ngOnInit, period change.
   */
  protected async loadAll(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set("");
    try {
      const [sumRes, upRes, pastRes, recRes] = await Promise.all([
        this.api.getDashboardSummary(),
        this.api.getDashboardEvents("upcoming"),
        this.api.getDashboardEvents("past"),
        this.api.getRecentRegistrations(),
      ]);
      this.summary.set(sumRes.summary);
      this.upcomingEvents.set(upRes.events);
      this.pastEvents.set(pastRes.events);
      this.recentRegistrations.set(recRes.registrations);
    } catch (err) {
      this.errorMessage.set(
        extractApiErrorMessage(err, "Failed to load dashboard data."),
      );
    } finally {
      this.loading.set(false);
    }
  }
}
