/**
 * FILE: Step 1 of event creation/edit: details, banner, logo, gallery and publish checkbox.
 * Uploads go to POST /uploads (Cloudinary when configured); save goes to POST /events or PATCH /events/:id.
 */

import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnInit,
  signal,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import { Router } from "@angular/router";

import { ApiClient, extractApiErrorMessage } from "../../core/api.client";

import { EventStepper } from "../../shared/event-stepper";
import { WorkspaceShell } from "../../shared/workspace-shell";

import type { EventRecord } from "../../../shared/models";

const PRESET_BANNERS = [
  { label: "Summit Stage", url: "/assets/images/banner-summit.svg" },
  { label: "Auditorium", url: "/assets/images/banner-auditorium.svg" },
  { label: "Design Studio", url: "/assets/images/banner-studio.svg" },
];

const DEFAULT_LOGO = "/assets/images/logo-default.svg";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * WHAT:  Event details form (create and edit).
 * WHY:   Collects everything the backend createEvent/updateEvent schemas need.
 * WHERE: Routes "/events/new" and "/events/:id/edit".
 */
@Component({
  selector: "app-event-editor",
  imports: [ReactiveFormsModule, MatIconModule, WorkspaceShell, EventStepper],
  changeDetection: ChangeDetectionStrategy.OnPush,

  template: `
    <!-- SCREEN: Event details form (create and edit). Why: Collects everything the backend createEvent/updateEvent schemas need. Used at: Routes "/events/new" and "/events/:id/edit". -->
    <app-workspace-shell
      [breadcrumb]="isEditMode() ? 'Event Setup · Step 1 of 5' : 'New Event'"
      [pageTitle]="
        isEditMode() ? 'Edit Event Details & Media' : 'Create New Event'
      "
    >
      <div
        class="w-full min-w-0 max-w-7xl mx-auto space-y-5 sm:space-y-6 lg:space-y-8"
      >
        <!-- Event Stepper -->
        @if (isEditMode() && loadedEvent()) {
          <app-event-stepper [event]="loadedEvent()!" />
        }

        <!-- Loading State -->
        @if (loading()) {
          <!-- ANIMATED RESPONSIVE SKELETON LOADER -->
          <div
            class="group relative w-full min-w-0 overflow-hidden rounded-2xl border border-violet-100 bg-white p-4 shadow-sm transition-all duration-500 hover:shadow-md motion-safe:animate-[fade-in_0.5s_ease-out_both] sm:p-6 lg:p-8"
          >
            <!-- DECORATIVE BACKGROUND -->
            <div
              class="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-100/40 blur-3xl transition-transform duration-700 group-hover:scale-125"
            ></div>

            <div class="relative space-y-5 sm:space-y-6">
              <!-- HEADER SKELETON -->
              <div class="space-y-3">
                <div
                  class="h-6 w-1/2 rounded-lg bg-gradient-to-r from-violet-100 via-slate-200 to-violet-100 motion-safe:animate-pulse sm:w-1/3"
                ></div>

                <div
                  class="h-4 w-3/4 max-w-md rounded-md bg-slate-100 motion-safe:animate-pulse [animation-delay:150ms]"
                ></div>
              </div>

              <!-- FORM FIELDS SKELETON -->
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                @for (item of [1, 2, 3, 4]; track item) {
                  <div
                    class="relative h-12 min-w-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 motion-safe:animate-pulse"
                    [style.animation-delay]="item * 120 + 'ms'"
                  >
                    <div
                      class="absolute inset-y-0 left-0 w-1/3 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent motion-safe:animate-[shimmer_2s_infinite]"
                    ></div>
                  </div>
                }
              </div>

              <!-- CONTENT / PREVIEW SKELETON -->
              <div
                class="relative min-h-36 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 sm:min-h-40 lg:min-h-44 motion-safe:animate-pulse"
              >
                <div
                  class="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent motion-safe:animate-[shimmer_2s_infinite]"
                ></div>
              </div>

              <!-- BOTTOM ACTION SKELETON -->
              <div
                class="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div
                  class="h-3 w-2/5 max-w-40 rounded bg-slate-100 motion-safe:animate-pulse"
                ></div>

                <div class="flex gap-2 sm:justify-end">
                  <div
                    class="h-10 w-24 rounded-xl bg-slate-100 motion-safe:animate-pulse"
                  ></div>
                  <div
                    class="h-10 w-28 rounded-xl bg-violet-100 motion-safe:animate-pulse"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        } @else {
          <!-- Main Form -->
          <!-- ACTION save(): Creates or updates the event. On create sends publish:true when the checkbox is on, then goes to the page builder (or Event Operations if publishing failed). Why: Single place that talks to the create/update endpoints. -->
          <form
            [formGroup]="form"
            (ngSubmit)="save()"
            class="group relative isolate w-full min-w-0 overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-br from-white via-white to-violet-50/40 p-4 shadow-sm transition-all duration-500 ease-out hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/40 motion-safe:animate-[fade-in_0.6s_ease-out_both] sm:space-y-9 sm:p-6 lg:p-8 xl:p-10"
          >
            <!-- Basic Event Information -->

            <section class="w-full min-w-0 space-y-5 sm:space-y-6 lg:space-y-7">
              <!-- SECTION HEADER -->
              <!-- FORM INTRODUCTION -->
              <div
                class="relative min-w-0 overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-indigo-50/60 p-4 sm:p-5 lg:p-6"
              >
                <div
                  class="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-violet-200/30 blur-3xl"
                ></div>

                <div
                  class="relative flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div class="min-w-0">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full border border-violet-100 bg-white/80 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-700 sm:text-xs"
                    >
                      <mat-icon class="!h-4 !w-4 !text-sm"
                        >auto_awesome</mat-icon
                      >
                      Event setup workspace
                    </span>

                    <h2
                      class="mt-3 text-xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-2xl lg:text-3xl"
                    >
                      Create an event worth attending.
                    </h2>

                    <p
                      class="mt-2 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm"
                    >
                      Bring your event to life with clear information, a
                      well-planned schedule, organizer details and engaging
                      visual assets. Complete each section before saving your
                      event.
                    </p>
                  </div>

                  <div class="grid shrink-0 grid-cols-2 gap-2 sm:w-48">
                    <div
                      class="rounded-xl border border-white bg-white/80 p-3 shadow-sm"
                    >
                      <mat-icon class="text-violet-600">edit_calendar</mat-icon>
                      <p class="mt-1 text-xs font-bold text-slate-800">
                        Event details
                      </p>
                      <p class="mt-0.5 text-[10px] text-slate-500">
                        Information
                      </p>
                    </div>

                    <div
                      class="rounded-xl border border-white bg-white/80 p-3 shadow-sm"
                    >
                      <mat-icon class="text-violet-600">perm_media</mat-icon>
                      <p class="mt-1 text-xs font-bold text-slate-800">
                        Media assets
                      </p>
                      <p class="mt-0.5 text-[10px] text-slate-500">
                        Visual identity
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- FORM FIELDS -->
              <div
                class="grid min-w-0 grid-cols-1 gap-x-4 gap-y-5
           sm:grid-cols-2 sm:gap-x-5 sm:gap-y-6
           lg:gap-x-6 lg:gap-y-6"
              >
                <!-- EVENT NAME -->
                <div class="min-w-0 sm:col-span-2">
                  <label
                    for="ev-name"
                    class="mb-2 block text-xs font-semibold text-slate-700
               sm:text-sm"
                  >
                    Event Name <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-name"
                    type="text"
                    formControlName="name"
                    maxlength="140"
                    placeholder="e.g. Annual Product & Engineering Symposium 2027"
                    class="min-h-12 w-full min-w-0 max-w-full rounded-xl
               border border-slate-200 bg-white px-3.5 py-3
               text-sm text-slate-900
               placeholder:text-slate-400
               outline-none transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10
               sm:px-4"
                  />

                  @if (
                    form.controls.name.touched && form.controls.name.invalid
                  ) {
                    <p
                      class="mt-2 flex items-start gap-1.5 text-xs leading-relaxed
                 text-rose-600"
                    >
                      <mat-icon class="!h-4 !w-4 !text-sm"
                        >error_outline</mat-icon
                      >
                      <span
                        >Event name is required and must contain 3–140
                        characters.</span
                      >
                    </p>
                  }
                </div>

                <!-- EVENT DESCRIPTION -->
                <div class="min-w-0 sm:col-span-2">
                  <label
                    for="ev-desc"
                    class="mb-2 block text-xs font-semibold text-slate-700
               sm:text-sm"
                  >
                    Event Description <span class="text-rose-500">*</span>
                  </label>

                  <textarea
                    id="ev-desc"
                    rows="5"
                    formControlName="description"
                    placeholder="Explain who this event is for and what attendees will experience..."
                    class="min-h-32 w-full min-w-0 max-w-full resize-y
               rounded-xl border border-slate-200 bg-white
               px-3.5 py-3 text-sm leading-relaxed text-slate-900
               placeholder:text-slate-400 outline-none
               transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10
               sm:min-h-36 sm:px-4"
                  ></textarea>

                  @if (
                    form.controls.description.touched &&
                    form.controls.description.invalid
                  ) {
                    <p
                      class="mt-2 flex items-start gap-1.5 text-xs leading-relaxed
                 text-rose-600"
                    >
                      <mat-icon class="!h-4 !w-4 !text-sm"
                        >error_outline</mat-icon
                      >
                      <span
                        >Please enter a description of at least 10
                        characters.</span
                      >
                    </p>
                  }
                </div>

                <!-- CATEGORY -->
                <div class="min-w-0">
                  <label
                    for="ev-cat"
                    class="mb-2 block text-xs font-semibold text-slate-700
               sm:text-sm"
                  >
                    Category <span class="text-rose-500">*</span>
                  </label>

                  <select
                    id="ev-cat"
                    formControlName="category"
                    class="min-h-12 w-full min-w-0 max-w-full rounded-xl
               border border-slate-200 bg-white px-3.5 py-3
               text-sm text-slate-900 outline-none
               transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10
               sm:px-4"
                  >
                    @for (cat of categories; track cat) {
                      <option [value]="cat">{{ cat }}</option>
                    }
                  </select>
                </div>

                <!-- MAXIMUM CAPACITY -->
                <div class="min-w-0">
                  <label
                    for="ev-max"
                    class="mb-2 block text-xs font-semibold text-slate-700
               sm:text-sm"
                  >
                    Maximum Capacity <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-max"
                    type="number"
                    formControlName="maxRegistrations"
                    min="1"
                    placeholder="100"
                    class="min-h-12 w-full min-w-0 max-w-full rounded-xl
               border border-slate-200 bg-white px-3.5 py-3
               text-sm text-slate-900 placeholder:text-slate-400
               outline-none transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10
               sm:px-4"
                  />

                  @if (
                    form.controls.maxRegistrations.touched &&
                    form.controls.maxRegistrations.invalid
                  ) {
                    <p
                      class="mt-2 flex items-start gap-1.5 text-xs leading-relaxed
                 text-rose-600"
                    >
                      <mat-icon class="!h-4 !w-4 !text-sm"
                        >error_outline</mat-icon
                      >
                      <span>Capacity must be at least 1.</span>
                    </p>
                  }
                </div>
              </div>
            </section>

            <!-- Schedule & Venue -->

            <section class="w-full min-w-0 space-y-5 sm:space-y-6 lg:space-y-7">
              <!-- SECTION HEADER -->
              <div
                class="group flex min-w-0 items-start gap-3 sm:gap-4
           border-b border-slate-100 pb-4 sm:pb-5
           transition-colors duration-300 hover:border-violet-100"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
             rounded-xl bg-violet-50 text-violet-600
             ring-1 ring-violet-100
             transition-all duration-300 ease-out
             group-hover:scale-110 group-hover:rotate-3
             group-hover:bg-violet-100 group-hover:shadow-md
             sm:h-12 sm:w-12 sm:rounded-2xl"
                >
                  <mat-icon class="!text-xl sm:!text-2xl"
                    >calendar_month</mat-icon
                  >
                </div>

                <div class="min-w-0 flex-1">
                  <h3
                    class="text-base font-bold leading-snug text-slate-900
               transition-colors duration-200 group-hover:text-violet-700
               sm:text-lg lg:text-xl"
                  >
                    Schedule & Venue
                  </h3>

                  <p
                    class="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm"
                  >
                    Set the event date, timing, mode, and location.
                  </p>
                </div>
              </div>

              <!-- DATE AND TIME -->
              <div
                class="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3 lg:gap-6"
              >
                <!-- EVENT DATE -->
                <div class="min-w-0">
                  <label
                    for="ev-date"
                    class="mb-2 block text-xs font-semibold text-slate-700 sm:text-sm"
                  >
                    Event Date <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-date"
                    type="date"
                    formControlName="eventDate"
                    class="min-h-12 w-full min-w-0 max-w-full rounded-xl
               border border-slate-200 bg-white px-3.5 py-3
               text-sm text-slate-900 outline-none
               transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10 sm:px-4"
                  />
                </div>

                <!-- START TIME -->
                <div class="min-w-0">
                  <label
                    for="ev-start"
                    class="mb-2 block text-xs font-semibold text-slate-700 sm:text-sm"
                  >
                    Start Time <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-start"
                    type="time"
                    formControlName="startTime"
                    class="min-h-12 w-full min-w-0 max-w-full rounded-xl
               border border-slate-200 bg-white px-3.5 py-3
               text-sm text-slate-900 outline-none
               transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10 sm:px-4"
                  />
                </div>

                <!-- END TIME -->
                <div class="min-w-0 sm:col-span-2 xl:col-span-1">
                  <label
                    for="ev-end"
                    class="mb-2 block text-xs font-semibold text-slate-700 sm:text-sm"
                  >
                    End Time <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-end"
                    type="time"
                    formControlName="endTime"
                    class="min-h-12 w-full min-w-0 max-w-full rounded-xl
               border border-slate-200 bg-white px-3.5 py-3
               text-sm text-slate-900 outline-none
               transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10 sm:px-4"
                  />
                </div>
              </div>

              <!-- EVENT MODE AND VENUE -->
              <div
                class="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6"
              >
                <!-- EVENT MODE -->
                <div class="min-w-0">
                  <label
                    class="mb-2 block text-xs font-semibold text-slate-700 sm:text-sm"
                  >
                    Event Mode <span class="text-rose-500">*</span>
                  </label>

                  <div
                    class="grid grid-cols-2 gap-2 rounded-xl border border-slate-200
               bg-slate-100/80 p-1.5"
                  >
                    <!-- OFFLINE -->
                    <button
                      type="button"
                      (click)="form.controls.mode.setValue('offline')"
                      [attr.aria-pressed]="
                        form.controls.mode.value === 'offline'
                      "
                      [class.bg-white]="form.controls.mode.value === 'offline'"
                      [class.text-violet-700]="
                        form.controls.mode.value === 'offline'
                      "
                      [class.shadow-sm]="form.controls.mode.value === 'offline'"
                      [class.ring-1]="form.controls.mode.value === 'offline'"
                      [class.ring-violet-100]="
                        form.controls.mode.value === 'offline'
                      "
                      [class.text-slate-600]="
                        form.controls.mode.value !== 'offline'
                      "
                      class="flex min-h-12 min-w-0 w-full items-center justify-center
                 gap-1.5 rounded-lg px-2 py-3 text-xs font-semibold
                 transition-all duration-200 ease-out
                 hover:bg-white hover:text-violet-700
                 hover:shadow-sm active:scale-[0.97]
                 focus-visible:outline-none focus-visible:ring-2
                 focus-visible:ring-violet-500 focus-visible:ring-offset-2
                 sm:text-sm"
                    >
                      <mat-icon class="!h-5 !w-5 !text-lg"
                        >location_on</mat-icon
                      >
                      <span>Offline</span>
                    </button>

                    <!-- ONLINE -->
                    <button
                      type="button"
                      (click)="form.controls.mode.setValue('online')"
                      [attr.aria-pressed]="
                        form.controls.mode.value === 'online'
                      "
                      [class.bg-white]="form.controls.mode.value === 'online'"
                      [class.text-violet-700]="
                        form.controls.mode.value === 'online'
                      "
                      [class.shadow-sm]="form.controls.mode.value === 'online'"
                      [class.ring-1]="form.controls.mode.value === 'online'"
                      [class.ring-violet-100]="
                        form.controls.mode.value === 'online'
                      "
                      [class.text-slate-600]="
                        form.controls.mode.value !== 'online'
                      "
                      class="flex min-h-12 min-w-0 w-full items-center justify-center
                 gap-1.5 rounded-lg px-2 py-3 text-xs font-semibold
                 transition-all duration-200 ease-out
                 hover:bg-white hover:text-violet-700
                 hover:shadow-sm active:scale-[0.97]
                 focus-visible:outline-none focus-visible:ring-2
                 focus-visible:ring-violet-500 focus-visible:ring-offset-2
                 sm:text-sm"
                    >
                      <mat-icon class="!h-5 !w-5 !text-lg">videocam</mat-icon>
                      <span>Online</span>
                    </button>
                  </div>
                </div>

                <!-- VENUE / LOCATION -->
                <div class="min-w-0 lg:col-span-2">
                  <label
                    for="ev-venue"
                    class="mb-2 block text-xs font-semibold text-slate-700 sm:text-sm"
                  >
                    {{
                      form.controls.mode.value === "online"
                        ? "Online Platform / Stream Details"
                        : "Venue / Street Address"
                    }}
                    <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-venue"
                    type="text"
                    formControlName="venueOrLocation"
                    [placeholder]="
                      form.controls.mode.value === 'online'
                        ? 'e.g. Live Video Room (Link shared on confirmation)'
                        : 'e.g. Civic Atrium Hall, 420 Market Street'
                    "
                    class="min-h-12 w-full min-w-0 max-w-full rounded-xl
               border border-slate-200 bg-white px-3.5 py-3
               text-sm text-slate-900 placeholder:text-slate-400
               outline-none transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10 sm:px-4"
                  />
                </div>
              </div>
            </section>

            <!-- Organizer Information -->

            <section class="w-full min-w-0 space-y-5 sm:space-y-6 lg:space-y-7">
              <!-- SECTION HEADER -->
              <div
                class="group flex min-w-0 items-start gap-3 sm:gap-4
           border-b border-slate-100 pb-4 sm:pb-5
           transition-colors duration-300 hover:border-violet-100"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
             rounded-xl bg-violet-50 text-violet-600
             ring-1 ring-violet-100
             transition-all duration-300 ease-out
             group-hover:scale-110 group-hover:rotate-3
             group-hover:bg-violet-100 group-hover:shadow-md
             sm:h-12 sm:w-12 sm:rounded-2xl"
                >
                  <mat-icon class="!text-xl sm:!text-2xl">groups</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <h3
                    class="text-base font-bold leading-snug text-slate-900
               transition-colors duration-200
               group-hover:text-violet-700
               sm:text-lg lg:text-xl"
                  >
                    Organizer & Contact Information
                  </h3>

                  <p
                    class="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm"
                  >
                    Provide organizer and attendee contact details.
                  </p>
                </div>
              </div>

              <!-- FORM FIELDS -->
              <div
                class="grid min-w-0 grid-cols-1 items-start
           gap-5 sm:grid-cols-2 sm:gap-5 lg:gap-6"
              >
                <!-- ORGANIZER DETAILS -->
                <div class="flex min-w-0 flex-col">
                  <label
                    for="ev-org-det"
                    class="mb-2 block text-xs font-semibold text-slate-700 sm:text-sm"
                  >
                    Organizer Details <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-org-det"
                    type="text"
                    formControlName="organizerDetails"
                    placeholder="Host department, committee, or organizer name"
                    class="min-h-12 w-full min-w-0 max-w-full rounded-xl
               border border-slate-200 bg-white px-3.5 py-3
               text-sm text-slate-900 placeholder:text-slate-400
               outline-none transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10 sm:px-4"
                  />
                </div>

                <!-- CONTACT INFORMATION -->
                <div class="flex min-w-0 flex-col">
                  <label
                    for="ev-contact"
                    class="mb-2 block text-xs font-semibold text-slate-700 sm:text-sm"
                  >
                    Contact Information <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-contact"
                    type="text"
                    formControlName="contactInformation"
                    placeholder="events@organization.org or phone number"
                    class="min-h-12 w-full min-w-0 max-w-full rounded-xl
               border border-slate-200 bg-white px-3.5 py-3
               text-sm text-slate-900 placeholder:text-slate-400
               outline-none transition-all duration-200 ease-out
               hover:border-violet-300
               focus:border-violet-500 focus:ring-4
               focus:ring-violet-500/10 sm:px-4"
                  />
                </div>
              </div>
            </section>

            <!-- Event Media -->
            <section class="space-y-4 sm:space-y-5">
              <div
                class="flex items-start gap-3 border-b border-slate-100
                     pb-3 sm:pb-4 transition-colors duration-200"
              >
                <div
                  class="w-9 h-9 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center
                     rounded-xl bg-violet-50 text-violet-600
                     transition-all duration-300 hover:bg-violet-100 hover:scale-105"
                >
                  <mat-icon>perm_media</mat-icon>
                </div>

                <div class="min-w-0">
                  <h3 class="text-base sm:text-lg font-semibold text-slate-900">
                    Event Media & Visual Assets
                  </h3>
                  <p class="text-xs sm:text-sm text-slate-500 mt-1">
                    Upload your event banner, logo, gallery images, and video.
                  </p>
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                <!-- Banner -->
                <div class="min-w-0 space-y-3">
                  <div>
                    <p class="text-sm font-semibold text-slate-800">
                      Event Banner
                    </p>
                    <p class="text-xs text-slate-500 mt-1">
                      Recommended: Landscape image with a 16:9 ratio.
                    </p>
                  </div>

                  @if (form.controls.bannerUrl.value) {
                    <div
                      class="relative overflow-hidden rounded-xl border border-slate-200
                             bg-slate-50 transition-all duration-300 hover:shadow-md"
                    >
                      <img
                        [src]="form.controls.bannerUrl.value"
                        alt="Event banner preview"
                        referrerpolicy="no-referrer"
                        class="w-full aspect-video object-cover transition-transform duration-500 hover:scale-[1.02]"
                      />

                      <div
                        class="absolute bottom-0 inset-x-0 bg-gradient-to-t
                                  from-black/50 to-transparent p-3"
                      >
                        <span class="text-xs font-medium text-white">
                          Banner Preview
                        </span>
                      </div>
                    </div>
                  } @else {
                    <div
                      class="w-full aspect-video rounded-xl border-2 border-dashed
                                border-slate-200 bg-slate-50 flex flex-col
                                items-center justify-center text-slate-400"
                    >
                      <mat-icon class="!w-10 !h-10 !text-4xl">image</mat-icon>
                      <p class="text-xs mt-2">No banner selected</p>
                    </div>
                  }

                  <div class="flex flex-wrap items-center gap-2">
                    <label
                      class="inline-flex max-w-full flex-wrap items-center justify-center gap-2
                            px-3.5 py-2.5 text-xs sm:text-sm font-semibold
                            text-white bg-violet-600 hover:bg-violet-700
                            rounded-lg cursor-pointer transition-all duration-200
                            hover:shadow-md hover:-translate-y-0.5 active:translate-y-0"
                    >
                      <mat-icon class="!w-4 !h-4 !text-base">upload</mat-icon>

                      {{ uploadingBanner() ? "Uploading..." : "Upload Banner" }}

                      <!-- ACTION onUploadBanner(): Uploads the banner image and stores the returned URL. Why: Banner is required to publish. -->
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        (change)="onUploadBanner($event)"
                        [disabled]="uploadingBanner()"
                        class="hidden"
                      />
                    </label>

                    <!-- LIST: renders one block for every preset in presetBanners (track keeps rows stable on updates) -->
                    @for (preset of presetBanners; track preset.url) {
                      <button
                        type="button"
                        (click)="form.controls.bannerUrl.setValue(preset.url)"
                        class="max-w-full px-3 py-2 text-xs sm:text-sm font-medium
                               text-slate-600 bg-white border border-slate-200 rounded-lg
                               hover:border-violet-400 hover:text-violet-700
                               hover:bg-violet-50 transition-all duration-200 active:scale-95"
                      >
                        {{ preset.label }}
                      </button>
                    }
                  </div>
                </div>

                <!-- Logo and Additional Media -->
                <div class="min-w-0 space-y-6">
                  <!-- Logo -->
                  <div class="space-y-3">
                    <div>
                      <p class="text-sm font-semibold text-slate-800">
                        Event Logo
                      </p>
                      <p class="text-xs text-slate-500 mt-1">
                        Upload your event or organization logo.
                      </p>
                    </div>

                    <div class="flex flex-wrap items-center gap-3 sm:gap-4">
                      @if (form.controls.eventLogoUrl.value) {
                        <img
                          [src]="form.controls.eventLogoUrl.value"
                          alt="Event logo preview"
                          referrerpolicy="no-referrer"
                          class="w-16 h-16 sm:w-20 sm:h-20
                                 object-cover rounded-xl
                                 border border-slate-200 bg-slate-50"
                        />
                      } @else {
                        <div
                          class="w-16 h-16 sm:w-20 sm:h-20 rounded-xl
                                    border border-dashed border-slate-300
                                    bg-slate-50 flex items-center justify-center
                                    text-slate-400"
                        >
                          <mat-icon>image</mat-icon>
                        </div>
                      }

                      <label
                        class="inline-flex max-w-full flex-wrap items-center justify-center gap-2
                              px-3.5 py-2.5 text-xs sm:text-sm font-semibold
                              text-slate-700 bg-slate-100 hover:bg-slate-200
                              rounded-lg cursor-pointer transition-all duration-200
                              hover:shadow-sm active:scale-95"
                      >
                        <mat-icon class="!w-4 !h-4 !text-base">upload</mat-icon>

                        {{
                          uploadingLogo() ? "Uploading..." : "Upload Event Logo"
                        }}

                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          (change)="onUploadLogo($event)"
                          [disabled]="uploadingLogo()"
                          class="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <!-- Promotional Video -->
                  <div class="space-y-2">
                    <label
                      for="ev-video"
                      class="block text-sm font-semibold text-slate-800"
                    >
                      Promotional Video URL
                      <span class="text-xs font-normal text-slate-400"
                        >(Optional)</span
                      >
                    </label>

                    <div class="relative">
                      <mat-icon
                        class="absolute left-3 top-1/2 -translate-y-1/2
                               text-slate-400 !text-xl"
                      >
                        play_circle
                      </mat-icon>

                      <input
                        id="ev-video"
                        type="url"
                        formControlName="promoVideoUrl"
                        placeholder="https://youtube.com/watch?v=..."
                        class="w-full min-w-0 max-w-full pl-10 pr-3.5 py-3 text-sm
                              border border-slate-200 rounded-xl bg-white
                              outline-none transition-all duration-200
                              focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                              hover:border-slate-300"
                      />
                    </div>
                  </div>

                  <!-- Gallery -->
                  <div class="space-y-3">
                    <div
                      class="flex flex-wrap items-center justify-between gap-2"
                    >
                      <div class="min-w-0">
                        <p class="text-sm font-semibold text-slate-800">
                          Additional Gallery Images
                        </p>
                        <p class="text-xs text-slate-500 mt-1">
                          Optional event photos.
                        </p>
                      </div>

                      <label
                        class="inline-flex max-w-full items-center justify-center gap-1.5
                              px-3 py-2 text-xs sm:text-sm font-semibold
                              text-violet-700 bg-violet-50 hover:bg-violet-100
                              rounded-lg cursor-pointer transition-all duration-200
                              hover:-translate-y-0.5 active:translate-y-0"
                      >
                        <mat-icon class="!w-4 !h-4 !text-base">
                          add_photo_alternate
                        </mat-icon>

                        {{ uploadingGallery() ? "Uploading..." : "Add Image" }}

                        <!-- ACTION onUploadGalleryImage(): Uploads a gallery image (max 10). Why: Shows progress and errors. -->
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          (change)="onUploadGalleryImage($event)"
                          [disabled]="uploadingGallery()"
                          class="hidden"
                        />
                      </label>
                    </div>

                    @if (galleryImages().length > 0) {
                      <div
                        class="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4
                               xl:grid-cols-5 gap-2 sm:gap-3"
                      >
                        <!-- LIST: renders one block for every img in galleryImages() (track keeps rows stable on updates) -->
                        @for (img of galleryImages(); track img) {
                          <div
                            class="relative group aspect-[4/3] min-w-0 overflow-hidden
                                      rounded-lg border border-slate-200 bg-slate-100
                                      transition-all duration-300 hover:shadow-md"
                          >
                            <img
                              [src]="img"
                              alt="Gallery photo"
                              referrerpolicy="no-referrer"
                              class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                            />

                            <!-- ACTION removeGalleryImage(): Removes one gallery URL from the form. Why: Local change until save. -->
                            <button
                              type="button"
                              (click)="removeGalleryImage(img)"
                              aria-label="Remove gallery image"
                              class="absolute top-1 right-1 w-7 h-7
                                        flex items-center justify-center rounded-lg
                                        bg-slate-900/80 text-white
                                        opacity-100 sm:opacity-0 sm:group-hover:opacity-100
                                        transition-all duration-200 hover:bg-rose-600 active:scale-90"
                            >
                              <mat-icon class="!w-4 !h-4 !text-base">
                                close
                              </mat-icon>
                            </button>
                          </div>
                        }
                      </div>
                    } @else {
                      <div
                        class="border border-dashed border-slate-200
                                  bg-slate-50 rounded-xl p-5
                                  flex flex-col items-center justify-center
                                  text-center"
                      >
                        <mat-icon class="text-slate-400"
                          >photo_library</mat-icon
                        >
                        <p class="text-xs text-slate-500 mt-2">
                          No additional gallery images added.
                        </p>
                      </div>
                    }
                  </div>
                </div>
              </div>
            </section>

            @if (!isEditMode()) {
              <label
                class="flex items-start gap-3 p-3.5 sm:p-4 rounded-xl
                     bg-violet-50 border border-violet-100 text-sm text-slate-700
                     cursor-pointer transition-all duration-200
                     hover:border-violet-300 hover:bg-violet-100/70"
              >
                <input
                  type="checkbox"
                  [checked]="publishNow()"
                  (change)="publishNow.set($any($event.target).checked)"
                  class="mt-0.5 h-4 w-4 accent-violet-600"
                />
                <span class="min-w-0">
                  <span class="font-semibold text-slate-900"
                    >Publish immediately</span
                  >
                  <span class="block text-xs text-slate-500 mt-0.5">
                    Makes the event visible on the public site right away with a
                    General Admission ticket (capacity = maximum capacity). You
                    can change tickets later.
                  </span>
                </span>
              </label>
            }

            <!-- Error Message -->
            @if (errorMessage()) {
              <div
                role="alert"
                class="flex items-start gap-3 p-3.5 sm:p-4 rounded-xl bg-rose-50
                       border border-rose-200 text-sm text-rose-700
                       break-words transition-all duration-200"
              >
                <mat-icon class="shrink-0 !text-xl">error_outline</mat-icon>
                <p class="min-w-0 flex-1">{{ errorMessage() }}</p>
              </div>
            }

            <!-- Success Message -->
            @if (savedMessage()) {
              <div
                role="status"
                class="flex items-start gap-3 p-3.5 sm:p-4 rounded-xl bg-emerald-50
                       border border-emerald-200 text-sm text-emerald-800
                       break-words transition-all duration-200"
              >
                <mat-icon class="shrink-0 !text-xl">check_circle</mat-icon>
                <p class="min-w-0 flex-1">{{ savedMessage() }}</p>
              </div>
            }

            <!-- Form Actions -->
            <div
              class="pt-5 border-t border-slate-100
                     flex flex-col-reverse sm:flex-row
                     sm:items-center sm:justify-between gap-3 sm:gap-4"
            >
              <p class="text-xs text-slate-500">
                <span class="text-rose-500">*</span>
                Required fields must be completed.
              </p>

              <button
                type="submit"
                [disabled]="
                  saving() ||
                  uploadingBanner() ||
                  uploadingLogo() ||
                  uploadingGallery()
                "
                class="w-full sm:w-auto inline-flex items-center
       justify-center gap-2 px-5 sm:px-6 py-3
       text-sm font-semibold text-white
       bg-violet-600 hover:bg-violet-700
       rounded-xl shadow-sm shadow-violet-200
       transition-all duration-200
       hover:shadow-md hover:-translate-y-0.5
       active:translate-y-0
       focus-visible:outline-none focus-visible:ring-4
       focus-visible:ring-violet-500/30
       disabled:opacity-50 disabled:cursor-not-allowed
       disabled:hover:translate-y-0"
              >
                @if (saving()) {
                  <mat-icon class="animate-spin !text-lg">autorenew</mat-icon>
                } @else {
                  <mat-icon class="!text-lg">save</mat-icon>
                }

                <span>
                  {{
                    saving()
                      ? "Saving..."
                      : isEditMode()
                        ? "Save Changes"
                        : "Save & Continue to Page Builder"
                  }}
                </span>
              </button>
            </div>
          </form>
        }
      </div>
    </app-workspace-shell>
  `,
})
export class EventEditor implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);

  readonly eventId = input<string | undefined>(undefined);

  protected readonly categories = [
    "Conference",
    "Workshop",
    "Hackathon",
    "Seminar",
    "Meetup",
    "Cultural",
    "Webinar",
    "Festival",
    "Other",
  ];

  protected readonly presetBanners = PRESET_BANNERS;

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  protected readonly uploadingBanner = signal(false);
  protected readonly uploadingLogo = signal(false);
  protected readonly uploadingGallery = signal(false);
  protected readonly publishNow = signal(true);

  protected readonly errorMessage = signal("");
  protected readonly savedMessage = signal("");

  protected readonly loadedEvent = signal<EventRecord | null>(null);
  protected readonly galleryImages = signal<string[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    name: [
      "",
      [Validators.required, Validators.minLength(3), Validators.maxLength(140)],
    ],

    description: ["", [Validators.required, Validators.minLength(10)]],

    category: ["Conference", [Validators.required]],

    eventDate: ["2027-05-15", [Validators.required]],

    startTime: ["09:00", [Validators.required]],

    endTime: ["17:00", [Validators.required]],

    venueOrLocation: ["", [Validators.required]],

    mode: ["offline" as "online" | "offline", [Validators.required]],

    organizerDetails: ["", [Validators.required]],

    contactInformation: ["", [Validators.required]],

    bannerUrl: [PRESET_BANNERS[0].url],

    eventLogoUrl: [DEFAULT_LOGO],

    promoVideoUrl: [""],

    maxRegistrations: [100, [Validators.required, Validators.min(1)]],
  });

  /**
   * WHAT:  True when an event id is in the URL.
   * WHY:   Same screen for create and edit.
   * WHERE: Template, save().
   */
  protected isEditMode(): boolean {
    return Boolean(this.eventId());
  }

  // Load existing event in edit mode.
  /**
   * WHAT:  In edit mode loads the event and fills the form (date cut to YYYY-MM-DD).
   * WHY:   The date input and API need a plain date.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    const id = this.eventId();

    if (!id) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set("");

    try {
      const res = await this.api.getEvent(id);

      this.loadedEvent.set(res.event);
      this.galleryImages.set(res.event.galleryImages ?? []);

      this.form.patchValue({
        name: res.event.name,
        description: res.event.description,
        category: res.event.category,
        // The API returns an ISO timestamp; <input type="date"> and the API schema both need YYYY-MM-DD.
        eventDate: String(res.event.eventDate).slice(0, 10),
        startTime: res.event.startTime,
        endTime: res.event.endTime,
        venueOrLocation: res.event.venueOrLocation,
        mode: res.event.mode,
        organizerDetails: res.event.organizerDetails,
        contactInformation: res.event.contactInformation,
        bannerUrl: res.event.bannerUrl ?? "",
        eventLogoUrl: res.event.eventLogoUrl ?? "",
        promoVideoUrl: res.event.promoVideoUrl ?? "",
        maxRegistrations: res.event.maxRegistrations,
      });
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  // Rejects wrong types and oversized files before any network call, with a readable message.
  /**
   * WHAT:  Rejects non PNG/JPEG/WebP files and files over 5 MB before uploading.
   * WHY:   Clear message instead of a server error.
   * WHERE: Upload handlers.
   */
  private checkImage(file: File): string | null {
    if (!IMAGE_TYPES.includes(file.type))
      return "Only PNG, JPEG or WebP images can be uploaded.";
    if (file.size > MAX_IMAGE_BYTES)
      return "Image is too large. Maximum size is 5 MB.";
    return null;
  }

  // Upload event banner.
  /**
   * WHAT:  Uploads the banner image and stores the returned URL.
   * WHY:   Banner is required to publish.
   * WHERE: Banner file input.
   */
  protected async onUploadBanner(event: Event): Promise<void> {
    const inputElement = event.target as HTMLInputElement;
    const file = inputElement.files?.[0];

    if (!file) {
      return;
    }

    const problem = this.checkImage(file);
    if (problem) {
      this.errorMessage.set(problem);
      inputElement.value = "";
      return;
    }

    this.uploadingBanner.set(true);
    this.errorMessage.set("");

    try {
      const res = await this.api.uploadImage(file);
      if (!res?.url)
        throw new Error(
          "Image upload succeeded without returning an image URL.",
        );
      this.form.controls.bannerUrl.setValue(res.url);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.uploadingBanner.set(false);
      inputElement.value = "";
    }
  }

  // Upload event logo.
  protected async onUploadLogo(event: Event): Promise<void> {
    const inputElement = event.target as HTMLInputElement;
    const file = inputElement.files?.[0];

    if (!file) return;

    const problem = this.checkImage(file);
    if (problem) {
      this.errorMessage.set(problem);
      inputElement.value = "";
      return;
    }

    this.uploadingLogo.set(true);
    this.errorMessage.set("");

    try {
      const res = await this.api.uploadImage(file);

      if (!res?.url) {
        throw new Error(
          "Image upload succeeded without returning an image URL.",
        );
      }

      this.form.controls.eventLogoUrl.setValue(res.url);
    } catch (err) {
      console.error("Event logo upload failed:", err);
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.uploadingLogo.set(false);
      inputElement.value = "";
    }
  }

  // Upload additional gallery image.
  /**
   * WHAT:  Uploads a gallery image (max 10).
   * WHY:   Shows progress and errors.
   * WHERE: Gallery file input.
   */
  protected async onUploadGalleryImage(event: Event): Promise<void> {
    const inputElement = event.target as HTMLInputElement;
    const file = inputElement.files?.[0];

    if (!file) {
      return;
    }

    this.errorMessage.set("");

    if (this.galleryImages().length >= 10) {
      this.errorMessage.set("You can add up to 10 gallery images.");
      inputElement.value = "";
      return;
    }
    const problem = this.checkImage(file);
    if (problem) {
      this.errorMessage.set(problem);
      inputElement.value = "";
      return;
    }

    this.uploadingGallery.set(true);
    try {
      const res = await this.api.uploadImage(file);
      if (!res?.url)
        throw new Error(
          "Image upload succeeded without returning an image URL.",
        );

      this.galleryImages.update((prev) => [...prev, res.url]);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.uploadingGallery.set(false);
      inputElement.value = "";
    }
  }

  // Remove gallery image.
  /**
   * WHAT:  Removes one gallery URL from the form.
   * WHY:   Local change until save.
   * WHERE: Remove button.
   */
  protected removeGalleryImage(url: string): void {
    this.galleryImages.update((prev) => prev.filter((item) => item !== url));
  }

  // Save event details.
  /**
   * WHAT:  Creates or updates the event. On create sends publish:true when the checkbox is on, then goes to the page builder (or Event Operations if publishing failed).
   * WHY:   Single place that talks to the create/update endpoints.
   * WHERE: Save button.
   */
  protected async save(): Promise<void> {
    if (this.saving()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set("Please complete all required event details.");
      this.savedMessage.set("");
      return;
    }

    const raw = this.form.getRawValue();

    // Validate event timing.
    if (raw.endTime <= raw.startTime) {
      this.errorMessage.set("End time must be after start time.");
      this.savedMessage.set("");
      return;
    }

    this.saving.set(true);
    this.errorMessage.set("");
    this.savedMessage.set("");

    // Backend event schemas persist galleryUrls. galleryImages is only the
    // editor's local view-model name and must never be sent to the strict API.
    const payload: Record<string, unknown> = {
      ...raw,
      galleryUrls: this.galleryImages(),
    };

    try {
      const id = this.eventId();

      if (id) {
        const res = await this.api.updateEvent(id, payload);

        this.loadedEvent.set(res.event);
        this.savedMessage.set("Event details saved successfully.");
      } else {
        const res = await this.api.createEvent({
          ...payload,
          publish: this.publishNow(),
        });

        if (res.publishWarning) {
          // Saved but not live: send the organizer to the screen where publishing issues can be fixed.
          await this.router.navigate(["/events", res.event.id, "manage"]);
          return;
        }

        await this.router.navigate(["/events", res.event.id, "page-builder"]);
      }
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }
}
