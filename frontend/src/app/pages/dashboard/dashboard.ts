/**
 * FILE: Organization dashboard: summary cards, upcoming/past events and recent registrations.
 */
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
        <div
          class="mb-5 sm:mb-6 flex w-full min-w-0 flex-col gap-4 rounded-xl sm:rounded-2xl border border-rose-200 bg-rose-50 p-3 sm:p-4 md:p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-5"
        >
          <div class="flex min-w-0 w-full items-start gap-2.5 sm:gap-3">
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-rose-100 text-rose-600"
            >
              <mat-icon>error_outline</mat-icon>
            </span>

            <div class="min-w-0 flex-1">
              <p
                class="text-sm sm:text-base font-bold leading-5 text-rose-800 break-words"
              >
                Something went wrong
              </p>
              <p
                class="mt-1 text-xs sm:text-sm leading-5 sm:leading-6 break-words [overflow-wrap:anywhere] text-rose-700"
              >
                {{ errorMessage() }}
              </p>
            </div>
          </div>

          <!-- ACTION loadAll(): Fetches summary, events and recent registrations together. Why: Faster than sequential calls. -->
          <button
            type="button"
            (click)="loadAll()"
            class="inline-flex w-full shrink-0 sm:w-auto min-h-10 sm:min-h-11 items-center justify-center gap-2 rounded-lg sm:rounded-xl bg-rose-600 px-4 sm:px-5 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
          >
            <mat-icon class="text-lg">refresh</mat-icon>
            Retry
          </button>
        </div>
      }

      <!-- DASHBOARD SUMMARY -->

      <!-- SECTION -->
      <section
        class="mb-6 sm:mb-8 w-full min-w-0 motion-safe:animate-[fadeInUp_0.6s_ease-out_both]"
      >
        <!-- OVERVIEW HEADER -->
        <div
          class="mb-4 sm:mb-5 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4"
        >
          <div class="min-w-0">
            <p
              class="text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] text-violet-600"
            >
              Overview
            </p>
            <h2
              class="mt-1 text-lg sm:text-xl md:text-2xl font-extrabold tracking-tight leading-tight text-slate-900"
            >
              Your Event Performance
            </h2>
            <p class="mt-1 text-xs sm:text-sm leading-5 text-slate-500">
              Track your events and participant activity.
            </p>
          </div>
        </div>

        <div
          class="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5"
        >
          @if (loading()) {
            @for (item of [1, 2, 3]; track item) {
              <div
                class="min-w-0 rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:p-6 shadow-sm animate-pulse"
              >
                <div class="flex items-center justify-between gap-3">
                  <div class="h-4 w-36 max-w-[70%] rounded bg-slate-200"></div>
                  <div
                    class="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-xl sm:rounded-2xl bg-slate-200"
                  ></div>
                </div>
                <div
                  class="mt-5 sm:mt-6 h-8 sm:h-9 w-24 rounded-lg bg-slate-200"
                ></div>
                <div class="mt-3 h-3 w-28 rounded bg-slate-100"></div>
              </div>
            }
          } @else {
            <!-- TOTAL EVENTS -->
            <div
              class="group relative min-w-0 overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:p-6 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl motion-safe:animate-[fadeInUp_0.6s_ease-out_0.1s_both]"
            >
              <div
                class="absolute -right-8 -top-8 h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-violet-50 transition-transform duration-500 ease-out group-hover:scale-150"
              ></div>

              <div
                class="relative flex min-w-0 items-center justify-between gap-2 sm:gap-3"
              >
                <div class="min-w-0 flex-1">
                  <p
                    class="text-xs sm:text-sm font-semibold leading-5 text-slate-500"
                  >
                    Total Events Created
                  </p>
                  <p
                    class="mt-3 sm:mt-4 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.04] origin-left"
                  >
                    {{ summary()?.totalEvents ?? 0 }}
                  </p>
                  <p
                    class="mt-2 text-[11px] sm:text-xs font-medium leading-5 text-slate-400"
                  >
                    All events in your workspace
                  </p>
                </div>
                <span
                  class="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-violet-100 text-violet-700 transition-all duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-violet-600 group-hover:text-white"
                >
                  <mat-icon>event</mat-icon>
                </span>
              </div>
            </div>

            <!-- ACTIVE EVENTS -->
            <div
              class="group relative min-w-0 overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:p-6 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl motion-safe:animate-[fadeInUp_0.6s_ease-out_0.2s_both]"
            >
              <div
                class="absolute -right-8 -top-8 h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-emerald-50 transition-transform duration-500 ease-out group-hover:scale-150"
              ></div>

              <div
                class="relative flex min-w-0 items-center justify-between gap-2 sm:gap-3"
              >
                <div class="min-w-0 flex-1">
                  <p
                    class="text-xs sm:text-sm font-semibold leading-5 text-slate-500"
                  >
                    Active Published Events
                  </p>
                  <p
                    class="mt-3 sm:mt-4 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.04] origin-left"
                  >
                    {{ summary()?.activeEvents ?? 0 }}
                  </p>
                  <p
                    class="mt-2 text-[11px] sm:text-xs font-medium leading-5 text-slate-400"
                  >
                    Currently published events
                  </p>
                </div>
                <span
                  class="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-emerald-100 text-emerald-700 transition-all duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white"
                >
                  <mat-icon>event_available</mat-icon>
                </span>
              </div>
            </div>

            <!-- REGISTRATIONS -->
            <div
              class="group relative min-w-0 overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:p-6 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-orange-200 hover:shadow-xl sm:col-span-2 lg:col-span-1 motion-safe:animate-[fadeInUp_0.6s_ease-out_0.3s_both]"
            >
              <div
                class="absolute -right-8 -top-8 h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-orange-50 transition-transform duration-500 ease-out group-hover:scale-150"
              ></div>

              <div
                class="relative flex min-w-0 items-center justify-between gap-2 sm:gap-3"
              >
                <div class="min-w-0 flex-1">
                  <p
                    class="text-xs sm:text-sm font-semibold leading-5 text-slate-500"
                  >
                    Total Registrations
                  </p>
                  <p
                    class="mt-3 sm:mt-4 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.04] origin-left"
                  >
                    {{ summary()?.totalRegistrations ?? 0 }}
                  </p>
                  <p
                    class="mt-2 text-[11px] sm:text-xs font-medium leading-5 text-slate-400"
                  >
                    Across all your events
                  </p>
                </div>
                <span
                  class="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-orange-100 text-orange-700 transition-all duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-orange-500 group-hover:text-white"
                >
                  <mat-icon>groups</mat-icon>
                </span>
              </div>
            </div>
          }
        </div>
      </section>

      <!-- EVENTS SECTION -->

      <section
        class="mb-5 sm:mb-6 lg:mb-8 w-full min-w-0 overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md motion-safe:animate-[fade-in_0.6s_ease-out_both]"
      >
        <!-- SECTION HEADER -->
        <div
          class="flex min-w-0 flex-col gap-3 sm:gap-4 border-b border-slate-100 p-3 sm:p-4 md:p-5 lg:flex-row lg:items-center lg:justify-between"
        >
          <div class="min-w-0">
            <p
              class="text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-violet-600"
            >
              Event Management
            </p>
            <h2
              class="mt-1 text-lg sm:text-xl md:text-2xl font-extrabold tracking-tight text-slate-900"
            >
              Your Events
            </h2>
            <p class="mt-1 text-xs sm:text-sm leading-5 text-slate-500">
              View, customize and manage your events.
            </p>
          </div>

          <a
            routerLink="/events/new"
            class="group inline-flex w-full sm:w-fit shrink-0 items-center justify-center gap-2 rounded-lg sm:rounded-xl bg-violet-600 px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-md shadow-violet-100 transition-all duration-300 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-lg hover:shadow-violet-200 active:scale-95"
          >
            <mat-icon
              class="transition-transform duration-300 group-hover:rotate-90"
              >add</mat-icon
            >
            Create Event
          </a>
        </div>

        <!-- FILTER TABS -->
        <div
          class="border-b border-slate-100 px-3 sm:px-4 md:px-5 py-3 sm:py-4"
        >
          <div
            class="flex w-full sm:w-fit items-center gap-1 rounded-xl bg-slate-100 p-1"
          >
            <!-- ACTION setPeriod(): Switches Upcoming/Past. Why: Loads the matching list. -->
            <button
              type="button"
              (click)="setPeriod('upcoming')"
              [class]="
                period() === 'upcoming'
                  ? 'flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg bg-white px-3 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-violet-700 shadow-sm ring-1 ring-slate-200/70 transition-all duration-300'
                  : 'flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg px-3 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-500 transition-all duration-300 hover:bg-white/70 hover:text-slate-800'
              "
            >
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
                  ? 'flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg bg-white px-3 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-violet-700 shadow-sm ring-1 ring-slate-200/70 transition-all duration-300'
                  : 'flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg px-3 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-500 transition-all duration-300 hover:bg-white/70 hover:text-slate-800'
              "
            >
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

        <!-- EVENTS LOADING -->
        @if (loading()) {
          <div class="space-y-3 sm:space-y-4 p-3 sm:p-4 md:p-5">
            <div
              class="h-28 sm:h-32 rounded-xl sm:rounded-2xl bg-slate-100 animate-pulse"
            ></div>
            <div
              class="h-28 sm:h-32 rounded-xl sm:rounded-2xl bg-slate-100 animate-pulse"
            ></div>
          </div>
        } @else if (displayedEvents().length === 0) {
          <!-- EMPTY STATE -->
          <div
            class="px-4 sm:px-5 py-10 sm:py-12 lg:py-16 text-center motion-safe:animate-[fade-in_0.5s_ease-out_both]"
          >
            <div
              class="mx-auto flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-xl sm:rounded-2xl bg-violet-50 text-violet-500 transition-transform duration-300 hover:scale-110"
            >
              <mat-icon class="text-3xl sm:text-4xl">event_busy</mat-icon>
            </div>

            <h3
              class="mt-4 sm:mt-5 text-base sm:text-lg font-extrabold text-slate-900"
            >
              {{
                period() === "upcoming"
                  ? "No upcoming events scheduled"
                  : "No past events yet"
              }}
            </h3>

            <p
              class="mx-auto mt-2 max-w-md text-xs sm:text-sm leading-5 sm:leading-6 text-slate-500"
            >
              Create an event to customize its landing page, build registration
              forms and manage attendees.
            </p>

            <a
              routerLink="/events/new"
              class="group mt-5 sm:mt-6 inline-flex items-center justify-center gap-2 rounded-lg sm:rounded-xl bg-violet-600 px-5 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-md shadow-violet-100 transition-all duration-300 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-lg active:scale-95"
            >
              <mat-icon
                class="transition-transform duration-300 group-hover:rotate-90"
                >add</mat-icon
              >
              Create Your First Event
            </a>
          </div>
        } @else {
          <!-- EVENT LIST -->
          <div class="divide-y divide-slate-100">
            <!-- LIST: renders one block for every ev in displayedEvents() (track keeps rows stable on updates) -->
            @for (ev of displayedEvents(); track ev.id) {
              <article
                class="group min-w-0 p-3 sm:p-4 md:p-5 lg:p-6 transition-all duration-300 ease-out hover:bg-violet-50/30 motion-safe:animate-[fade-in_0.5s_ease-out_both]"
              >
                <div
                  class="flex min-w-0 flex-col gap-4 sm:gap-5 xl:flex-row xl:items-center xl:justify-between"
                >
                  <!-- EVENT INFORMATION -->
                  <div class="min-w-0 flex-1">
                    <div class="mb-3 flex flex-wrap items-center gap-2">
                      <span
                        class="inline-flex items-center rounded-md sm:rounded-lg bg-violet-50 px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-bold text-violet-700 transition-colors duration-300 group-hover:bg-violet-100"
                      >
                        {{ ev.category }}
                      </span>

                      <span
                        class="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-500"
                      >
                        <mat-icon class="text-sm">calendar_today</mat-icon>
                        {{ ev.eventDate }}
                      </span>

                      <span
                        class="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-500"
                      >
                        <mat-icon class="text-sm">schedule</mat-icon>
                        {{ ev.startTime }}
                      </span>

                      <span
                        class="inline-flex items-center gap-1.5 rounded-full px-2 sm:px-2.5 py-1 text-[10px] font-bold capitalize"
                        [class]="
                          ev.publicationStatus === 'published'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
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

                    <a
                      [routerLink]="['/events', ev.id, 'manage']"
                      class="block break-words text-sm sm:text-base lg:text-lg font-extrabold text-slate-900 transition-colors duration-300 hover:text-violet-700"
                    >
                      {{ ev.name }}
                    </a>

                    <!-- REGISTRATION PROGRESS -->
                    <div class="mt-4 w-full max-w-lg">
                      <div
                        class="mb-2 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span
                          class="text-[11px] sm:text-xs font-semibold text-slate-500"
                        >
                          Registration Progress
                        </span>

                        <span
                          class="text-[11px] sm:text-xs font-bold text-slate-700"
                        >
                          {{ ev.confirmedRegistrations }} /
                          {{ ev.maxRegistrations }} registrations
                        </span>
                      </div>

                      <div
                        class="h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-slate-100"
                      >
                        <div
                          class="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-700 ease-out"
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
                    </div>
                  </div>

                  <!-- EVENT ACTIONS -->
                  <div
                    class="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0"
                  >
                    <a
                      [routerLink]="['/events', ev.id, 'page-builder']"
                      class="group/btn inline-flex min-w-0 items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl border border-violet-200 bg-white px-2 sm:px-4 py-2.5 sm:py-3 text-[11px] sm:text-xs lg:text-sm font-bold text-violet-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:shadow-sm active:scale-95"
                    >
                      <mat-icon
                        class="text-base sm:text-lg transition-transform duration-300 group-hover/btn:scale-110"
                        >web</mat-icon
                      >
                      <span class="truncate">Page Builder</span>
                    </a>

                    <a
                      [routerLink]="['/events', ev.id, 'manage']"
                      class="group/btn inline-flex min-w-0 items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl bg-violet-600 px-2 sm:px-5 py-2.5 sm:py-3 text-[11px] sm:text-xs lg:text-sm font-bold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-md active:scale-95"
                    >
                      <mat-icon
                        class="text-base sm:text-lg transition-transform duration-300 group-hover/btn:rotate-12"
                        >settings</mat-icon
                      >
                      <span>Manage</span>
                      <mat-icon
                        class="hidden sm:block text-base transition-transform duration-300 group-hover/btn:translate-x-1"
                      >
                        arrow_forward
                      </mat-icon>
                    </a>
                  </div>
                </div>
              </article>
            }
          </div>
        }
      </section>

      <!-- RECENT REGISTRATIONS -->

      <section
        class="w-full min-w-0 overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md motion-safe:animate-[fade-in_0.5s_ease-out_both]"
      >
        <!-- HEADER -->
        <div
          class="flex min-w-0 items-center gap-3 border-b border-slate-100 p-3 sm:p-4 md:p-5"
        >
          <span
            class="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-violet-100 text-violet-700 transition-all duration-300 hover:scale-110 hover:rotate-6"
          >
            <mat-icon>groups</mat-icon>
          </span>

          <div class="min-w-0 flex-1">
            <h2
              class="text-sm sm:text-base md:text-lg font-extrabold text-slate-900"
            >
              Recent Registrations
            </h2>
            <p
              class="mt-0.5 text-[11px] sm:text-xs md:text-sm leading-5 text-slate-500"
            >
              Latest participant registrations across your events.
            </p>
          </div>
        </div>

        @if (loading()) {
          <div class="space-y-3 p-3 sm:p-4 md:p-5 animate-pulse">
            <div class="h-14 sm:h-16 rounded-xl bg-slate-100"></div>
            <div class="h-14 sm:h-16 rounded-xl bg-slate-100"></div>
            <div class="h-14 sm:h-16 rounded-xl bg-slate-100"></div>
          </div>
        } @else if (recentRegistrations().length === 0) {
          <!-- EMPTY STATE -->
          <div
            class="px-4 sm:px-5 py-10 sm:py-12 text-center motion-safe:animate-[fade-in_0.5s_ease-out_both]"
          >
            <div
              class="mx-auto flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl sm:rounded-2xl bg-violet-50 text-violet-500 transition-transform duration-300 hover:scale-110"
            >
              <mat-icon class="text-3xl">person_add</mat-icon>
            </div>

            <h3 class="mt-4 text-sm sm:text-base font-bold text-slate-800">
              No registrations yet
            </h3>

            <p class="mt-1.5 text-xs sm:text-sm leading-5 text-slate-500">
              Registrations will appear here as visitors sign up.
            </p>
          </div>
        } @else {
          <!-- MOBILE REGISTRATION CARDS -->
          <div class="divide-y divide-slate-100 md:hidden">
            <!-- LIST: renders one block for every reg in recentRegistrations() (track keeps rows stable on updates) -->
            @for (reg of recentRegistrations(); track reg.id) {
              <article
                class="min-w-0 space-y-3 sm:space-y-4 p-3 sm:p-4 transition-all duration-300 ease-out hover:bg-violet-50/30 motion-safe:animate-[fade-in_0.4s_ease-out_both]"
              >
                <div
                  class="flex min-w-0 items-start justify-between gap-2 sm:gap-3"
                >
                  <div class="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
                    <span
                      class="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-violet-100 text-sm font-extrabold text-violet-700 transition-all duration-300 hover:scale-110"
                    >
                      <mat-icon>person</mat-icon>
                    </span>

                    <div class="min-w-0 flex-1">
                      <p
                        class="break-words text-xs sm:text-sm font-bold leading-5 text-slate-900"
                      >
                        {{ reg.participantName }}
                      </p>
                      <p
                        class="mt-1 break-all text-[11px] sm:text-xs leading-5 text-slate-500"
                      >
                        {{ reg.participantEmail }}
                      </p>
                    </div>
                  </div>

                  <span
                    class="max-w-[45%] shrink-0 break-all rounded-lg border border-violet-100 bg-violet-50 px-2 py-1 font-mono text-[9px] sm:text-[10px] font-bold text-violet-700 transition-colors duration-300"
                  >
                    {{ reg.registrationCode }}
                  </span>
                </div>

                <div
                  class="grid grid-cols-2 gap-3 sm:gap-4 rounded-lg sm:rounded-xl bg-slate-50 p-3 text-xs"
                >
                  <div class="min-w-0">
                    <p
                      class="mb-1.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-wide text-slate-400"
                    >
                      Event
                    </p>

                    <a
                      [routerLink]="['/events', reg.eventId, 'manage']"
                      class="break-words text-[11px] sm:text-xs font-bold leading-5 text-violet-700 transition-colors duration-300 hover:text-violet-900 hover:underline"
                    >
                      {{ reg.eventName }}
                    </a>
                  </div>

                  <div class="min-w-0">
                    <p
                      class="mb-1.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-wide text-slate-400"
                    >
                      Ticket
                    </p>

                    <p
                      class="break-words text-[11px] sm:text-xs font-semibold leading-5 text-slate-700"
                    >
                      {{ reg.ticketCategoryName }}
                    </p>
                  </div>

                  <div class="col-span-2 border-t border-slate-200 pt-3">
                    <p
                      class="mb-1.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-wide text-slate-400"
                    >
                      Registered On
                    </p>

                    <p
                      class="text-[11px] sm:text-xs font-semibold text-slate-700"
                    >
                      {{ reg.registeredAt.slice(0, 10) }}
                    </p>
                  </div>
                </div>
              </article>
            }
          </div>

          <!-- TABLET AND DESKTOP TABLE -->
          <div class="hidden overflow-x-auto md:block">
            <table
              class="w-full min-w-[700px] lg:min-w-[760px] border-collapse text-left"
            >
              <thead>
                <tr
                  class="bg-slate-50 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500"
                >
                  <th class="whitespace-nowrap px-3 lg:px-5 py-3 sm:py-4">
                    Registration ID
                  </th>
                  <th class="px-3 lg:px-5 py-3 sm:py-4">Participant</th>
                  <th class="px-3 lg:px-5 py-3 sm:py-4">Event</th>
                  <th class="px-3 lg:px-5 py-3 sm:py-4">Ticket</th>
                  <th class="whitespace-nowrap px-3 lg:px-5 py-3 sm:py-4">
                    Registered
                  </th>
                </tr>
              </thead>

              <tbody class="divide-y divide-slate-100 text-xs sm:text-sm">
                <!-- LIST: renders one block for every reg in recentRegistrations() (track keeps rows stable on updates) -->
                @for (reg of recentRegistrations(); track reg.id) {
                  <tr
                    class="transition-colors duration-300 hover:bg-violet-50/40"
                  >
                    <td class="whitespace-nowrap px-3 lg:px-5 py-3 sm:py-4">
                      <span
                        class="rounded-lg bg-violet-50 px-2 sm:px-2.5 py-1.5 font-mono text-[10px] sm:text-xs font-semibold text-violet-700"
                      >
                        {{ reg.registrationCode }}
                      </span>
                    </td>

                    <td class="min-w-0 px-3 lg:px-5 py-3 sm:py-4">
                      <p class="break-words font-bold text-slate-900">
                        {{ reg.participantName }}
                      </p>
                      <p
                        class="mt-1 break-all text-[10px] sm:text-xs text-slate-500"
                      >
                        {{ reg.participantEmail }}
                      </p>
                    </td>

                    <td class="max-w-[220px] px-3 lg:px-5 py-3 sm:py-4">
                      <a
                        [routerLink]="['/events', reg.eventId, 'manage']"
                        class="break-words font-semibold text-violet-700 transition-colors duration-300 hover:text-violet-900 hover:underline"
                      >
                        {{ reg.eventName }}
                      </a>
                    </td>

                    <td class="px-3 lg:px-5 py-3 sm:py-4 text-slate-600">
                      {{ reg.ticketCategoryName }}
                    </td>

                    <td
                      class="whitespace-nowrap px-3 lg:px-5 py-3 sm:py-4 text-[10px] sm:text-xs font-medium text-slate-500"
                    >
                      {{ reg.registeredAt.slice(0, 10) }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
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
