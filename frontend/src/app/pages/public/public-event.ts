import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { ApiClient, extractApiErrorMessage } from '../../core/api.client';
import { LandingRenderer } from '../../shared/landing-renderer';
import type { PublicEventBundle, RegistrationConfirmation } from '../../../shared/models';

@Component({
  selector: 'app-public-event',
  imports: [RouterLink, MatIconModule, LandingRenderer],
  changeDetection: ChangeDetectionStrategy.OnPush,
 
template: `
 

@if (loading()) {
  <!-- Loading State -->
  
<div
  class="min-h-screen w-full min-w-0 overflow-x-clip bg-[#FFF7ED] px-3 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10"
>
  <div
    class="mx-auto w-full max-w-6xl animate-pulse space-y-5 sm:space-y-7 lg:space-y-8"
  >

    <!-- LOADING HEADER -->
    <div class="flex min-w-0 items-center justify-between gap-3 sm:gap-4">
      <div class="min-w-0 flex-1 space-y-3">
        <div class="h-3 w-24 max-w-full rounded-full bg-orange-200 sm:w-28"></div>

        <div class="h-7 w-2/3 max-w-md rounded-lg bg-orange-200 sm:h-8"></div>

        <div class="h-3 w-full max-w-sm rounded-full bg-orange-100"></div>
      </div>

      <div class="hidden h-10 w-28 shrink-0 rounded-xl bg-orange-200 sm:block"></div>
    </div>

    <!-- HERO SKELETON -->
    <div
      class="relative min-h-[280px] overflow-hidden rounded-2xl border border-orange-200 bg-orange-100 shadow-sm sm:min-h-[360px] sm:rounded-3xl lg:min-h-[440px]"
    >
      <!-- Decorative gradient -->
      <div
        class="absolute inset-0 bg-gradient-to-br from-orange-100 via-white to-rose-100 opacity-80"
      ></div>

      <!-- Hero content -->
      <div
        class="relative z-10 flex min-h-[280px] flex-col justify-end space-y-3.5 p-4 sm:min-h-[360px] sm:space-y-4 sm:p-8 md:p-10 lg:min-h-[440px] lg:p-14"
      >
        <div class="h-3 w-24 rounded-full bg-orange-300/70 sm:w-28"></div>

        <div class="h-8 w-11/12 max-w-xl rounded-lg bg-orange-300/60 sm:h-10 lg:h-12"></div>

        <div class="h-3.5 w-full max-w-md rounded-full bg-orange-200 sm:h-4"></div>

        <div class="h-3.5 w-2/3 max-w-sm rounded-full bg-orange-200 sm:h-4"></div>

        <div class="mt-2 h-11 w-32 max-w-full rounded-xl bg-orange-300/70 sm:w-36"></div>
      </div>
    </div>

    <!-- CONTENT SKELETON -->
    <div class="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
      <div
        class="h-40 rounded-2xl border border-orange-200 bg-white shadow-sm sm:h-48 md:h-52"
      ></div>

      <div
        class="h-40 rounded-2xl border border-orange-200 bg-white shadow-sm sm:h-48 md:h-52"
      ></div>
    </div>

    <!-- BOTTOM SKELETON -->
    <div
      class="h-32 rounded-2xl border border-orange-200 bg-white shadow-sm sm:h-36"
    ></div>

  </div>
</div>


} @else if (errorMessage()) {

  <!-- Error State -->
  <div class="flex min-h-screen w-full items-center justify-center overflow-x-clip bg-gradient-to-br from-slate-50 via-white to-violet-50/40 px-3 py-8 sm:px-6 sm:py-12">

    <div class="animate-[fadeIn_.5s_ease-out] w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xl shadow-slate-200/50 sm:rounded-3xl sm:p-8 md:p-10">

      <!-- Error Icon -->
      <div class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 sm:mb-6 sm:h-20 sm:w-20">
        <mat-icon class="text-3xl text-rose-500 sm:text-4xl">event_busy</mat-icon>
      </div>

      <!-- Error Content -->
      <span class="mb-4 inline-flex max-w-full items-center justify-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-rose-600">
        <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500"></span>
        Event unavailable
      </span>

      <h1 class="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl md:text-3xl">
        This event isn't available
      </h1>

      <p class="mx-auto mt-3 max-w-sm break-words text-sm leading-relaxed text-slate-500 sm:text-base">
        {{ errorMessage() }}
      </p>

      <!-- Navigation -->
      <div class="mt-6 sm:mt-8">

        <a
          routerLink="/"
          class="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-violet-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-800 hover:shadow-lg active:scale-[0.98] sm:w-auto sm:px-6"
        >
          <mat-icon class="shrink-0 text-lg">explore</mat-icon>

          <span>Browse Published Events</span>

          <mat-icon class="shrink-0 text-base">arrow_forward</mat-icon>
        </a>

      </div>

      <!-- Footer Information -->
      <div class="mt-6 border-t border-slate-100 pt-5 sm:mt-8 sm:pt-6">

        <p class="text-xs leading-relaxed text-slate-400 sm:text-sm">
          Please check the event link or browse other published events.
        </p>

      </div>

    </div>
  </div>

} @else {

  <!-- Published Event Renderer -->
  <app-landing-renderer
    [bundle]="bundle()"
    [previewMode]="false"
    (registered)="onRegistered($event)"
  />

}


`,

})
export class PublicEvent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);

  readonly slug = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly bundle = signal<PublicEventBundle | null>(null);

  /**
   * WHAT:  Reads the slug from the URL and loads the public bundle; shows a not-found state on error.
   * WHY:   Draft/unpublished events return 404 from the API.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    try {
      const res = await this.api.getPublicEvent(this.slug());
      this.bundle.set(res);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err, 'This event could not be found or is unpublished.'));
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * WHAT:  Navigates to the success page after a registration.
   * WHY:   Shows the confirmation code and ticket.
   * WHERE: LandingRenderer (registered) output.
   */
  protected async onRegistered(confirmation: RegistrationConfirmation): Promise<void> {
    await this.router.navigate(['/registration', confirmation.registrationCode, 'success']);
  }
}
