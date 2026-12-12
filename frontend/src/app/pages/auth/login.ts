/**
 * FILE: Organization login page.
 */
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import { Router, RouterLink } from "@angular/router";
import { extractApiErrorMessage } from "../../core/api.client";
import { AuthStore } from "../../core/auth.store";

/**
 * WHAT:  Login component.
 * WHY:   Calls AuthStore.login (POST /auth/login) and goes to the dashboard.
 * WHERE: Route "/login".
 */
@Component({
  selector: "app-login",
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Login component. Why: Calls AuthStore.login (POST /auth/login) and goes to the dashboard. Used at: Route "/login". -->
     <div
      class="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 sm:px-6 lg:px-8"
    >
      <!-- Background Decoration -->
      <div class="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          class="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet-200/40 blur-3xl"
        ></div>
        <div
          class="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl"
        ></div>
        <div
          class="absolute inset-0 bg-[radial-gradient(#94a3b8_0.7px,transparent_0.7px)] [background-size:28px_28px] opacity-[0.15]"
        ></div>
      </div>

      <div class="relative z-10 w-full max-w-md space-y-7">
        <!-- Brand Header -->
        <div class="flex items-center justify-between gap-3">
          <a routerLink="/" class="group flex items-center gap-3">
            <div
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 shadow-lg shadow-violet-200 transition group-hover:bg-violet-700"
            >
              <mat-icon class="text-white">event_available</mat-icon>
            </div>
            <div>
              <span
                class="block text-lg font-bold tracking-tight text-slate-900"
                >EventForge</span
              >
              <span
                class="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400"
                >Event Management</span
              >
            </div>
          </a>

          <a
            routerLink="/signup"
            class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 sm:text-sm"
          >
            Create Organization
          </a>
        </div>

        <!-- Login Card -->
        <div
          class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60"
        >
          <!-- Top Accent -->
          <div
            class="h-1 w-full bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-500"
          ></div>

          <div class="space-y-7 p-6 sm:p-8">
            <!-- Heading -->
            <div>
              <div
                class="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-violet-500"></span>
                <span
                  class="text-[10px] font-bold uppercase tracking-[0.15em] text-violet-700"
                  >Organization Workspace</span
                >
              </div>

              <h1
                class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
              >
                Welcome Back
              </h1>
              <p class="mt-2 text-sm leading-6 text-slate-500">
                Sign in to access your events, landing page builders, and
                attendee rosters.
              </p>
            </div>

            <!-- Login Form -->
            <!-- ACTION submit(): Validates the form, logs in and navigates; shows API errors. Why: Single submit path. -->
            <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
              <!-- Email -->
              <div class="space-y-2">
                <label
                  for="login-email"
                  class="block text-xs font-semibold text-slate-700"
                >
                  Organization Email
                </label>
                <div class="group relative">
                  <mat-icon
                    class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400 transition group-focus-within:text-violet-600"
                    >mail</mat-icon
                  >
                  <input
                    id="login-email"
                    type="email"
                    formControlName="email"
                    placeholder="events@organization.org"
                    autocomplete="username"
                    class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
              </div>

              <!-- Password -->
              <div class="space-y-2">
                <label
                  for="login-password"
                  class="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div class="group relative">
                  <mat-icon
                    class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400 transition group-focus-within:text-violet-600"
                    >lock</mat-icon
                  >
                  <input
                    id="login-password"
                    type="password"
                    formControlName="password"
                    placeholder="Enter password"
                    autocomplete="current-password"
                    class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
              </div>

              <!-- Error Message -->
              @if (errorMessage()) {
                <div
                  class="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
                >
                  <mat-icon class="mt-0.5 shrink-0 text-lg"
                    >error_outline</mat-icon
                  >
                  <span>{{ errorMessage() }}</span>
                </div>
              }

              <!-- Submit Button -->
              <button
                type="submit"
                [disabled]="submitting()"
                class="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition duration-200 hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-300 focus:outline-none focus:ring-4 focus:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                @if (submitting()) {
                  <mat-icon class="animate-spin text-lg"
                    >progress_activity</mat-icon
                  >
                } @else {
                  <mat-icon class="text-lg">login</mat-icon>
                }
                <span>{{
                  submitting() ? "Signing In..." : "Sign In to Workspace"
                }}</span>
              </button>
            </form>

            <!-- Additional Navigation -->
            <div class="border-t border-slate-100 pt-5">
              <div
                class="flex flex-col gap-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <a
                  routerLink="/"
                  class="inline-flex items-center gap-1.5 font-medium text-slate-500 transition hover:text-violet-700"
                >
                  <mat-icon class="text-sm">arrow_back</mat-icon>
                  Back to Public Directory
                </a>
                <a
                  routerLink="/admin/login"
                  class="inline-flex items-center gap-1.5 font-medium text-slate-500 transition hover:text-violet-700"
                >
                  <mat-icon class="text-sm">admin_panel_settings</mat-icon>
                  Platform Admin Login
                </a>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="space-y-2 text-center">
          <div class="flex items-center justify-center gap-2 text-slate-400">
            <mat-icon class="text-sm">verified_user</mat-icon>
            <span class="text-[11px] font-medium"
              >Secure Organization Access</span
            >
          </div>
          <p class="text-[11px] text-slate-400">
            EventForge · Event Management Platform
          </p>
        </div>
      </div>
    </div>
  `,
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal("");

  protected readonly form = this.fb.nonNullable.group({
    email: ["", [Validators.required, Validators.email]],
    password: ["", [Validators.required]],
  });

  /**
   * WHAT:  Validates the form, logs in and navigates; shows API errors.
   * WHY:   Single submit path.
   * WHERE: Form submit.
   */
  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set("");
    try {
      const { email, password } = this.form.getRawValue();
      const organization = await this.auth.login(email, password);
      // null = right password but the account is not verified yet: a new code was sent, so open the verify page.
      await this.router.navigate([organization ? "/dashboard" : "/verify"]);
    } catch (err) {
      this.errorMessage.set(
        extractApiErrorMessage(err, "Invalid credentials."),
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
