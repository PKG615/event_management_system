/**
 * FILE: Event Operations: publish/close/cancel, analytics, participants table, CSV export and detail drawer.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { Router, RouterLink } from "@angular/router";
import { ApiClient, extractApiErrorMessage } from "../../core/api.client";
import { EventStepper } from "../../shared/event-stepper";
import { WorkspaceShell } from "../../shared/workspace-shell";
import type {
  EventAnalytics,
  EventRecord,
  ParticipantRecord,
  TicketVerification,
} from "../../../shared/models";

/**
 * WHAT:  Event operations component.
 * WHY:   Last step of creation (publish) and day-to-day management.
 * WHERE: Route "/events/:id/manage".
 */
@Component({
  selector: "app-event-manage",
  imports: [RouterLink, MatIconModule, WorkspaceShell, EventStepper],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Event operations component. Why: Last step of creation (publish) and day-to-day management. Used at: Route "/events/:id/manage". -->

    <app-workspace-shell
      breadcrumb="Event Operations · Step 5 of 5"
      pageTitle="Manage Event & Participants"
    >
      <div
        class="event-page w-full min-w-0 max-w-7xl mx-auto space-y-5 sm:space-y-6"
      >
        <!-- Event Stepper -->

        <!-- Event Stepper Section -->

        <div
          class="event-enter relative isolate min-w-0 w-full
    overflow-hidden rounded-2xl bg-white
    shadow-sm shadow-slate-200/50
    transition-all duration-300
    hover:shadow-lg hover:shadow-violet-100/40
    sm:rounded-3xl"
        >
          <!-- TOP ACCENT -->
          <div
            class="pointer-events-none absolute inset-x-0 top-0
      z-10 h-1 bg-gradient-to-r
      from-violet-500 via-purple-500 to-indigo-500"
          ></div>

          <!-- DECORATIVE BACKGROUND -->
          <div
            class="pointer-events-none absolute -right-16 -top-16
      -z-10 h-40 w-40 rounded-full
      bg-violet-100/40 blur-3xl"
          ></div>

          <!-- CONTENT -->
          <div
            class="relative min-w-0 w-full
      space-y-5 p-3.5 pt-5
      sm:space-y-6 sm:p-5 sm:pt-6
      md:p-6 md:pt-7
      lg:p-7"
          >
            <!-- INTRODUCTION -->
            <div
              class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div class="min-w-0 space-y-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full
              bg-violet-50 px-3 py-1 text-xs font-semibold
              text-violet-700 ring-1 ring-inset ring-violet-100"
                  >
                    <mat-icon class="!h-4 !w-4 !text-base"
                      >edit_calendar</mat-icon
                    >
                    Event setup
                  </span>

                  <span class="text-xs font-medium text-slate-400">
                    Create · Configure · Publish
                  </span>
                </div>

                <h2
                  class="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
                >
                  Let's create your event
                </h2>

                <p
                  class="max-w-2xl text-sm leading-6 text-slate-600 sm:text-base"
                >
                  Bring your event to life by completing each step below. Add
                  the essential details, configure registrations, set up
                  tickets, and review everything before publishing your event.
                </p>
              </div>

              <div
                class="hidden shrink-0 items-center justify-center rounded-2xl
          bg-gradient-to-br from-violet-50 to-indigo-50
          p-3 text-violet-600 sm:flex"
              >
                <mat-icon class="!h-8 !w-8 !text-3xl">event_available</mat-icon>
              </div>
            </div>

            <!-- HELPFUL GUIDANCE -->
            <div
              class="grid min-w-0 grid-cols-1 gap-3
        sm:grid-cols-2 xl:grid-cols-3"
            >
              <div
                class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700"
                >
                  <mat-icon>description</mat-icon>
                </div>
                <div class="min-w-0">
                  <h3 class="text-sm font-semibold text-slate-800">
                    Add event details
                  </h3>
                  <p class="mt-1 text-xs leading-5 text-slate-500">
                    Provide a clear title, description, date, time, and venue so
                    attendees know what to expect.
                  </p>
                </div>
              </div>

              <div
                class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700"
                >
                  <mat-icon>confirmation_number</mat-icon>
                </div>
                <div class="min-w-0">
                  <h3 class="text-sm font-semibold text-slate-800">
                    Configure registration
                  </h3>
                  <p class="mt-1 text-xs leading-5 text-slate-500">
                    Set attendee limits, registration preferences, and ticket
                    information according to your event.
                  </p>
                </div>
              </div>

              <div
                class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:col-span-2 xl:col-span-1"
              >
                <div
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700"
                >
                  <mat-icon>fact_check</mat-icon>
                </div>
                <div class="min-w-0">
                  <h3 class="text-sm font-semibold text-slate-800">
                    Review before publishing
                  </h3>
                  <p class="mt-1 text-xs leading-5 text-slate-500">
                    Check your event information and settings to help ensure a
                    smooth experience for attendees.
                  </p>
                </div>
              </div>
            </div>

            <!-- STEPPER SECTION HEADER -->
            <div
              class="flex min-w-0 flex-col gap-1 border-t border-slate-100 pt-5"
            >
              <h3 class="text-base font-bold text-slate-900 sm:text-lg">
                Event creation steps
              </h3>
              <p class="text-sm leading-5 text-slate-500">
                Complete the sections in order. Your progress will guide you
                through setting up a publish-ready event.
              </p>
            </div>

            <!-- EXISTING ANGULAR STEPPER -->
            <div class="min-w-0 w-full">
              <app-event-stepper [event]="event()" />
            </div>

            <!-- BOTTOM TIP -->
            <div
              class="flex min-w-0 items-start gap-2.5 rounded-xl
        border border-violet-100 bg-violet-50/60 p-3 sm:p-4"
            >
              <mat-icon class="mt-0.5 shrink-0 text-violet-600"
                >lightbulb</mat-icon
              >
              <p class="text-xs leading-5 text-violet-900 sm:text-sm">
                <span class="font-semibold">Helpful tip:</span>
                Keep your event title, schedule, venue, and registration details
                ready before starting. Accurate information makes your event
                easier to understand and helps attendees register with
                confidence.
              </p>
            </div>
          </div>
        </div>

        <!-- Loading -->
        @if (loading()) {
          <div
            class="event-enter relative min-w-0 overflow-hidden rounded-2xl
    border border-violet-100 bg-white p-4 shadow-sm
    sm:p-5 md:p-6 lg:p-8"
            role="status"
            aria-label="Loading event analytics"
          >
            <!-- Decorative background -->
            <div
              class="pointer-events-none absolute -right-10 -top-10
      h-28 w-28 rounded-full bg-violet-100/40 blur-3xl"
            ></div>

            <div class="relative min-w-0 space-y-5 sm:space-y-6 animate-pulse">
              <!-- HEADER SKELETON -->
              <div class="flex items-center gap-3">
                <div
                  class="h-10 w-10 shrink-0 rounded-xl bg-violet-100 sm:h-11 sm:w-11"
                ></div>

                <div class="min-w-0 flex-1 space-y-2">
                  <div
                    class="h-4 w-36 max-w-full rounded-md bg-slate-200"
                  ></div>
                  <div
                    class="h-3 w-52 max-w-[85%] rounded-md bg-slate-100"
                  ></div>
                </div>
              </div>

              <!-- STATISTICS SKELETON -->
              <div
                class="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
              >
                <div
                  class="min-w-0 space-y-4 rounded-xl border border-slate-100
          bg-slate-50/70 p-4 sm:p-5"
                >
                  <div class="flex items-center justify-between gap-3">
                    <div class="h-3 w-24 max-w-full rounded bg-slate-200"></div>
                    <div
                      class="h-5 w-5 shrink-0 rounded-md bg-violet-100"
                    ></div>
                  </div>
                  <div
                    class="h-8 w-20 max-w-full rounded-md bg-slate-200"
                  ></div>
                  <div class="h-1 w-10 rounded-full bg-violet-100"></div>
                </div>

                <div
                  class="min-w-0 space-y-4 rounded-xl border border-slate-100
          bg-slate-50/70 p-4 sm:p-5"
                >
                  <div class="flex items-center justify-between gap-3">
                    <div class="h-3 w-24 max-w-full rounded bg-slate-200"></div>
                    <div
                      class="h-5 w-5 shrink-0 rounded-md bg-emerald-100"
                    ></div>
                  </div>
                  <div
                    class="h-8 w-20 max-w-full rounded-md bg-slate-200"
                  ></div>
                  <div class="h-1 w-10 rounded-full bg-emerald-100"></div>
                </div>

                <div
                  class="min-w-0 space-y-4 rounded-xl border border-slate-100
          bg-slate-50/70 p-4 sm:p-5"
                >
                  <div class="flex items-center justify-between gap-3">
                    <div class="h-3 w-24 max-w-full rounded bg-slate-200"></div>
                    <div class="h-5 w-5 shrink-0 rounded-md bg-amber-100"></div>
                  </div>
                  <div
                    class="h-8 w-20 max-w-full rounded-md bg-slate-200"
                  ></div>
                  <div class="h-1 w-10 rounded-full bg-amber-100"></div>
                </div>
              </div>

              <!-- CHART SKELETON -->
              <div
                class="flex min-w-0 h-48 items-end gap-2 overflow-hidden
        rounded-xl border border-slate-100 bg-slate-50/70
        p-3 sm:h-52 sm:gap-3 sm:p-5 md:h-56"
              >
                <div class="h-[35%] flex-1 rounded-t-md bg-violet-100"></div>
                <div class="h-[55%] flex-1 rounded-t-md bg-violet-100"></div>
                <div class="h-[42%] flex-1 rounded-t-md bg-violet-100"></div>
                <div class="h-[75%] flex-1 rounded-t-md bg-violet-100"></div>
                <div class="h-[60%] flex-1 rounded-t-md bg-violet-100"></div>
                <div class="h-[90%] flex-1 rounded-t-md bg-violet-100"></div>
                <div class="h-[48%] flex-1 rounded-t-md bg-violet-100"></div>
                <div class="h-[68%] flex-1 rounded-t-md bg-violet-100"></div>
              </div>

              <!-- ACCESSIBLE LOADING TEXT -->
              <p class="text-center text-xs font-medium text-slate-400">
                Loading event analytics...
              </p>
            </div>
          </div>
        } @else if (event(); as ev) {
          <!-- Error Message -->
          @if (errorMessage()) {
            <div
              class="event-enter relative flex min-w-0 items-start gap-3
    overflow-hidden rounded-xl border border-rose-200
    bg-gradient-to-r from-rose-50 to-white
    p-3.5 text-rose-700 shadow-sm
    transition-all duration-300
    sm:gap-4 sm:p-4 md:p-5"
              role="alert"
            >
              <!-- ERROR ICON -->
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center
      rounded-lg bg-rose-100 text-rose-600
      ring-1 ring-rose-200/70 sm:h-10 sm:w-10"
              >
                <mat-icon class="!text-xl sm:!text-2xl">
                  error_outline
                </mat-icon>
              </div>

              <!-- ERROR MESSAGE -->
              <div class="min-w-0 flex-1 pt-0.5">
                <p class="text-xs font-bold text-rose-800 sm:text-sm">
                  Something went wrong
                </p>

                <p
                  class="mt-1 min-w-0 break-words text-[11px]
        leading-relaxed text-rose-700 sm:text-sm"
                >
                  {{ errorMessage() }}
                </p>
              </div>
            </div>
          }

          <!-- Success Message -->
          @if (actionMessage()) {
            <div
              class="event-enter relative flex min-w-0 items-start gap-3
    overflow-hidden rounded-xl border border-emerald-200
    bg-gradient-to-r from-emerald-50 to-white
    p-3.5 text-emerald-800 shadow-sm
    transition-all duration-300
    sm:gap-4 sm:p-4 md:p-5"
              role="status"
            >
              <!-- SUCCESS ICON -->
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center
      rounded-lg bg-emerald-100 text-emerald-600
      ring-1 ring-emerald-200/70 sm:h-10 sm:w-10"
              >
                <mat-icon class="!text-xl sm:!text-2xl">
                  check_circle
                </mat-icon>
              </div>

              <!-- SUCCESS MESSAGE -->
              <div class="min-w-0 flex-1 pt-0.5">
                <p class="text-xs font-bold text-emerald-800 sm:text-sm">
                  Successfully completed
                </p>

                <p
                  class="mt-1 min-w-0 break-words text-[11px]
        leading-relaxed text-emerald-700 sm:text-sm"
                >
                  {{ actionMessage() }}
                </p>
              </div>
            </div>
          }

          <!-- Publishing & Public Link -->

          <section
            class="event-enter relative min-w-0 space-y-6 overflow-hidden
    rounded-2xl border border-violet-100 bg-white p-4 shadow-sm
    transition-all duration-300 hover:shadow-md
    sm:p-5 md:p-6 lg:p-7"
          >
            <!-- DECORATIVE BACKGROUND -->
            <div
              class="pointer-events-none absolute -right-16 -top-16
      h-48 w-48 rounded-full bg-violet-100/50 blur-3xl"
            ></div>

            <div class="relative min-w-0 space-y-6">
              <!-- HEADER AND LIFECYCLE ACTIONS -->
              <div
                class="flex min-w-0 flex-col gap-5
        xl:flex-row xl:items-start xl:justify-between"
              >
                <!-- SECTION HEADING -->
                <div class="flex min-w-0 items-start gap-3">
                  <div
                    class="flex h-11 w-11 shrink-0 items-center justify-center
            rounded-xl border border-violet-100 bg-violet-50
            text-violet-600 sm:h-12 sm:w-12"
                  >
                    <mat-icon class="!text-2xl">campaign</mat-icon>
                  </div>

                  <div class="min-w-0 flex-1 space-y-1.5">
                    <div class="flex flex-wrap items-center gap-2">
                      <h3
                        class="text-sm font-bold tracking-tight text-slate-900 sm:text-lg"
                      >
                        Publishing &amp; Public Link
                      </h3>

                      @if (ev.publicationStatus === "published") {
                        <span
                          class="inline-flex items-center gap-1 rounded-full
                  border border-emerald-200 bg-emerald-50
                  px-2.5 py-1 text-[10px] font-bold text-emerald-700"
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                          ></span>
                          Published
                        </span>
                      } @else if (ev.publicationStatus === "taken_down") {
                        <span
                          class="rounded-full border border-rose-200 bg-rose-50
                  px-2.5 py-1 text-[10px] font-bold text-rose-700"
                        >
                          Taken Down
                        </span>
                      } @else if (ev.publicationStatus === "cancelled") {
                        <span
                          class="rounded-full border border-slate-200 bg-slate-100
                  px-2.5 py-1 text-[10px] font-bold text-slate-600"
                        >
                          Cancelled
                        </span>
                      } @else {
                        <span
                          class="rounded-full border border-amber-200 bg-amber-50
                  px-2.5 py-1 text-[10px] font-bold text-amber-700"
                        >
                          Draft
                        </span>
                      }
                    </div>

                    <p
                      class="max-w-2xl break-words text-xs leading-relaxed text-slate-500 sm:text-sm"
                    >
                      Control your event's public visibility, registration
                      availability, and attendee access from one place.
                    </p>

                    @if (ev.publicationStatus === "taken_down") {
                      <div
                        class="mt-3 flex min-w-0 items-start gap-2 rounded-xl
                border border-rose-200 bg-rose-50 p-3"
                      >
                        <mat-icon class="!text-lg shrink-0 text-rose-600">
                          warning
                        </mat-icon>

                        <p
                          class="min-w-0 break-words text-xs leading-relaxed text-rose-700 sm:text-sm"
                        >
                          <span class="font-bold"
                            >Taken down by Platform Admin:</span
                          >
                          {{ ev.takedownReason || "Policy violation" }}
                        </p>
                      </div>
                    }
                  </div>
                </div>

                <!-- LIFECYCLE BUTTONS -->
                <div
                  class="grid w-full min-w-0 grid-cols-1 gap-2
          sm:grid-cols-2 lg:grid-cols-3 xl:w-auto
          xl:max-w-3xl xl:shrink-0"
                >
                  @if (ev.publicationStatus === "published") {
                    <a
                      [routerLink]="['/event', ev.slug]"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="action-btn flex min-h-11 w-full items-center
              justify-center gap-2 rounded-xl border border-violet-200
              bg-violet-50 px-3 py-2.5 text-xs font-semibold
              text-violet-700 transition-all duration-200
              hover:-translate-y-0.5 hover:bg-violet-100
              active:scale-[0.98]
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-violet-500 focus-visible:ring-offset-2
              sm:text-sm"
                    >
                      <mat-icon class="!text-xl">open_in_new</mat-icon>
                      <span>Public Page</span>
                    </a>

                    <!-- ACTION unpublish(): Hides the event. -->
                    <button
                      type="button"
                      (click)="unpublish()"
                      class="action-btn flex min-h-11 w-full items-center
              justify-center gap-2 rounded-xl border border-slate-200
              bg-slate-50 px-3 py-2.5 text-xs font-semibold
              text-slate-700 transition-all duration-200
              hover:-translate-y-0.5 hover:bg-slate-100
              active:scale-[0.98]
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-violet-500 focus-visible:ring-offset-2
              sm:text-sm"
                    >
                      <mat-icon class="!text-xl">visibility_off</mat-icon>
                      <span>Unpublish</span>
                    </button>
                  } @else if (
                    ev.publicationStatus !== "taken_down" &&
                    ev.publicationStatus !== "cancelled"
                  ) {
                    <!-- ACTION publish(): Publishes the event. -->
                    <button
                      type="button"
                      (click)="publish()"
                      [disabled]="publishing()"
                      class="action-btn flex min-h-11 w-full items-center
              justify-center gap-2 rounded-xl border border-emerald-600
              bg-emerald-600 px-3 py-2.5 text-xs font-semibold
              text-white shadow-sm shadow-emerald-600/15
              transition-all duration-200 hover:-translate-y-0.5
              hover:bg-emerald-700 active:scale-[0.98]
              disabled:cursor-not-allowed disabled:opacity-60
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-emerald-500 focus-visible:ring-offset-2
              sm:text-sm"
                    >
                      <mat-icon class="!text-xl">
                        {{ publishing() ? "sync" : "public" }}
                      </mat-icon>

                      <span>
                        {{ publishing() ? "Publishing..." : "Publish Event" }}
                      </span>
                    </button>
                  }

                  @if (
                    ev.registrationStatus === "open" &&
                    ev.publicationStatus !== "cancelled"
                  ) {
                    <!-- ACTION closeRegistrations(): Stops new sign-ups. -->
                    <button
                      type="button"
                      (click)="closeRegistrations()"
                      class="action-btn flex min-h-11 w-full items-center
              justify-center gap-2 rounded-xl border border-amber-200
              bg-amber-50 px-3 py-2.5 text-xs font-semibold
              text-amber-800 transition-all duration-200
              hover:-translate-y-0.5 hover:bg-amber-100
              active:scale-[0.98]
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-amber-500 focus-visible:ring-offset-2
              sm:text-sm"
                    >
                      <mat-icon class="!text-xl">lock</mat-icon>
                      <span>Close Registrations</span>
                    </button>
                  } @else if (
                    ev.publicationStatus !== "cancelled" &&
                    ev.publicationStatus !== "taken_down"
                  ) {
                    <!-- ACTION reopenRegistrations(): Allows sign-ups again. -->
                    <button
                      type="button"
                      (click)="reopenRegistrations()"
                      class="action-btn flex min-h-11 w-full items-center
              justify-center gap-2 rounded-xl border border-slate-200
              bg-slate-50 px-3 py-2.5 text-xs font-semibold
              text-slate-700 transition-all duration-200
              hover:-translate-y-0.5 hover:bg-slate-100
              active:scale-[0.98]
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-violet-500 focus-visible:ring-offset-2
              sm:text-sm"
                    >
                      <mat-icon class="!text-xl">lock_open</mat-icon>
                      <span>Reopen Registrations</span>
                    </button>
                  }

                  @if (ev.publicationStatus !== "cancelled") {
                    <button
                      type="button"
                      (click)="confirmAction.set('cancel')"
                      class="action-btn flex min-h-11 w-full items-center
              justify-center gap-2 rounded-xl border border-rose-200
              bg-rose-50 px-3 py-2.5 text-xs font-semibold
              text-rose-700 transition-all duration-200
              hover:-translate-y-0.5 hover:bg-rose-100
              active:scale-[0.98]
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-rose-500 focus-visible:ring-offset-2
              sm:text-sm"
                    >
                      <mat-icon class="!text-xl">event_busy</mat-icon>
                      <span>Cancel Event</span>
                    </button>
                  }

                  <button
                    type="button"
                    (click)="confirmAction.set('delete')"
                    class="action-btn flex min-h-11 w-full items-center
            justify-center gap-2 rounded-xl bg-rose-600
            px-3 py-2.5 text-xs font-semibold text-white
            shadow-sm shadow-rose-600/15
            transition-all duration-200 hover:-translate-y-0.5
            hover:bg-rose-700 active:scale-[0.98]
            focus-visible:outline-none focus-visible:ring-2
            focus-visible:ring-rose-500 focus-visible:ring-offset-2
            sm:text-sm"
                  >
                    <mat-icon class="!text-xl">delete_outline</mat-icon>
                    <span>Delete Event</span>
                  </button>
                </div>
              </div>

              <!-- PUBLISHING GUIDE -->
              <div
                class="space-y-4 rounded-2xl border border-violet-100
        bg-gradient-to-br from-violet-50/80 to-white p-4
        sm:p-5"
              >
                <div class="flex items-start gap-3">
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center
            rounded-lg bg-white text-violet-600 shadow-sm"
                  >
                    <mat-icon>lightbulb</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h4 class="text-sm font-bold text-slate-900">
                      Publishing Guide
                    </h4>
                    <p class="mt-1 text-xs leading-relaxed text-slate-500">
                      Follow these steps to make your event accessible and
                      manage attendee registrations effectively.
                    </p>
                  </div>
                </div>

                <div
                  class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
                >
                  <!-- GUIDE ITEM 1 -->
                  <div
                    class="flex min-w-0 items-start gap-3 rounded-xl
            border border-violet-100 bg-white p-3
            transition-all duration-200 hover:-translate-y-0.5
            hover:shadow-sm"
                  >
                    <div
                      class="flex h-8 w-8 shrink-0 items-center justify-center
              rounded-lg bg-emerald-50 text-emerald-600"
                    >
                      <mat-icon class="!text-lg">public</mat-icon>
                    </div>

                    <div class="min-w-0">
                      <p class="text-xs font-bold text-slate-800">
                        Publish Event
                      </p>
                      <p
                        class="mt-1 text-[11px] leading-relaxed text-slate-500"
                      >
                        Make your event page publicly accessible.
                      </p>
                    </div>
                  </div>

                  <!-- GUIDE ITEM 2 -->
                  <div
                    class="flex min-w-0 items-start gap-3 rounded-xl
            border border-violet-100 bg-white p-3
            transition-all duration-200 hover:-translate-y-0.5
            hover:shadow-sm"
                  >
                    <div
                      class="flex h-8 w-8 shrink-0 items-center justify-center
              rounded-lg bg-blue-50 text-blue-600"
                    >
                      <mat-icon class="!text-lg">share</mat-icon>
                    </div>

                    <div class="min-w-0">
                      <p class="text-xs font-bold text-slate-800">
                        Share Public Link
                      </p>
                      <p
                        class="mt-1 text-[11px] leading-relaxed text-slate-500"
                      >
                        Share your event URL with potential attendees.
                      </p>
                    </div>
                  </div>

                  <!-- GUIDE ITEM 3 -->
                  <div
                    class="flex min-w-0 items-start gap-3 rounded-xl
            border border-violet-100 bg-white p-3
            transition-all duration-200 hover:-translate-y-0.5
            hover:shadow-sm"
                  >
                    <div
                      class="flex h-8 w-8 shrink-0 items-center justify-center
              rounded-lg bg-amber-50 text-amber-600"
                    >
                      <mat-icon class="!text-lg">how_to_reg</mat-icon>
                    </div>

                    <div class="min-w-0">
                      <p class="text-xs font-bold text-slate-800">
                        Manage Registrations
                      </p>
                      <p
                        class="mt-1 text-[11px] leading-relaxed text-slate-500"
                      >
                        Open or close attendee sign-ups when needed.
                      </p>
                    </div>
                  </div>

                  <!-- GUIDE ITEM 4 -->
                  <div
                    class="flex min-w-0 items-start gap-3 rounded-xl
            border border-violet-100 bg-white p-3
            transition-all duration-200 hover:-translate-y-0.5
            hover:shadow-sm"
                  >
                    <div
                      class="flex h-8 w-8 shrink-0 items-center justify-center
              rounded-lg bg-slate-100 text-slate-600"
                    >
                      <mat-icon class="!text-lg">visibility_off</mat-icon>
                    </div>

                    <div class="min-w-0">
                      <p class="text-xs font-bold text-slate-800">
                        Control Visibility
                      </p>
                      <p
                        class="mt-1 text-[11px] leading-relaxed text-slate-500"
                      >
                        Unpublish your event when public access is no longer
                        needed.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- PUBLIC URL SLUG -->
              <div
                class="min-w-0 space-y-4 border-t border-slate-100 pt-5 sm:pt-6"
              >
                <!-- SLUG HEADER -->
                <div class="flex min-w-0 items-start gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center
            rounded-xl bg-violet-50 text-violet-600"
                  >
                    <mat-icon>link</mat-icon>
                  </div>

                  <div class="min-w-0 flex-1 space-y-1">
                    <h4 class="text-sm font-bold text-slate-900 sm:text-base">
                      Customize Your Public Event URL
                    </h4>

                    <p
                      class="max-w-2xl text-xs leading-relaxed text-slate-500 sm:text-sm"
                    >
                      Create a clean, memorable URL for your event. A
                      descriptive link makes it easier for attendees to
                      recognize and share your event.
                    </p>
                  </div>
                </div>

                <!-- SLUG INPUT -->
                <div class="min-w-0 space-y-2">
                  <label
                    for="ev-slug-input"
                    class="block text-xs font-bold text-slate-700 sm:text-sm"
                  >
                    Public URL Slug
                  </label>

                  <div
                    class="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-stretch"
                  >
                    <div
                      class="flex min-h-12 min-w-0 flex-1 items-center
              overflow-hidden rounded-xl border border-slate-200
              bg-slate-50 transition-all duration-200
              hover:border-violet-200 hover:bg-white
              focus-within:border-violet-500
              focus-within:bg-white focus-within:ring-4
              focus-within:ring-violet-100"
                    >
                      <span
                        class="flex h-full shrink-0 items-center border-r
                border-slate-200 bg-slate-100 px-3 py-3
                font-mono text-[10px] font-semibold text-slate-500
                sm:text-xs"
                      >
                        /event/
                      </span>

                      <input
                        id="ev-slug-input"
                        type="text"
                        [value]="slugInput()"
                        (input)="slugInput.set($any($event.target).value)"
                        class="h-12 w-full min-w-0 bg-transparent
                px-3 py-3 font-mono text-xs text-slate-800
                outline-none placeholder:text-slate-400 sm:text-sm"
                        placeholder="your-event-name"
                      />
                    </div>

                    <!-- ACTION publishWithCustomSlug(): Saves custom URL slug. -->
                    <button
                      type="button"
                      (click)="publishWithCustomSlug()"
                      class="action-btn flex min-h-12 w-full shrink-0
              items-center justify-center gap-2 rounded-xl
              bg-violet-600 px-5 py-3 text-xs font-semibold
              text-white shadow-md shadow-violet-600/20
              transition-all duration-200 hover:-translate-y-0.5
              hover:bg-violet-700 active:scale-[0.98]
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-violet-500 focus-visible:ring-offset-2
              sm:w-auto sm:text-sm"
                    >
                      <mat-icon class="!text-xl">edit</mat-icon>
                      <span>Update Slug</span>
                    </button>
                  </div>

                  <p
                    class="text-[10px] leading-relaxed text-slate-400 sm:text-xs"
                  >
                    Use a short, descriptive name that attendees can easily
                    remember.
                  </p>
                </div>

                <!-- SLUG TIPS -->
                <div
                  class="rounded-xl border border-slate-200
          bg-slate-50/80 p-3.5 sm:p-4"
                >
                  <div class="flex items-center gap-2">
                    <mat-icon class="!text-lg text-violet-600"
                      >tips_and_updates</mat-icon
                    >
                    <h5 class="text-xs font-bold text-slate-800 sm:text-sm">
                      Tips for a Better Event URL
                    </h5>
                  </div>

                  <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div class="flex items-start gap-2">
                      <mat-icon class="!text-base shrink-0 text-emerald-600">
                        check_circle
                      </mat-icon>
                      <p
                        class="text-[11px] leading-relaxed text-slate-600 sm:text-xs"
                      >
                        Keep your URL short and descriptive.
                      </p>
                    </div>

                    <div class="flex items-start gap-2">
                      <mat-icon class="!text-base shrink-0 text-emerald-600">
                        check_circle
                      </mat-icon>
                      <p
                        class="text-[11px] leading-relaxed text-slate-600 sm:text-xs"
                      >
                        Use simple words related to your event.
                      </p>
                    </div>

                    <div class="flex items-start gap-2">
                      <mat-icon class="!text-base shrink-0 text-emerald-600">
                        check_circle
                      </mat-icon>
                      <p
                        class="text-[11px] leading-relaxed text-slate-600 sm:text-xs"
                      >
                        Avoid unnecessary special characters.
                      </p>
                    </div>

                    <div class="flex items-start gap-2">
                      <mat-icon class="!text-base shrink-0 text-emerald-600">
                        check_circle
                      </mat-icon>
                      <p
                        class="text-[11px] leading-relaxed text-slate-600 sm:text-xs"
                      >
                        Review your URL before sharing it.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- BEFORE YOU SHARE -->
              <div
                class="rounded-xl border border-blue-100 bg-blue-50/70
        p-4 sm:p-5"
              >
                <div class="flex items-start gap-3">
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center
            rounded-lg bg-white text-blue-600 shadow-sm"
                  >
                    <mat-icon>fact_check</mat-icon>
                  </div>

                  <div class="min-w-0 flex-1">
                    <h4 class="text-xs font-bold text-slate-900 sm:text-sm">
                      Before You Share Your Event
                    </h4>

                    <p
                      class="mt-1 text-[11px] leading-relaxed text-slate-600 sm:text-xs"
                    >
                      Review the important event information to help attendees
                      understand what to expect.
                    </p>
                  </div>
                </div>

                <div
                  class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                >
                  <div class="flex items-start gap-2">
                    <mat-icon class="!text-lg shrink-0 text-blue-600">
                      title
                    </mat-icon>
                    <div>
                      <p class="text-xs font-semibold text-slate-800">
                        Event Details
                      </p>
                      <p
                        class="mt-0.5 text-[11px] leading-relaxed text-slate-500"
                      >
                        Check the event title and description.
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start gap-2">
                    <mat-icon class="!text-lg shrink-0 text-blue-600">
                      calendar_month
                    </mat-icon>
                    <div>
                      <p class="text-xs font-semibold text-slate-800">
                        Date &amp; Time
                      </p>
                      <p
                        class="mt-0.5 text-[11px] leading-relaxed text-slate-500"
                      >
                        Confirm the schedule and event duration.
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start gap-2">
                    <mat-icon class="!text-lg shrink-0 text-blue-600">
                      location_on
                    </mat-icon>
                    <div>
                      <p class="text-xs font-semibold text-slate-800">Venue</p>
                      <p
                        class="mt-0.5 text-[11px] leading-relaxed text-slate-500"
                      >
                        Verify the venue or event location details.
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start gap-2">
                    <mat-icon class="!text-lg shrink-0 text-blue-600">
                      confirmation_number
                    </mat-icon>
                    <div>
                      <p class="text-xs font-semibold text-slate-800">
                        Ticket Information
                      </p>
                      <p
                        class="mt-0.5 text-[11px] leading-relaxed text-slate-500"
                      >
                        Review ticket types, pricing, and availability.
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start gap-2">
                    <mat-icon class="!text-lg shrink-0 text-blue-600">
                      how_to_reg
                    </mat-icon>
                    <div>
                      <p class="text-xs font-semibold text-slate-800">
                        Registration
                      </p>
                      <p
                        class="mt-0.5 text-[11px] leading-relaxed text-slate-500"
                      >
                        Make sure registration availability is correct.
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start gap-2">
                    <mat-icon class="!text-lg shrink-0 text-blue-600">
                      link
                    </mat-icon>
                    <div>
                      <p class="text-xs font-semibold text-slate-800">
                        Public URL
                      </p>
                      <p
                        class="mt-0.5 text-[11px] leading-relaxed text-slate-500"
                      >
                        Check that your event link is ready to share.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- CONFIRMATION PANEL -->
              @if (confirmAction()) {
                <div
                  class="confirm-enter flex min-w-0 flex-col gap-4
          rounded-xl border border-rose-200 bg-rose-50/80
          p-3.5 transition-all duration-300
          sm:p-4 md:p-5 xl:flex-row xl:items-center
          xl:justify-between"
                >
                  <!-- WARNING MESSAGE -->
                  <div class="flex min-w-0 items-start gap-3">
                    <div
                      class="flex h-9 w-9 shrink-0 items-center
              justify-center rounded-lg bg-rose-100
              text-rose-600"
                    >
                      <mat-icon class="!text-xl">warning</mat-icon>
                    </div>

                    <div class="min-w-0 flex-1">
                      <p class="text-xs font-bold text-rose-900 sm:text-sm">
                        {{
                          confirmAction() === "delete"
                            ? "Confirm event deletion"
                            : "Confirm event cancellation"
                        }}
                      </p>

                      <p
                        class="mt-1 break-words text-[11px] font-medium
                leading-relaxed text-rose-800 sm:text-sm"
                      >
                        {{
                          confirmAction() === "delete"
                            ? "Permanently delete this event and all participant registrations? This cannot be undone."
                            : "Cancel this event? Public access and registrations will be closed."
                        }}
                      </p>
                    </div>
                  </div>

                  <!-- CONFIRMATION BUTTONS -->
                  <div
                    class="grid w-full min-w-0 grid-cols-1 gap-2
            sm:grid-cols-2 xl:w-auto xl:shrink-0"
                  >
                    <button
                      type="button"
                      (click)="confirmAction.set(null)"
                      class="action-btn flex min-h-11 w-full items-center
              justify-center rounded-xl border border-slate-200
              bg-white px-4 py-2.5 text-xs font-semibold
              text-slate-700 transition-all duration-200
              hover:bg-slate-50 active:scale-[0.98]
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-violet-500 focus-visible:ring-offset-2
              sm:text-sm"
                    >
                      Keep Event
                    </button>

                    <!-- ACTION executeConfirmedAction(): Executes the confirmed action. -->
                    <button
                      type="button"
                      (click)="executeConfirmedAction()"
                      class="action-btn flex min-h-11 w-full items-center
              justify-center gap-2 rounded-xl bg-rose-600
              px-4 py-2.5 text-xs font-semibold text-white
              transition-all duration-200 hover:bg-rose-700
              active:scale-[0.98]
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-rose-500 focus-visible:ring-offset-2
              sm:text-sm"
                    >
                      <mat-icon class="!text-lg">check_circle</mat-icon>
                      <span>
                        {{
                          confirmAction() === "delete"
                            ? "Confirm Delete"
                            : "Confirm Cancel"
                        }}
                      </span>
                    </button>
                  </div>
                </div>
              }
            </div>
          </section>

          <!-- Event Performance -->
          @if (analytics(); as stats) {
            <section
              class="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12 xl:gap-6"
            >
              <!-- REGISTRATION STATISTICS -->
              <div
                class="event-enter relative min-w-0 overflow-hidden rounded-2xl
      border border-violet-100 bg-white p-4 shadow-sm
      transition-all duration-300 hover:shadow-md
      sm:p-5 md:p-6 lg:p-7 xl:col-span-7"
              >
                <!-- DECORATIVE ACCENT -->
                <div
                  class="pointer-events-none absolute right-0 top-0 h-24 w-24
        rounded-full bg-violet-100/40 blur-3xl"
                ></div>

                <div class="relative min-w-0 space-y-5 sm:space-y-6">
                  <!-- HEADER -->
                  <div class="flex min-w-0 items-start gap-3">
                    <div
                      class="flex h-10 w-10 shrink-0 items-center justify-center
            rounded-xl bg-violet-50 text-violet-600
            ring-1 ring-violet-100 sm:h-11 sm:w-11"
                    >
                      <mat-icon>analytics</mat-icon>
                    </div>

                    <div class="min-w-0 flex-1">
                      <h3
                        class="text-sm font-bold tracking-tight text-slate-900 sm:text-base"
                      >
                        Event Performance
                      </h3>
                      <p class="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
                        Registration insights, ticket availability, and event
                        capacity.
                      </p>
                      <p
                        class="mt-2 max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm"
                      >
                        Monitor how attendees are registering for your event.
                        Review total registrations, remaining seats, and ticket
                        category availability to understand current demand and
                        manage capacity effectively.
                      </p>
                    </div>
                  </div>

                  <!-- STATS CARDS -->
                  <div
                    class="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-3 md:gap-4"
                  >
                    <!-- TOTAL REGISTRATIONS -->
                    <div
                      class="stat-card group min-w-0 rounded-xl border border-violet-100
            bg-gradient-to-br from-violet-50/80 to-white p-4
            transition-all duration-300 ease-out
            hover:-translate-y-1 hover:border-violet-200 hover:shadow-md
            sm:p-4 md:p-5"
                    >
                      <div
                        class="flex min-w-0 items-center justify-between gap-2"
                      >
                        <p
                          class="min-w-0 text-[11px] font-medium leading-relaxed text-slate-500 sm:text-xs"
                        >
                          Total Registrations
                        </p>
                        <mat-icon
                          class="!h-5 !w-5 shrink-0 !text-xl text-violet-500"
                        >
                          groups
                        </mat-icon>
                      </div>

                      <p
                        class="mt-3 break-words text-2xl font-extrabold tracking-tight
              text-slate-900 tabular-nums sm:text-2xl md:text-3xl"
                      >
                        {{ stats.totalRegistrations }}
                      </p>

                      <p
                        class="mt-2 text-[10px] leading-4 text-slate-500 sm:text-xs"
                      >
                        Total attendee registrations recorded for this event.
                      </p>

                      <div
                        class="mt-3 h-1 w-10 rounded-full bg-violet-500 transition-all duration-300 group-hover:w-16"
                      ></div>
                    </div>

                    <!-- SEATS REMAINING -->
                    <div
                      class="stat-card group min-w-0 rounded-xl border border-emerald-100
            bg-gradient-to-br from-emerald-50/80 to-white p-4
            transition-all duration-300 ease-out
            hover:-translate-y-1 hover:border-emerald-200 hover:shadow-md
            sm:p-4 md:p-5"
                    >
                      <div
                        class="flex min-w-0 items-center justify-between gap-2"
                      >
                        <p
                          class="min-w-0 text-[11px] font-medium leading-relaxed text-slate-500 sm:text-xs"
                        >
                          Seats Remaining
                        </p>
                        <mat-icon
                          class="!h-5 !w-5 shrink-0 !text-xl text-emerald-600"
                        >
                          event_seat
                        </mat-icon>
                      </div>

                      <p
                        class="mt-3 break-words text-2xl font-extrabold tracking-tight
              text-slate-900 tabular-nums sm:text-2xl md:text-3xl"
                      >
                        {{ stats.seatsRemaining }}
                      </p>

                      <p
                        class="mt-2 text-[10px] leading-4 text-slate-500 sm:text-xs"
                      >
                        Available places based on the current registration
                        capacity.
                      </p>

                      <div
                        class="mt-3 h-1 w-10 rounded-full bg-emerald-500 transition-all duration-300 group-hover:w-16"
                      ></div>
                    </div>

                    <!-- EVENT CAPACITY -->
                    <div
                      class="stat-card group min-w-0 rounded-xl border border-amber-100
            bg-gradient-to-br from-amber-50/80 to-white p-4
            transition-all duration-300 ease-out
            hover:-translate-y-1 hover:border-amber-200 hover:shadow-md
            sm:p-4 md:p-5"
                    >
                      <div
                        class="flex min-w-0 items-center justify-between gap-2"
                      >
                        <p
                          class="min-w-0 text-[11px] font-medium leading-relaxed text-slate-500 sm:text-xs"
                        >
                          Event Capacity
                        </p>
                        <mat-icon
                          class="!h-5 !w-5 shrink-0 !text-xl text-amber-500"
                        >
                          confirmation_number
                        </mat-icon>
                      </div>

                      <p
                        class="mt-3 break-words text-2xl font-extrabold tracking-tight
              text-slate-900 tabular-nums sm:text-2xl md:text-3xl"
                      >
                        {{ stats.maxRegistrations }}
                      </p>

                      <p
                        class="mt-2 text-[10px] leading-4 text-slate-500 sm:text-xs"
                      >
                        Maximum number of registrations allowed for this event.
                      </p>

                      <div
                        class="mt-3 h-1 w-10 rounded-full bg-amber-500 transition-all duration-300 group-hover:w-16"
                      ></div>
                    </div>
                  </div>

                  <!-- TICKET CATEGORY PROGRESS -->
                  <div
                    class="min-w-0 space-y-4 border-t border-slate-100 pt-5 sm:pt-6"
                  >
                    <div
                      class="flex min-w-0 flex-col gap-1.5
            sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                    >
                      <div>
                        <h4 class="text-xs font-bold text-slate-800 sm:text-sm">
                          Registrations by Ticket Category
                        </h4>
                        <p
                          class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs"
                        >
                          Track confirmed registrations against the available
                          quantity for each ticket type.
                        </p>
                      </div>

                      <span
                        class="inline-flex w-fit shrink-0 items-center rounded-full
              bg-violet-50 px-2.5 py-1 text-[10px]
              font-semibold text-violet-600 sm:text-xs"
                      >
                        Capacity usage
                      </span>
                    </div>

                    @for (
                      cat of stats.categoryCounts;
                      track cat.ticketCategoryId
                    ) {
                      <div
                        class="min-w-0 space-y-2 rounded-xl border border-slate-100
              bg-slate-50/60 p-3 transition-all duration-200
              hover:border-violet-100 hover:bg-violet-50/30
              sm:p-4"
                      >
                        <div
                          class="flex min-w-0 flex-col gap-1.5
                sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                        >
                          <span
                            class="min-w-0 break-words text-xs font-semibold
                  text-slate-800 sm:text-sm"
                          >
                            {{ cat.name }}
                          </span>

                          <span
                            class="text-[10px] font-medium text-slate-500
                  tabular-nums sm:text-xs"
                          >
                            {{ cat.confirmedCount }} / {{ cat.quantity }} ({{
                              cat.remainingCount
                            }}
                            left)
                          </span>
                        </div>

                        <div
                          class="h-2.5 w-full overflow-hidden rounded-full
                bg-slate-200/80"
                        >
                          <div
                            class="progress-fill h-full rounded-full bg-gradient-to-r
                  from-violet-600 to-indigo-500
                  transition-all duration-700 ease-out"
                            [style.width.%]="
                              cat.quantity > 0
                                ? (cat.confirmedCount / cat.quantity) * 100
                                : 0
                            "
                          ></div>
                        </div>
                      </div>
                    }

                    <!-- CATEGORY GUIDANCE -->
                    <div
                      class="flex items-start gap-2 rounded-xl
            border border-violet-100 bg-violet-50/60 p-3"
                    >
                      <mat-icon class="mt-0.5 shrink-0 text-violet-600">
                        lightbulb
                      </mat-icon>
                      <p
                        class="text-[11px] leading-5 text-violet-900 sm:text-xs"
                      >
                        <span class="font-semibold">Organizer tip:</span>
                        Keep an eye on ticket categories with limited
                        availability. Monitoring registration levels can help
                        you plan attendee capacity and communicate ticket
                        availability more effectively.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- REGISTRATION CHART -->
              <div
                class="event-enter relative min-w-0 overflow-hidden rounded-2xl
      border border-violet-100 bg-white p-4 shadow-sm
      transition-all duration-300 hover:shadow-md
      sm:p-5 md:p-6 lg:p-7 xl:col-span-5"
              >
                <!-- DECORATIVE ACCENT -->
                <div
                  class="pointer-events-none absolute right-0 top-0 h-24 w-24
        rounded-full bg-indigo-100/40 blur-3xl"
                ></div>

                <div class="relative min-w-0 space-y-5">
                  <!-- HEADER -->
                  <div class="flex min-w-0 items-start gap-3">
                    <div
                      class="flex h-10 w-10 shrink-0 items-center justify-center
            rounded-xl bg-indigo-50 text-indigo-600
            ring-1 ring-indigo-100 sm:h-11 sm:w-11"
                    >
                      <mat-icon>show_chart</mat-icon>
                    </div>

                    <div class="min-w-0">
                      <p
                        class="text-[10px] font-semibold uppercase tracking-wider text-indigo-500 sm:text-[11px]"
                      >
                        Registration insights
                      </p>
                      <h3
                        class="text-sm font-bold tracking-tight text-slate-900 sm:text-base"
                      >
                        Registrations Over Time
                      </h3>
                      <p
                        class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs"
                      >
                        Visualize daily registration activity and identify
                        changes in attendee interest throughout the event
                        registration period.
                      </p>
                    </div>
                  </div>

                  <!-- EMPTY STATE -->
                  @if (stats.registrationsOverTime.length === 0) {
                    <div
                      class="flex min-h-48 flex-col items-center justify-center
            rounded-xl border border-dashed border-slate-200
            bg-slate-50/70 p-5 text-center sm:min-h-56"
                    >
                      <div
                        class="flex h-14 w-14 items-center justify-center
              rounded-2xl bg-indigo-50 text-indigo-400"
                      >
                        <mat-icon class="!h-9 !w-9 !text-4xl">
                          bar_chart
                        </mat-icon>
                      </div>

                      <p
                        class="mt-3 text-xs font-semibold text-slate-600 sm:text-sm"
                      >
                        No registration data available
                      </p>

                      <p
                        class="mt-1 max-w-xs text-[11px] leading-relaxed text-slate-400 sm:text-xs"
                      >
                        Daily registration activity will appear here once
                        registration records become available.
                      </p>

                      <p
                        class="mt-3 max-w-xs text-[10px] leading-5 text-slate-400 sm:text-xs"
                      >
                        Share your event registration page with potential
                        attendees to start building your registration activity.
                      </p>
                    </div>
                  } @else {
                    <!-- CHART -->
                    <div
                      class="chart-container flex h-44 min-w-0 items-end gap-2
            overflow-x-auto overflow-y-hidden border-b border-slate-200
            pt-5 pb-0 sm:h-52 sm:gap-3 md:h-56"
                    >
                      @for (
                        point of stats.registrationsOverTime;
                        track point.date
                      ) {
                        <div
                          class="group flex h-full min-w-7 flex-1 flex-col
                items-center justify-end gap-1.5"
                        >
                          <!-- COUNT -->
                          <span
                            class="text-[10px] font-semibold text-slate-600
                  tabular-nums transition-colors
                  group-hover:text-violet-700 sm:text-xs"
                          >
                            {{ point.count }}
                          </span>

                          <!-- BAR -->
                          <div
                            class="chart-bar relative w-full max-w-9 rounded-t-md
                  bg-gradient-to-t from-violet-700 to-violet-500
                  transition-all duration-300 ease-out
                  group-hover:from-indigo-700 group-hover:to-indigo-500
                  group-hover:shadow-md"
                            [style.height.%]="
                              maxDailyCount() > 0
                                ? (point.count / maxDailyCount()) * 100
                                : 10
                            "
                            [title]="point.count + ' registrations'"
                          ></div>

                          <!-- DATE -->
                          <span
                            class="w-full truncate text-center text-[9px]
                  font-medium text-slate-400 tabular-nums
                  sm:text-[10px]"
                          >
                            {{ point.date.slice(5) }}
                          </span>
                        </div>
                      }
                    </div>

                    <p
                      class="text-center text-[10px] text-slate-400 sm:text-xs"
                    >
                      Daily registration activity
                    </p>
                  }

                  <!-- CHART INTERPRETATION -->
                  <div
                    class="space-y-2 rounded-xl border border-indigo-100
          bg-indigo-50/50 p-3 sm:p-4"
                  >
                    <div class="flex items-center gap-2">
                      <mat-icon class="!text-lg text-indigo-600">
                        insights
                      </mat-icon>
                      <h4
                        class="text-xs font-semibold text-indigo-950 sm:text-sm"
                      >
                        Understanding your registration trend
                      </h4>
                    </div>

                    <p
                      class="text-[11px] leading-5 text-indigo-900/80 sm:text-xs"
                    >
                      Each bar represents the registration count for a recorded
                      date. Taller bars indicate more registrations on that
                      date, helping you observe activity patterns and understand
                      when attendees are showing interest in your event.
                    </p>
                  </div>

                  <!-- ORGANIZER TIP -->
                  <div class="flex items-start gap-2">
                    <mat-icon class="mt-0.5 shrink-0 !text-lg text-slate-400">
                      tips_and_updates
                    </mat-icon>
                    <p class="text-[10px] leading-5 text-slate-500 sm:text-xs">
                      <span class="font-semibold text-slate-700"
                        >Planning tip:</span
                      >
                      Use registration trends to guide your promotional
                      activities, monitor demand, and prepare your team for
                      expected attendance.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          }

          <!-- Verify Ticket -->

          <section
            class="event-enter relative min-w-0 overflow-hidden rounded-2xl
    border border-violet-100 bg-white p-4 shadow-sm
    transition-all duration-300 hover:shadow-md
    sm:p-5 md:p-6"
          >
            <!-- DECORATIVE BACKGROUND -->
            <div
              class="pointer-events-none absolute -right-10 -top-10
      h-28 w-28 rounded-full bg-violet-100/40 blur-3xl"
            ></div>

            <div class="relative min-w-0 space-y-5 sm:space-y-6">
              <!-- HEADER -->
              <div class="flex min-w-0 items-start gap-3">
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
          rounded-xl border border-violet-100 bg-violet-50
          text-violet-600 sm:h-11 sm:w-11"
                >
                  <mat-icon class="!text-2xl">qr_code_scanner</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <h2
                    class="text-sm font-bold tracking-tight text-slate-900 sm:text-base"
                  >
                    Verify Ticket
                  </h2>
                  <p class="mt-0.5 text-[10px] text-slate-400 sm:text-xs">
                    Attendee ticket authentication and entry validation
                  </p>
                  <p
                    class="mt-2 max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm"
                  >
                    Verify attendee tickets before granting event access. Use
                    the registration code printed on the ticket to check its
                    authenticity and confirm the associated attendee
                    information.
                  </p>
                </div>
              </div>

              <!-- VERIFICATION GUIDANCE -->
              <div class="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
                <!-- STEP 1 -->
                <div
                  class="flex min-w-0 items-start gap-3 rounded-xl
          border border-violet-100 bg-violet-50/50 p-3"
                >
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center
            rounded-lg bg-violet-100 text-violet-700"
                  >
                    <mat-icon>qr_code_2</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h3 class="text-xs font-bold text-slate-800 sm:text-sm">
                      1. Locate ticket code
                    </h3>
                    <p
                      class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs"
                    >
                      Ask the attendee to present their event ticket and locate
                      the registration code or QR ticket details.
                    </p>
                  </div>
                </div>

                <!-- STEP 2 -->
                <div
                  class="flex min-w-0 items-start gap-3 rounded-xl
          border border-indigo-100 bg-indigo-50/50 p-3"
                >
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center
            rounded-lg bg-indigo-100 text-indigo-700"
                  >
                    <mat-icon>manage_search</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h3 class="text-xs font-bold text-slate-800 sm:text-sm">
                      2. Verify registration
                    </h3>
                    <p
                      class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs"
                    >
                      Enter the ticket code below and check the verification
                      result returned by the system.
                    </p>
                  </div>
                </div>

                <!-- STEP 3 -->
                <div
                  class="flex min-w-0 items-start gap-3 rounded-xl
          border border-emerald-100 bg-emerald-50/50 p-3"
                >
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center
            rounded-lg bg-emerald-100 text-emerald-700"
                  >
                    <mat-icon>verified_user</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h3 class="text-xs font-bold text-slate-800 sm:text-sm">
                      3. Confirm attendee
                    </h3>
                    <p
                      class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs"
                    >
                      Review the attendee's details and follow your event's
                      entry procedure before allowing access.
                    </p>
                  </div>
                </div>
              </div>

              <!-- DESCRIPTION -->
              <div
                class="rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4"
              >
                <div class="flex items-start gap-2.5">
                  <mat-icon class="mt-0.5 shrink-0 text-violet-600">
                    info
                  </mat-icon>

                  <div class="min-w-0">
                    <h3 class="text-xs font-semibold text-slate-800 sm:text-sm">
                      How ticket verification works
                    </h3>
                    <p
                      class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs"
                    >
                      Scan or manually enter the unique code shown on the
                      attendee's QR ticket. For example:
                      <span class="break-all font-semibold text-violet-700">
                        REG-1A2B3C4D5E6F7A8B </span
                      >. The system checks the submitted code and displays the
                      available registration information or a verification
                      error.
                    </p>
                  </div>
                </div>
              </div>

              <!-- VERIFICATION FORM -->
              <div class="min-w-0 space-y-3 border-t border-slate-100 pt-5">
                <div>
                  <h3 class="text-sm font-bold text-slate-900">
                    Enter ticket registration code
                  </h3>
                  <p
                    class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs"
                  >
                    Enter the exact code from the attendee's ticket. Check for
                    missing characters or typing mistakes before submitting.
                  </p>
                </div>

                <form
                  class="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-stretch"
                  (submit)="$event.preventDefault(); verifyTicket()"
                >
                  <!-- INPUT -->
                  <div class="relative min-w-0 flex-1">
                    <mat-icon
                      class="pointer-events-none absolute left-3 top-1/2
              !h-5 !w-5 -translate-y-1/2 !text-xl text-slate-400"
                    >
                      confirmation_number
                    </mat-icon>

                    <input
                      type="text"
                      aria-label="Ticket code"
                      [value]="verifyCode()"
                      (input)="verifyCode.set($any($event.target).value)"
                      placeholder="REG-XXXXXXXXXXXXXXXX"
                      class="h-12 w-full min-w-0 rounded-xl border
              border-slate-200 bg-slate-50/70 pl-10 pr-3
              text-xs font-medium text-slate-800
              outline-none transition-all duration-200
              placeholder:text-slate-400 placeholder:font-normal
              hover:border-violet-200 hover:bg-white
              focus:border-violet-500 focus:bg-white
              focus:ring-4 focus:ring-violet-100
              sm:text-sm"
                    />
                  </div>

                  <!-- VERIFY BUTTON -->
                  <button
                    type="submit"
                    [disabled]="verifying() || !verifyCode().trim()"
                    class="flex min-h-12 w-full shrink-0 items-center
            justify-center gap-2 rounded-xl bg-violet-600
            px-6 py-3 text-sm font-semibold text-white
            shadow-md shadow-violet-600/20
            transition-all duration-200 ease-out
            hover:-translate-y-0.5 hover:bg-violet-700
            hover:shadow-lg hover:shadow-violet-600/25
            active:translate-y-0 active:scale-[0.98]
            disabled:cursor-not-allowed disabled:opacity-50
            disabled:shadow-none
            focus-visible:outline-none focus-visible:ring-2
            focus-visible:ring-violet-500 focus-visible:ring-offset-2
            sm:w-auto sm:min-w-32"
                  >
                    @if (verifying()) {
                      <mat-icon class="!h-5 !w-5 animate-spin !text-xl">
                        sync
                      </mat-icon>
                    } @else {
                      <mat-icon class="!h-5 !w-5 !text-xl">verified</mat-icon>
                    }

                    <span>
                      {{ verifying() ? "Checking..." : "Verify" }}
                    </span>
                  </button>
                </form>
              </div>

              <!-- VERIFICATION RESULT -->
              @if (verifyResult(); as r) {
                <div
                  class="min-w-0 overflow-hidden rounded-xl border p-3
          text-sm transition-all duration-300 sm:p-4"
                  [class]="
                    r.valid
                      ? 'bg-emerald-50/80 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50/80 text-rose-800 border-rose-200'
                  "
                  role="status"
                >
                  @if (r.valid) {
                    <!-- SUCCESS -->
                    <div class="flex min-w-0 items-start gap-3">
                      <div
                        class="flex h-9 w-9 shrink-0 items-center
                justify-center rounded-lg bg-emerald-100
                text-emerald-600"
                      >
                        <mat-icon class="!text-xl">check_circle</mat-icon>
                      </div>

                      <div class="min-w-0 flex-1">
                        <p class="text-sm font-bold">Valid ticket</p>

                        <p
                          class="mt-1 text-[11px] leading-5 text-emerald-700 sm:text-xs"
                        >
                          Ticket verification was successful. Review the
                          attendee information below before proceeding with
                          event entry.
                        </p>

                        <p
                          class="mt-2 break-words text-xs leading-5 sm:text-sm"
                        >
                          {{ r.participantName }} - {{ r.ticketCategoryName }}
                        </p>

                        <div
                          class="mt-3 space-y-1 border-t border-emerald-200/70
                  pt-2 text-[10px] leading-relaxed text-emerald-700
                  sm:text-xs"
                        >
                          <p class="break-all">
                            <span class="font-semibold">Registration:</span>
                            {{ r.registrationCode }}
                          </p>

                          <p class="break-all">
                            <span class="font-semibold">Email:</span>
                            {{ r.participantEmail }}
                          </p>
                        </div>

                        <div
                          class="mt-3 flex items-start gap-2 rounded-lg
                  bg-emerald-100/70 p-2.5"
                        >
                          <mat-icon class="!text-base">task_alt</mat-icon>
                          <p
                            class="text-[10px] leading-5 text-emerald-800 sm:text-xs"
                          >
                            Match the attendee details with the person
                            presenting the ticket and follow your event's
                            admission procedure.
                          </p>
                        </div>
                      </div>
                    </div>
                  } @else {
                    <!-- ERROR -->
                    <div class="flex min-w-0 items-start gap-3">
                      <div
                        class="flex h-9 w-9 shrink-0 items-center
                justify-center rounded-lg bg-rose-100
                text-rose-600"
                      >
                        <mat-icon class="!text-xl">error_outline</mat-icon>
                      </div>

                      <div class="min-w-0 flex-1">
                        <p class="text-sm font-bold">
                          Ticket verification failed
                        </p>

                        <p
                          class="mt-1 break-words text-xs leading-5 sm:text-sm"
                        >
                          {{
                            r.reason || "This code is not valid for this event."
                          }}
                        </p>

                        <div class="mt-3 border-t border-rose-200/70 pt-2">
                          <p
                            class="text-[10px] font-semibold text-rose-800 sm:text-xs"
                          >
                            What to check:
                          </p>
                          <ul
                            class="mt-1 list-inside list-disc space-y-1
                    text-[10px] leading-5 text-rose-700 sm:text-xs"
                          >
                            <li>
                              Confirm that the registration code was entered
                              correctly.
                            </li>
                            <li>
                              Ask the attendee to present their original ticket.
                            </li>
                            <li>
                              Review the verification message before granting
                              entry.
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }

              <!-- SECURITY REMINDER -->
              <div
                class="flex min-w-0 items-start gap-2.5 rounded-xl
        border border-amber-100 bg-amber-50/60 p-3 sm:p-4"
              >
                <mat-icon class="mt-0.5 shrink-0 text-amber-600">
                  shield
                </mat-icon>

                <div class="min-w-0">
                  <h3 class="text-xs font-semibold text-amber-900 sm:text-sm">
                    Important entry security reminder
                  </h3>
                  <p
                    class="mt-1 text-[11px] leading-5 text-amber-800 sm:text-xs"
                  >
                    Never rely only on a screenshot or a visual copy of a
                    ticket. Always use the verification result and check
                    attendee details. A successful ticket verification does not
                    necessarily confirm that the ticket has not already been
                    used; follow your event's separate check-in procedure where
                    applicable.
                  </p>
                </div>
              </div>

              <!-- FOOTER GUIDANCE -->
              <div
                class="flex items-start gap-2 border-t border-slate-100 pt-4"
              >
                <mat-icon class="mt-0.5 shrink-0 !text-lg text-slate-400">
                  support_agent
                </mat-icon>
                <p class="text-[10px] leading-5 text-slate-500 sm:text-xs">
                  <span class="font-semibold text-slate-700"
                    >For event staff:</span
                  >
                  Keep the verification process consistent for every attendee.
                  If a ticket cannot be verified, refer the attendee to your
                  event organizer or registration support team for assistance.
                </p>
              </div>
            </div>
          </section>

          <!-- Registered Participants -->

          <section
            class="event-enter group/section relative isolate min-w-0 w-full overflow-hidden rounded-2xl border border-violet-100/80 bg-white shadow-sm shadow-slate-200/50 transition-all duration-300 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/40 motion-reduce:transition-none sm:rounded-3xl"
          >
            <!-- CINEMATIC ACCENT -->
            <div
              class="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500"
            ></div>

            <!-- DECORATIVE BACKGROUND -->
            <div
              class="pointer-events-none absolute -right-24 -top-24 -z-10 h-64 w-64 rounded-full bg-violet-100/40 blur-3xl"
            ></div>

            <!-- HEADER -->
            <div
              class="relative space-y-4 border-b border-slate-100 p-3.5 sm:space-y-5 sm:p-5 md:p-6 lg:p-7"
            >
              <!-- TITLE AND EXPORT -->
              <div
                class="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div class="flex min-w-0 items-center gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-violet-600 ring-1 ring-violet-100 transition-transform duration-300 group-hover/section:scale-105 sm:h-12 sm:w-12 sm:rounded-2xl"
                  >
                    <mat-icon class="!text-xl sm:!text-2xl">groups</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h3
                      class="break-words text-base font-bold tracking-tight text-slate-900 sm:text-lg md:text-xl"
                    >
                      Registered Participants
                    </h3>

                    <p
                      class="mt-1 text-[11px] leading-relaxed text-slate-500 sm:text-xs"
                    >
                      View and manage attendee registrations, review submitted
                      information, track ticket categories, and prepare
                      participant records for event operations.
                    </p>

                    <p
                      class="mt-1.5 text-xs font-medium text-violet-600 tabular-nums sm:text-sm"
                    >
                      {{ participants().length }} matching records
                    </p>
                  </div>
                </div>

                <!-- EXPORT CSV -->
                <button
                  type="button"
                  (click)="exportCsv()"
                  class="action-btn group/export inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-200/50 transition-all duration-300 hover:-translate-y-0.5 hover:from-violet-700 hover:to-indigo-700 hover:shadow-lg active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 motion-reduce:transform-none sm:w-auto sm:min-w-[145px]"
                >
                  <mat-icon
                    class="!text-lg transition-transform duration-300 group-hover/export:translate-y-0.5"
                  >
                    download
                  </mat-icon>
                  <span>Export CSV</span>
                </button>
              </div>

              <!-- INFORMATION BANNER -->
              <div
                class="flex min-w-0 items-start gap-3 rounded-xl border border-violet-100 bg-violet-50/60 p-3 sm:p-4"
              >
                <div
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-violet-600 shadow-sm"
                >
                  <mat-icon>manage_accounts</mat-icon>
                </div>

                <div class="min-w-0">
                  <h4 class="text-xs font-bold text-violet-900 sm:text-sm">
                    Your attendee management workspace
                  </h4>
                  <p
                    class="mt-1 text-[11px] leading-5 text-violet-800/80 sm:text-xs"
                  >
                    Keep registration information organized throughout your
                    event. Find attendees quickly, identify their ticket
                    categories, review contact information, and access submitted
                    registration answers whenever your team needs them.
                  </p>
                </div>
              </div>

              <!-- QUICK GUIDANCE -->
              <div class="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
                <div
                  class="flex min-w-0 items-start gap-2.5 rounded-xl border border-slate-100 bg-white p-3"
                >
                  <mat-icon class="shrink-0 text-violet-500">search</mat-icon>
                  <div class="min-w-0">
                    <p class="text-xs font-semibold text-slate-800">
                      Find attendees
                    </p>
                    <p
                      class="mt-1 text-[10px] leading-5 text-slate-500 sm:text-xs"
                    >
                      Search using participant information and narrow down your
                      results.
                    </p>
                  </div>
                </div>

                <div
                  class="flex min-w-0 items-start gap-2.5 rounded-xl border border-slate-100 bg-white p-3"
                >
                  <mat-icon class="shrink-0 text-indigo-500"
                    >filter_alt</mat-icon
                  >
                  <div class="min-w-0">
                    <p class="text-xs font-semibold text-slate-800">
                      Organize records
                    </p>
                    <p
                      class="mt-1 text-[10px] leading-5 text-slate-500 sm:text-xs"
                    >
                      Filter registrations by ticket category and registration
                      date.
                    </p>
                  </div>
                </div>

                <div
                  class="flex min-w-0 items-start gap-2.5 rounded-xl border border-slate-100 bg-white p-3"
                >
                  <mat-icon class="shrink-0 text-emerald-500"
                    >file_download</mat-icon
                  >
                  <div class="min-w-0">
                    <p class="text-xs font-semibold text-slate-800">
                      Export information
                    </p>
                    <p
                      class="mt-1 text-[10px] leading-5 text-slate-500 sm:text-xs"
                    >
                      Download participant records in CSV format for further
                      review.
                    </p>
                  </div>
                </div>
              </div>

              <!-- FILTER PANEL -->
              <div
                class="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:rounded-2xl sm:p-4"
              >
                <div class="mb-3">
                  <div class="flex items-center gap-2">
                    <mat-icon class="!text-lg text-violet-500">tune</mat-icon>
                    <h4 class="text-xs font-bold text-slate-700 sm:text-sm">
                      Search & Filters
                    </h4>
                  </div>

                  <p
                    class="mt-1 pl-7 text-[10px] leading-5 text-slate-500 sm:text-xs"
                  >
                    Use the filters below to locate specific registrations
                    without manually browsing the entire participant list.
                  </p>
                </div>

                <div
                  class="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4"
                >
                  <!-- SEARCH -->
                  <div class="relative min-w-0">
                    <mat-icon
                      class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 !text-lg text-slate-400"
                    >
                      search
                    </mat-icon>

                    <input
                      type="search"
                      [value]="searchQuery()"
                      (input)="searchQuery.set($any($event.target).value)"
                      placeholder="Search participants..."
                      aria-label="Search participants"
                      class="filter-input min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-xs text-slate-700 outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-violet-200 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 sm:text-sm"
                    />
                  </div>

                  <!-- TICKET CATEGORY -->
                  <select
                    [value]="ticketFilter()"
                    (change)="ticketFilter.set($any($event.target).value)"
                    aria-label="Filter by ticket category"
                    class="filter-input min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition-all duration-200 hover:border-violet-200 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 sm:text-sm"
                  >
                    <option value="">All Ticket Categories</option>

                    @for (
                      cat of analytics()?.categoryCounts || [];
                      track cat.ticketCategoryId
                    ) {
                      <option [value]="cat.ticketCategoryId">
                        {{ cat.name }}
                      </option>
                    }
                  </select>

                  <!-- FROM DATE -->
                  <input
                    type="date"
                    [value]="fromDate()"
                    (change)="fromDate.set($any($event.target).value)"
                    aria-label="Registered from date"
                    class="filter-input min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition-all duration-200 hover:border-violet-200 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 sm:text-sm"
                  />

                  <!-- TO DATE AND APPLY -->
                  <div
                    class="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2"
                  >
                    <input
                      type="date"
                      [value]="toDate()"
                      (change)="toDate.set($any($event.target).value)"
                      aria-label="Registered to date"
                      class="filter-input min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-xs text-slate-700 outline-none transition-all duration-200 hover:border-violet-200 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 sm:px-3 sm:text-sm"
                    />

                    <button
                      type="button"
                      (click)="loadParticipants()"
                      class="action-btn inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-md active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 sm:px-4 sm:text-sm"
                    >
                      <mat-icon class="!text-base">filter_list</mat-icon>
                      <span>Apply</span>
                    </button>
                  </div>
                </div>

                <p class="mt-3 text-[10px] leading-5 text-slate-400 sm:text-xs">
                  <mat-icon class="mr-1 inline-block align-middle !text-sm">
                    tips_and_updates
                  </mat-icon>
                  Tip: Combine a search term with a ticket category or date
                  range to narrow down your participant records.
                </p>
              </div>
            </div>

            <!-- PARTICIPANT RESULTS -->
            @if (participants().length === 0) {
              <div
                class="flex min-h-64 flex-col items-center justify-center px-4 py-12 text-center sm:min-h-80 sm:px-6"
              >
                <div
                  class="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-violet-50 text-slate-400 ring-1 ring-slate-200/70"
                >
                  <mat-icon class="!h-8 !w-8 !text-3xl">
                    person_search
                  </mat-icon>
                </div>

                <h4 class="mt-5 text-base font-bold text-slate-800 sm:text-lg">
                  No participants found
                </h4>

                <p
                  class="mt-2 max-w-sm text-xs leading-relaxed text-slate-500 sm:text-sm"
                >
                  No participant records are available for the current search
                  criteria. Try adjusting your search term, ticket category, or
                  registration date range to find matching attendees.
                </p>

                <div
                  class="mt-5 flex max-w-sm items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-left"
                >
                  <mat-icon class="mt-0.5 shrink-0 !text-lg text-violet-500">
                    lightbulb
                  </mat-icon>
                  <p class="text-[10px] leading-5 text-slate-500 sm:text-xs">
                    <span class="font-semibold text-slate-700"
                      >Helpful suggestion:</span
                    >
                    Check whether your selected filters are too restrictive or
                    whether attendees have completed their event registration.
                  </p>
                </div>
              </div>
            } @else {
              <!-- RESULTS HEADER -->
              <div
                class="flex min-w-0 flex-col gap-2 border-b border-slate-100 px-3.5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 md:px-6 lg:px-7"
              >
                <div class="min-w-0">
                  <h4 class="text-sm font-bold text-slate-900">
                    Participant Directory
                  </h4>
                  <p
                    class="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs"
                  >
                    Review registration IDs, attendee contact information,
                    ticket categories, and registration dates.
                  </p>
                </div>

                <span
                  class="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100 sm:text-xs"
                >
                  <mat-icon class="!text-sm">check_circle</mat-icon>
                  Records available
                </span>
              </div>

              <!-- DESKTOP / TABLET TABLE -->
              <div class="hidden w-full min-w-0 overflow-x-auto md:block">
                <table class="w-full min-w-[850px] border-collapse text-left">
                  <thead>
                    <tr
                      class="border-b border-slate-200 bg-slate-50/80 text-xs text-slate-500"
                    >
                      <th class="whitespace-nowrap px-4 py-4 font-bold lg:px-5">
                        Registration ID
                      </th>

                      <th class="px-4 py-4 font-bold lg:px-5">Participant</th>

                      <th class="whitespace-nowrap px-4 py-4 font-bold lg:px-5">
                        Phone
                      </th>

                      <th class="px-4 py-4 font-bold lg:px-5">
                        Ticket Category
                      </th>

                      <th class="whitespace-nowrap px-4 py-4 font-bold lg:px-5">
                        Registered At
                      </th>

                      <th
                        class="whitespace-nowrap px-4 py-4 text-right font-bold lg:px-5"
                      >
                        Details
                      </th>
                    </tr>
                  </thead>

                  <tbody class="divide-y divide-slate-100 text-sm">
                    @for (p of participants(); track p.id) {
                      <tr
                        class="participant-row transition-colors duration-200 hover:bg-violet-50/50"
                      >
                        <td
                          class="whitespace-nowrap px-4 py-4 font-mono text-xs text-slate-600 tabular-nums lg:px-5"
                        >
                          {{ p.registrationCode }}
                        </td>

                        <td class="min-w-0 px-4 py-4 lg:px-5">
                          <p class="font-semibold text-slate-900">
                            {{ p.participantName }}
                          </p>

                          <p class="mt-1 break-all text-xs text-slate-500">
                            {{ p.participantEmail }}
                          </p>
                        </td>

                        <td
                          class="whitespace-nowrap px-4 py-4 text-xs text-slate-600 tabular-nums lg:px-5"
                        >
                          {{ p.participantPhone || "—" }}
                        </td>

                        <td class="px-4 py-4 lg:px-5">
                          <span
                            class="inline-flex max-w-full break-words rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-100"
                          >
                            {{ p.ticketCategoryName }}
                          </span>
                        </td>

                        <td
                          class="whitespace-nowrap px-4 py-4 text-xs text-slate-500 tabular-nums lg:px-5"
                        >
                          {{ p.registeredAt.slice(0, 10) }}
                        </td>

                        <td class="px-4 py-4 text-right lg:px-5">
                          <button
                            type="button"
                            (click)="openParticipantDetail(p.id)"
                            class="action-btn inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-100 hover:text-violet-700 hover:shadow-sm active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                          >
                            <mat-icon class="!text-base">visibility</mat-icon>
                            <span>View Answers</span>
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <!-- MOBILE PARTICIPANT CARDS -->
              <div class="divide-y divide-slate-100 md:hidden">
                @for (p of participants(); track p.id) {
                  <article
                    class="participant-card group/card min-w-0 space-y-4 p-3.5 transition-colors duration-200 hover:bg-violet-50/30 sm:p-5"
                  >
                    <!-- PARTICIPANT HEADER -->
                    <div
                      class="flex min-w-0 items-start justify-between gap-2.5"
                    >
                      <div class="flex min-w-0 flex-1 items-center gap-2.5">
                        <div
                          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100 transition-transform duration-300 group-hover/card:scale-105"
                        >
                          <mat-icon>person</mat-icon>
                        </div>

                        <div class="min-w-0 flex-1">
                          <p
                            class="truncate text-sm font-bold text-slate-900 sm:text-base"
                          >
                            {{ p.participantName }}
                          </p>

                          <p
                            class="mt-0.5 break-all text-[11px] text-slate-500 sm:text-xs"
                          >
                            {{ p.participantEmail }}
                          </p>
                        </div>
                      </div>

                      <span
                        class="shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-500 tabular-nums sm:text-xs"
                      >
                        {{ p.registeredAt.slice(0, 10) }}
                      </span>
                    </div>

                    <!-- PARTICIPANT INFORMATION -->
                    <div
                      class="grid min-w-0 grid-cols-2 gap-x-3 gap-y-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4"
                    >
                      <div class="min-w-0">
                        <p
                          class="text-[10px] font-bold uppercase tracking-wider text-slate-400"
                        >
                          Registration ID
                        </p>

                        <p
                          class="mt-1.5 break-all font-mono text-xs font-medium text-slate-700"
                        >
                          {{ p.registrationCode }}
                        </p>
                      </div>

                      <div class="min-w-0">
                        <p
                          class="text-[10px] font-bold uppercase tracking-wider text-slate-400"
                        >
                          Ticket Category
                        </p>

                        <p
                          class="mt-1.5 break-words text-xs font-semibold text-violet-700"
                        >
                          {{ p.ticketCategoryName }}
                        </p>
                      </div>

                      <div class="col-span-2 min-w-0">
                        <p
                          class="text-[10px] font-bold uppercase tracking-wider text-slate-400"
                        >
                          Phone
                        </p>

                        <p
                          class="mt-1.5 break-words text-xs font-medium text-slate-700"
                        >
                          {{ p.participantPhone || "—" }}
                        </p>
                      </div>
                    </div>

                    <!-- VIEW DETAILS -->
                    <button
                      type="button"
                      (click)="openParticipantDetail(p.id)"
                      class="action-btn group/view inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-violet-100 bg-violet-50 px-4 py-2.5 text-xs font-bold text-violet-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-200 hover:bg-violet-100 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 sm:text-sm"
                    >
                      <mat-icon
                        class="!text-lg transition-transform duration-200 group-hover/view:scale-110"
                      >
                        visibility
                      </mat-icon>
                      <span>View Full Details</span>
                      <mat-icon
                        class="!text-base transition-transform duration-200 group-hover/view:translate-x-1"
                      >
                        arrow_forward
                      </mat-icon>
                    </button>
                  </article>
                }
              </div>
            }

            <!-- FOOTER INFORMATION -->
            <div
              class="flex min-w-0 flex-col gap-2 border-t border-slate-100 bg-slate-50/50 px-3.5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5 md:px-6 lg:px-7"
            >
              <div class="flex min-w-0 items-start gap-2">
                <mat-icon class="mt-0.5 shrink-0 !text-lg text-slate-400">
                  security
                </mat-icon>
                <p class="text-[10px] leading-5 text-slate-500 sm:text-xs">
                  <span class="font-semibold text-slate-700"
                    >Data management:</span
                  >
                  Participant details may contain personal information. Export
                  and share registration records only with authorized event
                  staff.
                </p>
              </div>

              <p
                class="shrink-0 text-[10px] text-slate-400 sm:text-right sm:text-xs"
              >
                Participant management
              </p>
            </div>
          </section>
        }

        <!-- Participant Details Modal -->
        @if (selectedParticipant(); as detail) {
          <div
            class="modal-backdrop fixed inset-0 z-50
             bg-slate-950/60 backdrop-blur-sm
             flex items-center justify-center
             p-2 sm:p-4 lg:p-6"
            (click)="selectedParticipant.set(null)"
          >
            <div
              class="participant-modal bg-white border border-slate-200
               rounded-2xl w-full max-w-xl max-h-[90dvh]
               overflow-y-auto shadow-2xl min-w-0"
              role="dialog"
              aria-modal="true"
              aria-label="Participant details"
              (click)="$event.stopPropagation()"
            >
              <!-- Modal Header -->
              <div
                class="sticky top-0 z-10 bg-white
                    border-b border-slate-100
                    p-4 sm:p-6 flex items-start
                    justify-between gap-3 sm:gap-4"
              >
                <div class="flex items-start gap-3 min-w-0 flex-1">
                  <div
                    class="w-10 h-10 shrink-0 rounded-xl
                        bg-violet-50 text-violet-600
                        flex items-center justify-center"
                  >
                    <mat-icon>person</mat-icon>
                  </div>

                  <div class="min-w-0 flex-1">
                    <p
                      class="text-[11px] font-mono
                        text-slate-500 break-all"
                    >
                      {{ detail.registrationCode }}
                    </p>

                    <h3
                      class="text-base sm:text-lg font-bold
                         text-slate-900 mt-1 break-words"
                    >
                      {{ detail.participantName }}
                    </h3>

                    <p class="text-xs text-slate-500 mt-1 break-all">
                      {{ detail.participantEmail }}
                    </p>

                    <span
                      class="inline-flex mt-2 px-2 py-1
                           rounded-md bg-violet-50
                           text-violet-700 text-[10px] font-semibold"
                    >
                      {{ detail.ticketCategoryName }}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  (click)="selectedParticipant.set(null)"
                  class="w-9 h-9 shrink-0 rounded-lg
                   flex items-center justify-center
                   text-slate-500 hover:bg-slate-100
                   hover:text-slate-900
                   transition-all duration-200 active:scale-95
                   focus-visible:outline-none focus-visible:ring-2
                   focus-visible:ring-violet-500"
                  aria-label="Close participant detail"
                >
                  <mat-icon>close</mat-icon>
                </button>
              </div>

              <!-- Modal Content -->
              <div class="p-4 sm:p-6 space-y-6 min-w-0">
                <!-- Answers -->
                <section class="space-y-3 min-w-0">
                  <div class="flex items-center gap-2">
                    <mat-icon class="text-violet-600 shrink-0">
                      assignment
                    </mat-icon>

                    <h4 class="text-sm font-semibold text-slate-900">
                      Submitted Form Responses
                    </h4>
                  </div>

                  <!-- LIST: Submitted answers -->
                  @for (ans of detail.answers || []; track ans.id) {
                    <div
                      class="p-3.5 sm:p-4 bg-slate-50
                          border border-slate-200 rounded-xl
                          transition-colors duration-200
                          hover:bg-violet-50/40 min-w-0"
                    >
                      <p class="text-xs text-slate-500">
                        {{ ans.fieldLabel }}
                      </p>

                      <p
                        class="text-sm font-medium text-slate-900
                          mt-1.5 break-words whitespace-pre-wrap"
                      >
                        {{ formatAnswerValue(ans.value) }}
                      </p>
                    </div>
                  }
                </section>

                <!-- Email Logs -->
                @if (selectedEmailLogs().length > 0) {
                  <section
                    class="space-y-3 pt-5
                            border-t border-slate-100 min-w-0"
                  >
                    <div class="flex items-center gap-2">
                      <mat-icon class="text-violet-600 shrink-0">
                        mail
                      </mat-icon>

                      <h4 class="text-sm font-semibold text-slate-900">
                        Confirmation Email Log
                      </h4>
                    </div>

                    <!-- LIST: Email logs -->
                    @for (log of selectedEmailLogs(); track log.id) {
                      <div
                        class="p-3 bg-slate-50
                            border border-slate-200 rounded-xl min-w-0"
                      >
                        <p class="text-xs text-slate-600 break-words">
                          {{ log.provider }}
                          · <span class="font-semibold">{{ log.status }}</span>
                        </p>

                        <p class="text-[11px] text-slate-400 mt-1 break-words">
                          {{ log.created_at.slice(0, 19).replace("T", " ") }}
                        </p>
                      </div>
                    }
                  </section>
                }
              </div>

              <!-- Modal Footer -->
              <div
                class="sticky bottom-0 bg-white
                    border-t border-slate-100
                    p-4 sm:px-6 flex justify-end"
              >
                <button
                  type="button"
                  (click)="selectedParticipant.set(null)"
                  class="action-btn w-full sm:w-auto justify-center
                   bg-slate-900 text-white hover:bg-slate-800
                   transition-all duration-200
                   active:scale-[0.98]
                   focus-visible:outline-none focus-visible:ring-2
                   focus-visible:ring-slate-500 focus-visible:ring-offset-2"
                >
                  Close Details
                </button>
              </div>
            </div>
          </div>
        } @else {
          <div
            class="event-enter relative min-w-0 overflow-hidden rounded-2xl
    border border-rose-200/80 bg-white p-4 shadow-sm
    transition-all duration-300 sm:p-6 md:p-7 lg:p-8"
            role="alert"
          >
            <!-- Decorative background -->
            <div
              class="pointer-events-none absolute -right-10 -top-10
      h-32 w-32 rounded-full bg-rose-100/50 blur-3xl"
            ></div>

            <div
              class="relative mx-auto flex w-full max-w-xl flex-col
      items-center gap-3 text-center sm:gap-4"
            >
              <!-- ERROR ICON -->
              <div
                class="flex h-14 w-14 items-center justify-center
        rounded-2xl border border-rose-100 bg-rose-50
        text-rose-500 shadow-sm
        transition-transform duration-300 hover:scale-105
        sm:h-16 sm:w-16"
              >
                <mat-icon class="!h-9 !w-9 !text-4xl sm:!text-5xl">
                  error_outline
                </mat-icon>
              </div>

              <!-- ERROR TITLE -->
              <div class="space-y-1.5">
                <h2
                  class="text-base font-bold tracking-tight text-slate-900
          sm:text-lg md:text-xl"
                >
                  Event could not be loaded
                </h2>

                <p
                  class="mx-auto max-w-lg break-words text-xs leading-6
          text-slate-500 sm:text-sm"
                >
                  {{
                    errorMessage() || "Please refresh the page and try again."
                  }}
                </p>
              </div>

              <!-- RETRY BUTTON -->
              <!-- refreshAll(): Reloads event, analytics and participants. -->
              <button
                type="button"
                (click)="refreshAll()"
                class="action-btn flex min-h-11 w-full items-center
        justify-center gap-2 rounded-xl bg-violet-600
        px-5 py-3 text-sm font-semibold text-white
        shadow-md shadow-violet-600/20
        transition-all duration-200 ease-out
        hover:-translate-y-0.5 hover:bg-violet-700
        hover:shadow-lg hover:shadow-violet-600/25
        active:translate-y-0 active:scale-[0.98]
        focus-visible:outline-none focus-visible:ring-2
        focus-visible:ring-violet-500 focus-visible:ring-offset-2
        sm:w-auto sm:min-w-36"
              >
                <mat-icon class="!h-5 !w-5 !text-xl"> refresh </mat-icon>
                <span>Try again</span>
              </button>
            </div>
          </div>
        }
      </div>
    </app-workspace-shell>
  `,
})
export class EventManage implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);

  readonly eventId = input.required<string>();

  protected readonly verifyCode = signal("");
  protected readonly verifying = signal(false);
  protected readonly verifyResult = signal<TicketVerification | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal("");
  protected readonly actionMessage = signal("");
  protected readonly publishing = signal(false);
  protected readonly event = signal<EventRecord | null>(null);
  protected readonly analytics = signal<EventAnalytics | null>(null);
  protected readonly participants = signal<ParticipantRecord[]>([]);
  protected readonly slugInput = signal("");

  protected readonly searchQuery = signal("");
  protected readonly ticketFilter = signal("");
  protected readonly fromDate = signal("");
  protected readonly toDate = signal("");

  protected readonly confirmAction = signal<"cancel" | "delete" | null>(null);
  protected readonly selectedParticipant = signal<ParticipantRecord | null>(
    null,
  );
  protected readonly selectedEmailLogs = signal<
    {
      id: string;
      provider: string;
      status: string;
      subject: string;
      error_message: string | null;
      created_at: string;
    }[]
  >([]);

  protected readonly maxDailyCount = computed(() => {
    const pts = this.analytics()?.registrationsOverTime || [];
    return pts.reduce((max, p) => (p.count > max ? p.count : max), 0);
  });

  /**
   * WHAT:  Loads everything for the page.
   * WHY:   First render.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    await this.refreshAll();
  }

  /**
   * WHAT:  Reloads event, analytics and participants together.
   * WHY:   Keeps numbers in sync after an action.
   * WHERE: After every action.
   */
  protected async refreshAll(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set("");
    this.event.set(null);
    try {
      // Load the event record independently first. Previously the page depended on
      // analytics and participants both succeeding before the event was rendered;
      // either secondary API failure left a blank page with no visible error.
      const eventRes = await this.api.getEvent(this.eventId());
      this.event.set(eventRes.event);
      this.slugInput.set(eventRes.event.slug);
      const [anaResult, partResult] = await Promise.allSettled([
        this.api.getEventAnalytics(this.eventId()),
        this.api.getParticipants(this.eventId(), {}),
      ]);
      if (anaResult.status === "fulfilled") {
        this.analytics.set(anaResult.value.analytics);
      } else {
        this.analytics.set(null);
        this.errorMessage.set(
          extractApiErrorMessage(
            anaResult.reason,
            "Event loaded, but analytics could not be loaded.",
          ),
        );
      }
      if (partResult.status === "fulfilled") {
        this.participants.set(partResult.value.participants);
      } else {
        this.participants.set([]);
        if (!this.errorMessage())
          this.errorMessage.set(
            extractApiErrorMessage(
              partResult.reason,
              "Event loaded, but participants could not be loaded.",
            ),
          );
      }
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * WHAT:  Loads participants with current filters.
   * WHY:   Table.
   * WHERE: Filters, refresh.
   */
  protected async loadParticipants(): Promise<void> {
    try {
      const res = await this.api.getParticipants(this.eventId(), {
        search: this.searchQuery(),
        ticketCategoryId: this.ticketFilter(),
        from: this.fromDate(),
        to: this.toDate(),
      });
      this.participants.set(res.participants);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Downloads the CSV.
   * WHY:   Excel analysis.
   * WHERE: Export button.
   */
  protected async verifyTicket(): Promise<void> {
    const ev = this.event();
    if (!ev || !this.verifyCode().trim()) return;
    this.verifying.set(true);
    try {
      this.verifyResult.set(
        await this.api.verifyTicket(ev.id, this.verifyCode().trim()),
      );
    } catch (err) {
      this.verifyResult.set({
        valid: false,
        reason: extractApiErrorMessage(err),
      });
    } finally {
      this.verifying.set(false);
    }
  }

  /**
   * WHAT:  Downloads the participant list as CSV for the current filters.
   * WHY:   Organizers analyse attendees in Excel.
   * WHERE: Export button in the Participants section; calls ApiClient.exportParticipants()
   */
  protected async exportCsv(): Promise<void> {
    const ev = this.event();
    if (!ev) return;
    try {
      await this.api.exportParticipantsCsv(ev.id, ev.slug, {
        search: this.searchQuery(),
        ticketCategoryId: this.ticketFilter(),
        from: this.fromDate(),
        to: this.toDate(),
      });
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Loads one registration and e-mail log.
   * WHY:   Detail drawer.
   * WHERE: Row click.
   */
  protected async openParticipantDetail(registrationId: string): Promise<void> {
    try {
      const res = await this.api.getParticipantDetail(
        this.eventId(),
        registrationId,
      );
      this.selectedParticipant.set(res.participant);
      this.selectedEmailLogs.set(res.emailLogs);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Formats an answer value.
   * WHY:   Mixed types.
   * WHERE: Template.
   */
  protected formatAnswerValue(val: string | string[] | number | null): string {
    if (val === null || val === undefined || val === "") return "—";
    if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "—";
    return String(val);
  }

  /**
   * WHAT:  Publishes the event (POST /publish).
   * WHY:   Makes it public; server checks banner/logo/ticket.
   * WHERE: Publish button.
   */
  protected async publish(): Promise<void> {
    if (this.publishing()) return;
    this.publishing.set(true);
    this.errorMessage.set("");
    this.actionMessage.set("");
    try {
      const res = await this.api.publishEvent(this.eventId());
      this.event.set(res.event);
      this.actionMessage.set(`Event published at /event/${res.event.slug}`);
    } catch (err) {
      this.errorMessage.set(
        extractApiErrorMessage(
          err,
          "Event could not be published. Please check the required event media and ticket setup.",
        ),
      );
    } finally {
      this.publishing.set(false);
    }
  }

  /**
   * WHAT:  Saves a custom URL slug, then publishes.
   * WHY:   Friendly URLs.
   * WHERE: Slug form.
   */
  protected async publishWithCustomSlug(): Promise<void> {
    this.errorMessage.set("");
    this.actionMessage.set("");
    try {
      const res = await this.api.updateEvent(this.eventId(), {
        slug: this.slugInput().trim(),
      });
      this.event.set(res.event);
      this.slugInput.set(res.event.slug);
      this.actionMessage.set("Public URL slug updated.");
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Hides the event.
   * WHY:   Back to draft state.
   * WHERE: Button.
   */
  protected async unpublish(): Promise<void> {
    try {
      const res = await this.api.unpublishEvent(this.eventId());
      this.event.set(res.event);
      this.actionMessage.set(
        "Event unpublished. Public page access is now disabled.",
      );
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Stops new sign-ups.
   * WHY:   Without hiding the page.
   * WHERE: Button.
   */
  protected async closeRegistrations(): Promise<void> {
    try {
      const res = await this.api.closeRegistrations(this.eventId());
      this.event.set(res.event);
      this.actionMessage.set("Registrations closed.");
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Allows sign-ups again.
   * WHY:   Reverse of close.
   * WHERE: Button.
   */
  protected async reopenRegistrations(): Promise<void> {
    try {
      const res = await this.api.reopenRegistrations(this.eventId());
      this.event.set(res.event);
      this.actionMessage.set("Registrations reopened.");
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Runs the action chosen in the confirmation dialog (cancel/delete/...).
   * WHY:   Dangerous actions need confirmation.
   * WHERE: Confirm dialog.
   */
  protected async executeConfirmedAction(): Promise<void> {
    const action = this.confirmAction();
    this.confirmAction.set(null);
    if (!action) return;
    try {
      if (action === "cancel") {
        const res = await this.api.cancelEvent(this.eventId());
        this.event.set(res.event);
        this.actionMessage.set("Event has been cancelled.");
      } else {
        await this.api.deleteEvent(this.eventId());
        await this.router.navigate(["/events"]);
      }
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }
}
