/**
 * FILE: Platform admin login page.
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
import { Router, RouterLink } from "@angular/router";
import { extractApiErrorMessage } from "../../core/api.client";
import { AuthStore } from "../../core/auth.store";

/**
 * WHAT:  Admin login component.
 * WHY:   Uses AuthStore.adminLogin; admins are created with `npm run admin:create`.
 * WHERE: Route "/admin/login".
 */
@Component({
  selector: "app-admin-login",
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Admin login component. Why: Uses AuthStore.adminLogin; admins are created with npm run admin:create. Used at: Route "/admin/login". -->

    <div
      class="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F8FAFC] px-4 py-8 text-[#0F172A] sm:px-6 sm:py-10 lg:px-8"
    >
      <!-- Background Decoration -->
      <div class="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          class="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#6366F1]/10 blur-3xl"
        ></div>
        <div
          class="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#4F46E5]/10 blur-3xl"
        ></div>
        <div
          class="absolute inset-0 bg-[radial-gradient(#94A3B8_0.7px,transparent_0.7px)] [background-size:28px_28px] opacity-20"
        ></div>
      </div>

      <div class="relative z-10 w-full max-w-md space-y-7 sm:max-w-[440px]">
        <!-- Brand Header -->
        <div class="flex items-center justify-between gap-3">
          <a routerLink="/" class="group flex min-w-0 items-center gap-3">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6366F1] shadow-lg shadow-indigo-200 transition group-hover:bg-[#4F46E5]"
            >
              <mat-icon class="text-white">admin_panel_settings</mat-icon>
            </div>
            <div class="min-w-0">
              <span
                class="block text-lg font-bold tracking-tight text-[#0F172A]"
                >EventForge</span
              >
              <span
                class="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#64748B]"
                >Platform Admin</span
              >
            </div>
          </a>

          <a
            routerLink="/"
            class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#64748B] shadow-sm transition hover:border-[#6366F1] hover:bg-[#EEF2FF] hover:text-[#4F46E5] sm:px-3"
          >
            <mat-icon class="text-sm">public</mat-icon>
            <span>Public Site</span>
          </a>
        </div>

        <!-- Authentication Card -->
        <div
          class="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl shadow-slate-200/70"
        >
          <!-- Top Accent -->
          <div
            class="h-1 w-full bg-gradient-to-r from-[#0F172A] via-[#6366F1] to-[#818CF8]"
          ></div>

          @if (checkingStatus()) {
            <div
              class="flex flex-col items-center justify-center px-5 py-16 text-center sm:px-8"
            >
              <div
                class="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#6366F1]/20 bg-[#EEF2FF]"
              >
                <mat-icon class="animate-pulse text-2xl text-[#6366F1]"
                  >admin_panel_settings</mat-icon
                >
              </div>

              <p class="mt-5 text-sm font-bold text-[#0F172A]">
                Checking platform configuration
              </p>

              <p class="mt-2 text-xs leading-5 text-[#64748B]">
                Please wait while we verify administrator access.
              </p>

              <div
                class="mt-6 h-1 w-36 overflow-hidden rounded-full bg-[#EEF2FF]"
              >
                <div
                  class="h-full w-1/2 animate-pulse rounded-full bg-[#6366F1]"
                ></div>
              </div>
            </div>
          } @else {
            <div class="space-y-6 p-5 sm:space-y-7 sm:p-8">
              <!-- Heading -->
              <div>
                <div
                  class="mb-4 inline-flex items-center gap-2 rounded-full border border-[#6366F1]/20 bg-[#EEF2FF] px-3 py-1.5"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-[#6366F1]"></span>

                  <span
                    class="text-[10px] font-bold uppercase tracking-[0.15em] text-[#4F46E5]"
                  >
                    {{
                      isClaimMode()
                        ? "First-Run Admin Setup"
                        : "Restricted Access"
                    }}
                  </span>
                </div>

                <h1
                  class="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
                >
                  {{
                    isClaimMode()
                      ? "Claim Platform Administrator"
                      : "Welcome Back"
                  }}
                </h1>

                <p class="mt-2 text-sm leading-6 text-[#64748B]">
                  {{
                    isClaimMode()
                      ? "No administrator account is configured yet. Create the primary platform administrator credentials below."
                      : "Sign in with your separate platform owner credentials to manage organizations and events."
                  }}
                </p>
              </div>

              <!-- Security Notice -->
              <div
                class="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
              >
                <mat-icon class="mt-0.5 shrink-0 text-lg text-emerald-600"
                  >verified_user</mat-icon
                >

                <div>
                  <p class="text-xs font-bold text-[#0F172A]">
                    Secure Administrator Access
                  </p>
                  <p class="mt-1 text-[11px] leading-5 text-[#64748B]">
                    This area is reserved for authorized platform
                    administrators.
                  </p>
                </div>
              </div>

              <!-- Authentication Form -->
              <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
                <!-- Email -->
                <div class="space-y-2">
                  <label
                    for="adm-email"
                    class="block text-xs font-semibold text-[#334155]"
                  >
                    Admin Email
                  </label>

                  <div class="group relative">
                    <mat-icon
                      class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-[#94A3B8] transition group-focus-within:text-[#6366F1]"
                    >
                      mail
                    </mat-icon>

                    <input
                      id="adm-email"
                      type="email"
                      formControlName="email"
                      placeholder="admin@eventforge.org"
                      autocomplete="username"
                      class="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-3.5 pl-11 pr-4 text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] hover:border-[#CBD5E1] focus:border-[#6366F1] focus:bg-white focus:ring-4 focus:ring-[#6366F1]/10"
                    />
                  </div>
                </div>

                <!-- Password -->
                <div class="space-y-2">
                  <label
                    for="adm-pass"
                    class="block text-xs font-semibold text-[#334155]"
                  >
                    Password
                  </label>

                  <div class="group relative">
                    <mat-icon
                      class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-[#94A3B8] transition group-focus-within:text-[#6366F1]"
                    >
                      lock
                    </mat-icon>

                    <input
                      id="adm-pass"
                      type="password"
                      formControlName="password"
                      placeholder="Minimum 12 characters"
                      autocomplete="current-password"
                      class="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-3.5 pl-11 pr-4 text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] hover:border-[#CBD5E1] focus:border-[#6366F1] focus:bg-white focus:ring-4 focus:ring-[#6366F1]/10"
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
                    <span class="break-words">{{ errorMessage() }}</span>
                  </div>
                }

                <!-- Submit -->
                <button
                  type="submit"
                  [disabled]="submitting()"
                  class="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6366F1] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200/70 transition duration-200 hover:bg-[#4F46E5] hover:shadow-indigo-300/60 active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#6366F1]/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  @if (submitting()) {
                    <mat-icon class="animate-spin text-lg"
                      >progress_activity</mat-icon
                    >
                  } @else {
                    <mat-icon class="text-lg">admin_panel_settings</mat-icon>
                  }

                  <span>
                    {{
                      submitting()
                        ? "Authenticating..."
                        : isClaimMode()
                          ? "Claim & Enter Admin Panel"
                          : "Sign In to Admin Panel"
                    }}
                  </span>
                </button>
              </form>
            </div>
          }
        </div>

        <!-- Footer -->
        <div class="space-y-2 text-center">
          <div class="flex items-center justify-center gap-2 text-[#94A3B8]">
            <mat-icon class="text-sm">shield</mat-icon>
            <span class="text-[11px] font-medium">
              Protected Platform Administration
            </span>
          </div>

          <p class="text-[11px] text-[#94A3B8]">
            EventForge · Secure Access Portal
          </p>
        </div>
      </div>
    </div>
  `,
})
export class AdminLogin implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly checkingStatus = signal(true);
  protected readonly isClaimMode = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal("");

  protected readonly form = this.fb.nonNullable.group({
    email: ["", [Validators.required, Validators.email]],
    password: ["", [Validators.required, Validators.minLength(12)]],
  });

  /**
   * WHAT:  Checks admin status.
   * WHY:   Shows a helpful message if no admin exists.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    try {
      const existing = await this.auth.ensureAdminSessionChecked();
      if (existing) {
        await this.router.navigate(["/admin"]);
        return;
      }
      const status = await this.auth.getAdminStatus();
      this.isClaimMode.set(status.mode === "unclaimed");
    } catch {
      this.isClaimMode.set(false);
    } finally {
      this.checkingStatus.set(false);
    }
  }

  /**
   * WHAT:  Signs the admin in.
   * WHY:   Separate session from organizations.
   * WHERE: Form submit.
   */
  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set("");
    const { email, password } = this.form.getRawValue();
    try {
      if (this.isClaimMode()) {
        await this.auth.claimAdmin(email, password);
      } else {
        await this.auth.adminLogin(email, password);
      }
      await this.router.navigate(["/admin"]);
    } catch (err) {
      this.errorMessage.set(
        extractApiErrorMessage(err, "Admin authentication failed."),
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
