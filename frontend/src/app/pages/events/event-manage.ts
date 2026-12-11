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
        <div class="event-enter min-w-0">
          <app-event-stepper [event]="event()" />
        </div>

        <!-- Loading -->
        @if (loading()) {
          <div
            class="bg-white border border-violet-100 rounded-2xl
                p-4 sm:p-6 lg:p-8 space-y-5 animate-pulse"
          >
            <div class="h-6 bg-slate-200 rounded-lg w-1/3"></div>
            <div class="h-4 bg-slate-100 rounded-lg w-2/3"></div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div class="h-20 bg-slate-100 rounded-xl"></div>
              <div class="h-20 bg-slate-100 rounded-xl"></div>
              <div class="h-20 bg-slate-100 rounded-xl"></div>
            </div>

            <div class="h-48 bg-slate-100 rounded-xl"></div>
          </div>
        } @else if (event(); as ev) {
          <!-- Error Message -->
          @if (errorMessage()) {
            <div
              class="event-enter flex items-start gap-3 p-3 sm:p-4
                  rounded-xl bg-rose-50 border border-rose-200
                  text-sm text-rose-700 min-w-0"
              role="alert"
            >
              <mat-icon class="shrink-0">error_outline</mat-icon>

              <p class="min-w-0 break-words">
                {{ errorMessage() }}
              </p>
            </div>
          }

          <!-- Success Message -->
          @if (actionMessage()) {
            <div
              class="event-enter flex items-start gap-3 p-3 sm:p-4
                  rounded-xl bg-emerald-50 border border-emerald-200
                  text-sm text-emerald-800 min-w-0"
              role="status"
            >
              <mat-icon class="shrink-0">check_circle</mat-icon>

              <p class="min-w-0 break-words">
                {{ actionMessage() }}
              </p>
            </div>
          }

          <!-- Publishing & Lifecycle Controls -->
          <section
            class="event-enter bg-white border border-violet-100
                    rounded-2xl p-4 sm:p-5 lg:p-7
                    shadow-sm space-y-5 min-w-0"
          >
            <div
              class="flex flex-col xl:flex-row
                  xl:items-start xl:justify-between gap-5"
            >
              <!-- Section Heading -->
              <div class="flex items-start gap-3 min-w-0">
                <div
                  class="w-10 h-10 shrink-0 rounded-xl
                      bg-violet-50 text-violet-600
                      flex items-center justify-center"
                >
                  <mat-icon>campaign</mat-icon>
                </div>

                <div class="min-w-0 flex-1 space-y-1">
                  <h3 class="text-base sm:text-lg font-semibold text-slate-900">
                    Publishing &amp; Public Link
                  </h3>

                  <p class="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    Manage event visibility, registration availability, and
                    public access.
                  </p>

                  @if (ev.publicationStatus === "taken_down") {
                    <div
                      class="mt-2 p-2.5 rounded-lg
                          bg-rose-50 border border-rose-100"
                    >
                      <p class="text-xs font-medium text-rose-700 break-words">
                        Taken down by Platform Admin:
                        {{ ev.takedownReason || "Policy violation" }}
                      </p>
                    </div>
                  }
                </div>
              </div>

              <!-- Lifecycle Buttons -->
              <div
                class="flex flex-wrap items-center gap-2
                    w-full xl:w-auto"
              >
                @if (ev.publicationStatus === "published") {
                  <a
                    [routerLink]="['/event', ev.slug]"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="action-btn w-full sm:w-auto justify-center
                     bg-violet-50 text-violet-700
                     hover:bg-violet-100 border border-violet-100
                     transition-all duration-200 ease-in-out
                     hover:-translate-y-0.5 active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                  >
                    <mat-icon>open_in_new</mat-icon>
                    <span>Public Page</span>
                  </a>

                  <!-- ACTION unpublish(): Hides the event. -->
                  <button
                    type="button"
                    (click)="unpublish()"
                    class="action-btn w-full sm:w-auto justify-center
                     bg-slate-50 text-slate-700
                     hover:bg-slate-100 border border-slate-200
                     transition-all duration-200 ease-in-out
                     hover:-translate-y-0.5 active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                  >
                    <mat-icon>visibility_off</mat-icon>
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
                    class="action-btn w-full sm:w-auto justify-center
                     bg-emerald-600 text-white hover:bg-emerald-700
                     disabled:opacity-60 disabled:cursor-not-allowed
                     transition-all duration-200 ease-in-out
                     hover:-translate-y-0.5 active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    <mat-icon>{{ publishing() ? "sync" : "public" }}</mat-icon>
                    <span>{{
                      publishing() ? "Publishing..." : "Publish Event"
                    }}</span>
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
                    class="action-btn w-full sm:w-auto justify-center
                     bg-amber-50 text-amber-800
                     border border-amber-200 hover:bg-amber-100
                     transition-all duration-200 ease-in-out
                     hover:-translate-y-0.5 active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-amber-500 focus-visible:ring-offset-2"
                  >
                    <mat-icon>lock</mat-icon>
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
                    class="action-btn w-full sm:w-auto justify-center
                     bg-slate-50 text-slate-700
                     border border-slate-200 hover:bg-slate-100
                     transition-all duration-200 ease-in-out
                     hover:-translate-y-0.5 active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                  >
                    <mat-icon>lock_open</mat-icon>
                    <span>Reopen Registrations</span>
                  </button>
                }

                @if (ev.publicationStatus !== "cancelled") {
                  <button
                    type="button"
                    (click)="confirmAction.set('cancel')"
                    class="action-btn w-full sm:w-auto justify-center
                     bg-rose-50 text-rose-700
                     border border-rose-100 hover:bg-rose-100
                     transition-all duration-200 ease-in-out
                     hover:-translate-y-0.5 active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                  >
                    <mat-icon>event_busy</mat-icon>
                    <span>Cancel Event</span>
                  </button>
                }

                <button
                  type="button"
                  (click)="confirmAction.set('delete')"
                  class="action-btn w-full sm:w-auto justify-center
                   bg-rose-600 text-white hover:bg-rose-700
                   transition-all duration-200 ease-in-out
                   hover:-translate-y-0.5 active:scale-[0.98]
                   focus-visible:outline-none focus-visible:ring-2
                   focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                >
                  <mat-icon>delete_outline</mat-icon>
                  <span>Delete Event</span>
                </button>
              </div>
            </div>

            <!-- Public URL Slug -->
            <div class="pt-5 border-t border-slate-100 space-y-3">
              <label
                for="ev-slug-input"
                class="block text-sm font-semibold text-slate-700"
              >
                Public URL Slug
              </label>

              <div
                class="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0"
              >
                <div
                  class="flex items-center min-w-0 flex-1
                      border border-slate-200 rounded-xl
                      bg-slate-50 overflow-hidden
                      transition-all duration-200
                      focus-within:border-violet-500
                      focus-within:ring-2 focus-within:ring-violet-100"
                >
                  <span
                    class="px-3 py-3 text-xs font-mono
                         text-slate-500 bg-slate-100 shrink-0"
                  >
                    /event/
                  </span>

                  <input
                    id="ev-slug-input"
                    type="text"
                    [value]="slugInput()"
                    (input)="slugInput.set($any($event.target).value)"
                    class="w-full min-w-0 px-3 py-3 text-xs sm:text-sm
                     font-mono text-slate-800 bg-transparent outline-none"
                    placeholder="your-event-name"
                  />
                </div>

                <!-- ACTION publishWithCustomSlug(): Saves custom URL slug. -->
                <button
                  type="button"
                  (click)="publishWithCustomSlug()"
                  class="action-btn w-full sm:w-auto justify-center
                   bg-violet-600 text-white hover:bg-violet-700
                   transition-all duration-200 ease-in-out
                   hover:-translate-y-0.5 active:scale-[0.98]
                   focus-visible:outline-none focus-visible:ring-2
                   focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                >
                  <mat-icon>edit</mat-icon>
                  <span>Update Slug</span>
                </button>
              </div>
            </div>

            <!-- Confirmation -->
            @if (confirmAction()) {
              <div
                class="confirm-enter p-4 sm:p-5 rounded-xl
                    bg-rose-50 border border-rose-200
                    flex flex-col sm:flex-row sm:items-center
                    sm:justify-between gap-4 min-w-0"
              >
                <div class="flex items-start gap-3 min-w-0">
                  <mat-icon class="text-rose-600 shrink-0"> warning </mat-icon>

                  <p
                    class="text-xs sm:text-sm font-medium
                      text-rose-900 leading-relaxed break-words"
                  >
                    {{
                      confirmAction() === "delete"
                        ? "Permanently delete this event and all participant registrations? This cannot be undone."
                        : "Cancel this event? Public access and registrations will be closed."
                    }}
                  </p>
                </div>

                <div
                  class="flex flex-col-reverse sm:flex-row
                      gap-2 w-full sm:w-auto sm:shrink-0"
                >
                  <button
                    type="button"
                    (click)="confirmAction.set(null)"
                    class="action-btn w-full sm:w-auto justify-center
                     bg-white text-slate-700
                     border border-slate-200 hover:bg-slate-50
                     transition-all duration-200 active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                  >
                    Keep Event
                  </button>

                  <!-- ACTION executeConfirmedAction(): Executes the confirmed action. -->
                  <button
                    type="button"
                    (click)="executeConfirmedAction()"
                    class="action-btn w-full sm:w-auto justify-center
                     bg-rose-600 text-white hover:bg-rose-700
                     transition-all duration-200 active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                  >
                    {{
                      confirmAction() === "delete"
                        ? "Confirm Delete"
                        : "Confirm Cancel"
                    }}
                  </button>
                </div>
              </div>
            }
          </section>

          <!-- Analytics -->
          @if (analytics(); as stats) {
            <section
              class="grid grid-cols-1 xl:grid-cols-12
                      gap-5 sm:gap-6 min-w-0"
            >
              <!-- Registration Statistics -->
              <div
                class="event-enter xl:col-span-7 bg-white
                    border border-violet-100 rounded-2xl
                    p-4 sm:p-6 lg:p-7 shadow-sm
                    space-y-5 sm:space-y-6 min-w-0"
              >
                <div class="flex items-center gap-3 min-w-0">
                  <div
                    class="w-10 h-10 shrink-0 rounded-xl
                        bg-violet-50 text-violet-600
                        flex items-center justify-center"
                  >
                    <mat-icon>analytics</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h3 class="text-base font-semibold text-slate-900">
                      Event Performance
                    </h3>

                    <p class="text-xs text-slate-500">
                      Registration and capacity overview
                    </p>
                  </div>
                </div>

                <!-- Stats Cards -->
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div
                    class="stat-card min-w-0
                        transition-all duration-200 ease-in-out
                        hover:-translate-y-1 hover:shadow-md"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <p class="text-xs text-slate-500">Total Registrations</p>
                      <mat-icon class="text-violet-500 shrink-0">
                        groups
                      </mat-icon>
                    </div>

                    <p
                      class="text-2xl sm:text-3xl font-bold
                        text-slate-900 tabular-nums mt-3"
                    >
                      {{ stats.totalRegistrations }}
                    </p>
                  </div>

                  <div
                    class="stat-card min-w-0
                        transition-all duration-200 ease-in-out
                        hover:-translate-y-1 hover:shadow-md"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <p class="text-xs text-slate-500">Seats Remaining</p>
                      <mat-icon class="text-emerald-600 shrink-0">
                        event_seat
                      </mat-icon>
                    </div>

                    <p
                      class="text-2xl sm:text-3xl font-bold
                        text-slate-900 tabular-nums mt-3"
                    >
                      {{ stats.seatsRemaining }}
                    </p>
                  </div>

                  <div
                    class="stat-card min-w-0
                        transition-all duration-200 ease-in-out
                        hover:-translate-y-1 hover:shadow-md"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <p class="text-xs text-slate-500">Event Capacity</p>
                      <mat-icon class="text-amber-500 shrink-0">
                        confirmation_number
                      </mat-icon>
                    </div>

                    <p
                      class="text-2xl sm:text-3xl font-bold
                        text-slate-900 tabular-nums mt-3"
                    >
                      {{ stats.maxRegistrations }}
                    </p>
                  </div>
                </div>

                <!-- Ticket Category Progress -->
                <div class="space-y-4 pt-5 border-t border-slate-100">
                  <div
                    class="flex flex-col sm:flex-row
                        sm:items-center sm:justify-between gap-1 sm:gap-3"
                  >
                    <h4 class="text-sm font-semibold text-slate-800">
                      Registrations by Ticket Category
                    </h4>

                    <span class="text-xs text-slate-400"> Capacity usage </span>
                  </div>

                  <!-- LIST: Ticket categories -->
                  @for (
                    cat of stats.categoryCounts;
                    track cat.ticketCategoryId
                  ) {
                    <div class="space-y-2 min-w-0">
                      <div
                        class="flex flex-col sm:flex-row
                            sm:items-center sm:justify-between
                            gap-1 text-xs tabular-nums"
                      >
                        <span class="font-semibold text-slate-800 break-words">
                          {{ cat.name }}
                        </span>

                        <span class="text-slate-500">
                          {{ cat.confirmedCount }} / {{ cat.quantity }} ({{
                            cat.remainingCount
                          }}
                          left)
                        </span>
                      </div>

                      <div
                        class="w-full h-2.5 bg-slate-100
                            rounded-full overflow-hidden"
                      >
                        <div
                          class="progress-fill h-full bg-violet-600
                           rounded-full transition-all duration-500 ease-out"
                          [style.width.%]="
                            cat.quantity > 0
                              ? (cat.confirmedCount / cat.quantity) * 100
                              : 0
                          "
                        ></div>
                      </div>
                    </div>
                  }
                </div>
              </div>

              <!-- Registration Chart -->
              <div
                class="event-enter xl:col-span-5 bg-white
                    border border-violet-100 rounded-2xl
                    p-4 sm:p-6 lg:p-7 shadow-sm
                    space-y-5 min-w-0"
              >
                <div class="flex items-center gap-3 min-w-0">
                  <div
                    class="w-10 h-10 shrink-0 rounded-xl
                        bg-indigo-50 text-indigo-600
                        flex items-center justify-center"
                  >
                    <mat-icon>show_chart</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <p class="text-xs text-slate-500">Bonus Analytics</p>

                    <h3 class="text-base font-semibold text-slate-900">
                      Registrations Over Time
                    </h3>
                  </div>
                </div>

                @if (stats.registrationsOverTime.length === 0) {
                  <div
                    class="min-h-48 flex flex-col items-center
                        justify-center text-center text-slate-400 p-4"
                  >
                    <mat-icon class="!text-4xl !w-10 !h-10">
                      bar_chart
                    </mat-icon>

                    <p class="text-sm text-slate-500 mt-3">
                      No daily registration trend data yet.
                    </p>
                  </div>
                } @else {
                  <div
                    class="chart-container flex items-end
                        gap-1.5 sm:gap-2 h-44 sm:h-52
                        pt-5 border-b border-slate-200
                        min-w-0 overflow-x-auto"
                  >
                    <!-- LIST: Registration chart points -->
                    @for (
                      point of stats.registrationsOverTime;
                      track point.date
                    ) {
                      <div
                        class="flex-1 min-w-0 flex flex-col
                            items-center justify-end h-full
                            gap-1.5 group"
                      >
                        <span
                          class="text-[10px] sm:text-xs
                               font-mono text-slate-600 tabular-nums"
                        >
                          {{ point.count }}
                        </span>

                        <div
                          class="chart-bar w-full max-w-9 bg-violet-600
                           hover:bg-violet-700 rounded-t-md
                           transition-all duration-300 ease-out"
                          [style.height.%]="
                            maxDailyCount() > 0
                              ? (point.count / maxDailyCount()) * 100
                              : 10
                          "
                          [title]="point.count + ' registrations'"
                        ></div>

                        <span
                          class="text-[9px] sm:text-[10px]
                               text-slate-500 tabular-nums
                               truncate w-full text-center"
                        >
                          {{ point.date.slice(5) }}
                        </span>
                      </div>
                    }
                  </div>
                }
              </div>
            </section>
          }

          <!-- Verify Ticket -->
          <section
            class="event-enter bg-white border border-violet-100
                    rounded-2xl shadow-sm p-4 sm:p-5 lg:p-6
                    space-y-4 min-w-0"
          >
            <div class="flex items-center gap-2">
              <mat-icon class="text-violet-600 shrink-0">
                qr_code_scanner
              </mat-icon>

              <h2 class="text-base font-semibold text-slate-900">
                Verify ticket
              </h2>
            </div>

            <p
              class="text-xs sm:text-sm text-slate-500 leading-relaxed break-words"
            >
              Scan or type the code shown on the attendee's QR ticket (for
              example REG-1A2B3C4D5E6F7A8B).
            </p>

            <form
              class="flex flex-col sm:flex-row gap-2 min-w-0"
              (submit)="$event.preventDefault(); verifyTicket()"
            >
              <input
                type="text"
                aria-label="Ticket code"
                [value]="verifyCode()"
                (input)="verifyCode.set($any($event.target).value)"
                placeholder="REG-XXXXXXXXXXXXXXXX"
                class="w-full sm:flex-1 min-w-0 rounded-xl
                 border border-slate-200 px-3 py-2.5 text-sm
                 outline-none transition-all duration-200
                 focus:border-violet-500 focus:ring-2
                 focus:ring-violet-100"
              />

              <button
                type="submit"
                [disabled]="verifying() || !verifyCode().trim()"
                class="w-full sm:w-auto rounded-xl bg-violet-600
                 text-white text-sm font-semibold px-5 py-2.5
                 transition-all duration-200 hover:bg-violet-700
                 active:scale-[0.98] disabled:opacity-50
                 disabled:cursor-not-allowed
                 focus-visible:outline-none focus-visible:ring-2
                 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
              >
                {{ verifying() ? "Checking..." : "Verify" }}
              </button>
            </form>

            @if (verifyResult(); as r) {
              <div
                class="rounded-xl p-3 sm:p-4 text-sm break-words"
                [class]="
                  r.valid
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                "
                role="status"
              >
                @if (r.valid) {
                  <p class="font-semibold">Valid ticket</p>
                  <p class="mt-1">
                    {{ r.participantName }} - {{ r.ticketCategoryName }}
                  </p>
                  <p class="text-xs opacity-80 mt-1 break-all">
                    {{ r.registrationCode }} - {{ r.participantEmail }}
                  </p>
                } @else {
                  <p class="font-semibold">Not valid</p>
                  <p class="mt-1">
                    {{ r.reason || "This code is not valid for this event." }}
                  </p>
                }
              </div>
            }
          </section>

          <!-- Participants -->
          <section
            class="event-enter bg-white border border-violet-100
                    rounded-2xl overflow-hidden shadow-sm min-w-0"
          >
            <!-- Header -->
            <div
              class="p-4 sm:p-5 lg:p-6
                  border-b border-slate-100 space-y-4"
            >
              <div
                class="flex flex-col sm:flex-row
                    sm:items-center sm:justify-between gap-4"
              >
                <div class="flex items-start gap-3 min-w-0">
                  <div
                    class="w-10 h-10 shrink-0 rounded-xl
                        bg-violet-50 text-violet-600
                        flex items-center justify-center"
                  >
                    <mat-icon>groups</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h3
                      class="text-base sm:text-lg font-semibold text-slate-900"
                    >
                      Registered Participants
                    </h3>

                    <p class="text-xs text-slate-500 mt-1 tabular-nums">
                      {{ participants().length }} matching records
                    </p>
                  </div>
                </div>

                <!-- ACTION exportCsv(): Downloads the CSV. -->
                <button
                  type="button"
                  (click)="exportCsv()"
                  class="action-btn w-full sm:w-auto justify-center
                   bg-violet-600 text-white hover:bg-violet-700
                   transition-all duration-200 ease-in-out
                   hover:-translate-y-0.5 active:scale-[0.98]
                   focus-visible:outline-none focus-visible:ring-2
                   focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                >
                  <mat-icon>download</mat-icon>
                  <span>Export CSV</span>
                </button>
              </div>

              <!-- Search and Filters -->
              <div
                class="grid grid-cols-1 sm:grid-cols-2
                    xl:grid-cols-4 gap-3 sm:gap-4 min-w-0"
              >
                <!-- Search -->
                <div class="relative min-w-0">
                  <mat-icon
                    class="absolute left-3 top-1/2
                             -translate-y-1/2 text-slate-400"
                  >
                    search
                  </mat-icon>

                  <input
                    type="search"
                    [value]="searchQuery()"
                    (input)="searchQuery.set($any($event.target).value)"
                    placeholder="Search participants..."
                    class="filter-input w-full min-w-0 pl-10
                     transition-all duration-200
                     focus:border-violet-500 focus:ring-2
                     focus:ring-violet-100 focus:outline-none"
                    aria-label="Search participants"
                  />
                </div>

                <!-- Ticket Category -->
                <select
                  [value]="ticketFilter()"
                  (change)="ticketFilter.set($any($event.target).value)"
                  class="filter-input w-full min-w-0 bg-white
                   transition-all duration-200
                   focus:border-violet-500 focus:ring-2
                   focus:ring-violet-100 focus:outline-none"
                  aria-label="Filter by ticket category"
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

                <!-- From Date -->
                <input
                  type="date"
                  [value]="fromDate()"
                  (change)="fromDate.set($any($event.target).value)"
                  aria-label="Registered from date"
                  class="filter-input w-full min-w-0
                   transition-all duration-200
                   focus:border-violet-500 focus:ring-2
                   focus:ring-violet-100 focus:outline-none"
                />

                <!-- To Date and Apply -->
                <div class="flex gap-2 min-w-0">
                  <input
                    type="date"
                    [value]="toDate()"
                    (change)="toDate.set($any($event.target).value)"
                    aria-label="Registered to date"
                    class="filter-input min-w-0 flex-1 w-full
                     transition-all duration-200
                     focus:border-violet-500 focus:ring-2
                     focus:ring-violet-100 focus:outline-none"
                  />

                  <!-- ACTION loadParticipants(): Loads participants with current filters. -->
                  <button
                    type="button"
                    (click)="loadParticipants()"
                    class="action-btn w-auto justify-center
                     bg-slate-900 text-white hover:bg-slate-800
                     shrink-0 transition-all duration-200
                     active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-slate-500 focus-visible:ring-offset-2"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>

            <!-- Participant Results -->
            @if (participants().length === 0) {
              <div
                class="min-h-64 flex flex-col items-center
                    justify-center text-center p-5 sm:p-6"
              >
                <div
                  class="w-14 h-14 rounded-2xl bg-slate-100
                      flex items-center justify-center text-slate-400"
                >
                  <mat-icon class="!text-3xl !w-8 !h-8">
                    person_search
                  </mat-icon>
                </div>

                <h4 class="text-sm font-semibold text-slate-800 mt-4">
                  No participants found
                </h4>

                <p class="text-xs text-slate-500 mt-1 max-w-sm leading-relaxed">
                  No participants match your current filters. Try changing your
                  search or date range.
                </p>
              </div>
            } @else {
              <!-- Desktop / Tablet Table -->
              <div class="hidden md:block w-full max-w-full overflow-x-auto">
                <table class="w-full min-w-[850px] text-left border-collapse">
                  <thead>
                    <tr
                      class="border-b border-slate-200 bg-slate-50
                         text-xs text-slate-500"
                    >
                      <th class="py-4 px-4 font-semibold">Registration ID</th>

                      <th class="py-4 px-4 font-semibold">Participant</th>

                      <th class="py-4 px-4 font-semibold">Phone</th>

                      <th class="py-4 px-4 font-semibold">Ticket Category</th>

                      <th class="py-4 px-4 font-semibold">Registered At</th>

                      <th class="py-4 px-4 font-semibold text-right">
                        Details
                      </th>
                    </tr>
                  </thead>

                  <tbody class="divide-y divide-slate-100 text-sm">
                    <!-- LIST: Participant table rows -->
                    @for (p of participants(); track p.id) {
                      <tr
                        class="participant-row
                           transition-colors duration-150
                           hover:bg-violet-50/50"
                      >
                        <td
                          class="py-4 px-4 font-mono text-xs
                             text-slate-600 tabular-nums whitespace-nowrap"
                        >
                          {{ p.registrationCode }}
                        </td>

                        <td class="py-4 px-4 min-w-0">
                          <p class="font-semibold text-slate-900">
                            {{ p.participantName }}
                          </p>

                          <p class="text-xs text-slate-500 mt-1">
                            {{ p.participantEmail }}
                          </p>
                        </td>

                        <td
                          class="py-4 px-4 text-xs
                             text-slate-600 tabular-nums whitespace-nowrap"
                        >
                          {{ p.participantPhone || "—" }}
                        </td>

                        <td class="py-4 px-4">
                          <span
                            class="inline-flex px-2.5 py-1
                                 rounded-lg bg-violet-50
                                 text-violet-700 text-xs font-medium"
                          >
                            {{ p.ticketCategoryName }}
                          </span>
                        </td>

                        <td
                          class="py-4 px-4 text-xs text-slate-500
                             tabular-nums whitespace-nowrap"
                        >
                          {{ p.registeredAt.slice(0, 10) }}
                        </td>

                        <td class="py-4 px-4 text-right">
                          <!-- ACTION openParticipantDetail(): Opens participant detail. -->
                          <button
                            type="button"
                            (click)="openParticipantDetail(p.id)"
                            class="action-btn bg-slate-100 text-slate-700
                             hover:bg-violet-100 hover:text-violet-700
                             transition-all duration-200
                             active:scale-[0.98]
                             focus-visible:outline-none focus-visible:ring-2
                             focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                          >
                            <mat-icon>visibility</mat-icon>
                            <span>View Answers</span>
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <!-- Mobile Participant Cards -->
              <div class="md:hidden divide-y divide-slate-100">
                <!-- LIST: Mobile participant cards -->
                @for (p of participants(); track p.id) {
                  <article
                    class="participant-card p-4 sm:p-5
                            space-y-4 min-w-0
                            transition-colors duration-200
                            hover:bg-slate-50/70"
                  >
                    <!-- Participant Header -->
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex items-center gap-2 min-w-0 flex-1">
                        <div
                          class="w-9 h-9 shrink-0 rounded-xl
                              bg-violet-50 text-violet-600
                              flex items-center justify-center"
                        >
                          <mat-icon>person</mat-icon>
                        </div>

                        <div class="min-w-0 flex-1">
                          <p
                            class="text-sm font-semibold
                              text-slate-900 truncate"
                          >
                            {{ p.participantName }}
                          </p>

                          <p class="text-[11px] text-slate-500 truncate">
                            {{ p.participantEmail }}
                          </p>
                        </div>
                      </div>

                      <span
                        class="shrink-0 text-[10px] text-slate-500
                             tabular-nums whitespace-nowrap"
                      >
                        {{ p.registeredAt.slice(0, 10) }}
                      </span>
                    </div>

                    <!-- Participant Information -->
                    <div class="grid grid-cols-2 gap-x-3 gap-y-4">
                      <div class="min-w-0">
                        <p
                          class="text-[10px] uppercase tracking-wide
                            text-slate-400 font-semibold"
                        >
                          Registration ID
                        </p>

                        <p
                          class="text-xs text-slate-700
                            font-mono mt-1 break-all"
                        >
                          {{ p.registrationCode }}
                        </p>
                      </div>

                      <div class="min-w-0">
                        <p
                          class="text-[10px] uppercase tracking-wide
                            text-slate-400 font-semibold"
                        >
                          Ticket Category
                        </p>

                        <p
                          class="text-xs text-violet-700
                            font-medium mt-1 break-words"
                        >
                          {{ p.ticketCategoryName }}
                        </p>
                      </div>

                      <div class="col-span-2 min-w-0">
                        <p
                          class="text-[10px] uppercase tracking-wide
                            text-slate-400 font-semibold"
                        >
                          Phone
                        </p>

                        <p class="text-xs text-slate-700 mt-1 break-words">
                          {{ p.participantPhone || "—" }}
                        </p>
                      </div>
                    </div>

                    <!-- View Details -->
                    <button
                      type="button"
                      (click)="openParticipantDetail(p.id)"
                      class="action-btn w-full justify-center
                       bg-violet-50 text-violet-700
                       hover:bg-violet-100
                       transition-all duration-200
                       active:scale-[0.98]
                       focus-visible:outline-none focus-visible:ring-2
                       focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                    >
                      <mat-icon>visibility</mat-icon>
                      <span>View Full Details</span>
                    </button>
                  </article>
                }
              </div>
            }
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
            class="event-enter rounded-2xl
                border border-rose-200 bg-white
                p-5 sm:p-6 lg:p-8 min-w-0"
            role="alert"
          >
            <div
              class="mx-auto flex max-w-xl flex-col
                  items-center text-center gap-3"
            >
              <mat-icon class="!text-4xl !w-10 !h-10 text-rose-500">
                error_outline
              </mat-icon>

              <h2 class="text-base font-bold text-slate-900">
                Event could not be loaded
              </h2>

              <p class="text-sm text-slate-600 leading-relaxed">
                {{ errorMessage() || "Please refresh the page and try again." }}
              </p>

              <!-- ACTION refreshAll(): Reloads event, analytics and participants. -->
              <button
                type="button"
                (click)="refreshAll()"
                class="action-btn justify-center
                 bg-violet-600 text-white hover:bg-violet-700
                 transition-all duration-200
                 hover:-translate-y-0.5 active:scale-[0.98]
                 focus-visible:outline-none focus-visible:ring-2
                 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
              >
                Try again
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
