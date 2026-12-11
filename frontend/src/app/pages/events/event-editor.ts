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
      <div class="w-full min-w-0 max-w-7xl mx-auto space-y-5 sm:space-y-6 lg:space-y-8">
        <!-- Event Stepper -->
        @if (isEditMode() && loadedEvent()) {
          <app-event-stepper [event]="loadedEvent()!" />
        }

        <!-- Loading State -->
        @if (loading()) {
          <div
            class="w-full min-w-0 bg-white border border-purple-100 rounded-2xl
                   p-4 sm:p-6 lg:p-8 shadow-sm animate-pulse space-y-5"
          >
            <div class="space-y-2">
              <div class="h-6 w-1/2 sm:w-1/3 bg-slate-200 rounded"></div>
              <div class="h-4 w-3/4 bg-slate-100 rounded"></div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="h-12 bg-slate-100 rounded-lg"></div>
              <div class="h-12 bg-slate-100 rounded-lg"></div>
              <div class="h-12 bg-slate-100 rounded-lg"></div>
              <div class="h-12 bg-slate-100 rounded-lg"></div>
            </div>

            <div class="h-36 bg-slate-100 rounded-xl"></div>
          </div>
        } @else {
          <!-- Main Form -->
          <!-- ACTION save(): Creates or updates the event. On create sends publish:true when the checkbox is on, then goes to the page builder (or Event Operations if publishing failed). Why: Single place that talks to the create/update endpoints. -->
          <form
            [formGroup]="form"
            (ngSubmit)="save()"
            class="w-full min-w-0 bg-white border border-purple-100
                   rounded-2xl p-4 sm:p-6 lg:p-8 xl:p-10
                   space-y-7 sm:space-y-9 shadow-sm
                   transition-shadow duration-300 hover:shadow-md"
          >
            <!-- Basic Event Information -->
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
                  <mat-icon>event</mat-icon>
                </div>

                <div class="min-w-0">
                  <h3 class="text-base sm:text-lg font-semibold text-slate-900">
                    Basic Event Information
                  </h3>
                  <p class="text-xs sm:text-sm text-slate-500 mt-1">
                    Add the essential information about your event.
                  </p>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                <!-- Event Name -->
                <div class="sm:col-span-2 min-w-0">
                  <label
                    for="ev-name"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Event Name <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-name"
                    type="text"
                    formControlName="name"
                    maxlength="140"
                    placeholder="e.g. Annual Product & Engineering Symposium 2027"
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           text-slate-900 placeholder:text-slate-400
                           outline-none transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
                  />

                  @if (
                    form.controls.name.touched && form.controls.name.invalid
                  ) {
                    <p class="text-xs text-rose-600 mt-1.5">
                      Event name is required and must contain 3–140 characters.
                    </p>
                  }
                </div>

                <!-- Description -->
                <div class="sm:col-span-2 min-w-0">
                  <label
                    for="ev-desc"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Event Description <span class="text-rose-500">*</span>
                  </label>

                  <textarea
                    id="ev-desc"
                    rows="5"
                    formControlName="description"
                    placeholder="Explain who this event is for and what attendees will experience..."
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           text-slate-900 placeholder:text-slate-400
                           outline-none resize-y transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
                  ></textarea>

                  @if (
                    form.controls.description.touched &&
                    form.controls.description.invalid
                  ) {
                    <p class="text-xs text-rose-600 mt-1.5">
                      Please enter a description of at least 10 characters.
                    </p>
                  }
                </div>

                <!-- Category -->
                <div class="min-w-0">
                  <label
                    for="ev-cat"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Category <span class="text-rose-500">*</span>
                  </label>

                  <select
                    id="ev-cat"
                    formControlName="category"
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           text-slate-900 outline-none transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
                  >
                    <!-- LIST: renders one block for every cat in categories (track keeps rows stable on updates) -->
                    @for (cat of categories; track cat) {
                      <option [value]="cat">{{ cat }}</option>
                    }
                  </select>
                </div>

                <!-- Maximum Capacity -->
                <div class="min-w-0">
                  <label
                    for="ev-max"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Maximum Capacity <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-max"
                    type="number"
                    formControlName="maxRegistrations"
                    min="1"
                    placeholder="100"
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           text-slate-900 outline-none transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
                  />

                  @if (
                    form.controls.maxRegistrations.touched &&
                    form.controls.maxRegistrations.invalid
                  ) {
                    <p class="text-xs text-rose-600 mt-1.5">
                      Capacity must be at least 1.
                    </p>
                  }
                </div>
              </div>
            </section>

            <!-- Schedule & Venue -->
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
                  <mat-icon>calendar_month</mat-icon>
                </div>

                <div class="min-w-0">
                  <h3 class="text-base sm:text-lg font-semibold text-slate-900">
                    Schedule & Venue
                  </h3>
                  <p class="text-xs sm:text-sm text-slate-500 mt-1">
                    Set the event date, timing, mode, and location.
                  </p>
                </div>
              </div>

              <!-- Date and Time -->
              <div
                class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6"
              >
                <div class="min-w-0">
                  <label
                    for="ev-date"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Event Date <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-date"
                    type="date"
                    formControlName="eventDate"
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           outline-none transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
                  />
                </div>

                <div class="min-w-0">
                  <label
                    for="ev-start"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Start Time <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-start"
                    type="time"
                    formControlName="startTime"
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           outline-none transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
                  />
                </div>

                <div class="min-w-0 sm:col-span-2 xl:col-span-1">
                  <label
                    for="ev-end"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    End Time <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-end"
                    type="time"
                    formControlName="endTime"
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           outline-none transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
                  />
                </div>
              </div>

              <!-- Event Mode -->
              <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
                <div class="min-w-0">
                  <label
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Event Mode <span class="text-rose-500">*</span>
                  </label>

                  <div
                    class="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-xl"
                  >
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
                      [class.text-slate-600]="
                        form.controls.mode.value !== 'offline'
                      "
                      class="min-w-0 w-full px-2 py-3 text-xs sm:text-sm
                             font-semibold rounded-lg transition-all duration-200
                             hover:scale-[1.02] active:scale-[0.98]
                             focus-visible:outline-none focus-visible:ring-2
                             focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                    >
                      <span class="flex items-center justify-center gap-1.5">
                        <mat-icon class="!w-4 !h-4 !text-base"
                          >location_on</mat-icon
                        >
                        Offline
                      </span>
                    </button>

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
                      [class.text-slate-600]="
                        form.controls.mode.value !== 'online'
                      "
                      class="min-w-0 w-full px-2 py-3 text-xs sm:text-sm
                             font-semibold rounded-lg transition-all duration-200
                             hover:scale-[1.02] active:scale-[0.98]
                             focus-visible:outline-none focus-visible:ring-2
                             focus-visible:ring-violet-500 focus-visible:ring-offset-2"
                    >
                      <span class="flex items-center justify-center gap-1.5">
                        <mat-icon class="!w-4 !h-4 !text-base"
                          >videocam</mat-icon
                        >
                        Online
                      </span>
                    </button>
                  </div>
                </div>

                <!-- Venue -->
                <div class="min-w-0 lg:col-span-2">
                  <label
                    for="ev-venue"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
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
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           outline-none transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
                  />
                </div>
              </div>
            </section>

            <!-- Organizer Information -->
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
                  <mat-icon>groups</mat-icon>
                </div>

                <div class="min-w-0">
                  <h3 class="text-base sm:text-lg font-semibold text-slate-900">
                    Organizer & Contact Information
                  </h3>
                  <p class="text-xs sm:text-sm text-slate-500 mt-1">
                    Provide organizer and attendee contact details.
                  </p>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                <div class="min-w-0">
                  <label
                    for="ev-org-det"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Organizer Details <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-org-det"
                    type="text"
                    formControlName="organizerDetails"
                    placeholder="Host department, committee, or organizer name"
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           outline-none transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
                  />
                </div>

                <div class="min-w-0">
                  <label
                    for="ev-contact"
                    class="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Contact Information <span class="text-rose-500">*</span>
                  </label>

                  <input
                    id="ev-contact"
                    type="text"
                    formControlName="contactInformation"
                    placeholder="events@organization.org or phone number"
                    class="w-full min-w-0 max-w-full px-3.5 py-3 text-sm
                           border border-slate-200 rounded-xl bg-white
                           outline-none transition-all duration-200
                           focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
                           hover:border-slate-300"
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
