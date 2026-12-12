/**
 * FILE: Ticket check page: opened when someone scans a ticket QR code with a phone camera.
 */
import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ApiClient } from '../../core/api.client';

/**
 * WHAT:  Shows whether a scanned ticket is valid (no personal data).
 * WHY:   Phone cameras open the link in the QR code; the answer always comes from the database.
 * WHERE: Route "/ticket/:registrationCode".
 */
@Component({
  selector: 'app-ticket-check',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 py-8">
      <div class="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-xl shadow-slate-200/50">
        @if (loading()) {
          <p class="text-sm text-slate-500">Checking ticket…</p>
        } @else if (failed()) {
          <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50">
            <mat-icon class="text-3xl text-amber-500">cloud_off</mat-icon>
          </div>
          <h1 class="font-display text-2xl font-bold text-slate-900">Could not check ticket</h1>
          <p class="mt-2 text-sm text-slate-500">Please check your connection and scan again.</p>
        } @else if (result(); as r) {
          @if (r.valid) {
            <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
              <mat-icon class="text-3xl text-emerald-600">verified</mat-icon>
            </div>
            <h1 class="font-display text-2xl font-bold text-slate-900">Valid ticket</h1>
            <p class="mt-3 break-words text-base font-semibold text-slate-800">{{ r.eventName }}</p>
            <p class="mt-1 text-sm font-semibold text-violet-700">{{ r.ticketCategoryName }}</p>
          } @else {
            <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50">
              <mat-icon class="text-3xl text-rose-500">gpp_bad</mat-icon>
            </div>
            <h1 class="font-display text-2xl font-bold text-slate-900">Ticket not valid</h1>
            <p class="mt-2 text-sm text-slate-500">
              {{ r.status === 'cancelled' ? 'This registration was cancelled.' : 'No active registration was found for this code.' }}
            </p>
          }
          <p class="mt-4 break-all font-mono text-xs tracking-wider text-slate-400">{{ registrationCode() }}</p>
        }
        <a routerLink="/" class="mt-6 inline-block text-xs font-semibold text-violet-700 hover:underline">EventForge home</a>
      </div>
    </div>
  `,
})
export class TicketCheck implements OnInit {
  private readonly api = inject(ApiClient);

  readonly registrationCode = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly result = signal<{ valid: boolean; status?: string; eventName?: string; ticketCategoryName?: string } | null>(null);

  async ngOnInit(): Promise<void> {
    try {
      this.result.set(await this.api.verifyTicketPublic(this.registrationCode()));
    } catch {
      this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
