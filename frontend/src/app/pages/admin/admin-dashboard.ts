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

    <div class="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <!-- Admin Header -->
      <header
        class="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-xl"
      >
        <div
          class="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-3 py-3 sm:px-6 sm:py-4 lg:px-8"
        >
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#6366F1] shadow-lg shadow-indigo-200"
            >
              <mat-icon class="text-white">admin_panel_settings</mat-icon>
            </div>
            <div class="min-w-0">
              <p
                class="truncate text-base font-bold tracking-tight text-[#0F172A] sm:text-lg"
              >
                EventForge
              </p>
              <p
                class="hidden text-[11px] font-medium uppercase tracking-[0.16em] text-[#64748B] sm:block"
              >
                Platform Administration
              </p>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <a
              routerLink="/"
              class="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-[#64748B] transition hover:bg-[#EEF2FF] hover:text-[#4F46E5] sm:px-3 sm:text-sm"
            >
              <mat-icon class="text-lg">public</mat-icon>
              <span class="hidden sm:inline">Public Directory</span>
            </a>

            <button
              type="button"
              (click)="logout()"
              class="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#334155] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:px-4 sm:text-sm"
            >
              <mat-icon class="text-base">logout</mat-icon>
              <span class="hidden sm:inline">Admin Sign Out</span>
              <span class="sm:hidden">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main
        class="mx-auto max-w-[1600px] space-y-6 px-3 py-5 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 lg:py-10"
      >
        <!-- Page Heading -->
        <section
          class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
        >
          <div>
            <div class="mb-2 flex items-center gap-2">
              <span class="h-2 w-2 rounded-full bg-emerald-500"></span>
              <p
                class="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6366F1]"
              >
                Platform Control Center
              </p>
            </div>
            <h1
              class="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
            >
              Admin Dashboard
            </h1>
            <p class="mt-1.5 max-w-2xl text-sm leading-6 text-[#64748B]">
              Monitor organizations, events, registrations and platform
              activity.
            </p>
          </div>

          <div
            class="flex w-fit items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3 py-2 shadow-sm"
          >
            <mat-icon class="text-base text-[#6366F1]">security</mat-icon>
            <span class="text-xs font-medium text-[#334155]"
              >Platform Administrator</span
            >
          </div>
        </section>

        <!-- Error Message -->
        @if (errorMessage()) {
          <div
            class="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <mat-icon class="mt-0.5 shrink-0">error_outline</mat-icon>
            <span>{{ errorMessage() }}</span>
          </div>
        }

        <!-- Overview Metrics -->
        @if (overview(); as ov) {
          <section>
            <div class="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 class="text-sm font-bold text-[#0F172A]">
                  Platform Overview
                </h2>
                <p class="mt-0.5 text-xs text-[#64748B]">
                  Current platform statistics
                </p>
              </div>
              <span
                class="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]"
              >
                Overview
              </span>
            </div>

            <div
              class="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4"
            >
              <!-- Organizations -->
              <div
                class="group rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#6366F1]/50 hover:shadow-lg hover:shadow-indigo-100/50 sm:p-5"
              >
                <div class="flex items-center justify-between">
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]"
                  >
                    <mat-icon>domain</mat-icon>
                  </div>
                  <span
                    class="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]"
                    >Organizations</span
                  >
                </div>
                <p
                  class="mt-5 text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums"
                >
                  {{ ov.activeOrganizations }}
                  <span class="text-base font-medium text-[#64748B]"
                    >/ {{ ov.totalOrganizations }}</span
                  >
                </p>
                <div class="mt-2 flex items-center justify-between">
                  <p class="text-xs text-[#64748B]">Active / Total</p>
                  <span class="text-xs font-semibold text-emerald-600"
                    >Active</span
                  >
                </div>
              </div>

              <!-- Events -->
              <div
                class="group rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#6366F1]/50 hover:shadow-lg hover:shadow-indigo-100/50 sm:p-5"
              >
                <div class="flex items-center justify-between">
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]"
                  >
                    <mat-icon>event</mat-icon>
                  </div>
                  <span
                    class="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]"
                    >Platform Events</span
                  >
                </div>
                <p
                  class="mt-5 text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums"
                >
                  {{ ov.publishedEvents }}
                  <span class="text-base font-medium text-[#64748B]"
                    >/ {{ ov.totalEvents }}</span
                  >
                </p>
                <div class="mt-2 flex items-center justify-between">
                  <p class="text-xs text-[#64748B]">Published / Total</p>
                  <span class="text-xs font-semibold text-[#6366F1]"
                    >Published</span
                  >
                </div>
              </div>

              <!-- Registrations -->
              <div
                class="group rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#6366F1]/50 hover:shadow-lg hover:shadow-indigo-100/50 sm:p-5"
              >
                <div class="flex items-center justify-between">
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]"
                  >
                    <mat-icon>groups</mat-icon>
                  </div>
                  <span
                    class="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]"
                    >Registrations</span
                  >
                </div>
                <p
                  class="mt-5 text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums"
                >
                  {{ ov.totalRegistrations }}
                </p>
                <p class="mt-2 text-xs text-[#64748B]">
                  Total platform registrations
                </p>
              </div>

              <!-- Reports -->
              <div
                class="group rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg sm:p-5"
              >
                <div class="flex items-center justify-between">
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600"
                  >
                    <mat-icon>flag</mat-icon>
                  </div>
                  <span
                    class="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]"
                    >Reported Events</span
                  >
                </div>
                <p
                  class="mt-5 text-2xl font-bold tracking-tight text-amber-600 tabular-nums"
                >
                  {{ ov.reportedEventsCount }}
                </p>
                <p class="mt-2 text-xs text-[#64748B]">
                  Events requiring attention
                </p>
              </div>
            </div>
          </section>
        }

        <!-- Create Platform Event -->
        <section
          class="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6"
        >
          <div class="mb-5 flex items-center gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]"
            >
              <mat-icon>add_circle</mat-icon>
            </div>
            <div>
              <h2 class="text-base font-bold text-[#0F172A]">
                Create Platform Event
              </h2>
              <p class="mt-1 text-xs leading-5 text-[#64748B]">
                Create an event for an active organization and optionally
                publish it to the public directory.
              </p>
            </div>
          </div>

          <form
            class="grid grid-cols-1 gap-3 sm:grid-cols-2"
            (submit)="$event.preventDefault(); createEvent()"
          >
            <select
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none transition focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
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

            <input
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              placeholder="Event name"
              [value]="eventDraft().name"
              (input)="setEventDraft('name', $event)"
            />

            <input
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              placeholder="Category"
              [value]="eventDraft().category"
              (input)="setEventDraft('category', $event)"
            />

            <input
              type="date"
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              [value]="eventDraft().eventDate"
              (input)="setEventDraft('eventDate', $event)"
            />

            <input
              type="time"
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              [value]="eventDraft().startTime"
              (input)="setEventDraft('startTime', $event)"
            />

            <input
              type="time"
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              [value]="eventDraft().endTime"
              (input)="setEventDraft('endTime', $event)"
            />

            <input
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              placeholder="Venue / location"
              [value]="eventDraft().venueOrLocation"
              (input)="setEventDraft('venueOrLocation', $event)"
            />

            <select
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              [value]="eventDraft().mode"
              (change)="setEventDraft('mode', $event)"
            >
              <option value="offline">Offline</option>
              <option value="online">Online</option>
            </select>

            <input
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              placeholder="Banner image URL (https://...)"
              [value]="eventDraft().bannerUrl"
              (input)="setEventDraft('bannerUrl', $event)"
            />

            <input
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              placeholder="Event logo URL (https://...)"
              [value]="eventDraft().eventLogoUrl"
              (input)="setEventDraft('eventLogoUrl', $event)"
            />

            <input
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              placeholder="Organizer details"
              [value]="eventDraft().organizerDetails"
              (input)="setEventDraft('organizerDetails', $event)"
            />

            <input
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              placeholder="Contact information"
              [value]="eventDraft().contactInformation"
              (input)="setEventDraft('contactInformation', $event)"
            />

            <input
              type="number"
              min="1"
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              placeholder="Maximum registrations"
              [value]="eventDraft().maxRegistrations"
              (input)="setEventDraft('maxRegistrations', $event)"
            />

            <input
              type="number"
              min="1"
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15"
              placeholder="Ticket quantity"
              [value]="eventDraft().ticketQuantity"
              (input)="setEventDraft('ticketQuantity', $event)"
            />

            <textarea
              class="min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/15 sm:col-span-2"
              rows="3"
              placeholder="Event description"
              [value]="eventDraft().description"
              (input)="setEventDraft('description', $event)"
            ></textarea>

            <div
              class="flex flex-col gap-4 border-t border-[#E2E8F0] pt-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <label class="flex items-center gap-2 text-sm text-[#334155]">
                <input
                  type="checkbox"
                  class="h-4 w-4 rounded border-[#CBD5E1] accent-[#6366F1]"
                  [checked]="eventDraft().publish"
                  (change)="setEventDraft('publish', $event)"
                />
                Publish immediately
              </label>

              <button
                type="submit"
                [disabled]="creatingEvent()"
                class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-[#4F46E5] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <mat-icon class="text-lg">add</mat-icon>
                {{ creatingEvent() ? "Creating…" : "Create event" }}
              </button>
            </div>
          </form>
        </section>

        <!-- Reported Events -->
        <section
          class="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"
        >
          <div
            class="flex flex-col gap-4 border-b border-[#E2E8F0] px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600"
              >
                <mat-icon>flag</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-[#0F172A]">
                  Reported Events
                </h2>
                <p class="text-xs text-[#64748B]">
                  {{ pendingReports() }} open report(s)
                </p>
              </div>
            </div>

            <div class="flex flex-wrap gap-2">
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
                  class="rounded-lg border px-3 py-2 text-xs font-medium transition"
                  [class]="
                    reportFilter() === f[0]
                      ? 'border-[#6366F1] bg-[#EEF2FF] text-[#4F46E5]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#6366F1] hover:bg-[#EEF2FF]'
                  "
                >
                  {{ f[1] }}
                </button>
              }
            </div>
          </div>

          @if (reports().length === 0) {
            <p class="px-6 py-12 text-center text-sm text-[#64748B]">
              No reports in this view.
            </p>
          } @else {
            <ul class="divide-y divide-[#E2E8F0]">
              @for (report of reports(); track report.id) {
                <li
                  class="flex flex-col gap-4 px-4 py-5 transition hover:bg-[#F8FAFC] sm:px-6 lg:flex-row lg:items-start lg:justify-between"
                >
                  <div class="min-w-0 space-y-2">
                    <p class="break-words text-sm font-bold text-[#0F172A]">
                      {{ report.eventName }}
                      <span
                        class="ml-2 inline-block rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#4F46E5]"
                      >
                        {{ report.category }}
                      </span>
                      <span
                        class="ml-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium"
                        [class]="
                          report.status === 'pending'
                            ? 'bg-amber-50 text-amber-700'
                            : report.status === 'reviewing'
                              ? 'bg-sky-50 text-sky-700'
                              : report.status === 'dismissed'
                                ? 'bg-slate-100 text-slate-600'
                                : 'bg-rose-50 text-rose-700'
                        "
                      >
                        {{ report.status }}
                      </span>
                    </p>
                    <p class="break-words text-xs leading-5 text-[#64748B]">
                      {{ report.organizationName }} - {{ report.eventStatus }} -
                      reported by {{ report.reporterEmail }} -
                      {{ report.createdAt | date: "medium" }}
                    </p>
                    <p class="break-words text-sm leading-6 text-[#334155]">
                      {{ report.reason }}
                    </p>
                    @if (report.reviewedAt) {
                      <p class="text-xs text-[#64748B]">
                        Reviewed {{ report.reviewedAt | date: "medium" }}
                        @if (report.reviewNote) {
                          - {{ report.reviewNote }}
                        }
                      </p>
                    }
                  </div>

                  @if (
                    report.status === "pending" || report.status === "reviewing"
                  ) {
                    <div class="flex flex-wrap gap-2 lg:shrink-0">
                      @if (report.status === "pending") {
                        <button
                          type="button"
                          (click)="reviewReport(report.id, 'reviewing')"
                          class="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#334155] transition hover:border-[#6366F1] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
                        >
                          Mark reviewing
                        </button>
                      }
                      <button
                        type="button"
                        (click)="reviewReport(report.id, 'dismissed')"
                        class="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#334155] transition hover:bg-slate-100"
                      >
                        Dismiss
                      </button>
                      @if (report.eventStatus !== "taken_down") {
                        <button
                          type="button"
                          (click)="takedownFromReport(report)"
                          class="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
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
          class="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"
        >
          <div
            class="flex flex-col gap-3 border-b border-[#E2E8F0] px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]"
              >
                <mat-icon>mail</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-[#0F172A]">
                  Contact Messages
                </h2>
                <p class="text-xs text-[#64748B]">
                  {{ unreadContactMessages() }} new ·
                  {{ contactMessages().length }} loaded
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="loadContactMessages()"
              class="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#334155] transition hover:border-[#6366F1] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
            >
              <mat-icon class="text-base">refresh</mat-icon>
              Refresh
            </button>
          </div>

          @if (contactMessages().length === 0) {
            <p class="px-5 py-10 text-center text-sm text-[#64748B]">
              No contact messages received yet.
            </p>
          } @else {
            <div class="divide-y divide-[#E2E8F0]">
              @for (message of contactMessages(); track message.id) {
                <article
                  class="space-y-3 px-4 py-5 transition hover:bg-[#F8FAFC] sm:px-6"
                >
                  <div
                    class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div class="min-w-0">
                      <p class="break-words font-bold text-[#0F172A]">
                        {{ message.subject }}
                      </p>
                      <p class="mt-1 break-all text-xs text-[#64748B]">
                        {{ message.name }} ·
                        <a
                          class="text-[#6366F1] hover:text-[#4F46E5] hover:underline"
                          [href]="'mailto:' + message.email"
                          >{{ message.email }}</a
                        >
                      </p>
                    </div>
                    <span
                      class="w-fit rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[10px] font-semibold uppercase text-[#4F46E5]"
                    >
                      {{ message.status }}
                    </span>
                  </div>

                  <p
                    class="whitespace-pre-wrap break-words text-sm leading-6 text-[#334155]"
                  >
                    {{ message.message }}
                  </p>

                  <div
                    class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <time class="text-[11px] text-[#64748B]">
                      {{ message.createdAt | date: "medium" }}
                    </time>
                    <div class="flex flex-wrap gap-2">
                      @if (message.status === "new") {
                        <button
                          type="button"
                          (click)="setContactMessageStatus(message.id, 'read')"
                          class="rounded-md border border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#334155] transition hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
                        >
                          Mark read
                        </button>
                      }
                      @if (message.status !== "archived") {
                        <button
                          type="button"
                          (click)="
                            setContactMessageStatus(message.id, 'archived')
                          "
                          class="rounded-md border border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#334155] transition hover:bg-slate-100"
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
          class="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"
        >
          <div
            class="flex flex-col gap-3 border-b border-[#E2E8F0] px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]"
              >
                <mat-icon>corporate_fare</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-[#0F172A]">
                  All Organizations
                </h2>
                <p class="mt-0.5 text-xs text-[#64748B]">
                  Manage organization access and account status
                </p>
              </div>
            </div>
            <span
              class="w-fit rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#64748B]"
            >
              Organization Management
            </span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full min-w-[750px] border-collapse text-left">
              <thead>
                <tr
                  class="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] uppercase tracking-wider text-[#64748B]"
                >
                  <th class="px-5 py-4 font-semibold">Organization</th>
                  <th class="px-5 py-4 font-semibold">Contact</th>
                  <th class="px-5 py-4 font-semibold">Events</th>
                  <th class="px-5 py-4 font-semibold">Registrations</th>
                  <th class="px-5 py-4 font-semibold">Status</th>
                  <th class="px-5 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody class="divide-y divide-[#E2E8F0] text-sm">
                @for (org of organizations(); track org.id) {
                  <tr class="transition-colors hover:bg-[#F8FAFC]">
                    <td class="px-5 py-4">
                      <div class="flex items-center gap-3">
                        <div
                          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-sm font-bold uppercase text-[#4F46E5]"
                        >
                          {{ org.name.charAt(0) }}
                        </div>
                        <div class="min-w-0">
                          <p class="font-semibold text-[#0F172A]">
                            {{ org.name }}
                          </p>
                          <p
                            class="mt-0.5 max-w-[220px] truncate text-xs text-[#64748B]"
                          >
                            {{ org.email }}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td class="px-5 py-4 text-xs text-[#64748B] tabular-nums">
                      {{ org.phone }}
                      @if (org.emailVerified === false) {
                        <span class="ml-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Email not verified</span>
                      }
                    </td>
                    <td
                      class="px-5 py-4 font-medium text-[#334155] tabular-nums"
                    >
                      {{ org.eventCount }}
                    </td>
                    <td
                      class="px-5 py-4 font-medium text-[#334155] tabular-nums"
                    >
                      {{ org.registrationCount }}
                    </td>
                    <td class="px-5 py-4">
                      @if (org.status === "active") {
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                          ></span>
                          Active
                        </span>
                      } @else {
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700"
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-rose-500"
                          ></span>
                          Deactivated
                        </span>
                      }
                    </td>
                    <td class="px-5 py-4 text-right">
                      <div class="mb-2 flex flex-wrap justify-end gap-2">
                        <button type="button" (click)="openOrg(org.id)" class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#334155] transition hover:bg-[#F8FAFC]">
                          <mat-icon class="text-sm">badge</mat-icon>
                          View / Edit
                        </button>
                        @if (org.status === "active") {
                          <button type="button" (click)="manageOrg(org.id, '/dashboard')" class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#334155] transition hover:bg-[#F8FAFC]">
                            <mat-icon class="text-sm">manage_accounts</mat-icon>
                            Manage
                          </button>
                        }
                      </div>
                      @if (org.status === "active") {
                        <button
                          type="button"
                          (click)="toggleOrgStatus(org.id, 'deactivated')"
                          class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100"
                        >
                          <mat-icon class="text-sm">block</mat-icon>
                          Deactivate
                        </button>
                      } @else {
                        <button
                          type="button"
                          (click)="toggleOrgStatus(org.id, 'active')"
                          class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        >
                          <mat-icon class="text-sm">check_circle</mat-icon>
                          Activate
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
            <p class="text-xs text-[#64748B]">Organization account controls</p>
          </div>
        </section>

        <!-- Platform Events -->
        <section
          class="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"
        >
          <div
            class="flex flex-col gap-3 border-b border-[#E2E8F0] px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]"
              >
                <mat-icon>event_note</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-[#0F172A]">
                  All Platform Events
                </h2>
                <p class="mt-0.5 text-xs text-[#64748B]">
                  Review event activity and manage publication status
                </p>
              </div>
            </div>
            <span
              class="w-fit rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#64748B]"
            >
              Event Moderation
            </span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr
                  class="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] uppercase tracking-wider text-[#64748B]"
                >
                  <th class="px-5 py-4 font-semibold">Event</th>
                  <th class="px-5 py-4 font-semibold">Organization</th>
                  <th class="px-5 py-4 font-semibold">Date</th>
                  <th class="px-5 py-4 font-semibold">Registrations</th>
                  <th class="px-5 py-4 font-semibold">Reports</th>
                  <th class="px-5 py-4 font-semibold">Status</th>
                  <th class="px-5 py-4 text-right font-semibold">Moderation</th>
                </tr>
              </thead>

              <tbody class="divide-y divide-[#E2E8F0] text-sm">
                @for (ev of events(); track ev.id) {
                  <tr class="transition-colors hover:bg-[#F8FAFC]">
                    <td class="px-5 py-4">
                      <div class="flex items-center gap-3">
                        <div
                          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#6366F1]"
                        >
                          <mat-icon class="text-lg">calendar_month</mat-icon>
                        </div>
                        <div class="min-w-0">
                          <p
                            class="max-w-[220px] truncate font-semibold text-[#0F172A]"
                          >
                            {{ ev.name }}
                          </p>
                          <p class="mt-0.5 text-xs text-[#64748B]">
                            /event/{{ ev.slug }}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td class="px-5 py-4 text-xs text-[#334155]">
                      {{ ev.organizationName }}
                    </td>
                    <td class="px-5 py-4 text-xs text-[#64748B] tabular-nums">
                      {{ ev.eventDate }}
                    </td>
                    <td class="px-5 py-4">
                      <span class="font-medium text-[#334155] tabular-nums">{{
                        ev.confirmedRegistrations
                      }}</span>
                      <span class="text-[#64748B]">
                        / {{ ev.maxRegistrations }}</span
                      >
                    </td>
                    <td class="px-5 py-4">
                      <span
                        class="inline-flex min-w-7 items-center justify-center rounded-md px-2 py-1 text-xs font-semibold tabular-nums"
                        [class]="
                          ev.reportCount > 0
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-500'
                        "
                      >
                        {{ ev.reportCount }}
                      </span>
                    </td>
                    <td class="px-5 py-4">
                      @if (ev.publicationStatus === "taken_down") {
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-rose-700"
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-rose-500"
                          ></span>
                          {{ ev.publicationStatus.replace("_", " ") }}
                        </span>
                      } @else {
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-emerald-700"
                        >
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                          ></span>
                          {{ ev.publicationStatus.replace("_", " ") }}
                        </span>
                      }
                    </td>
                    <td class="px-5 py-4 text-right">
                      <div class="mb-2 flex flex-wrap justify-end gap-2">
                        @if (ev.publicationStatus === "published") {
                          <a [routerLink]="['/event', ev.slug]" target="_blank" class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#334155] transition hover:bg-[#F8FAFC]">
                            <mat-icon class="text-sm">public</mat-icon>
                            Public page
                          </a>
                        }
                        @if (ev.organizationStatus === "active") {
                          <button type="button" (click)="manageOrg(ev.organizationId, '/events/' + ev.id + '/manage')" class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#334155] transition hover:bg-[#F8FAFC]">
                            <mat-icon class="text-sm">edit</mat-icon>
                            Edit event
                          </button>
                        }
                      </div>
                      @if (ev.publicationStatus === "taken_down") {
                        <button
                          type="button"
                          (click)="restoreEvent(ev.id)"
                          class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        >
                          <mat-icon class="text-sm">restore</mat-icon>
                          Restore
                        </button>
                      } @else {
                        <button
                          type="button"
                          (click)="takedownEvent(ev.id)"
                          class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                          <mat-icon class="text-sm"
                            >remove_circle_outline</mat-icon
                          >
                          Take Down
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
            <p class="text-xs text-[#64748B]">
              Event publication and moderation controls
            </p>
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
        <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 p-4 sm:p-8" role="dialog" aria-modal="true">
          <div class="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
            <div class="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 class="text-lg font-bold text-[#0F172A]">Organization profile</h2>
                <p class="text-xs text-[#64748B]">Registered {{ detail.organization.createdAt | date: 'mediumDate' }}</p>
              </div>
              <button type="button" (click)="closeOrg()" aria-label="Close" class="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9]">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="text-xs font-semibold text-[#334155]">Name
                <input class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal" [value]="orgDraft().name" (input)="setOrgDraft('name', $event)" />
              </label>
              <label class="text-xs font-semibold text-[#334155]">Email
                <input type="email" class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal" [value]="orgDraft().email" (input)="setOrgDraft('email', $event)" />
              </label>
              <label class="text-xs font-semibold text-[#334155]">Phone
                <input class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal" [value]="orgDraft().phone" (input)="setOrgDraft('phone', $event)" />
              </label>
              <label class="text-xs font-semibold text-[#334155]">Logo URL
                <input class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal" [value]="orgDraft().logoUrl" (input)="setOrgDraft('logoUrl', $event)" />
              </label>
              <label class="text-xs font-semibold text-[#334155] sm:col-span-2">Description
                <textarea rows="3" class="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-normal" [value]="orgDraft().description" (input)="setOrgDraft('description', $event)"></textarea>
              </label>
              <label class="flex items-center gap-2 text-xs font-semibold text-[#334155] sm:col-span-2">
                <input type="checkbox" [checked]="orgDraft().emailVerified" (change)="setOrgVerified($event)" />
                Email verified (untick to make the organization verify again at next sign-in)
              </label>
            </div>

            @if (orgError()) {
              <p class="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700" role="alert">{{ orgError() }}</p>
            }

            <div class="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" (click)="manageOrg(detail.organization.id, '/organization')" class="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]">
                <mat-icon class="text-sm">manage_accounts</mat-icon> Open as organization
              </button>
              <button type="button" [disabled]="savingOrg()" (click)="saveOrg()" class="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60">
                <mat-icon class="text-sm">save</mat-icon> {{ savingOrg() ? 'Saving...' : 'Save changes' }}
              </button>
            </div>

            <h3 class="mt-7 text-sm font-bold text-[#0F172A]">Events of this organization ({{ detail.events.length }})</h3>
            <div class="mt-2 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0]">
              @for (ev of detail.events; track ev.id) {
                <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-xs">
                  <div class="min-w-0">
                    <p class="truncate font-semibold text-[#0F172A]">{{ ev.name }}</p>
                    <p class="text-[#64748B]">{{ ev.publicationStatus.replace('_', ' ') }} · {{ ev.registeredCount }} / {{ ev.maxRegistrations }} registered</p>
                  </div>
                  <div class="flex gap-2">
                    @if (ev.publicationStatus === 'published') {
                      <a [routerLink]="['/event', ev.slug]" target="_blank" class="rounded-lg border border-[#E2E8F0] px-3 py-1.5 font-semibold text-[#334155] hover:bg-[#F8FAFC]">Public page</a>
                    }
                    <button type="button" (click)="manageOrg(detail.organization.id, '/events/' + ev.id + '/manage')" class="rounded-lg border border-[#E2E8F0] px-3 py-1.5 font-semibold text-[#334155] hover:bg-[#F8FAFC]">Edit</button>
                  </div>
                </div>
              } @empty {
                <p class="px-3 py-4 text-xs text-[#64748B]">This organization has not created any events yet.</p>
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

  protected readonly orgDetail = signal<Awaited<ReturnType<ApiClient["getAdminOrganization"]>> | null>(null);
  protected readonly orgDraft = signal({ name: "", email: "", phone: "", logoUrl: "", description: "", emailVerified: true });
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
      this.orgDraft.set({ name: o.name, email: o.email, phone: o.phone ?? "", logoUrl: o.logoUrl ?? "", description: o.description ?? "", emailVerified: o.emailVerified !== false });
      this.orgDetail.set(detail);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  protected closeOrg(): void {
    this.orgDetail.set(null);
  }

  protected setOrgDraft(key: "name" | "email" | "phone" | "logoUrl" | "description", event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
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
      await this.api.updateAdminOrganization(detail.organization.id, this.orgDraft());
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
  protected async manageOrg(organizationId: string, path: string): Promise<void> {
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
