/**
 * FILE: Organization signup page with optional logo.
 */
import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import {Router, RouterLink} from '@angular/router';
import {extractApiErrorMessage} from '../../core/api.client';
import {AuthStore} from '../../core/auth.store';

/**
 * WHAT:  Signup component.
 * WHY:   Calls AuthStore.signup (multipart POST /auth/signup).
 * WHERE: Route "/signup".
 */
@Component({
  selector: 'app-signup',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Signup component. Why: Calls AuthStore.signup (multipart POST /auth/signup). Used at: Route "/signup". -->
    
<div class="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">

  @if (submitting()) {
    <div class="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 px-4 backdrop-blur-sm" role="status" aria-live="polite" aria-label="Creating organization">
      <div class="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-2xl">
        <div class="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">
          <div class="absolute inset-0 rounded-full border-4 border-violet-100"></div>
          <div class="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-violet-600 border-r-indigo-500"></div>
          <mat-icon class="text-2xl text-violet-600">{{ uploadingLogo() ? 'cloud_upload' : 'domain' }}</mat-icon>
        </div>
        <h2 class="text-lg font-bold text-slate-900">{{ uploadingLogo() ? 'Uploading your logo...' : 'Creating your workspace...' }}</h2>
        <p class="mt-2 text-sm leading-6 text-slate-500">{{ uploadingLogo() ? 'Securely uploading your organization image and saving your registration details. Please keep this page open.' : 'Saving your organization details and setting up your account. Please keep this page open.' }}</p>
        <div class="mt-6 h-1.5 overflow-hidden rounded-full bg-violet-100">
          <div class="h-full w-1/3 animate-pulse rounded-full bg-gradient-to-r from-violet-600 to-indigo-500"></div>
        </div>
        <p class="mt-3 text-[11px] font-medium text-slate-400">This may take a few moments</p>
      </div>
    </div>
  }

  <!-- Background Decoration -->
  <div class="pointer-events-none absolute inset-0 overflow-hidden">
    <div class="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet-200/40 blur-3xl"></div>
    <div class="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl"></div>
    <div class="absolute inset-0 bg-[radial-gradient(#94a3b8_0.7px,transparent_0.7px)] [background-size:28px_28px] opacity-[0.12]"></div>
  </div>

  <div class="relative z-10 mx-auto w-full max-w-2xl space-y-7">

    <!-- Brand Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <a routerLink="/" class="group flex items-center gap-3">
        <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 shadow-lg shadow-violet-200 transition group-hover:bg-violet-700">
          <mat-icon class="text-white">event_available</mat-icon>
        </div>
        <div>
          <span class="block text-lg font-bold tracking-tight text-slate-900">EventForge</span>
          <span class="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Event Management Platform</span>
        </div>
      </a>

      <a routerLink="/login" class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 sm:text-sm">
        <mat-icon class="text-base">login</mat-icon>
        Already registered? Sign in
      </a>
    </div>

    <!-- Registration Card -->
    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">

      <!-- Top Accent -->
      <div class="h-1 w-full bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-500"></div>

      <div class="space-y-7 p-5 sm:p-8">

        <!-- Page Heading -->
        <div>
          <div class="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5">
            <span class="h-1.5 w-1.5 rounded-full bg-violet-500"></span>
            <span class="text-[10px] font-bold uppercase tracking-[0.15em] text-violet-700">Get Started</span>
          </div>

          <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Create Your Organization
          </h1>
          <p class="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Set up your isolated organization workspace to create, customize, and publish events for free.
          </p>
        </div>

        <!-- Registration Form -->
        <!-- ACTION submit(): Validates and registers the organization. Why: Creates the account and signs in. -->
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-6">

          <!-- Organization Details -->
          <section class="space-y-4">
            <div class="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                <mat-icon>domain</mat-icon>
              </div>
              <div>
                <h2 class="text-sm font-bold text-slate-900">Organization Details</h2>
                <p class="text-xs text-slate-500">Basic information about your organization</p>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <!-- Organization Name -->
              <div class="space-y-2 sm:col-span-2">
                <label for="org-name" class="block text-xs font-semibold text-slate-700">
                  Organization Name <span class="text-rose-500">*</span>
                </label>
                <div class="group relative">
                  <mat-icon class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400 transition group-focus-within:text-violet-600">business</mat-icon>
                  <input
                    id="org-name"
                    type="text"
                    formControlName="name"
                    placeholder="e.g., Horizon Engineering Society"
                    class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
                @if (form.controls.name.touched && form.controls.name.invalid) {
                  <p class="flex items-center gap-1 text-xs text-rose-600">
                    <mat-icon class="text-sm">error_outline</mat-icon>
                    Organization name is required (min 2 characters).
                  </p>
                }
              </div>

              <!-- Work Email -->
              <div class="space-y-2">
                <label for="org-email" class="block text-xs font-semibold text-slate-700">
                  Work Email <span class="text-rose-500">*</span>
                </label>
                <div class="group relative">
                  <mat-icon class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400 transition group-focus-within:text-violet-600">mail</mat-icon>
                  <input
                    id="org-email"
                    type="email"
                    formControlName="email"
                    placeholder="events@organization.org"
                    autocomplete="email"
                    class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
                @if (form.controls.email.touched && form.controls.email.invalid) {
                  <p class="flex items-center gap-1 text-xs text-rose-600">
                    <mat-icon class="text-sm">error_outline</mat-icon>
                    Enter a valid email address.
                  </p>
                }
              </div>

              <!-- Phone Number -->
              <div class="space-y-2">
                <label for="org-phone" class="block text-xs font-semibold text-slate-700">
                  Phone Number <span class="text-rose-500">*</span>
                </label>
                <div class="group relative">
                  <mat-icon class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400 transition group-focus-within:text-violet-600">call</mat-icon>
                  <input
                    id="org-phone"
                    type="tel"
                    formControlName="phone"
                    placeholder="+1 415 555 0190"
                    autocomplete="tel"
                    class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
                @if (form.controls.phone.touched && form.controls.phone.invalid) {
                  <p class="flex items-center gap-1 text-xs text-rose-600">
                    <mat-icon class="text-sm">error_outline</mat-icon>
                    Enter a valid phone number.
                  </p>
                }
              </div>
            </div>
          </section>

          <!-- Account Security -->
          <section class="space-y-4">
            <div class="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <mat-icon>lock</mat-icon>
              </div>
              <div>
                <h2 class="text-sm font-bold text-slate-900">Account Security</h2>
                <p class="text-xs text-slate-500">Create your organization login credentials</p>
              </div>
            </div>

            <div class="space-y-2">
              <label for="org-password" class="block text-xs font-semibold text-slate-700">
                Password <span class="text-rose-500">*</span>
              </label>
              <div class="group relative">
                <mat-icon class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400 transition group-focus-within:text-violet-600">password</mat-icon>
                <input
                  id="org-password"
                  type="password"
                  formControlName="password"
                  placeholder="Minimum 8 characters"
                  autocomplete="new-password"
                  class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                />
              </div>
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="flex items-center gap-1 text-xs text-rose-600">
                  <mat-icon class="text-sm">error_outline</mat-icon>
                  Password must be at least 8 characters.
                </p>
              }
              <p class="text-[11px] text-slate-400">Use at least 8 characters for your organization account.</p>
            </div>
          </section>

          <!-- Organization Branding -->
          <section class="space-y-4">
            <div class="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <mat-icon>palette</mat-icon>
              </div>
              <div>
                <h2 class="text-sm font-bold text-slate-900">Organization Branding</h2>
                <p class="text-xs text-slate-500">Add your organization's visual identity</p>
              </div>
            </div>

            <div class="space-y-3">
              <label for="org-logo" class="block text-xs font-semibold text-slate-700">
                Organization Logo
              </label>

              <div class="flex flex-col gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 sm:flex-row sm:items-center">
                @if (form.controls.logoUrl.value) {
                  <div class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                    <img
                      [src]="form.controls.logoUrl.value"
                      alt="Logo preview"
                      referrerpolicy="no-referrer"
                      class="h-full w-full rounded-lg object-cover"
                    />
                  </div>
                } @else {
                  <div class="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-300">
                    <mat-icon class="text-3xl">image</mat-icon>
                  </div>
                }

                <div class="min-w-0 flex-1">
                  <p class="text-sm font-semibold text-slate-800">Upload your organization logo</p>
                  <p class="mt-1 text-xs leading-5 text-slate-500">Choose a PNG, JPG or WebP image to represent your organization.</p>

                  <label class="mt-3 inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-violet-200 bg-white px-3.5 py-2 text-xs font-semibold text-violet-700 shadow-sm transition hover:border-violet-300 hover:bg-violet-50">
                    <mat-icon class="text-base">upload</mat-icon>
                    <span>{{ uploadingLogo() ? 'Uploading...' : 'Choose Logo' }}</span>
                    <!-- ACTION onLogoSelected(): Checks the logo file and shows a preview. Why: Fail early before the request. -->
                    <input
                      id="org-logo"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      (change)="onLogoSelected($event)"
                      class="hidden"
                    />
                  </label>
                </div>
              </div>
              @if (selectedLogoFile(); as logoFile) {
                <p class="flex items-center gap-1.5 text-xs text-emerald-700">
                  <mat-icon class="text-sm">check_circle</mat-icon>
                  {{ logoFile.name }} selected · It will upload securely when you create the workspace.
                </p>
              }
            </div>
          </section>

          <!-- Organization Description -->
          <section class="space-y-4">
            <div class="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <mat-icon>description</mat-icon>
              </div>
              <div>
                <h2 class="text-sm font-bold text-slate-900">About Your Organization</h2>
                <p class="text-xs text-slate-500">Tell us about your organization and activities</p>
              </div>
            </div>

            <div class="space-y-2">
              <label for="org-desc" class="block text-xs font-semibold text-slate-700">
                Organization Description <span class="text-rose-500">*</span>
              </label>
              <textarea
                id="org-desc"
                rows="4"
                formControlName="description"
                placeholder="Briefly describe your organization and the events you host..."
                class="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
              ></textarea>
              @if (form.controls.description.touched && form.controls.description.invalid) {
                <p class="flex items-center gap-1 text-xs text-rose-600">
                  <mat-icon class="text-sm">error_outline</mat-icon>
                  Please enter at least 10 characters.
                </p>
              }
            </div>
          </section>

          <!-- Error Message -->
          @if (errorMessage()) {
            <div class="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
              <mat-icon class="mt-0.5 shrink-0 text-lg">error_outline</mat-icon>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <!-- Submit Button -->
          <div class="border-t border-slate-100 pt-5">
            <button
              type="submit"
              [disabled]="submitting()"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition duration-200 hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-300 focus:outline-none focus:ring-4 focus:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              @if (submitting()) {
                <mat-icon class="animate-spin text-lg">progress_activity</mat-icon>
              } @else {
                <mat-icon class="text-lg">how_to_reg</mat-icon>
              }
              <span>{{ submitting() ? 'Creating Account...' : 'Create Organization Workspace' }}</span>
            </button>
            <p class="mt-3 text-center text-[11px] text-slate-400">
              Your organization workspace will be ready after successful registration.
            </p>
          </div>
        </form>
      </div>
    </div>

    <!-- Footer -->
    <div class="space-y-2 text-center">
      <div class="flex items-center justify-center gap-2 text-slate-400">
        <mat-icon class="text-sm">verified_user</mat-icon>
        <span class="text-[11px] font-medium">Secure Organization Registration</span>
      </div>
      <p class="text-[11px] text-slate-400">EventForge · Event Management Platform</p>
    </div>
  </div>
</div>

  `,
})
export class Signup {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly uploadingLogo = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly selectedLogoFile = signal<File | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[+\d][\d\s\-().]{6,19}$/)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    logoUrl: [''],
    description: ['', [Validators.required, Validators.minLength(10)]],
  });

  /**
   * WHAT:  Checks the logo file and shows a preview.
   * WHY:   Fail early before the request.
   * WHERE: Logo input.
   */
  protected async onLogoSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      this.errorMessage.set('Choose a PNG, JPEG or WebP image smaller than 2 MB.');
      inputEl.value = '';
      return;
    }
    this.selectedLogoFile.set(file);
    this.form.controls.logoUrl.setValue(URL.createObjectURL(file));
    this.errorMessage.set('');
  }

  /**
   * WHAT:  Validates and registers the organization.
   * WHY:   Creates the account and signs in.
   * WHERE: Form submit.
   */
  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.uploadingLogo.set(this.selectedLogoFile() !== null);
    this.errorMessage.set('');
    try {
      const values = this.form.getRawValue();
      const { logoUrl: _previewOnly, ...signupValues } = values;
      const result = await this.auth.signup(signupValues, this.selectedLogoFile());
      // With OTP verification on, the account is not signed in yet: go and enter the code that was e-mailed.
      await this.router.navigate([result.verificationRequired ? '/verify' : '/dashboard']);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err, 'Unable to register organization.'));
    } finally {
      this.uploadingLogo.set(false);
      this.submitting.set(false);
    }
  }
}
