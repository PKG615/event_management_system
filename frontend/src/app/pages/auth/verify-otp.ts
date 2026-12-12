/**
 * FILE: OTP verification page shown after signup (and after a login of an unverified account).
 * It shows one code box per channel the backend asked for: today only e-mail; the mobile box appears automatically
 * when the backend has MOBILE_OTP_ENABLED=true. Nothing here needs to change to activate mobile OTP.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import { Router, RouterLink } from "@angular/router";
import { extractApiErrorMessage } from "../../core/api.client";
import { AuthStore } from "../../core/auth.store";
import type { OtpChannel } from "../../../shared/models";

/**
 * WHAT:  Verify component.
 * WHY:   Calls AuthStore.verifyOtp / resendOtp (POST /auth/otp/verify, /auth/otp/resend). When every required code is accepted the server returns the token and we go to the dashboard.
 * WHERE: Route "/verify".
 */
@Component({
  selector: "app-verify-otp",
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Verify OTP. Why: Confirms e-mail (and later mobile) ownership before the account can sign in. Used at: Route "/verify". -->
    <div
      class="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 sm:px-6 lg:px-8"
    >
      <div class="pointer-events-none absolute inset-0 overflow-hidden">
        <div class="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet-200/40 blur-3xl"></div>
        <div class="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl"></div>
        <div class="absolute inset-0 bg-[radial-gradient(#94a3b8_0.7px,transparent_0.7px)] [background-size:28px_28px] opacity-[0.15]"></div>
      </div>

      <div class="relative z-10 w-full max-w-md space-y-7">
        <a routerLink="/" class="group flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 shadow-lg shadow-violet-200 transition group-hover:bg-violet-700">
            <mat-icon class="text-white">event_available</mat-icon>
          </div>
          <div>
            <span class="block text-lg font-bold tracking-tight text-slate-900">EventForge</span>
            <span class="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Event Management</span>
          </div>
        </a>

        <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
          <div class="h-1 w-full bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-500"></div>
          <div class="space-y-6 p-6 sm:p-8">
            <div>
              <div class="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5">
                <span class="h-1.5 w-1.5 rounded-full bg-violet-500"></span>
                <span class="text-[10px] font-bold uppercase tracking-[0.15em] text-violet-700">Verification</span>
              </div>
              <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Verify your account</h1>
              <p class="mt-2 text-sm leading-6 text-slate-500">
                Enter the 6-digit code{{ (pending()?.channels?.length ?? 0) > 1 ? 's' : '' }} we sent you. Codes expire after 10 minutes.
              </p>
            </div>

            @for (c of pending()?.channels ?? []; track c.channel) {
              <section class="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div class="flex items-center gap-3">
                  <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                    <mat-icon>{{ c.channel === 'email' ? 'mail' : 'sms' }}</mat-icon>
                  </div>
                  <div class="min-w-0">
                    <h2 class="text-sm font-bold text-slate-900">{{ c.channel === 'email' ? 'Email code' : 'Mobile code' }}</h2>
                    <p class="truncate text-xs text-slate-500">Sent to {{ c.sentTo }}</p>
                  </div>
                </div>

                @if (c.verified) {
                  <p class="flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                    <mat-icon class="text-base">check_circle</mat-icon>
                    {{ c.channel === 'email' ? 'Email' : 'Mobile number' }} verified
                  </p>
                } @else {
                  <!-- ACTION verify(): Sends the typed code for this channel. Why: One request per channel. -->
                  <form [formGroup]="form" (ngSubmit)="verify(c.channel)" class="space-y-3">
                    <input
                      [id]="'otp-' + c.channel"
                      type="text"
                      inputmode="numeric"
                      autocomplete="one-time-code"
                      maxlength="6"
                      placeholder="------"
                      [formControlName]="c.channel"
                      (input)="onlyDigits(c.channel, $event)"
                      [attr.aria-label]="(c.channel === 'email' ? 'Email' : 'Mobile') + ' verification code'"
                      class="w-full rounded-xl border border-slate-200 bg-white py-3 text-center font-mono text-2xl tracking-[0.5em] text-slate-900 outline-none transition placeholder:text-slate-300 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                    />
                    <button
                      type="submit"
                      [disabled]="busy() || form.controls[c.channel].invalid"
                      class="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:from-violet-700 hover:to-indigo-700 focus:outline-none focus:ring-4 focus:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      @if (busy() === c.channel) {
                        <mat-icon class="animate-spin text-lg">progress_activity</mat-icon>
                      } @else {
                        <mat-icon class="text-lg">verified_user</mat-icon>
                      }
                      <span>{{ busy() === c.channel ? 'Verifying...' : 'Verify ' + (c.channel === 'email' ? 'email' : 'mobile') }}</span>
                    </button>
                    <!-- ACTION resend(): Asks for a new code. Why: The code may have expired or not arrived. -->
                    <button
                      type="button"
                      (click)="resend(c.channel)"
                      [disabled]="busy() !== '' || secondsLeft(c.channel) > 0"
                      class="w-full text-center text-xs font-semibold text-violet-700 transition hover:text-violet-900 disabled:cursor-not-allowed disabled:text-slate-400"
                    >
                      {{ secondsLeft(c.channel) > 0 ? 'Resend code in ' + secondsLeft(c.channel) + 's' : 'Resend code' }}
                    </button>
                  </form>
                }
              </section>
            }

            @if (pending()?.emailDelivery === 'console') {
              <div class="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800" role="note">
                <mat-icon class="mt-0.5 shrink-0 text-lg">info</mat-icon>
                <span>The server has no e-mail (SMTP) settings yet, so no e-mail was sent. The administrator must set <b>SMTP_HOST</b>, <b>SMTP_USER</b> and <b>SMTP_PASS</b> in the backend <b>.env</b>. While developing, the code is printed in the backend terminal.</span>
              </div>
            }
            @if (notice()) {
              <div class="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700" role="status">
                <mat-icon class="mt-0.5 shrink-0 text-lg">check_circle</mat-icon>
                <span>{{ notice() }}</span>
              </div>
            }
            @if (errorMessage()) {
              <div class="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700" role="alert">
                <mat-icon class="mt-0.5 shrink-0 text-lg">error_outline</mat-icon>
                <span>{{ errorMessage() }}</span>
              </div>
            }

            <div class="flex flex-col gap-3 border-t border-slate-100 pt-5 text-xs sm:flex-row sm:items-center sm:justify-between">
              <a routerLink="/signup" (click)="useDifferentEmail()" class="inline-flex items-center gap-1.5 font-medium text-slate-500 transition hover:text-violet-700">
                <mat-icon class="text-sm">arrow_back</mat-icon>
                Use a different email
              </a>
              <a routerLink="/login" class="inline-flex items-center gap-1.5 font-medium text-slate-500 transition hover:text-violet-700">
                <mat-icon class="text-sm">login</mat-icon>
                Back to sign in
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class VerifyOtp {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly pending = this.auth.pendingVerification;
  /** Channel being verified right now ("" = idle). */
  protected readonly busy = signal<OtpChannel | "">("");
  protected readonly errorMessage = signal("");
  protected readonly notice = signal("");
  private readonly cooldown = signal<Record<OtpChannel, number>>({ email: 0, phone: 0 });

  protected readonly form = this.fb.nonNullable.group({
    email: ["", [Validators.required, Validators.pattern(/^\d{6}$/)]],
    phone: ["", [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  constructor() {
    const pending = this.auth.pendingVerification();
    if (!pending) {
      // Opened directly (or after the tab was closed): nothing to verify.
      void this.router.navigate(["/login"]);
      return;
    }
    this.cooldown.set({ email: pending.resendAfterSeconds, phone: pending.resendAfterSeconds });
    const timer = setInterval(() => {
      const c = this.cooldown();
      if (c.email > 0 || c.phone > 0) {
        this.cooldown.set({ email: Math.max(0, c.email - 1), phone: Math.max(0, c.phone - 1) });
      }
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected secondsLeft(channel: OtpChannel): number {
    return this.cooldown()[channel];
  }

  /**
   * WHAT:  Keeps only digits in the code box.
   * WHY:   Pasted codes such as "123 456" still work.
   * WHERE: (input) of each code box.
   */
  protected onlyDigits(channel: OtpChannel, event: Event): void {
    const el = event.target as HTMLInputElement;
    const digits = el.value.replace(/\D/g, "").slice(0, 6);
    if (digits !== el.value) el.value = digits;
    this.form.controls[channel].setValue(digits);
  }

  /**
   * WHAT:  Verifies one channel. On completion the server returns the session and we open the dashboard.
   * WHY:   E-mail and mobile are verified independently.
   * WHERE: Form submit.
   */
  protected async verify(channel: OtpChannel): Promise<void> {
    const control = this.form.controls[channel];
    if (control.invalid || this.busy()) {
      control.markAsTouched();
      return;
    }
    this.busy.set(channel);
    this.errorMessage.set("");
    this.notice.set("");
    try {
      const result = await this.auth.verifyOtp(channel, control.value);
      if (result.complete) {
        await this.router.navigate(["/dashboard"]);
        return;
      }
      control.reset("");
      this.notice.set(`${channel === "email" ? "Email" : "Mobile number"} verified. One more code to go.`);
    } catch (err) {
      control.reset("");
      this.errorMessage.set(extractApiErrorMessage(err, "Could not verify the code."));
    } finally {
      this.busy.set("");
    }
  }

  /**
   * WHAT:  Requests a new code for one channel and restarts that channel's wait timer.
   * WHY:   The server answers the same whether or not a message was sent, so the timer comes from its reply.
   * WHERE: "Resend code" button.
   */
  protected async resend(channel: OtpChannel): Promise<void> {
    if (this.secondsLeft(channel) > 0) return;
    this.errorMessage.set("");
    this.notice.set("");
    try {
      const wait = await this.auth.resendOtp(channel);
      this.cooldown.update((c) => ({ ...c, [channel]: wait }));
      this.notice.set("If the account is waiting for verification, a new code is on its way.");
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err, "Could not send a new code."));
    }
  }

  /**
   * WHAT:  Forgets the pending verification.
   * WHY:   Lets the person go back to the signup form.
   * WHERE: "Use a different email" link.
   */
  protected useDifferentEmail(): void {
    this.auth.cancelVerification();
  }
}
