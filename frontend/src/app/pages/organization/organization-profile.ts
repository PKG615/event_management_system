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
      <div
        class="organization-profile-page mx-auto w-full min-w-0 max-w-4xl space-y-5 sm:space-y-6"
      >
        <!-- Page Introduction -->
        <div
          class="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="min-w-0">
            <div class="mb-2 flex items-center gap-2">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 transition-transform duration-200 motion-safe:hover:scale-105"
              >
                <mat-icon class="text-xl">business</mat-icon>
              </span>

              <span
                class="text-[11px] font-bold uppercase tracking-widest text-violet-700 sm:text-xs"
              >
                Organization Settings
              </span>
            </div>

            <h2
              class="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl lg:text-3xl"
            >
              Organization Profile
            </h2>

            <p
              class="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-[15px]"
            >
              Manage your organization's identity and public information. These
              details appear on published event pages and confirmation emails.
            </p>
          </div>

          <div
            class="hidden shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-500 shadow-sm sm:inline-flex"
          >
            <mat-icon class="text-base text-emerald-600"
              >verified_user</mat-icon
            >
            Profile Settings
          </div>
        </div>

        @if (loadingProfile()) {
          <!-- Loading State -->
          <section
            class="animate-profile-in space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:space-y-6 sm:p-6 md:p-7"
            aria-label="Loading organization profile"
          >
            <div
              class="h-6 w-40 max-w-full animate-pulse rounded-lg bg-violet-100 sm:w-48"
            ></div>

            <div
              class="h-12 w-full animate-pulse rounded-xl bg-slate-100"
            ></div>

            <div
              class="h-12 w-full animate-pulse rounded-xl bg-slate-100"
            ></div>

            <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div
                class="h-24 w-24 shrink-0 animate-pulse rounded-2xl bg-slate-100"
              ></div>
              <div
                class="h-10 w-40 max-w-full animate-pulse rounded-lg bg-slate-100"
              ></div>
            </div>

            <div
              class="h-28 w-full animate-pulse rounded-xl bg-slate-100"
            ></div>

            <div class="flex justify-stretch sm:justify-end">
              <div
                class="h-11 w-full animate-pulse rounded-xl bg-violet-100 sm:w-36"
              ></div>
            </div>
          </section>
        } @else {
          <!-- Main Profile Card -->
          <section
            class="animate-profile-in min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 motion-safe:hover:shadow-md"
          >
            <!-- Card Header -->
            <div
              class="border-b border-slate-100 bg-gradient-to-r from-violet-50/70 via-violet-50/30 to-white px-4 py-4 sm:px-6 sm:py-5 md:px-7"
            >
              <div class="flex items-center gap-3">
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 sm:h-11 sm:w-11"
                >
                  <mat-icon>corporate_fare</mat-icon>
                </div>

                <div class="min-w-0">
                  <h3 class="text-sm font-bold text-slate-900 sm:text-base">
                    Organization Identity
                  </h3>

                  <p
                    class="mt-0.5 text-xs leading-relaxed text-slate-500 sm:text-sm"
                  >
                    Update your official organization details.
                  </p>
                </div>
              </div>
            </div>

            <!-- Form -->
            <!-- ACTION save(): Saves the profile. Why: Updates AuthStore so headers show the new name/logo. -->
            <form
              [formGroup]="form"
              (ngSubmit)="save()"
              class="space-y-5 p-4 sm:space-y-6 sm:p-6 md:p-7"
            >
              <!-- Organization Name -->
              <div class="profile-field min-w-0 space-y-2">
                <label
                  for="prof-name"
                  class="profile-label block text-sm font-semibold text-slate-700"
                >
                  Organization Name <span class="text-rose-500">*</span>
                </label>

                <div class="profile-input-wrap w-full min-w-0">
                  <mat-icon class="shrink-0">business</mat-icon>

                  <input
                    id="prof-name"
                    type="text"
                    formControlName="name"
                    placeholder="Enter organization name"
                    class="profile-input w-full min-w-0"
                  />
                </div>

                <p class="profile-hint text-xs leading-relaxed text-slate-500">
                  Use your official organization or company name.
                </p>
              </div>

              <!-- Contact Phone -->
              <div class="profile-field min-w-0 space-y-2">
                <label
                  for="prof-phone"
                  class="profile-label block text-sm font-semibold text-slate-700"
                >
                  Contact Phone <span class="text-rose-500">*</span>
                </label>

                <div class="profile-input-wrap w-full min-w-0">
                  <mat-icon class="shrink-0">call</mat-icon>

                  <input
                    id="prof-phone"
                    type="tel"
                    formControlName="phone"
                    placeholder="Enter contact phone number"
                    class="profile-input w-full min-w-0"
                  />
                </div>

                <p class="profile-hint text-xs leading-relaxed text-slate-500">
                  Your primary contact number for event-related communication.
                </p>
              </div>

              <!-- Organization Logo -->
              <div class="profile-field min-w-0 space-y-2">
                <label
                  class="profile-label block text-sm font-semibold text-slate-700"
                >
                  Organization Logo
                </label>

                <div
                  class="logo-upload-container flex min-w-0 flex-col items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:flex-row sm:items-center sm:gap-5 sm:p-5"
                >
                  <!-- Logo Preview -->
                  <div
                    class="logo-preview flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:h-28 sm:w-28"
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
                        <mat-icon class="text-3xl">image</mat-icon>
                        <span
                          class="mt-1 text-[9px] font-semibold tracking-wider"
                        >
                          NO LOGO
                        </span>
                      </div>
                    }
                  </div>

                  <!-- Upload Details -->
                  <div class="min-w-0 w-full flex-1">
                    <h4
                      class="text-sm font-semibold text-slate-800 sm:text-base"
                    >
                      Brand Identity
                    </h4>

                    <p
                      class="mt-1 max-w-lg text-xs leading-relaxed text-slate-500 sm:text-sm"
                    >
                      Upload your organization's logo to display on published
                      event pages.
                    </p>

                    <label
                      class="mt-3 inline-flex min-h-11 max-w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-4 py-2.5 text-xs font-semibold text-violet-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-100 hover:shadow-sm active:scale-[0.98] sm:text-sm"
                    >
                      <mat-icon class="text-base">cloud_upload</mat-icon>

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
                      class="mt-2 text-[10px] leading-relaxed text-slate-400 sm:text-xs"
                    >
                      Supported formats: PNG, JPG and WebP.
                    </p>
                  </div>
                </div>
              </div>

              <!-- Description -->
              <div class="profile-field min-w-0 space-y-2">
                <label
                  for="prof-desc"
                  class="profile-label block text-sm font-semibold text-slate-700"
                >
                  Organization Description <span class="text-rose-500">*</span>
                </label>

                <textarea
                  id="prof-desc"
                  rows="5"
                  formControlName="description"
                  placeholder="Tell participants about your organization..."
                  class="profile-textarea w-full min-w-0 resize-y"
                ></textarea>

                <p class="profile-hint text-xs leading-relaxed text-slate-500">
                  Provide a short introduction about your organization.
                </p>
              </div>

              <!-- Error Message -->
              @if (errorMessage()) {
                <div
                  class="animate-profile-in flex min-w-0 items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 sm:p-4"
                >
                  <mat-icon class="mt-0.5 shrink-0 text-lg"
                    >error_outline</mat-icon
                  >
                  <span class="min-w-0 break-words leading-relaxed">{{
                    errorMessage()
                  }}</span>
                </div>
              }

              <!-- Success Message -->
              @if (savedMessage()) {
                <div
                  class="animate-profile-in flex min-w-0 items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700 sm:p-4"
                >
                  <mat-icon class="mt-0.5 shrink-0 text-lg"
                    >check_circle</mat-icon
                  >
                  <span class="min-w-0 break-words leading-relaxed">{{
                    savedMessage()
                  }}</span>
                </div>
              }

              <!-- Form Footer -->
              <div
                class="flex flex-col-reverse gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
              >
                <p
                  class="flex min-w-0 items-start text-[11px] leading-relaxed text-slate-400 sm:max-w-sm sm:text-xs"
                >
                  <mat-icon class="mr-1.5 mt-0.5 shrink-0 text-sm"
                    >info</mat-icon
                  >
                  <span>
                    Your changes will be reflected in your organization profile.
                  </span>
                </p>

                <button
                  type="submit"
                  [disabled]="saving()"
                  class="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-violet-800 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-36"
                >
                  <mat-icon class="text-lg">save</mat-icon>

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
          class="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 transition-colors duration-200 hover:bg-slate-50 sm:gap-4 sm:p-4"
        >
          <div
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600"
          >
            <mat-icon>lightbulb</mat-icon>
          </div>

          <div class="min-w-0 flex-1">
            <h4 class="text-xs font-bold text-slate-800 sm:text-sm">
              Keep your profile updated
            </h4>

            <p class="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
              Make sure your organization name, contact number, logo and
              description are accurate so participants can recognize your
              organization.
            </p>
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
