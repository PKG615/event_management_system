/**
 * FILE: Platform admin dashboard: overview, organizations, events, create event, contact inbox.
 */
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { DatePipe } from "@angular/common";
import { Router, RouterLink } from "@angular/router";
import { ApiClient, extractApiErrorMessage } from "../../core/api.client";
import { AuthStore } from "../../core/auth.store";
import type {
  AdminEventRow,
  AdminOrganizationRow,
  AdminOverview,
  AdminReport,
} from "../../../shared/models";

/**
 * WHAT:  Admin dashboard component.
 * WHY:   Moderation and support tools for the platform owner.
 * WHERE: Route "/admin" (guarded).
 */
@Component({
  selector: "app-admin-dashboard",
  imports: [RouterLink, MatIconModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Admin dashboard component. Why: Moderation and support tools for the platform owner. Used at: Route "/admin" (guarded). -->

    <div class="min-h-screen bg-[#F9FAFC] text-[#0F172A]">
      <!-- Admin Header -->

      <header
        class="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 shadow-sm shadow-slate-900/[0.2] backdrop-blur-2xl transition-all duration-300"
      >
        <div
          class="mx-auto flex max-w-[1300px] items-center justify-between gap-3 px-3 py-3 sm:px-6 sm:py-3.5 lg:px-8"
        >
          <!-- BRAND -->
          <div class="flex min-w-0 items-center gap-3 sm:gap-3.5">
            <div
              class="group flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 shadow-lg shadow-indigo-500/20 transition-all duration-300 hover:-translate-y-0.5 hover:rotate-3 hover:shadow-indigo-500/30 sm:h-11 sm:w-11 sm:rounded-2xl"
            >
              <mat-icon
                class="text-white transition-transform duration-300 group-hover:scale-110"
              >
                admin_panel_settings
              </mat-icon>
            </div>

            <div class="min-w-0">
              <p
                class="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg"
              >
                EventForge
              </p>

              <p
                class="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:block"
              >
                Platform Administration
              </p>
            </div>
          </div>

          <!-- ACTIONS -->
          <div class="flex shrink-0 items-center gap-2 sm:gap-3">
            <!-- PUBLIC DIRECTORY -->
            <a
              routerLink="/"
              class="group inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-2.5 text-xs font-semibold text-slate-600 transition-all duration-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95 sm:px-4 sm:text-sm"
            >
              <mat-icon
                class="!h-5 !w-5 !text-[19px] transition-transform duration-300 group-hover:-translate-y-0.5"
              >
                public
              </mat-icon>

              <span class="hidden sm:inline bg-red">Public Directory</span>
            </a>

            <!-- DIVIDER -->
            <div class="hidden h-7 w-px bg-slate-200 sm:block"></div>

            <!-- LOGOUT -->
            <button
              type="button"
              (click)="logout()"
              class="group inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 shadow-sm transition-all duration-200 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 hover:shadow-md hover:shadow-rose-500/5 active:scale-95 sm:px-4 sm:text-sm"
            >
              <mat-icon
                class="!h-5 !w-5 !text-[17px] transition-transform duration-300 group-hover:translate-x-0.5"
              >
                logout
              </mat-icon>

              <span class="hidden sm:inline">Admin Sign Out</span>
              <span class="sm:hidden">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main
        class="mx-auto max-w-[1300px] space-y-6 px-3 py-5 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 lg:py-10"
      >
        <!-- Page Heading -->

        <section
          class="relative isolate overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-indigo-50/50 p-4 shadow-sm shadow-slate-900/[0.03] sm:p-6 lg:p-8"
        >
          <!-- Decorative Background -->
          <div
            class="pointer-events-none absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-indigo-100/50 blur-3xl"
          ></div>
          <div
            class="pointer-events-none absolute -bottom-24 left-1/3 -z-10 h-48 w-48 rounded-full bg-violet-100/40 blur-3xl"
          ></div>

          <!-- TOP CONTENT -->
          <div
            class="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-start"
          >
            <!-- LEFT -->
            <div class="min-w-0">
              <div class="mb-4 flex flex-wrap items-center gap-2.5">
                <span class="relative flex h-2.5 w-2.5">
                  <span
                    class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50"
                  ></span>
                  <span
                    class="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"
                  ></span>
                </span>

                <span
                  class="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600 sm:text-[11px]"
                >
                  Platform Control Center
                </span>

                <span
                  class="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700"
                >
                  Admin Workspace
                </span>
              </div>

              <h1
                class="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl"
              >
                Admin Dashboard
              </h1>

              <p
                class="mt-2 max-w-2xl text-xs leading-6 text-slate-500 sm:text-sm sm:leading-7"
              >
                Welcome to your EventForge administration workspace. Manage
                organizations, oversee events, monitor registrations, and
                maintain complete visibility across your event management
                platform.
              </p>

              <!-- FEATURE TAGS -->
              <div class="mt-5 flex flex-wrap gap-2">
                <span
                  class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-[11px] font-semibold text-indigo-700"
                >
                  <mat-icon class="!text-sm">business</mat-icon>
                  Organizations
                </span>

                <span
                  class="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-[11px] font-semibold text-violet-700"
                >
                  <mat-icon class="!text-sm">event</mat-icon>
                  Events
                </span>

                <span
                  class="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-2 text-[11px] font-semibold text-sky-700"
                >
                  <mat-icon class="!text-sm">confirmation_number</mat-icon>
                  Registrations
                </span>

                <span
                  class="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700"
                >
                  <mat-icon class="!text-sm">monitoring</mat-icon>
                  Platform Activity
                </span>
              </div>
            </div>

            <!-- RIGHT ADMIN CARD -->
            <div
              class="flex w-full shrink-0 flex-col gap-3 sm:flex-row lg:w-auto lg:flex-col"
            >
              <div
                class="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-white/90 p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:min-w-[240px]"
              >
                <div
                  class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"
                >
                  <mat-icon>admin_panel_settings</mat-icon>
                </div>

                <div class="min-w-0">
                  <p
                    class="text-[10px] font-bold uppercase tracking-wider text-slate-400"
                  >
                    Current Access
                  </p>
                  <p class="truncate text-sm font-bold text-slate-800">
                    Platform Administrator
                  </p>
                  <p class="mt-0.5 text-[10px] font-medium text-indigo-500">
                    Full administrative workspace
                  </p>
                </div>

                <mat-icon class="ml-auto shrink-0 text-emerald-500"
                  >verified_user</mat-icon
                >
              </div>

              <!-- PLATFORM STATUS -->
              <div
                class="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3.5 transition-all duration-300 hover:border-emerald-200"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm"
                >
                  <mat-icon>shield</mat-icon>
                </div>

                <div>
                  <p
                    class="text-[10px] font-bold uppercase tracking-wider text-emerald-700/70"
                  >
                    Platform Status
                  </p>
                  <p class="text-sm font-bold text-emerald-700">
                    Administration Overview
                  </p>
                  <p class="mt-0.5 text-[10px] text-emerald-600">
                    Status monitoring workspace
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- DIVIDER -->
          <div
            class="my-6 h-px bg-gradient-to-r from-slate-200 via-indigo-100 to-transparent"
          ></div>

          <!-- BOTTOM INFORMATION -->
          <div class="relative grid grid-cols-1 gap-4 sm:grid-cols-3">
            <!-- ORGANIZATIONS -->
            <div
              class="group flex items-center gap-3 rounded-xl p-2 transition-all duration-300 hover:bg-white/80"
            >
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-transform duration-300 group-hover:scale-110"
              >
                <mat-icon>corporate_fare</mat-icon>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-800">
                  Organization Management
                </p>
                <p class="mt-0.5 text-[11px] text-slate-500">
                  Manage platform organizations
                </p>
              </div>
            </div>

            <!-- EVENTS -->
            <div
              class="group flex items-center gap-3 rounded-xl p-2 transition-all duration-300 hover:bg-white/80"
            >
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition-transform duration-300 group-hover:scale-110"
              >
                <mat-icon>event_available</mat-icon>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-800">
                  Event Administration
                </p>
                <p class="mt-0.5 text-[11px] text-slate-500">
                  Oversee event operations
                </p>
              </div>
            </div>

            <!-- REGISTRATIONS -->
            <div
              class="group flex items-center gap-3 rounded-xl p-2 transition-all duration-300 hover:bg-white/80"
            >
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 transition-transform duration-300 group-hover:scale-110"
              >
                <mat-icon>analytics</mat-icon>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-800">
                  Platform Insights
                </p>
                <p class="mt-0.5 text-[11px] text-slate-500">
                  Monitor registrations and activity
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- Error Message -->
        @if (errorMessage()) {
          <div
            class="group relative flex items-start gap-3 overflow-hidden rounded-2xl border border-rose-200/90 bg-gradient-to-r from-rose-50 via-white to-rose-50/70 p-4 text-sm text-rose-700 shadow-sm shadow-rose-900/[0.03] transition-all duration-300 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md hover:shadow-rose-500/10 sm:gap-4 sm:p-5"
          >
            <!-- LEFT ACCENT BORDER -->
            <div
              class="absolute inset-y-0 left-0 w-1 rounded-l-2xl bg-gradient-to-b from-rose-400 to-rose-600"
            ></div>

            <!-- DECORATIVE BACKGROUND -->
            <div
              class="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full bg-rose-100/60 blur-2xl transition-transform duration-500 group-hover:scale-150"
            ></div>

            <!-- ERROR ICON -->
            <div
              class="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:rotate-3"
            >
              <mat-icon class="!text-xl animate-pulse">
                error_outline
              </mat-icon>
            </div>

            <!-- ERROR CONTENT -->
            <div class="relative min-w-0 flex-1 pt-0.5">
              <p
                class="text-xs font-extrabold uppercase tracking-wider text-rose-700"
              >
                Something went wrong
              </p>

              <p
                class="mt-1 break-words text-xs leading-6 text-rose-600 sm:text-sm"
              >
                {{ errorMessage() }}
              </p>
            </div>

            <!-- STATUS INDICATOR -->
            <div
              class="relative hidden shrink-0 items-center gap-1.5 rounded-full border border-rose-200 bg-white/80 px-2.5 py-1 sm:inline-flex"
            >
              <span
                class="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500"
              ></span>
              <span
                class="text-[10px] font-bold uppercase tracking-wider text-rose-600"
              >
                Error
              </span>
            </div>
          </div>
        }

        <!-- Overview Metrics -->
        @if (overview(); as ov) {
          <section class="w-full space-y-4 sm:space-y-5">
            <!-- SECTION HEADER -->
            <div
              class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
            >
              <div class="flex items-start gap-3">
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 shadow-sm"
                >
                  <mat-icon>analytics</mat-icon>
                </div>

                <div>
                  <h2
                    class="text-base font-extrabold tracking-tight text-slate-900"
                  >
                    Platform Overview
                  </h2>
                  <p class="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                    Current platform statistics and operational insights
                  </p>
                </div>
              </div>

              <span
                class="inline-flex w-fit items-center gap-2 rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600 shadow-sm transition-all duration-300 hover:border-indigo-300 hover:shadow-md"
              >
                <span
                  class="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500"
                ></span>
                Overview
              </span>
            </div>

            <!-- STATISTICS GRID -->
            <div
              class="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4"
            >
              <!-- ORGANIZATIONS -->
              <div
                class="group relative isolate overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/[0.08] sm:p-5"
              >
                <div
                  class="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400 transition-transform duration-500 group-hover:scale-x-100"
                ></div>

                <div
                  class="absolute -right-10 -top-10 -z-10 h-28 w-28 rounded-full bg-indigo-50/70 blur-2xl transition-transform duration-500 group-hover:scale-150"
                ></div>

                <div class="flex items-center justify-between gap-2">
                  <div
                    class="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-indigo-600 group-hover:text-white"
                  >
                    <mat-icon>domain</mat-icon>
                  </div>

                  <span
                    class="rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-indigo-600"
                  >
                    Organizations
                  </span>
                </div>

                <div class="mt-6">
                  <p
                    class="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums transition-colors duration-300 group-hover:text-indigo-600"
                  >
                    {{ ov.activeOrganizations }}
                    <span class="text-base font-semibold text-slate-400">
                      / {{ ov.totalOrganizations }}
                    </span>
                  </p>

                  <div class="mt-2 flex items-center justify-between gap-2">
                    <p class="text-xs font-medium text-slate-500">
                      Active / Total
                    </p>
                    <span
                      class="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-600"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                      ></span>
                      Active
                    </span>
                  </div>
                </div>

                <div class="mt-4 h-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    class="h-full w-full origin-left rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-transform duration-700 group-hover:scale-x-105"
                  ></div>
                </div>
              </div>

              <!-- EVENTS -->
              <div
                class="group relative isolate overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl hover:shadow-violet-500/[0.08] sm:p-5"
              >
                <div
                  class="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-violet-500 via-indigo-500 to-violet-400 transition-transform duration-500 group-hover:scale-x-100"
                ></div>

                <div
                  class="absolute -right-10 -top-10 -z-10 h-28 w-28 rounded-full bg-violet-50/70 blur-2xl transition-transform duration-500 group-hover:scale-150"
                ></div>

                <div class="flex items-center justify-between gap-2">
                  <div
                    class="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-100 bg-violet-50 text-violet-600 shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3 group-hover:bg-violet-600 group-hover:text-white"
                  >
                    <mat-icon>event</mat-icon>
                  </div>

                  <span
                    class="rounded-lg border border-violet-100 bg-violet-50/70 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-violet-600"
                  >
                    Platform Events
                  </span>
                </div>

                <div class="mt-6">
                  <p
                    class="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums transition-colors duration-300 group-hover:text-violet-600"
                  >
                    {{ ov.publishedEvents }}
                    <span class="text-base font-semibold text-slate-400">
                      / {{ ov.totalEvents }}
                    </span>
                  </p>

                  <div class="mt-2 flex items-center justify-between gap-2">
                    <p class="text-xs font-medium text-slate-500">
                      Published / Total
                    </p>
                    <span
                      class="inline-flex items-center gap-1.5 text-[10px] font-bold text-violet-600"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full bg-violet-500"
                      ></span>
                      Published
                    </span>
                  </div>
                </div>

                <div class="mt-4 h-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    class="h-full w-full origin-left rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-transform duration-700 group-hover:scale-x-105"
                  ></div>
                </div>
              </div>

              <!-- REGISTRATIONS -->
              <div
                class="group relative isolate overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-sky-300 hover:shadow-xl hover:shadow-sky-500/[0.08] sm:p-5"
              >
                <div
                  class="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-sky-500 via-cyan-500 to-sky-400 transition-transform duration-500 group-hover:scale-x-100"
                ></div>

                <div
                  class="absolute -right-10 -top-10 -z-10 h-28 w-28 rounded-full bg-sky-50/70 blur-2xl transition-transform duration-500 group-hover:scale-150"
                ></div>

                <div class="flex items-center justify-between gap-2">
                  <div
                    class="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-sky-600 shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-sky-600 group-hover:text-white"
                  >
                    <mat-icon>groups</mat-icon>
                  </div>

                  <span
                    class="rounded-lg border border-sky-100 bg-sky-50/70 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-sky-600"
                  >
                    Registrations
                  </span>
                </div>

                <div class="mt-6">
                  <p
                    class="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums transition-colors duration-300 group-hover:text-sky-600"
                  >
                    {{ ov.totalRegistrations }}
                  </p>

                  <p class="mt-2 text-xs font-medium text-slate-500">
                    Total platform registrations
                  </p>
                </div>

                <div class="mt-4 flex items-center gap-2">
                  <mat-icon class="!text-base text-sky-500"
                    >trending_up</mat-icon
                  >
                  <span class="text-[10px] font-semibold text-sky-600">
                    Registration Overview
                  </span>
                </div>
              </div>

              <!-- REPORTED EVENTS -->
              <div
                class="group relative isolate overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-xl hover:shadow-amber-500/[0.08] sm:p-5"
              >
                <div
                  class="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-400 transition-transform duration-500 group-hover:scale-x-100"
                ></div>

                <div
                  class="absolute -right-10 -top-10 -z-10 h-28 w-28 rounded-full bg-amber-50/70 blur-2xl transition-transform duration-500 group-hover:scale-150"
                ></div>

                <div class="flex items-center justify-between gap-2">
                  <div
                    class="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-100 bg-amber-50 text-amber-600 shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3 group-hover:bg-amber-500 group-hover:text-white"
                  >
                    <mat-icon>flag</mat-icon>
                  </div>

                  <span
                    class="rounded-lg border border-amber-100 bg-amber-50/70 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-amber-600"
                  >
                    Reported Events
                  </span>
                </div>

                <div class="mt-6">
                  <p
                    class="text-3xl font-extrabold tracking-tight text-amber-600 tabular-nums transition-transform duration-300 group-hover:scale-105 group-hover:origin-left"
                  >
                    {{ ov.reportedEventsCount }}
                  </p>

                  <p class="mt-2 text-xs font-medium text-slate-500">
                    Events requiring attention
                  </p>
                </div>

                <div class="mt-4 flex items-center gap-2">
                  <mat-icon class="!text-base text-amber-500"
                    >priority_high</mat-icon
                  >
                  <span class="text-[10px] font-semibold text-amber-600">
                    Report Monitoring
                  </span>
                </div>
              </div>
            </div>
          </section>
        }

        <!-- Create Platform Event -->

        <section
          class="group relative isolate overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-indigo-200 hover:shadow-lg sm:rounded-3xl sm:p-6 lg:p-7"
        >
          <!-- DECORATIVE BACKGROUND -->
          <div
            class="pointer-events-none absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-indigo-50/70 blur-3xl"
          ></div>

          <!-- HEADER -->
          <div
            class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
          >
            <div class="flex min-w-0 items-start gap-3">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 shadow-sm transition-all duration-300 hover:scale-110 hover:rotate-3"
              >
                <mat-icon>add_circle</mat-icon>
              </div>

              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <h2
                    class="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg"
                  >
                    Create Platform Event
                  </h2>
                  <span
                    class="rounded-full border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-600"
                  >
                    Event Management
                  </span>
                </div>

                <p
                  class="mt-1 max-w-2xl text-xs leading-6 text-slate-500 sm:text-sm"
                >
                  Create an event for an active organization and optionally
                  publish it to the public directory.
                </p>
              </div>
            </div>

            <span
              class="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500"
            >
              <mat-icon class="!text-base text-indigo-500"
                >edit_calendar</mat-icon
              >
              Event Setup
            </span>
          </div>

          <!-- FORM -->
          <form
            class="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5"
            (submit)="$event.preventDefault(); createEvent()"
          >
            <!-- ORGANIZATION -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500">business</mat-icon>
                Organization <span class="text-rose-500">*</span>
              </label>

              <select
                required
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:text-rose-500 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                [value]="eventDraft().organizationId"
                (change)="setEventDraft('organizationId', $event)"
              >
                <option value="">Select active organization</option>
                @for (org of organizations(); track org.id) {
                  @if (org.status === "active") {
                    <option [value]="org.id">{{ org.name }}</option>
                  }
                }
              </select>
              <p class="text-[10px] text-slate-400">
                Select an active organization.
              </p>
            </div>

            <!-- EVENT NAME -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500">event</mat-icon>
                Event Name <span class="text-rose-500">*</span>
              </label>

              <input
                type="text"
                required
                minlength="3"
                maxlength="120"
                autocomplete="off"
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                placeholder="Enter event name"
                [value]="eventDraft().name"
                (input)="setEventDraft('name', $event)"
              />
              <p class="text-[10px] text-slate-400">Minimum 3 characters.</p>
            </div>

            <!-- CATEGORY -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500">category</mat-icon>
                Event Category <span class="text-rose-500">*</span>
              </label>

              <input
                type="text"
                required
                minlength="2"
                maxlength="60"
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                placeholder="Technology, Business, Workshop"
                [value]="eventDraft().category"
                (input)="setEventDraft('category', $event)"
              />
            </div>

            <!-- EVENT DATE -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500"
                  >calendar_today</mat-icon
                >
                Event Date <span class="text-rose-500">*</span>
              </label>

              <input
                type="date"
                required
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                [value]="eventDraft().eventDate"
                (input)="setEventDraft('eventDate', $event)"
              />
            </div>

            <!-- START TIME -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500">schedule</mat-icon>
                Start Time <span class="text-rose-500">*</span>
              </label>

              <input
                type="time"
                required
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                [value]="eventDraft().startTime"
                (input)="setEventDraft('startTime', $event)"
              />
            </div>

            <!-- END TIME -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500"
                  >access_time</mat-icon
                >
                End Time <span class="text-rose-500">*</span>
              </label>

              <input
                type="time"
                required
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                [value]="eventDraft().endTime"
                (input)="setEventDraft('endTime', $event)"
              />
            </div>

            <!-- VENUE -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500"
                  >location_on</mat-icon
                >
                Venue / Location <span class="text-rose-500">*</span>
              </label>

              <input
                type="text"
                required
                minlength="3"
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                placeholder="Enter venue or location"
                [value]="eventDraft().venueOrLocation"
                (input)="setEventDraft('venueOrLocation', $event)"
              />
            </div>

            <!-- EVENT MODE -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500">language</mat-icon>
                Event Mode <span class="text-rose-500">*</span>
              </label>

              <select
                required
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                [value]="eventDraft().mode"
                (change)="setEventDraft('mode', $event)"
              >
                <option value="offline">Offline</option>
                <option value="online">Online</option>
              </select>
            </div>

            <!-- BANNER URL -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500">image</mat-icon>
                Banner Image URL
              </label>

              <input
                type="url"
                maxlength="2048"
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                placeholder="https://example.com/banner.jpg"
                [value]="eventDraft().bannerUrl"
                (input)="setEventDraft('bannerUrl', $event)"
              />
              <p class="text-[10px] text-slate-400">
                Optional. Enter a valid URL.
              </p>
            </div>

            <!-- LOGO URL -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500"
                  >branding_watermark</mat-icon
                >
                Event Logo URL
              </label>

              <input
                type="url"
                maxlength="2048"
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                placeholder="https://example.com/logo.png"
                [value]="eventDraft().eventLogoUrl"
                (input)="setEventDraft('eventLogoUrl', $event)"
              />
              <p class="text-[10px] text-slate-400">
                Optional. Enter a valid URL.
              </p>
            </div>

            <!-- ORGANIZER -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500">person</mat-icon>
                Organizer Details <span class="text-rose-500">*</span>
              </label>

              <input
                type="text"
                required
                minlength="2"
                maxlength="120"
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                placeholder="Enter organizer details"
                [value]="eventDraft().organizerDetails"
                (input)="setEventDraft('organizerDetails', $event)"
              />
            </div>

            <!-- CONTACT -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500"
                  >contact_phone</mat-icon
                >
                Contact Information <span class="text-rose-500">*</span>
              </label>

              <input
                type="text"
                required
                minlength="5"
                maxlength="120"
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                placeholder="Email or phone number"
                [value]="eventDraft().contactInformation"
                (input)="setEventDraft('contactInformation', $event)"
              />
            </div>

            <!-- MAX REGISTRATIONS -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500">groups</mat-icon>
                Maximum Registrations <span class="text-rose-500">*</span>
              </label>

              <input
                type="number"
                required
                min="1"
                step="1"
                max="1000000"
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                placeholder="Enter registration limit"
                [value]="eventDraft().maxRegistrations"
                (input)="setEventDraft('maxRegistrations', $event)"
              />
              <p class="text-[10px] text-slate-400">Minimum value: 1</p>
            </div>

            <!-- TICKET QUANTITY -->
            <div class="min-w-0 space-y-1.5">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500"
                  >confirmation_number</mat-icon
                >
                Ticket Quantity <span class="text-rose-500">*</span>
              </label>

              <input
                type="number"
                required
                min="1"
                step="1"
                max="1000000"
                class="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                placeholder="Enter ticket quantity"
                [value]="eventDraft().ticketQuantity"
                (input)="setEventDraft('ticketQuantity', $event)"
              />
              <p class="text-[10px] text-slate-400">Minimum value: 1</p>
            </div>

            <!-- DESCRIPTION -->
            <div class="min-w-0 space-y-1.5 sm:col-span-2">
              <label
                class="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <mat-icon class="!text-base text-indigo-500"
                  >description</mat-icon
                >
                Event Description <span class="text-rose-500">*</span>
              </label>

              <textarea
                required
                minlength="20"
                maxlength="2000"
                class="w-full min-w-0 resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 invalid:border-rose-300 invalid:focus:border-rose-500 invalid:focus:ring-rose-500/10"
                rows="4"
                placeholder="Describe your event, objectives and key highlights..."
                [value]="eventDraft().description"
                (input)="setEventDraft('description', $event)"
              ></textarea>

              <p class="text-[10px] text-slate-400">
                Minimum 20 characters. Maximum 2000 characters.
              </p>
            </div>

            <!-- FORM FOOTER -->
            <div
              class="flex flex-col gap-4 border-t border-slate-200 pt-5 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <!-- PUBLISH -->
              <label
                class="group/check flex w-fit cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 transition-all duration-300 hover:border-indigo-200 hover:bg-indigo-50/50"
              >
                <input
                  type="checkbox"
                  class="h-4 w-4 cursor-pointer rounded border-slate-300 accent-indigo-600 transition-transform duration-200 checked:scale-110"
                  [checked]="eventDraft().publish"
                  (change)="setEventDraft('publish', $event)"
                />

                <span>
                  <span
                    class="block text-xs font-bold text-slate-700 group-hover/check:text-indigo-700"
                  >
                    Publish immediately
                  </span>
                  <span class="mt-0.5 block text-[10px] text-slate-500">
                    Make the event available in the public directory
                  </span>
                </span>
              </label>

              <!-- SUBMIT -->
              <button
                type="submit"
                [disabled]="creatingEvent()"
                class="group relative inline-flex min-h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-indigo-500 bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition-all duration-300 hover:-translate-y-1 hover:border-violet-400 hover:from-indigo-500 hover:to-violet-700 hover:shadow-xl hover:shadow-indigo-500/30 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:w-auto"
              >
                <span
                  class="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                ></span>

                <mat-icon
                  class="relative !text-lg transition-transform duration-300 group-hover:rotate-90"
                >
                  add
                </mat-icon>

                <span class="relative">
                  {{ creatingEvent() ? "Creating…" : "Create event" }}
                </span>

                <mat-icon
                  class="relative !text-base transition-transform duration-300 group-hover:translate-x-1"
                >
                  arrow_forward
                </mat-icon>
              </button>
            </div>
          </form>
        </section>

        <!-- Reported Events -->

        <section
          class="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg"
        >
          <!-- Decorative top accent -->
          <div
            class="h-1 w-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-400"
          ></div>

          <!-- Section Header -->
          <div
            class="flex flex-col gap-4 border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/70 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
          >
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100 transition duration-300 group-hover:scale-105 group-hover:rotate-3"
              >
                <mat-icon>flag</mat-icon>
              </div>

              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h2
                    class="text-base font-bold tracking-tight text-slate-900 sm:text-lg"
                  >
                    Reported Events
                  </h2>
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-rose-600 ring-1 ring-rose-100"
                  >
                    <span
                      class="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500"
                    ></span>
                    Moderation
                  </span>
                </div>

                <p class="mt-1 text-xs text-slate-500 sm:text-sm">
                  <span class="font-semibold text-rose-600">{{
                    pendingReports()
                  }}</span>
                  open report(s) requiring attention
                </p>
              </div>
            </div>

            <!-- Filters -->
            <div
              class="flex w-full gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 lg:w-auto lg:justify-end"
            >
              @for (
                f of [
                  ["open", "Open"],
                  ["all", "All"],
                  ["dismissed", "Dismissed"],
                  ["action_taken", "Action taken"],
                ];
                track f[0]
              ) {
                <button
                  type="button"
                  (click)="setReportFilter($any(f[0]))"
                  [attr.aria-pressed]="reportFilter() === f[0]"
                  class="shrink-0 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:px-4"
                  [class]="
                    reportFilter() === f[0]
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-200'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
                  "
                >
                  {{ f[1] }}
                </button>
              }
            </div>
          </div>

          <!-- Empty State -->
          @if (reports().length === 0) {
            <div
              class="flex flex-col items-center justify-center px-4 py-14 text-center sm:py-16"
            >
              <div
                class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 ring-1 ring-slate-100"
              >
                <mat-icon class="!h-8 !w-8 !text-[32px]">flag</mat-icon>
              </div>

              <h3 class="text-sm font-bold text-slate-800">No reports found</h3>

              <p
                class="mt-1 max-w-xs text-xs leading-5 text-slate-500 sm:text-sm"
              >
                No reports are available in this selected filter.
              </p>
            </div>
          } @else {
            <!-- Reports List -->
            <ul class="divide-y divide-slate-100">
              @for (report of reports(); track report.id) {
                <li
                  class="group/item relative flex flex-col gap-4 px-4 py-5 transition-all duration-300 hover:bg-slate-50/80 sm:px-6 sm:py-6 xl:flex-row xl:items-start xl:justify-between"
                >
                  <!-- Report Information -->
                  <div class="min-w-0 flex-1 space-y-3">
                    <!-- Event Name & Status -->
                    <div class="flex flex-col gap-2">
                      <div class="flex flex-wrap items-center gap-2">
                        <h3
                          class="break-words text-sm font-bold text-slate-900 transition-colors group-hover/item:text-indigo-700 sm:text-base"
                        >
                          {{ report.eventName }}
                        </h3>

                        <span
                          class="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-100"
                        >
                          {{ report.category }}
                        </span>

                        <span
                          class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ring-1"
                          [class]="
                            report.status === 'pending'
                              ? 'bg-amber-50 text-amber-700 ring-amber-100'
                              : report.status === 'reviewing'
                                ? 'bg-sky-50 text-sky-700 ring-sky-100'
                                : report.status === 'dismissed'
                                  ? 'bg-slate-100 text-slate-600 ring-slate-200'
                                  : 'bg-rose-50 text-rose-700 ring-rose-100'
                          "
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full"
                            [class]="
                              report.status === 'pending'
                                ? 'bg-amber-500'
                                : report.status === 'reviewing'
                                  ? 'bg-sky-500'
                                  : report.status === 'dismissed'
                                    ? 'bg-slate-400'
                                    : 'bg-rose-500'
                            "
                          ></span>
                          {{ report.status }}
                        </span>
                      </div>
                    </div>

                    <!-- Report Metadata -->
                    <div
                      class="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 sm:p-4"
                    >
                      <div
                        class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500"
                      >
                        <span class="inline-flex min-w-0 items-center gap-1.5">
                          <mat-icon class="!h-4 !w-4 !text-base text-slate-400"
                            >business</mat-icon
                          >
                          <span class="break-words">{{
                            report.organizationName
                          }}</span>
                        </span>

                        <span class="inline-flex items-center gap-1.5">
                          <mat-icon class="!h-4 !w-4 !text-base text-slate-400"
                            >event</mat-icon
                          >
                          {{ report.eventStatus }}
                        </span>
                      </div>

                      <div
                        class="flex min-w-0 items-start gap-1.5 text-xs text-slate-500"
                      >
                        <mat-icon
                          class="!h-4 !w-4 shrink-0 !text-base text-slate-400"
                          >person</mat-icon
                        >
                        <span class="break-all">{{
                          report.reporterEmail
                        }}</span>
                      </div>

                      <div
                        class="flex items-center gap-1.5 text-xs text-slate-500"
                      >
                        <mat-icon class="!h-4 !w-4 !text-base text-slate-400"
                          >schedule</mat-icon
                        >
                        <span
                          >Reported
                          {{ report.createdAt | date: "medium" }}</span
                        >
                      </div>
                    </div>

                    <!-- Report Reason -->
                    <div
                      class="rounded-xl border border-rose-100/80 bg-rose-50/40 p-3 sm:p-4"
                    >
                      <p
                        class="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-600"
                      >
                        <mat-icon class="!h-4 !w-4 !text-base"
                          >description</mat-icon
                        >
                        Report Reason
                      </p>

                      <p
                        class="break-words text-xs leading-6 text-slate-700 sm:text-sm"
                      >
                        {{ report.reason }}
                      </p>
                    </div>

                    <!-- Review Information -->
                    @if (report.reviewedAt) {
                      <div
                        class="flex items-start gap-2 rounded-lg bg-emerald-50/70 p-3 text-xs text-emerald-700"
                      >
                        <mat-icon class="!h-4 !w-4 shrink-0 !text-base"
                          >verified</mat-icon
                        >

                        <div class="min-w-0">
                          <p class="font-semibold">
                            Reviewed {{ report.reviewedAt | date: "medium" }}
                          </p>

                          @if (report.reviewNote) {
                            <p
                              class="mt-1 break-words leading-5 text-emerald-700/80"
                            >
                              {{ report.reviewNote }}
                            </p>
                          }
                        </div>
                      </div>
                    }
                  </div>

                  <!-- Action Buttons -->
                  @if (
                    report.status === "pending" || report.status === "reviewing"
                  ) {
                    <div
                      class="flex w-full flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap xl:w-auto xl:shrink-0 xl:flex-col xl:items-stretch xl:border-0 xl:pt-0"
                    >
                      <p
                        class="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                      >
                        Report Actions
                      </p>

                      @if (report.status === "pending") {
                        <button
                          type="button"
                          (click)="reviewReport(report.id, 'reviewing')"
                          class="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-700 transition-all duration-200 hover:border-indigo-400 hover:bg-indigo-100 hover:shadow-sm active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 xl:min-w-[170px]"
                        >
                          <mat-icon class="!h-4 !w-4 !text-base"
                            >visibility</mat-icon
                          >
                          Mark reviewing
                        </button>
                      }

                      <button
                        type="button"
                        (click)="reviewReport(report.id, 'dismissed')"
                        class="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 active:scale-95 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 xl:min-w-[170px]"
                      >
                        <mat-icon class="!h-4 !w-4 !text-base">close</mat-icon>
                        Dismiss
                      </button>

                      @if (report.eventStatus !== "taken_down") {
                        <button
                          type="button"
                          (click)="takedownFromReport(report)"
                          class="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-rose-200 transition-all duration-200 hover:-translate-y-0.5 hover:from-rose-700 hover:to-red-700 hover:shadow-md active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 xl:min-w-[170px]"
                        >
                          <mat-icon class="!h-4 !w-4 !text-base"
                            >delete_forever</mat-icon
                          >
                          Take down event
                        </button>
                      }
                    </div>
                  }
                </li>
              }
            </ul>
          }
        </section>

        <!-- Contact Inbox -->

        <section
          class="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg"
        >
          <!-- Top Accent -->
          <div
            class="h-1 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400"
          ></div>

          <!-- Header -->
          <div
            class="flex flex-col gap-4 border-b border-slate-100 bg-gradient-to-br from-white to-indigo-50/30 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
          >
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 transition-all duration-300 group-hover:scale-105 group-hover:-rotate-3"
              >
                <mat-icon>mail</mat-icon>
              </div>

              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h2
                    class="text-base font-bold tracking-tight text-slate-900 sm:text-lg"
                  >
                    Contact Messages
                  </h2>

                  <span
                    class="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-indigo-600 ring-1 ring-indigo-100"
                  >
                    Inbox
                  </span>
                </div>

                <div
                  class="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500"
                >
                  <span class="inline-flex items-center gap-1.5">
                    <span
                      class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
                    ></span>
                    <span class="font-semibold text-indigo-600">{{
                      unreadContactMessages()
                    }}</span>
                    new messages
                  </span>

                  <span class="text-slate-300">•</span>

                  <span> {{ contactMessages().length }} loaded </span>
                </div>
              </div>
            </div>

            <!-- Refresh Button -->
            <button
              type="button"
              (click)="loadContactMessages()"
              class="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 hover:shadow-md active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:w-auto"
            >
              <mat-icon class="!h-4 !w-4 !text-base">refresh</mat-icon>
              Refresh Messages
            </button>
          </div>

          <!-- Empty State -->
          @if (contactMessages().length === 0) {
            <div
              class="flex flex-col items-center justify-center px-4 py-14 text-center sm:py-16"
            >
              <div
                class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-400 ring-1 ring-indigo-100"
              >
                <mat-icon class="!h-8 !w-8 !text-[32px]"
                  >mark_email_read</mat-icon
                >
              </div>

              <h3 class="text-sm font-bold text-slate-800">
                Your inbox is empty
              </h3>

              <p
                class="mt-1 max-w-xs text-xs leading-5 text-slate-500 sm:text-sm"
              >
                No contact messages have been received yet. New messages will
                appear here.
              </p>
            </div>
          } @else {
            <!-- Messages List -->
            <div class="divide-y divide-slate-100">
              @for (message of contactMessages(); track message.id) {
                <article
                  class="group/message relative space-y-4 px-4 py-5 transition-all duration-300 hover:bg-slate-50/80 sm:px-6 sm:py-6"
                >
                  <!-- Message Header -->
                  <div
                    class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div class="flex min-w-0 flex-1 items-start gap-3">
                      <div
                        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-600 ring-1 ring-indigo-100 transition duration-300 group-hover/message:scale-105"
                      >
                        <mat-icon>person</mat-icon>
                      </div>

                      <div class="min-w-0 flex-1">
                        <h3
                          class="break-words text-sm font-bold text-slate-900 transition-colors group-hover/message:text-indigo-700 sm:text-base"
                        >
                          {{ message.subject }}
                        </h3>

                        <div
                          class="mt-1.5 flex min-w-0 flex-col gap-1.5 text-xs text-slate-500 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2"
                        >
                          <span class="inline-flex items-center gap-1.5">
                            <mat-icon
                              class="!h-4 !w-4 !text-base text-slate-400"
                              >account_circle</mat-icon
                            >
                            <span class="break-words">{{ message.name }}</span>
                          </span>

                          <span class="hidden text-slate-300 sm:inline">•</span>

                          <a
                            class="inline-flex min-w-0 items-center gap-1.5 break-all text-indigo-600 transition-colors hover:text-indigo-800 hover:underline"
                            [href]="'mailto:' + message.email"
                          >
                            <mat-icon class="!h-4 !w-4 shrink-0 !text-base"
                              >email</mat-icon
                            >
                            {{ message.email }}
                          </a>
                        </div>
                      </div>
                    </div>

                    <!-- Status -->
                    <span
                      class="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide ring-1"
                      [class]="
                        message.status === 'new'
                          ? 'bg-sky-50 text-sky-700 ring-sky-100'
                          : message.status === 'read'
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                            : 'bg-slate-100 text-slate-600 ring-slate-200'
                      "
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        [class]="
                          message.status === 'new'
                            ? 'bg-sky-500'
                            : message.status === 'read'
                              ? 'bg-emerald-500'
                              : 'bg-slate-400'
                        "
                      ></span>
                      {{ message.status }}
                    </span>
                  </div>

                  <!-- Message Content -->
                  <div
                    class="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 sm:p-4"
                  >
                    <div
                      class="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      <mat-icon class="!h-4 !w-4 !text-base">chat</mat-icon>
                      Message Content
                    </div>

                    <p
                      class="whitespace-pre-wrap break-words text-xs leading-6 text-slate-700 sm:text-sm"
                    >
                      {{ message.message }}
                    </p>
                  </div>

                  <!-- Footer -->
                  <div
                    class="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <time
                      class="inline-flex items-center gap-1.5 text-[11px] text-slate-500"
                    >
                      <mat-icon class="!h-4 !w-4 !text-base text-slate-400"
                        >schedule</mat-icon
                      >
                      {{ message.createdAt | date: "medium" }}
                    </time>

                    <!-- Actions -->
                    <div
                      class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap"
                    >
                      @if (message.status === "new") {
                        <button
                          type="button"
                          (click)="setContactMessageStatus(message.id, 'read')"
                          class="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-700 transition-all duration-200 hover:border-indigo-400 hover:bg-indigo-100 hover:shadow-sm active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:flex-none"
                        >
                          <mat-icon class="!h-4 !w-4 !text-base"
                            >mark_email_read</mat-icon
                          >
                          Mark as read
                        </button>
                      }

                      @if (message.status !== "archived") {
                        <button
                          type="button"
                          (click)="
                            setContactMessageStatus(message.id, 'archived')
                          "
                          class="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 active:scale-95 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 sm:flex-none"
                        >
                          <mat-icon class="!h-4 !w-4 !text-base"
                            >archive</mat-icon
                          >
                          Archive
                        </button>
                      }
                    </div>
                  </div>
                </article>
              }
            </div>
          }
        </section>

        <!-- Organizations -->

        <section
          class="group relative w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg"
        >
          <!-- Top Accent -->
          <div
            class="h-1 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400"
          ></div>

          <!-- Header -->
          <div
            class="flex flex-col gap-4 border-b border-slate-100 bg-gradient-to-br from-white to-indigo-50/30 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
          >
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 transition-all duration-300 group-hover:scale-105 group-hover:-rotate-3"
              >
                <mat-icon>corporate_fare</mat-icon>
              </div>

              <div class="min-w-0">
                <h2
                  class="text-base font-bold tracking-tight text-slate-900 sm:text-lg"
                >
                  All Organizations
                </h2>
                <p class="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                  Manage organization access and account status
                </p>
              </div>
            </div>

            <span
              class="inline-flex w-fit items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700"
            >
              <mat-icon class="!h-4 !w-4 !text-base"
                >admin_panel_settings</mat-icon
              >
              Organization Management
            </span>
          </div>

          <!-- Desktop Table: Large screens -->
          <div class="hidden overflow-x-auto lg:block">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr
                  class="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 xl:text-[11px]"
                >
                  <th class="px-4 py-4 font-bold xl:px-5">Organization</th>
                  <th class="px-4 py-4 font-bold xl:px-5">Contact</th>
                  <th class="px-4 py-4 font-bold xl:px-5">Events</th>
                  <th class="px-4 py-4 font-bold xl:px-5">Registrations</th>
                  <th class="px-4 py-4 font-bold xl:px-5">Status</th>
                  <th class="px-4 py-4 text-right font-bold xl:px-5">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody class="divide-y divide-slate-100 text-sm">
                @for (org of organizations(); track org.id) {
                  <tr
                    class="transition-colors duration-200 hover:bg-indigo-50/30"
                  >
                    <!-- Organization -->
                    <td class="px-4 py-4 xl:px-5">
                      <div class="flex min-w-0 items-center gap-3">
                        <div
                          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold uppercase text-indigo-700 ring-1 ring-indigo-100"
                        >
                          {{ org.name.charAt(0) }}
                        </div>

                        <div class="min-w-0">
                          <p class="break-words font-semibold text-slate-900">
                            {{ org.name }}
                          </p>
                          <p
                            class="mt-1 max-w-[200px] truncate text-xs text-slate-500"
                          >
                            {{ org.email }}
                          </p>
                        </div>
                      </div>
                    </td>

                    <!-- Contact -->
                    <td class="px-4 py-4 xl:px-5">
                      <div class="space-y-1.5">
                        <p
                          class="text-xs font-medium tabular-nums text-slate-600"
                        >
                          {{ org.phone }}
                        </p>

                        @if (org.emailVerified === false) {
                          <span
                            class="inline-flex rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-100"
                          >
                            Email not verified
                          </span>
                        }
                      </div>
                    </td>

                    <!-- Events -->
                    <td
                      class="px-4 py-4 font-semibold tabular-nums text-slate-700 xl:px-5"
                    >
                      {{ org.eventCount }}
                    </td>

                    <!-- Registrations -->
                    <td
                      class="px-4 py-4 font-semibold tabular-nums text-slate-700 xl:px-5"
                    >
                      {{ org.registrationCount }}
                    </td>

                    <!-- Status -->
                    <td class="px-4 py-4 xl:px-5">
                      @if (org.status === "active") {
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700"
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                          ></span>
                          Active
                        </span>
                      } @else {
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10px] font-bold text-rose-700"
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-rose-500"
                          ></span>
                          Deactivated
                        </span>
                      }
                    </td>

                    <!-- Actions -->
                    <td class="px-4 py-4 xl:px-5">
                      <div class="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          (click)="openOrg(org.id)"
                          class="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 transition-all duration-200 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                        >
                          <mat-icon class="!h-4 !w-4 !text-base"
                            >badge</mat-icon
                          >
                          View / Edit
                        </button>

                        @if (org.status === "active") {
                          <button
                            type="button"
                            (click)="manageOrg(org.id, '/dashboard')"
                            class="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-95 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
                          >
                            <mat-icon class="!h-4 !w-4 !text-base"
                              >manage_accounts</mat-icon
                            >
                            Manage
                          </button>
                        }

                        @if (org.status === "active") {
                          <button
                            type="button"
                            (click)="toggleOrgStatus(org.id, 'deactivated')"
                            class="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700 transition-all duration-200 hover:border-rose-300 hover:bg-rose-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
                          >
                            <mat-icon class="!h-4 !w-4 !text-base"
                              >block</mat-icon
                            >
                            Deactivate
                          </button>
                        } @else {
                          <button
                            type="button"
                            (click)="toggleOrgStatus(org.id, 'active')"
                            class="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700 transition-all duration-200 hover:border-emerald-300 hover:bg-emerald-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                          >
                            <mat-icon class="!h-4 !w-4 !text-base"
                              >check_circle</mat-icon
                            >
                            Activate
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Mobile & Tablet Cards -->
          <div class="divide-y divide-slate-100 lg:hidden">
            @for (org of organizations(); track org.id) {
              <article
                class="space-y-4 px-4 py-5 transition-colors duration-200 hover:bg-slate-50/70 sm:px-6"
              >
                <!-- Organization Identity -->
                <div class="flex min-w-0 items-start justify-between gap-3">
                  <div class="flex min-w-0 items-center gap-3">
                    <div
                      class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-base font-bold uppercase text-indigo-700 ring-1 ring-indigo-100"
                    >
                      {{ org.name.charAt(0) }}
                    </div>

                    <div class="min-w-0">
                      <h3 class="break-words text-sm font-bold text-slate-900">
                        {{ org.name }}
                      </h3>
                      <p class="mt-1 break-all text-xs text-slate-500">
                        {{ org.email }}
                      </p>
                    </div>
                  </div>

                  @if (org.status === "active") {
                    <span
                      class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                      ></span>
                      Active
                    </span>
                  } @else {
                    <span
                      class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700"
                    >
                      <span class="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
                      Deactivated
                    </span>
                  }
                </div>

                <!-- Organization Details -->
                <div
                  class="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3 sm:grid-cols-4 sm:p-4"
                >
                  <div class="col-span-2 min-w-0 sm:col-span-2">
                    <p
                      class="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      Contact
                    </p>
                    <p class="break-all text-xs font-medium text-slate-700">
                      {{ org.phone }}
                    </p>

                    @if (org.emailVerified === false) {
                      <span
                        class="mt-1.5 inline-flex rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-100"
                      >
                        Email not verified
                      </span>
                    }
                  </div>

                  <div>
                    <p
                      class="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      Events
                    </p>
                    <p class="text-lg font-bold tabular-nums text-slate-900">
                      {{ org.eventCount }}
                    </p>
                  </div>

                  <div>
                    <p
                      class="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      Registrations
                    </p>
                    <p class="text-lg font-bold tabular-nums text-slate-900">
                      {{ org.registrationCount }}
                    </p>
                  </div>
                </div>

                <!-- Actions -->
                <div
                  class="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:grid-cols-2"
                >
                  <button
                    type="button"
                    (click)="openOrg(org.id)"
                    class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  >
                    <mat-icon class="!h-4 !w-4 !text-base">badge</mat-icon>
                    View / Edit
                  </button>

                  @if (org.status === "active") {
                    <button
                      type="button"
                      (click)="manageOrg(org.id, '/dashboard')"
                      class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
                    >
                      <mat-icon class="!h-4 !w-4 !text-base"
                        >manage_accounts</mat-icon
                      >
                      Manage
                    </button>
                  }

                  @if (org.status === "active") {
                    <button
                      type="button"
                      (click)="toggleOrgStatus(org.id, 'deactivated')"
                      class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 transition-all duration-200 hover:border-rose-300 hover:bg-rose-100 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
                    >
                      <mat-icon class="!h-4 !w-4 !text-base">block</mat-icon>
                      Deactivate
                    </button>
                  } @else {
                    <button
                      type="button"
                      (click)="toggleOrgStatus(org.id, 'active')"
                      class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700 transition-all duration-200 hover:border-emerald-300 hover:bg-emerald-100 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                    >
                      <mat-icon class="!h-4 !w-4 !text-base"
                        >check_circle</mat-icon
                      >
                      Activate
                    </button>
                  }
                </div>
              </article>
            }
          </div>

          <!-- Footer -->
          <div
            class="flex flex-col gap-1 border-t border-slate-100 bg-slate-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <p class="text-[11px] font-medium text-slate-500">
              Organization account controls
            </p>
            <p class="text-[10px] text-slate-400">
              Access and status management
            </p>
          </div>
        </section>

        <!-- Platform Events -->

        <section
          class="group relative w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg"
        >
          <!-- Top Accent -->
          <div
            class="h-1 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400"
          ></div>

          <!-- Header -->
          <div
            class="flex flex-col gap-4 border-b border-slate-100 bg-gradient-to-br from-white to-indigo-50/30 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
          >
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 transition-all duration-300 group-hover:scale-105 group-hover:-rotate-3"
              >
                <mat-icon>event_note</mat-icon>
              </div>

              <div class="min-w-0">
                <h2
                  class="text-base font-bold tracking-tight text-slate-900 sm:text-lg"
                >
                  All Platform Events
                </h2>
                <p class="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                  Review event activity and manage publication status
                </p>
              </div>
            </div>

            <span
              class="inline-flex w-fit items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700"
            >
              <mat-icon class="!h-4 !w-4 !text-base"
                >admin_panel_settings</mat-icon
              >
              Event Moderation
            </span>
          </div>

          <!-- Desktop Table -->
          <div class="hidden overflow-x-auto lg:block">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr
                  class="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 xl:text-[11px]"
                >
                  <th class="px-4 py-4 font-bold xl:px-5">Event</th>
                  <th class="px-4 py-4 font-bold xl:px-5">Organization</th>
                  <th class="px-4 py-4 font-bold xl:px-5">Date</th>
                  <th class="px-4 py-4 font-bold xl:px-5">Registrations</th>
                  <th class="px-4 py-4 font-bold xl:px-5">Reports</th>
                  <th class="px-4 py-4 font-bold xl:px-5">Status</th>
                  <th class="px-4 py-4 text-right font-bold xl:px-5">
                    Moderation
                  </th>
                </tr>
              </thead>

              <tbody class="divide-y divide-slate-100 text-sm">
                @for (ev of events(); track ev.id) {
                  <tr
                    class="transition-colors duration-200 hover:bg-indigo-50/30"
                  >
                    <!-- Event -->
                    <td class="px-4 py-4 xl:px-5">
                      <div class="flex min-w-0 items-center gap-3">
                        <div
                          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100"
                        >
                          <mat-icon>calendar_month</mat-icon>
                        </div>

                        <div class="min-w-0">
                          <p
                            class="max-w-[180px] truncate font-semibold text-slate-900 xl:max-w-[220px]"
                          >
                            {{ ev.name }}
                          </p>
                          <p
                            class="mt-1 max-w-[180px] truncate text-xs text-slate-500"
                          >
                            /event/{{ ev.slug }}
                          </p>
                        </div>
                      </div>
                    </td>

                    <!-- Organization -->
                    <td
                      class="px-4 py-4 text-xs font-medium text-slate-600 xl:px-5"
                    >
                      <span class="line-clamp-2">{{
                        ev.organizationName
                      }}</span>
                    </td>

                    <!-- Date -->
                    <td
                      class="px-4 py-4 text-xs tabular-nums text-slate-600 xl:px-5"
                    >
                      {{ ev.eventDate }}
                    </td>

                    <!-- Registrations -->
                    <td class="px-4 py-4 xl:px-5">
                      <div class="flex items-center gap-1 text-xs tabular-nums">
                        <span class="font-bold text-slate-800">
                          {{ ev.confirmedRegistrations }}
                        </span>
                        <span class="text-slate-400"
                          >/ {{ ev.maxRegistrations }}</span
                        >
                      </div>
                    </td>

                    <!-- Reports -->
                    <td class="px-4 py-4 xl:px-5">
                      <span
                        class="inline-flex min-w-8 items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-bold tabular-nums"
                        [class]="
                          ev.reportCount > 0
                            ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-100'
                            : 'bg-slate-100 text-slate-500'
                        "
                      >
                        {{ ev.reportCount }}
                      </span>
                    </td>

                    <!-- Status -->
                    <td class="px-4 py-4 xl:px-5">
                      @if (ev.publicationStatus === "taken_down") {
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10px] font-bold capitalize text-rose-700"
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-rose-500"
                          ></span>
                          {{ ev.publicationStatus.replace("_", " ") }}
                        </span>
                      } @else {
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold capitalize text-emerald-700"
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                          ></span>
                          {{ ev.publicationStatus.replace("_", " ") }}
                        </span>
                      }
                    </td>

                    <!-- Moderation Actions -->
                    <td class="px-4 py-4 xl:px-5">
                      <div class="flex flex-wrap justify-end gap-2">
                        @if (ev.publicationStatus === "published") {
                          <a
                            [routerLink]="['/event', ev.slug]"
                            target="_blank"
                            class="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 transition-all duration-200 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                          >
                            <mat-icon class="!h-4 !w-4 !text-base"
                              >public</mat-icon
                            >
                            Public page
                          </a>
                        }

                        @if (ev.organizationStatus === "active") {
                          <button
                            type="button"
                            (click)="
                              manageOrg(
                                ev.organizationId,
                                '/events/' + ev.id + '/manage'
                              )
                            "
                            class="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-95 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
                          >
                            <mat-icon class="!h-4 !w-4 !text-base"
                              >edit</mat-icon
                            >
                            Edit event
                          </button>
                        }

                        @if (ev.publicationStatus === "taken_down") {
                          <button
                            type="button"
                            (click)="restoreEvent(ev.id)"
                            class="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700 transition-all duration-200 hover:border-emerald-300 hover:bg-emerald-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                          >
                            <mat-icon class="!h-4 !w-4 !text-base"
                              >restore</mat-icon
                            >
                            Restore
                          </button>
                        } @else {
                          <button
                            type="button"
                            (click)="takedownEvent(ev.id)"
                            class="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700 transition-all duration-200 hover:border-rose-300 hover:bg-rose-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
                          >
                            <mat-icon class="!h-4 !w-4 !text-base"
                              >remove_circle_outline</mat-icon
                            >
                            Take Down
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Mobile and Tablet Cards -->
          <div class="divide-y divide-slate-100 lg:hidden">
            @for (ev of events(); track ev.id) {
              <article
                class="space-y-4 px-4 py-5 transition-colors duration-200 hover:bg-slate-50/70 sm:px-6"
              >
                <!-- Event Identity -->
                <div class="flex min-w-0 items-start justify-between gap-3">
                  <div class="flex min-w-0 items-start gap-3">
                    <div
                      class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100"
                    >
                      <mat-icon>calendar_month</mat-icon>
                    </div>

                    <div class="min-w-0">
                      <h3
                        class="break-words text-sm font-bold leading-5 text-slate-900 sm:text-base"
                      >
                        {{ ev.name }}
                      </h3>
                      <p class="mt-1 break-all text-[11px] text-slate-500">
                        /event/{{ ev.slug }}
                      </p>
                      <p class="mt-1 break-words text-xs text-slate-600">
                        {{ ev.organizationName }}
                      </p>
                    </div>
                  </div>

                  @if (ev.publicationStatus === "taken_down") {
                    <span
                      class="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-bold capitalize text-rose-700"
                    >
                      <span class="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
                      {{ ev.publicationStatus.replace("_", " ") }}
                    </span>
                  } @else {
                    <span
                      class="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-bold capitalize text-emerald-700"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                      ></span>
                      {{ ev.publicationStatus.replace("_", " ") }}
                    </span>
                  }
                </div>

                <!-- Event Statistics -->
                <div
                  class="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3 sm:grid-cols-4 sm:p-4"
                >
                  <div class="col-span-2 sm:col-span-1">
                    <p
                      class="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      Event Date
                    </p>
                    <p class="break-words text-xs font-semibold text-slate-700">
                      {{ ev.eventDate }}
                    </p>
                  </div>

                  <div>
                    <p
                      class="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      Registrations
                    </p>
                    <p class="text-sm font-bold tabular-nums text-slate-900">
                      {{ ev.confirmedRegistrations }}
                      <span class="font-medium text-slate-400">
                        / {{ ev.maxRegistrations }}
                      </span>
                    </p>
                  </div>

                  <div>
                    <p
                      class="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      Reports
                    </p>
                    <span
                      class="inline-flex min-w-8 items-center justify-center rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums"
                      [class]="
                        ev.reportCount > 0
                          ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-100'
                          : 'bg-white text-slate-500 ring-1 ring-slate-200'
                      "
                    >
                      {{ ev.reportCount }}
                    </span>
                  </div>
                </div>

                <!-- Moderation Actions -->
                <div class="space-y-2 border-t border-slate-100 pt-3">
                  <p
                    class="text-[10px] font-bold uppercase tracking-wider text-slate-400"
                  >
                    Moderation Actions
                  </p>

                  <div
                    class="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:grid-cols-2"
                  >
                    @if (ev.publicationStatus === "published") {
                      <a
                        [routerLink]="['/event', ev.slug]"
                        target="_blank"
                        class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                      >
                        <mat-icon class="!h-4 !w-4 !text-base">public</mat-icon>
                        Public page
                      </a>
                    }

                    @if (ev.organizationStatus === "active") {
                      <button
                        type="button"
                        (click)="
                          manageOrg(
                            ev.organizationId,
                            '/events/' + ev.id + '/manage'
                          )
                        "
                        class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
                      >
                        <mat-icon class="!h-4 !w-4 !text-base">edit</mat-icon>
                        Edit event
                      </button>
                    }

                    @if (ev.publicationStatus === "taken_down") {
                      <button
                        type="button"
                        (click)="restoreEvent(ev.id)"
                        class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700 transition-all duration-200 hover:border-emerald-300 hover:bg-emerald-100 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                      >
                        <mat-icon class="!h-4 !w-4 !text-base"
                          >restore</mat-icon
                        >
                        Restore event
                      </button>
                    } @else {
                      <button
                        type="button"
                        (click)="takedownEvent(ev.id)"
                        class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 transition-all duration-200 hover:border-rose-300 hover:bg-rose-100 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
                      >
                        <mat-icon class="!h-4 !w-4 !text-base"
                          >remove_circle_outline</mat-icon
                        >
                        Take Down
                      </button>
                    }
                  </div>
                </div>
              </article>
            }
          </div>

          <!-- Footer -->
          <div
            class="flex flex-col gap-1 border-t border-slate-100 bg-slate-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <p class="text-[11px] font-medium text-slate-500">
              Event publication and moderation controls
            </p>
            <p class="text-[10px] text-slate-400">Platform administration</p>
          </div>
        </section>

        <!-- Footer -->
        <footer
          class="flex flex-col items-center justify-between gap-2 border-t border-[#E2E8F0] pt-5 text-center sm:flex-row sm:text-left"
        >
          <p class="text-xs text-[#64748B]">
            EventForge Platform Administration
          </p>
          <p class="text-xs text-[#94A3B8]">Secure platform management</p>
        </footer>
      </main>

      <!-- ORGANIZATION PROFILE (admin can view and change everything) -->
      @if (orgDetail(); as detail) {
        <div
          class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
        >
          <div
            class="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl sm:p-7"
          >
            <div class="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 class="text-lg font-bold text-[#0F172A]">
                  Organization profile
                </h2>
                <p class="text-xs text-[#64748B]">
                  Registered
                  {{ detail.organization.createdAt | date: "mediumDate" }}
                </p>
              </div>
              <button
                type="button"
                (click)="closeOrg()"
                aria-label="Close"
                class="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="text-xs font-semibold text-[#334155]"
                >Name
                <input
                  class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal"
                  [value]="orgDraft().name"
                  (input)="setOrgDraft('name', $event)"
                />
              </label>
              <label class="text-xs font-semibold text-[#334155]"
                >Email
                <input
                  type="email"
                  class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal"
                  [value]="orgDraft().email"
                  (input)="setOrgDraft('email', $event)"
                />
              </label>
              <label class="text-xs font-semibold text-[#334155]"
                >Phone
                <input
                  class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal"
                  [value]="orgDraft().phone"
                  (input)="setOrgDraft('phone', $event)"
                />
              </label>
              <label class="text-xs font-semibold text-[#334155]"
                >Logo URL
                <input
                  class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal"
                  [value]="orgDraft().logoUrl"
                  (input)="setOrgDraft('logoUrl', $event)"
                />
              </label>
              <label class="text-xs font-semibold text-[#334155] sm:col-span-2"
                >Description
                <textarea
                  rows="3"
                  class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal"
                  [value]="orgDraft().description"
                  (input)="setOrgDraft('description', $event)"
                ></textarea>
              </label>
              <label
                class="flex items-center gap-2 text-xs font-semibold text-[#334155] sm:col-span-2"
              >
                <input
                  type="checkbox"
                  [checked]="orgDraft().emailVerified"
                  (change)="setOrgVerified($event)"
                />
                Email verified (untick to make the organization verify again at
                next sign-in)
              </label>
            </div>

            @if (orgError()) {
              <p
                class="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
                role="alert"
              >
                {{ orgError() }}
              </p>
            }

            <div class="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                (click)="manageOrg(detail.organization.id, '/organization')"
                class="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                <mat-icon class="text-sm">manage_accounts</mat-icon> Open as
                organization
              </button>
              <button
                type="button"
                [disabled]="savingOrg()"
                (click)="saveOrg()"
                class="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
              >
                <mat-icon class="text-sm">save</mat-icon>
                {{ savingOrg() ? "Saving..." : "Save changes" }}
              </button>
            </div>

            <h3 class="mt-7 text-sm font-bold text-[#0F172A]">
              Events of this organization ({{ detail.events.length }})
            </h3>
            <div
              class="mt-2 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0]"
            >
              @for (ev of detail.events; track ev.id) {
                <div
                  class="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-xs"
                >
                  <div class="min-w-0">
                    <p class="truncate font-semibold text-[#0F172A]">
                      {{ ev.name }}
                    </p>
                    <p class="text-[#64748B]">
                      {{ ev.publicationStatus.replace("_", " ") }} ·
                      {{ ev.registeredCount }} /
                      {{ ev.maxRegistrations }} registered
                    </p>
                  </div>
                  <div class="flex gap-2">
                    @if (ev.publicationStatus === "published") {
                      <a
                        [routerLink]="['/event', ev.slug]"
                        target="_blank"
                        class="rounded-lg border border-[#E2E8F0] px-3 py-1.5 font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                        >Public page</a
                      >
                    }
                    <button
                      type="button"
                      (click)="
                        manageOrg(
                          detail.organization.id,
                          '/events/' + ev.id + '/manage'
                        )
                      "
                      class="rounded-lg border border-[#E2E8F0] px-3 py-1.5 font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              } @empty {
                <p class="px-3 py-4 text-xs text-[#64748B]">
                  This organization has not created any events yet.
                </p>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminDashboard implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly overview = signal<AdminOverview | null>(null);
  protected readonly organizations = signal<AdminOrganizationRow[]>([]);
  protected readonly events = signal<AdminEventRow[]>([]);
  protected readonly contactMessages = signal<
    Array<{
      id: string;
      name: string;
      email: string;
      subject: string;
      message: string;
      status: "new" | "read" | "replied" | "archived";
      createdAt: string;
    }>
  >([]);
  protected readonly unreadContactMessages = signal(0);
  protected readonly reports = signal<AdminReport[]>([]);
  protected readonly pendingReports = signal(0);
  protected readonly reportFilter = signal<
    "open" | "all" | "dismissed" | "action_taken"
  >("open");
  protected readonly errorMessage = signal("");
  protected readonly creatingEvent = signal(false);
  protected readonly eventDraft = signal({
    organizationId: "",
    name: "",
    description: "",
    category: "Conference",
    eventDate: "",
    startTime: "10:00",
    endTime: "17:00",
    venueOrLocation: "",
    mode: "offline",
    organizerDetails: "",
    contactInformation: "",
    bannerUrl: "",
    eventLogoUrl: "",
    maxRegistrations: 100,
    ticketQuantity: 100,
    publish: true,
  });

  /**
   * WHAT:  Loads all admin data.
   * WHY:   First render.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    await this.loadAll();
  }

  /**
   * WHAT:  Fetches overview, organizations and events.
   * WHY:   Refresh after actions.
   * WHERE: Init and after changes.
   */
  protected async loadAll(): Promise<void> {
    try {
      void this.loadReports();
      const [ovRes, orgRes, evRes, contactRes] = await Promise.all([
        this.api.getAdminOverview(),
        this.api.getAdminOrganizations(),
        this.api.getAdminEvents(),
        this.api.getAdminContactMessages(),
      ]);
      this.overview.set(ovRes.overview);
      this.organizations.set(orgRes.organizations);
      this.events.set(evRes.events);
      this.contactMessages.set(contactRes.messages);
      this.unreadContactMessages.set(contactRes.unread);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Loads the report moderation queue for the selected filter (open = pending + reviewing).
   * WHY:   Admins see real visitor reports linked to events.
   * WHERE: Init, filter change, after every report action.
   */
  protected async loadReports(): Promise<void> {
    try {
      const filter = this.reportFilter();
      if (filter === "open") {
        const [pending, reviewing] = await Promise.all([
          this.api.getAdminReports("pending"),
          this.api.getAdminReports("reviewing"),
        ]);
        this.reports.set(
          [...pending.reports, ...reviewing.reports].sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt),
          ),
        );
        this.pendingReports.set(pending.pending);
      } else {
        const result = await this.api.getAdminReports(filter);
        this.reports.set(result.reports);
        this.pendingReports.set(result.pending);
      }
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Changes the report filter (open, all, dismissed, action_taken) and reloads the list.
   * WHY:   Admins review each queue separately.
   * WHERE: Filter buttons in the Reported events section
   */
  protected setReportFilter(
    filter: "open" | "all" | "dismissed" | "action_taken",
  ): void {
    this.reportFilter.set(filter);
    void this.loadReports();
  }

  /** Marks a report as reviewing or dismissed. */
  protected async reviewReport(
    id: string,
    status: "reviewing" | "dismissed",
  ): Promise<void> {
    try {
      await this.api.reviewAdminReport(id, status);
      await Promise.all([this.loadReports(), this.loadAll()]);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /** Takes the reported event down (after a confirmation) and resolves all its open reports. */
  protected async takedownFromReport(report: AdminReport): Promise<void> {
    if (
      !confirm(
        `Take down "${report.eventName}"? It will disappear from the public site.`,
      )
    )
      return;
    try {
      await this.api.takedownReportedEvent(
        report.id,
        `Taken down after report review (${report.category})`,
      );
      await Promise.all([this.loadReports(), this.loadAll()]);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Loads the contact inbox.
   * WHY:   Support messages and event reports.
   * WHERE: Init, refresh.
   */
  protected async loadContactMessages(): Promise<void> {
    try {
      const result = await this.api.getAdminContactMessages();
      this.contactMessages.set(result.messages);
      this.unreadContactMessages.set(result.unread);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Marks a message read/archived.
   * WHY:   Inbox workflow.
   * WHERE: Buttons.
   */
  protected async setContactMessageStatus(
    id: string,
    status: "read" | "archived",
  ): Promise<void> {
    try {
      await this.api.updateAdminContactMessageStatus(id, status);
      await this.loadContactMessages();
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Updates the create-event draft field.
   * WHY:   Form state.
   * WHERE: Inputs.
   */
  protected setEventDraft(key: string, event: Event): void {
    const target = event.target as
      | HTMLInputElement
      | HTMLSelectElement
      | HTMLTextAreaElement;
    const value =
      key === "publish" ? (target as HTMLInputElement).checked : target.value;
    this.eventDraft.update((draft) => ({
      ...draft,
      [key]: ["maxRegistrations", "ticketQuantity"].includes(key)
        ? Number(value)
        : value,
    }));
  }

  /**
   * WHAT:  Creates an event for an organization (POST /admin/events).
   * WHY:   Admin help/demo.
   * WHERE: Form submit.
   */
  protected async createEvent(): Promise<void> {
    const d = this.eventDraft();
    if (
      !d.organizationId ||
      !d.name.trim() ||
      !d.description.trim() ||
      !d.category.trim() ||
      !d.eventDate ||
      !d.venueOrLocation.trim() ||
      !d.organizerDetails.trim() ||
      !d.contactInformation.trim() ||
      !d.bannerUrl.trim() ||
      !d.eventLogoUrl.trim()
    ) {
      this.errorMessage.set(
        "Complete all event fields, select an active organization, and provide banner and logo URLs.",
      );
      return;
    }
    this.creatingEvent.set(true);
    this.errorMessage.set("");
    try {
      await this.api.createAdminEvent({
        ...d,
        eventDate: d.eventDate,
        registrationStartAt: new Date().toISOString(),
        registrationEndAt: new Date(
          new Date().setFullYear(new Date().getFullYear() + 1),
        ).toISOString(),
        ticketName: "General Admission",
      });
      await this.loadAll();
      this.eventDraft.update((old) => ({
        ...old,
        name: "",
        description: "",
        bannerUrl: "",
        eventLogoUrl: "",
      }));
    } catch (err) {
      this.errorMessage.set(
        extractApiErrorMessage(err, "Unable to create event."),
      );
    } finally {
      this.creatingEvent.set(false);
    }
  }

  /**
   * WHAT:  Activates/deactivates an organization.
   * WHY:   Moderation.
   * WHERE: Button.
   */
  protected async toggleOrgStatus(
    id: string,
    status: "active" | "deactivated",
  ): Promise<void> {
    try {
      await this.api.updateOrganizationStatus(id, status);
      await this.loadAll();
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Takes an event down with a reason.
   * WHY:   Policy enforcement.
   * WHERE: Button.
   */
  protected async takedownEvent(id: string): Promise<void> {
    try {
      await this.api.takedownEvent(id, "Taken down by platform administrator");
      await this.loadAll();
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Restores a taken-down event.
   * WHY:   Undo.
   * WHERE: Button.
   */
  protected async restoreEvent(id: string): Promise<void> {
    try {
      await this.api.restoreEvent(id);
      await this.loadAll();
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  protected readonly orgDetail = signal<Awaited<
    ReturnType<ApiClient["getAdminOrganization"]>
  > | null>(null);
  protected readonly orgDraft = signal({
    name: "",
    email: "",
    phone: "",
    logoUrl: "",
    description: "",
    emailVerified: true,
  });
  protected readonly orgError = signal("");
  protected readonly savingOrg = signal(false);

  /**
   * WHAT:  Opens the profile panel of one organization with its real data from the database.
   * WHERE: "View / Edit" button.
   */
  protected async openOrg(id: string): Promise<void> {
    this.orgError.set("");
    try {
      const detail = await this.api.getAdminOrganization(id);
      const o = detail.organization;
      this.orgDraft.set({
        name: o.name,
        email: o.email,
        phone: o.phone ?? "",
        logoUrl: o.logoUrl ?? "",
        description: o.description ?? "",
        emailVerified: o.emailVerified !== false,
      });
      this.orgDetail.set(detail);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  protected closeOrg(): void {
    this.orgDetail.set(null);
  }

  protected setOrgDraft(
    key: "name" | "email" | "phone" | "logoUrl" | "description",
    event: Event,
  ): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement)
      .value;
    this.orgDraft.update((d) => ({ ...d, [key]: value }));
  }

  protected setOrgVerified(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.orgDraft.update((d) => ({ ...d, emailVerified: checked }));
  }

  /**
   * WHAT:  Saves the edited organization profile (PATCH /admin/organizations/:id).
   * WHERE: "Save changes" button.
   */
  protected async saveOrg(): Promise<void> {
    const detail = this.orgDetail();
    if (!detail) return;
    this.savingOrg.set(true);
    this.orgError.set("");
    try {
      await this.api.updateAdminOrganization(
        detail.organization.id,
        this.orgDraft(),
      );
      this.orgDetail.set(null);
      await this.loadAll();
    } catch (err) {
      this.orgError.set(extractApiErrorMessage(err));
    } finally {
      this.savingOrg.set(false);
    }
  }

  /**
   * WHAT:  Opens an organization's own workspace page (dashboard, event manager, profile ...) as that organization, in admin support mode.
   * WHERE: "Manage" / "Edit event" buttons.
   */
  protected async manageOrg(
    organizationId: string,
    path: string,
  ): Promise<void> {
    try {
      await this.auth.startSupportSession(organizationId);
      this.orgDetail.set(null);
      await this.router.navigateByUrl(path);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Admin sign-out.
   * WHY:   Ends the admin session.
   * WHERE: Header button.
   */
  protected async logout(): Promise<void> {
    await this.auth.adminLogout();
    await this.router.navigate(["/admin/login"]);
  }
}
