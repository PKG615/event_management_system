/**
 * FILE: Organization profile page: edit name, phone, description and logo.
 */
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import { ApiClient, extractApiErrorMessage } from "../../core/api.client";
import { AuthStore } from "../../core/auth.store";
import { WorkspaceShell } from "../../shared/workspace-shell";

/**
 * WHAT:  Profile component.
 * WHY:   Uploads the logo (POST /uploads) then PATCH /organizations/me.
 * WHERE: Route "/organization" (guarded).
 */
@Component({
  selector: "app-organization-profile",
  imports: [ReactiveFormsModule, MatIconModule, WorkspaceShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Profile component. Why: Uploads the logo (POST /uploads) then PATCH /organizations/me. Used at: Route "/organization" (guarded). -->

    <app-workspace-shell
      breadcrumb="Organization Settings"
      pageTitle="Organization Profile"
    >
      <div class="organization-profile-page mx-auto w-full max-w-[1600px] min-w-0 space-y-5 px-3 pb-6 sm:space-y-6 sm:px-5 sm:pb-8 lg:px-6 xl:px-8"
>
        <!-- Page Introduction -->

        <!-- ORGANIZATION PROFILE INTRODUCTION -->
       <section
  class="relative w-full min-w-0 overflow-hidden
         rounded-2xl border border-slate-200
         bg-gradient-to-br from-white via-white to-violet-50/60
         p-4 shadow-sm transition-shadow duration-300
         hover:shadow-md sm:p-6 lg:p-7"
>
          <!-- Decorative Background -->
          <div
            class="pointer-events-none absolute -right-16 -top-16
           h-48 w-48 rounded-full bg-violet-100/50 blur-3xl
           transition-transform duration-700
           motion-safe:hover:scale-125"
          ></div>

          <div
            class="pointer-events-none absolute -bottom-20 left-1/3
           h-40 w-40 rounded-full bg-indigo-100/40 blur-3xl"
          ></div>

          <div class="relative z-10 space-y-5 sm:space-y-6">
            <!-- HEADER -->
            <div
              class="flex min-w-0 flex-col gap-4
             sm:flex-row sm:items-start sm:justify-between"
            >
              <!-- TITLE AND DESCRIPTION -->
              <div class="min-w-0 flex-1">
                <!-- BREADCRUMB / LABEL -->
                <div class="mb-3 flex flex-wrap items-center gap-2">
                  <span
                    class="flex h-10 w-10 shrink-0 items-center justify-center
                   rounded-xl bg-violet-100 text-violet-700
                   ring-1 ring-violet-200/70
                   transition-all duration-300
                   hover:scale-110 hover:rotate-3 hover:shadow-md"
                  >
                    <mat-icon class="!text-xl">business</mat-icon>
                  </span>

                  <div class="flex min-w-0 flex-col gap-0.5">
                    <span
                      class="text-[10px] font-bold uppercase tracking-[0.16em]
                     text-violet-700 sm:text-xs"
                    >
                      Organization Settings
                    </span>

                    <span class="text-[10px] text-slate-400 sm:text-xs">
                      Workspace / Profile Management
                    </span>
                  </div>
                </div>

                <!-- PAGE TITLE -->
                <h2
                  class="text-xl font-extrabold tracking-tight text-slate-900
                 sm:text-2xl lg:text-3xl"
                >
                  Organization Profile
                </h2>

                <p
                  class="mt-2 max-w-2xl text-xs leading-relaxed text-slate-500
                 sm:text-sm md:text-[15px]"
                >
                  Manage your organization's identity, branding, contact
                  information, and public profile. Keep your organization
                  details accurate and professional across published event pages
                  and participant confirmation emails.
                </p>

                <!-- FEATURE HIGHLIGHTS -->
                <div class="mt-4 flex flex-wrap gap-2">
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full
                   border border-violet-100 bg-violet-50
                   px-2.5 py-1.5 text-[10px] font-semibold
                   text-violet-700 transition-all duration-200
                   hover:border-violet-200 hover:bg-violet-100
                   sm:text-xs"
                  >
                    <mat-icon class="!text-sm">badge</mat-icon>
                    Organization Identity
                  </span>

                  <span
                    class="inline-flex items-center gap-1.5 rounded-full
                   border border-indigo-100 bg-indigo-50
                   px-2.5 py-1.5 text-[10px] font-semibold
                   text-indigo-700 transition-all duration-200
                   hover:border-indigo-200 hover:bg-indigo-100
                   sm:text-xs"
                  >
                    <mat-icon class="!text-sm">image</mat-icon>
                    Brand Management
                  </span>

                  <span
                    class="inline-flex items-center gap-1.5 rounded-full
                   border border-emerald-100 bg-emerald-50
                   px-2.5 py-1.5 text-[10px] font-semibold
                   text-emerald-700 transition-all duration-200
                   hover:border-emerald-200 hover:bg-emerald-100
                   sm:text-xs"
                  >
                    <mat-icon class="!text-sm">contact_phone</mat-icon>
                    Contact Details
                  </span>
                </div>
              </div>

              <!-- PROFILE STATUS -->
              <div
                class="flex shrink-0 items-center justify-between gap-3
               rounded-xl border border-emerald-100
               bg-white/90 px-3.5 py-3 shadow-sm
               transition-all duration-300 hover:border-emerald-200
               hover:shadow-md sm:min-w-44 sm:justify-center"
              >
                <div class="flex min-w-0 items-center gap-2.5">
                  <span
                    class="flex h-9 w-9 shrink-0 items-center justify-center
                   rounded-lg bg-emerald-50 text-emerald-600
                   transition-transform duration-300
                   hover:scale-110"
                  >
                    <mat-icon class="!text-xl">verified_user</mat-icon>
                  </span>

                  <div class="min-w-0">
                    <p class="text-xs font-bold text-slate-800">
                      Profile Settings
                    </p>
                    <p class="mt-0.5 text-[10px] text-slate-500">
                      Manage your details
                    </p>
                  </div>
                </div>

                <mat-icon class="!text-lg text-emerald-500">
                  chevron_right
                </mat-icon>
              </div>
            </div>

            <!-- INFORMATION CARDS -->
            <div
  class="grid min-w-0 grid-cols-1 gap-3
         sm:grid-cols-2 sm:gap-4
         2xl:grid-cols-3"
>
              <!-- ORGANIZATION IDENTITY -->
              <div class="group flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white/80 p-3.5
               transition-all duration-300   hover:-translate-y-1 hover:border-violet-200
               hover:shadow-md sm:p-4"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
                 rounded-xl bg-violet-50 text-violet-600
                 transition-all duration-300
                 group-hover:scale-110 group-hover:bg-violet-100"
                >
                  <mat-icon>corporate_fare</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <h3 class="text-xs font-bold text-slate-800 sm:text-sm">
                    Organization Identity
                  </h3>

                  <p
                    class="mt-1 text-[11px] leading-relaxed text-slate-500 sm:text-xs"
                  >
                    Maintain your official organization name and profile
                    description.
                  </p>
                </div>
              </div>

              <!-- BRANDING -->
              <div
                class="group flex min-w-0 items-start gap-3 rounded-xl
               border border-slate-200 bg-white/80 p-3.5
               transition-all duration-300
               hover:-translate-y-1 hover:border-indigo-200
               hover:shadow-md sm:p-4"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
                 rounded-xl bg-indigo-50 text-indigo-600
                 transition-all duration-300
                 group-hover:scale-110 group-hover:bg-indigo-100"
                >
                  <mat-icon>palette</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <h3 class="text-xs font-bold text-slate-800 sm:text-sm">
                    Brand & Logo
                  </h3>

                  <p
                    class="mt-1 text-[11px] leading-relaxed text-slate-500 sm:text-xs"
                  >
                    Upload and maintain your organization's visual identity.
                  </p>
                </div>
              </div>

              <!-- CONTACT INFORMATION -->
              <div
                class="group flex min-w-0 items-start gap-3 rounded-xl
               border border-slate-200 bg-white/80 p-3.5
               transition-all duration-300
               hover:-translate-y-1 hover:border-emerald-200
               hover:shadow-md sm:col-span-2 xl:col-span-1 sm:p-4"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
                 rounded-xl bg-emerald-50 text-emerald-600
                 transition-all duration-300
                 group-hover:scale-110 group-hover:bg-emerald-100"
                >
                  <mat-icon>support_agent</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <h3 class="text-xs font-bold text-slate-800 sm:text-sm">
                    Contact Information
                  </h3>

                  <p
                    class="mt-1 text-[11px] leading-relaxed text-slate-500 sm:text-xs"
                  >
                    Keep your contact details accurate for event-related
                    communication.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        @if (loadingProfile()) {
          <!-- Loading State -->

          <section
  class="relative w-full min-w-0 overflow-hidden
         rounded-2xl border border-slate-200
         bg-white shadow-sm transition-shadow duration-300
         hover:shadow-md"
>
            <!-- Decorative Background -->
            <div
              class="pointer-events-none absolute -right-16 -top-16
           h-40 w-40 rounded-full bg-violet-50/70 blur-3xl"
            ></div>

            <div class="relative space-y-5 sm:space-y-6">
              <!-- HEADER SKELETON -->
              <div
                class="flex min-w-0 items-center gap-3 border-b
             border-slate-100 pb-4 sm:pb-5"
              >
                <div
                  class="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-violet-100"
                ></div>

                <div class="min-w-0 flex-1 space-y-2">
                  <div
                    class="h-4 w-40 max-w-full animate-pulse rounded-md bg-slate-200"
                  ></div>
                  <div
                    class="h-3 w-56 max-w-full animate-pulse rounded-md bg-slate-100"
                  ></div>
                </div>

                <div
                  class="hidden h-8 w-28 shrink-0 animate-pulse rounded-full
               bg-emerald-50 sm:block"
                ></div>
              </div>

              <!-- PROFILE TITLE -->
              <div class="space-y-2">
                <div
                  class="h-6 w-48 max-w-full animate-pulse rounded-lg bg-violet-100
               sm:h-7 sm:w-56"
                ></div>

                <div
                  class="h-3 w-full max-w-xl animate-pulse rounded-md bg-slate-100"
                ></div>

                <div
                  class="h-3 w-4/5 max-w-md animate-pulse rounded-md bg-slate-100"
                ></div>
              </div>

              <!-- FORM FIELD SKELETONS -->
              <div
                class="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6"
              >
                <!-- ORGANIZATION NAME -->
                <div class="min-w-0 space-y-2 sm:col-span-2">
                  <div
                    class="h-4 w-36 max-w-full animate-pulse rounded-md bg-slate-200"
                  ></div>

                  <div
                    class="h-12 w-full animate-pulse rounded-xl
                 border border-slate-100 bg-slate-50"
                  ></div>

                  <div
                    class="h-3 w-52 max-w-full animate-pulse rounded-md bg-slate-100"
                  ></div>
                </div>

                <!-- CONTACT PHONE --> 
                <div class="min-w-0 space-y-2 sm:col-span-2"> 
                  <div
                    class="h-4 w-32 max-w-full animate-pulse rounded-md bg-slate-200"
                  ></div>

                  <div
                    class="h-12 w-full animate-pulse rounded-xl
                 border border-slate-100 bg-slate-50"
                  ></div>

                  <div
                    class="h-3 w-64 max-w-full animate-pulse rounded-md bg-slate-100"
                  ></div>
                </div>
              </div>

              <!-- LOGO UPLOAD SKELETON -->
              <div class="min-w-0 space-y-3">
                <div
                  class="h-4 w-32 max-w-full animate-pulse rounded-md bg-slate-200"
                ></div>

                <div
                  class="flex min-w-0 flex-col gap-4 rounded-xl border
               border-slate-200 bg-slate-50/70 p-3.5
               sm:flex-row sm:items-center sm:gap-5 sm:p-5"
                >
                  <!-- LOGO PREVIEW -->
                  <div
                    class="h-24 w-24 shrink-0 animate-pulse rounded-2xl
                 border border-slate-100 bg-slate-200 sm:h-28 sm:w-28"
                  ></div>

                  <!-- UPLOAD DETAILS -->
                  <div class="min-w-0 flex-1 space-y-3">
                    <div
                      class="h-4 w-36 max-w-full animate-pulse rounded-md bg-slate-200"
                    ></div>

                    <div
                      class="h-3 w-full max-w-sm animate-pulse rounded-md bg-slate-100"
                    ></div>

                    <div
                      class="h-3 w-4/5 max-w-xs animate-pulse rounded-md bg-slate-100"
                    ></div>

                    <div
                      class="h-10 w-40 max-w-full animate-pulse rounded-lg bg-violet-100"
                    ></div>
                  </div>
                </div>
              </div>

              <!-- DESCRIPTION SKELETON -->
              <div class="min-w-0 space-y-2">
                <div
                  class="h-4 w-44 max-w-full animate-pulse rounded-md bg-slate-200"
                ></div>

                <div
                  class="h-28 w-full animate-pulse rounded-xl
               border border-slate-100 bg-slate-50 sm:h-32"
                ></div>

                <div
                  class="h-3 w-56 max-w-full animate-pulse rounded-md bg-slate-100"
                ></div>
              </div>

              <!-- FORM FOOTER -->
              <div
                class="flex min-w-0 flex-col-reverse gap-4 border-t
             border-slate-100 pt-5
             sm:flex-row sm:items-center sm:justify-between"
              >
                <div class="space-y-2">
                  <div
                    class="h-3 w-56 max-w-full animate-pulse rounded-md bg-slate-100"
                  ></div>

                  <div
                    class="h-3 w-40 max-w-full animate-pulse rounded-md bg-slate-100"
                  ></div>
                </div>

                <div
                  class="h-11 w-full animate-pulse rounded-xl
               bg-violet-100 sm:w-36"
                ></div>
              </div>
            </div>
          </section>
        } @else {
          <!-- Main Profile Card -->

          <section
            class="relative w-full min-w-0 overflow-hidden rounded-2xl
         border border-slate-200 bg-white shadow-sm
         transition-shadow duration-300 motion-safe:hover:shadow-md"
          >
            <!-- CARD HEADER -->
            <div
              class="relative overflow-hidden border-b border-violet-100
           bg-gradient-to-br from-violet-50 via-white to-indigo-50/50
           px-4 py-5 sm:px-6 sm:py-6 md:px-7"
            >
              <div
                class="pointer-events-none absolute -right-12 -top-12
                h-36 w-36 rounded-full bg-violet-100/60 blur-3xl"
              ></div>

              <div class="relative flex min-w-0 items-center gap-3 sm:gap-4">
                <div
                  class="flex h-11 w-11 shrink-0 items-center justify-center
               rounded-xl bg-violet-100 text-violet-700
               ring-1 ring-violet-200/70 sm:h-12 sm:w-12"
                >
                  <mat-icon>corporate_fare</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <h3
                    class="text-base font-bold tracking-tight text-slate-900 sm:text-lg"
                  >
                    Organization Identity 
                  </h3>

                  <p
                    class="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm"
                  >
                    Manage your organization's official details, branding and
                    public identity.
                  </p>
                </div>

                <div
                  class="hidden shrink-0 items-center gap-1.5 rounded-full
               border border-violet-100 bg-white/80 px-3 py-1.5
               text-xs font-semibold text-violet-700 sm:inline-flex"
                >
                  <mat-icon class="text-base">verified_user</mat-icon>
                  Profile Settings
                </div>
              </div>

              <!-- FEATURE TAGS -->
              <div class="relative mt-4 flex flex-wrap gap-2 sm:mt-5">
                <span
                  class="inline-flex items-center gap-1.5 rounded-full
               border border-violet-100 bg-white/80 px-3 py-1.5
               text-[10px] font-semibold text-violet-700 sm:text-xs"
                >
                  <mat-icon class="text-sm">business</mat-icon>
                  Organization Details
                </span>

                <span
                  class="inline-flex items-center gap-1.5 rounded-full
               border border-slate-200 bg-white/80 px-3 py-1.5
               text-[10px] font-semibold text-slate-600 sm:text-xs"
                >
                  <mat-icon class="text-sm">image</mat-icon>
                  Brand Identity
                </span>

                <span
                  class="inline-flex items-center gap-1.5 rounded-full
               border border-slate-200 bg-white/80 px-3 py-1.5
               text-[10px] font-semibold text-slate-600 sm:text-xs"
                >
                  <mat-icon class="text-sm">contact_phone</mat-icon>
                  Contact Information
                </span>
              </div>
            </div>

            <!-- FORM -->
            <!-- ACTION save(): Saves the profile. Why: Updates AuthStore so headers show the new name/logo. -->
            <form
  [formGroup]="form"
  (ngSubmit)="save()"
  class="min-w-0 space-y-6
         p-4 sm:space-y-7 sm:p-6
         lg:p-8 xl:p-9"
>
              <!-- ORGANIZATION DETAILS -->
              <div class="space-y-5">
                <div
                  class="flex items-center gap-2 border-b border-slate-100 pb-3"
                >
                  <div
                    class="flex h-8 w-8 shrink-0 items-center justify-center
                    rounded-lg bg-violet-50 text-violet-700"
                  >
                    <mat-icon class="text-lg">domain</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h4 class="text-sm font-bold text-slate-800 sm:text-base">
                      Basic Information
                    </h4>
                    <p class="text-xs text-slate-500">
                      Your organization's primary information.
                    </p>
                  </div>
                </div>

                <div
                  class="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6"
                >
                  <!-- ORGANIZATION NAME -->
                  <div class="min-w-0 space-y-2 sm:col-span-2">
                    <label
                      for="prof-name"
                      class="block text-sm font-semibold text-slate-700"
                    >
                      Organization Name <span class="text-rose-500">*</span>
                    </label>

                    <div
                      class="flex min-h-12 w-full min-w-0 items-center gap-3
                   rounded-xl border border-slate-200 bg-slate-50/70
                   px-3.5 transition-all duration-200
                   focus-within:border-violet-400
                   focus-within:bg-white focus-within:ring-4
                   focus-within:ring-violet-100"
                    >
                      <mat-icon class="shrink-0 text-xl text-slate-400">
                        business
                      </mat-icon>

                      <input
                        id="prof-name"
                        type="text"
                        formControlName="name"
                        placeholder="Enter organization name"
                        class="min-w-0 flex-1 border-0 bg-transparent py-3
                     text-sm text-slate-800 outline-none
                     placeholder:text-slate-400 focus:ring-0"
                      />
                    </div>

                    <p class="text-xs leading-relaxed text-slate-500">
                      Use your official organization or company name.
                    </p>
                  </div>

                  <!-- CONTACT PHONE -->
                  <div class="min-w-0 space-y-2 sm:col-span-2">
                    <label
                      for="prof-phone"
                      class="block text-sm font-semibold text-slate-700"
                    >
                      Contact Phone <span class="text-rose-500">*</span>
                    </label>

                    <div
                      class="flex min-h-12 w-full min-w-0 items-center gap-3
                   rounded-xl border border-slate-200 bg-slate-50/70
                   px-3.5 transition-all duration-200
                   focus-within:border-violet-400
                   focus-within:bg-white focus-within:ring-4
                   focus-within:ring-violet-100"
                    >
                      <mat-icon class="shrink-0 text-xl text-slate-400">
                        call
                      </mat-icon>

                      <input
                        id="prof-phone"
                        type="tel"
                        formControlName="phone"
                        placeholder="Enter contact phone number"
                        class="min-w-0 flex-1 border-0 bg-transparent py-3
                     text-sm text-slate-800 outline-none
                     placeholder:text-slate-400 focus:ring-0"
                      />
                    </div>

                    <p class="text-xs leading-relaxed text-slate-500">
                      Your primary contact number for event-related
                      communication.
                    </p>
                  </div>
                </div>
              </div>

              <!-- ORGANIZATION LOGO -->
              <div class="min-w-0 space-y-3">
                <div
                  class="flex items-center gap-2 border-b border-slate-100 pb-3"
                >
                  <div
                    class="flex h-8 w-8 shrink-0 items-center justify-center
                    rounded-lg bg-indigo-50 text-indigo-700"
                  >
                    <mat-icon class="text-lg">palette</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h4 class="text-sm font-bold text-slate-800 sm:text-base">
                      Brand Identity
                    </h4>
                    <p class="text-xs text-slate-500">
                      Customize your organization's visual identity.
                    </p>
                  </div>
                </div>

                <div
                  class="flex min-w-0 flex-col gap-4 rounded-2xl
               border border-dashed border-slate-300
               bg-gradient-to-br from-slate-50 to-violet-50/30
               p-4 transition-colors duration-200
               hover:border-violet-300 sm:flex-row
               sm:items-center sm:gap-6 sm:p-5"
                >
                  <!-- LOGO PREVIEW -->
                  <div
                    class="flex h-28 w-28 shrink-0 items-center justify-center
                 overflow-hidden rounded-2xl border border-slate-200
                 bg-white shadow-sm ring-4 ring-white sm:h-32 sm:w-32"
                  >
                    @if (form.controls.logoUrl.value) {
                      <img
                        [src]="form.controls.logoUrl.value"
                        alt="Organization logo"
                        referrerpolicy="no-referrer"
                        class="h-full w-full rounded-xl object-cover"
                      />
                    } @else {
                      <div
                        class="flex flex-col items-center justify-center text-slate-400"
                      >
                        <mat-icon class="text-4xl">image</mat-icon>
                        <span class="mt-1 text-[10px] font-bold tracking-wider">
                          NO LOGO
                        </span>
                      </div>
                    }
                  </div>

                  <!-- UPLOAD DETAILS -->
                  <div class="min-w-0 w-full flex-1 space-y-2">
                    <h5 class="text-sm font-bold text-slate-800 sm:text-base">
                      Organization Logo
                    </h5>

                    <p
                      class="max-w-lg text-xs leading-relaxed text-slate-500 sm:text-sm"
                    >
                      Upload your organization's logo to display on published
                      event pages and strengthen your brand identity.
                    </p>

                    <label
                      class="mt-2 inline-flex min-h-11 max-w-full cursor-pointer
                   items-center justify-center gap-2 rounded-xl
                   border border-violet-200 bg-violet-50 px-4 py-2.5
                   text-xs font-semibold text-violet-700
                   transition-all duration-200 hover:border-violet-300
                   hover:bg-violet-100 hover:shadow-sm
                   active:scale-[0.98] sm:text-sm"
                    >
                      <mat-icon class="shrink-0 text-lg">cloud_upload</mat-icon>

                      <span class="truncate">
                        {{ uploading() ? "Uploading..." : "Upload New Logo" }}
                      </span>

                      <!-- ACTION onFileSelected(): Uploads the chosen logo and stores its URL in the form. Why: Logo URL must come from our upload endpoint. -->
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        (change)="onFileSelected($event)"
                        class="hidden"
                      />
                    </label>

                    <p
                      class="text-[11px] leading-relaxed text-slate-400 sm:text-xs"
                    >
                      Supported formats: PNG, JPG and WebP.
                    </p>
                  </div>
                </div>
              </div>

              <!-- ORGANIZATION DESCRIPTION -->
              <div class="min-w-0 space-y-3">
                <div
                  class="flex items-center gap-2 border-b border-slate-100 pb-3"
                >
                  <div
                    class="flex h-8 w-8 shrink-0 items-center justify-center
                    rounded-lg bg-blue-50 text-blue-700"
                  >
                    <mat-icon class="text-lg">description</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <h4 class="text-sm font-bold text-slate-800 sm:text-base">
                      Organization Description
                    </h4>
                    <p class="text-xs text-slate-500">
                      Introduce your organization to event participants.
                    </p>
                  </div>
                </div>

                <label
                  for="prof-desc"
                  class="block text-sm font-semibold text-slate-700"
                >
                  About Your Organization <span class="text-rose-500">*</span>
                </label>

                <textarea
                  id="prof-desc"
                  rows="5"
                  formControlName="description"
                  placeholder="Tell participants about your organization..."
                  class="min-h-32 w-full min-w-0 resize-y rounded-xl
               border border-slate-200 bg-slate-50/70 p-3.5
               text-sm leading-relaxed text-slate-800 outline-none
               transition-all duration-200
               placeholder:text-slate-400
               focus:border-violet-400 focus:bg-white
               focus:ring-4 focus:ring-violet-100 sm:p-4"
                ></textarea>

                <p class="text-xs leading-relaxed text-slate-500">
                  Provide a short introduction about your organization.
                </p>
              </div>

              <!-- ERROR MESSAGE -->
              @if (errorMessage()) {
                <div
                  class="flex min-w-0 items-start gap-2.5 rounded-xl
               border border-rose-200 bg-rose-50 p-3.5
               text-sm text-rose-700 sm:p-4"
                  role="alert"
                >
                  <mat-icon class="mt-0.5 shrink-0 text-lg">
                    error_outline
                  </mat-icon>

                  <span class="min-w-0 break-words leading-relaxed">
                    {{ errorMessage() }}
                  </span>
                </div>
              }

              <!-- SUCCESS MESSAGE -->
              @if (savedMessage()) {
                <div
                  class="flex min-w-0 items-start gap-2.5 rounded-xl
               border border-emerald-200 bg-emerald-50 p-3.5
               text-sm text-emerald-700 sm:p-4"
                  role="status"
                >
                  <mat-icon class="mt-0.5 shrink-0 text-lg">
                    check_circle
                  </mat-icon>

                  <span class="min-w-0 break-words leading-relaxed">
                    {{ savedMessage() }}
                  </span>
                </div>
              }

              <!-- FORM FOOTER -->
              <div
                class="flex min-w-0 flex-col-reverse gap-4
             border-t border-slate-100 pt-5
             sm:flex-row sm:items-center sm:justify-between sm:gap-6"
              >
                <div class="flex min-w-0 items-start gap-2 text-slate-400">
                  <mat-icon class="mt-0.5 shrink-0 text-base"> info </mat-icon>

                  <p
                    class="min-w-0 text-[11px] leading-relaxed sm:max-w-sm sm:text-xs"
                  >
                    Your changes will be reflected in your organization profile.
                  </p>
                </div>

                <button
                  type="submit"
                  [disabled]="saving()"
                  class="inline-flex min-h-12 w-full shrink-0 items-center
               justify-center gap-2 rounded-xl bg-violet-700
               px-6 py-3 text-sm font-semibold text-white
               shadow-sm transition-all duration-200
               hover:bg-violet-800 hover:shadow-md
               active:scale-[0.98]
               focus-visible:outline-none focus-visible:ring-4
               focus-visible:ring-violet-200
               disabled:cursor-not-allowed disabled:opacity-50
               sm:w-auto sm:min-w-40"
                >
                  <mat-icon class="text-lg">
                    {{ saving() ? "hourglass_top" : "save" }}
                  </mat-icon>

                  <span>
                    {{ saving() ? "Saving..." : "Save Profile" }}
                  </span>
                </button>
              </div>
            </form>
          </section>
        }

        <!-- Information Footer -->

        <div
          class="group relative flex min-w-0 items-start gap-3 overflow-hidden
         rounded-xl border border-violet-100
         bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/50
         p-3.5 shadow-sm transition-all duration-300
         hover:border-violet-200 hover:shadow-md
         sm:gap-4 sm:p-4 md:p-5"
        >
          <!-- Decorative Accent -->
          <div
            class="absolute -right-8 -top-8 h-24 w-24 rounded-full
           bg-violet-100/50 blur-2xl transition-transform
           duration-500 group-hover:scale-125"
          ></div>

          <!-- ICON -->
          <div
            class="relative flex h-10 w-10 shrink-0 items-center
           justify-center rounded-xl bg-violet-100
           text-violet-700 ring-1 ring-violet-200/70
           transition-transform duration-300
           group-hover:scale-105 sm:h-11 sm:w-11"
          >
            <mat-icon class="text-xl">lightbulb</mat-icon>
          </div>

          <!-- CONTENT -->
          <div class="relative min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h4
                class="text-sm font-bold tracking-tight text-slate-900 sm:text-base"
              >
                Keep Your Profile Updated
              </h4>

              <span
                class="rounded-full border border-violet-100 bg-white/80
               px-2 py-0.5 text-[9px] font-bold uppercase
               tracking-wider text-violet-700 sm:text-[10px]"
              >
                Pro Tip
              </span>
            </div>

            <p
              class="mt-1.5 max-w-3xl text-xs leading-relaxed
              text-slate-600 sm:text-sm"
            >
              Make sure your organization name, contact number, logo and
              description are accurate so participants can easily recognize your
              organization and trust your event information.
            </p>

            <!-- SUPPORTING POINTS -->
            <div class="mt-3 flex flex-wrap gap-2">
              <span
                class="inline-flex items-center gap-1 rounded-lg
               bg-white/80 px-2 py-1 text-[10px]
               font-medium text-slate-600 sm:text-xs"
              >
                <mat-icon class="text-sm text-emerald-600"
                  >check_circle</mat-icon
                >
                Accurate Details
              </span>

              <span
                class="inline-flex items-center gap-1 rounded-lg
               bg-white/80 px-2 py-1 text-[10px]
               font-medium text-slate-600 sm:text-xs"
              >
                <mat-icon class="text-sm text-emerald-600"
                  >check_circle</mat-icon
                >
                Updated Branding
              </span>

              <span
                class="inline-flex items-center gap-1 rounded-lg
               bg-white/80 px-2 py-1 text-[10px]
               font-medium text-slate-600 sm:text-xs"
              >
                <mat-icon class="text-sm text-emerald-600"
                  >check_circle</mat-icon
                >
                Clear Communication
              </span>
            </div>
          </div>
        </div>
      </div>
    </app-workspace-shell>
  `,
})
export class OrganizationProfile implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthStore);
  private readonly api = inject(ApiClient);

  protected readonly loadingProfile = signal(true);
  protected readonly saving = signal(false);
  protected readonly uploading = signal(false);
  protected readonly errorMessage = signal("");
  protected readonly savedMessage = signal("");

  protected readonly form = this.fb.nonNullable.group({
    name: ["", [Validators.required, Validators.minLength(2)]],
    phone: ["", [Validators.required]],
    logoUrl: [""],
    description: ["", [Validators.required, Validators.minLength(10)]],
  });

  /**
   * WHAT:  Fills the form from the stored organization.
   * WHY:   Edit form starts with current values.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    try {
      const org =
        this.auth.organization() ?? (await this.auth.ensureOrgSessionChecked());
      if (org) {
        this.form.patchValue({
          name: org.name,
          phone: org.phone,
          logoUrl: org.logoUrl,
          description: org.description,
        });
      } else {
        this.errorMessage.set(
          "Organization profile could not be loaded. Please sign in again.",
        );
      }
    } finally {
      this.loadingProfile.set(false);
    }
  }

  /**
   * WHAT:  Uploads the chosen logo and stores its URL in the form.
   * WHY:   Logo URL must come from our upload endpoint.
   * WHERE: Logo input.
   */
  protected async onFileSelected(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.uploading.set(true);
    try {
      const res = await this.api.uploadImage(file);
      this.form.controls.logoUrl.setValue(res.url);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.uploading.set(false);
    }
  }

  /**
   * WHAT:  Saves the profile.
   * WHY:   Updates AuthStore so headers show the new name/logo.
   * WHERE: Save button.
   */
  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.errorMessage.set("");
    this.savedMessage.set("");
    try {
      await this.auth.updateProfile(this.form.getRawValue());
      this.savedMessage.set("Organization profile updated.");
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }
}
