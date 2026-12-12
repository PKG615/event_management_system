import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import {
  ApiClient,
  extractApiErrorMessage,
  extractFieldErrors,
} from "../core/api.client";
import type {
  LandingSection,
  PublicEventBundle,
  RegistrationConfirmation,
  RegistrationFormField,
} from "../../shared/models";

@Component({
  selector: "app-landing-renderer",
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (bundle(); as data) {
      <div
        [class]="wrapperClass()"
        [style.font-family]="fontStack()"
        class="w-full min-w-0 overflow-x-hidden"
      >
        <!-- PUBLIC EVENT HEADER -->

        <header
          [class]="headerClass()"
          class="w-full bg-white/95 backdrop-blur-xl border-b border-slate-200/70"
        >
          <div class="w-full max-w-7xl mx-auto px-3 sm:px-5 md:px-6 lg:px-8">
            <div
              class="min-h-[64px] sm:min-h-[72px] lg:min-h-[76px]
             flex items-center justify-between gap-2 sm:gap-4 lg:gap-6"
            >
              <!-- Organization Branding -->
              <div
                class="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 lg:flex-none"
              >
                @if (data.event.eventLogoUrl || data.organization.logoUrl) {
                  <img
                    [src]="data.event.eventLogoUrl || data.organization.logoUrl"
                    [alt]="data.organization.name"
                    referrerpolicy="no-referrer"
                    class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl
                   object-cover border border-slate-200
                   shrink-0 shadow-sm"
                  />
                }

                <span
                  class="font-bold text-sm sm:text-base lg:text-lg
                 tracking-tight text-slate-900 truncate
                 max-w-[150px] sm:max-w-[220px] lg:max-w-none"
                >
                  {{ data.organization.name }}
                </span>
              </div>

              <!-- Desktop Navigation -->
              <nav
                class="hidden lg:flex flex-1 items-center justify-center
               gap-4 xl:gap-7 text-sm font-medium
               text-slate-600"
              >
                @for (sec of visibleSections(); track sec.id) {
                  <a
                    [href]="'#section-' + sec.id"
                    class="relative py-2 whitespace-nowrap
                   hover:text-slate-950 transition-colors duration-200
                   after:absolute after:bottom-0 after:left-0
                   after:h-0.5 after:w-0 after:bg-current
                   after:transition-all after:duration-200
                   hover:after:w-full"
                  >
                    {{ sec.title }}
                  </a>
                }
              </nav>

              <!-- Registration Button -->
              <a
                href="#register-section"
                [style.background-color]="data.landingPage.theme.primaryColor"
                [class]="
                  'inline-flex items-center justify-center gap-1.5 sm:gap-2 ' +
                  'min-h-10 sm:min-h-11 px-3 sm:px-4 lg:px-5 ' +
                  'py-2 text-xs sm:text-sm font-bold text-white ' +
                  'shadow-sm hover:shadow-md hover:opacity-90 ' +
                  'transition-all duration-200 hover:-translate-y-0.5 ' +
                  'active:scale-95 whitespace-nowrap shrink-0 ' +
                  buttonRadiusClass()
                "
              >
                <span>Register Free</span>
                <mat-icon class="!text-base !w-4 !h-4">
                  arrow_forward
                </mat-icon>
              </a>
            </div>
          </div>
        </header>

        <!-- HERO SECTION -->

        <section
          class="relative mx-auto w-full min-w-0 max-w-7xl
         overflow-hidden px-3 py-8
         sm:px-5 sm:py-10
         md:px-6 md:py-12
         lg:px-8 lg:py-14
         xl:py-16"
        >
          @if (data.landingPage.templateKey === "minimal_clean") {
            <div
              class="mx-auto flex w-full min-w-0 max-w-4xl
             flex-col items-center text-center"
            >
              <!-- EVENT META -->
              <div
                class="mb-5 flex w-full flex-wrap items-center justify-center
               gap-x-2 gap-y-2 text-[11px] font-medium
               opacity-60 tabular-nums
               sm:mb-6 sm:text-xs
               md:mb-7 md:text-sm
               motion-safe:animate-[fade-up_700ms_ease-out_both]"
              >
                <span
                  class="rounded-full border border-current/15
                 px-3 py-1.5 transition-all duration-300
                 hover:border-current/40 hover:bg-current/5"
                >
                  {{ data.event.category }}
                </span>

                <span aria-hidden="true">·</span>
                <span>{{ data.event.eventDate }}</span>

                <span aria-hidden="true">·</span>
                <span class="break-words">
                  {{ data.event.startTime }} – {{ data.event.endTime }}
                </span>

                <span aria-hidden="true">·</span>
                <span>
                  {{ data.event.mode === "online" ? "Online" : "In-Person" }}
                </span>
              </div>

              <!-- HEADING -->
              <h1
                class="w-full break-words text-3xl font-extrabold
               leading-[1.12] tracking-tight
               [text-wrap:balance]
               min-[390px]:text-4xl
               sm:text-5xl
               md:text-6xl
               xl:text-7xl
               motion-safe:animate-[fade-up_800ms_100ms_ease-out_both]"
              >
                {{ data.landingPage.heading }}
              </h1>

              <!-- DESCRIPTION -->
              <p
                class="mx-auto mt-4 w-full max-w-2xl
               text-sm leading-7 opacity-75
               sm:mt-5 sm:text-base sm:leading-7
               md:mt-6 md:text-lg md:leading-8
               motion-safe:animate-[fade-up_800ms_200ms_ease-out_both]"
              >
                {{ data.landingPage.description }}
              </p>

              <!-- CTA -->
              <div
                class="mt-7 flex w-full flex-col items-stretch
               justify-center gap-3
               sm:mt-8 sm:max-w-xl
               sm:flex-row sm:items-center
               md:mt-9
               motion-safe:animate-[fade-up_800ms_300ms_ease-out_both]"
              >
                <a
                  href="#register-section"
                  [style.background-color]="data.landingPage.theme.primaryColor"
                  [class]="
                    'group inline-flex min-h-12 w-full items-center justify-center gap-2 ' +
                    'px-5 py-3 text-sm font-bold text-white shadow-lg ' +
                    'transition-all duration-300 ease-out ' +
                    'hover:-translate-y-1 hover:shadow-xl hover:brightness-105 ' +
                    'active:translate-y-0 active:scale-[0.97] ' +
                    'focus-visible:outline-none focus-visible:ring-2 ' +
                    'focus-visible:ring-current focus-visible:ring-offset-2 ' +
                    'sm:w-auto sm:px-7 ' +
                    buttonRadiusClass()
                  "
                >
                  Reserve Your Seat

                  <mat-icon
                    class="!text-lg transition-transform duration-300
                   group-hover:translate-x-1"
                  >
                    arrow_forward
                  </mat-icon>
                </a>

                <span
                  class="text-center text-xs leading-relaxed
                 opacity-70 tabular-nums
                 sm:text-left sm:text-sm"
                >
                  {{ data.event.remainingSeats }} of
                  {{ data.event.maxRegistrations }} seats remaining
                </span>
              </div>

              <!-- HERO BANNER -->
              @if (data.event.bannerUrl) {
                <div
                  class="group relative mt-8 w-full min-w-0
                 sm:mt-10 md:mt-12
                 motion-safe:animate-[fade-up_900ms_200ms_ease-out_both]"
                >
                  <div
                    class="absolute -inset-1 rounded-2xl
                   bg-current/5 opacity-50 blur-xl
                   transition-all duration-500
                   group-hover:opacity-100 group-hover:blur-2xl
                   sm:-inset-2 sm:rounded-3xl"
                  ></div>

                  <img
                    [src]="data.event.bannerUrl"
                    [alt]="data.landingPage.heading"
                    referrerpolicy="no-referrer"
                    class="relative aspect-[4/3] w-full
                   rounded-2xl border border-black/10
                   object-cover shadow-xl
                   transition-transform duration-700 ease-out
                   group-hover:scale-[1.015]
                   sm:aspect-video sm:rounded-3xl"
                  />
                </div>
              }
            </div>
          } @else {
            <div
              class="grid min-w-0 grid-cols-1 items-center gap-8
         sm:gap-10 lg:grid-cols-12 lg:gap-8 xl:gap-12 2xl:gap-14"
            >
              <!-- HERO CONTENT -->
              <div
                class="flex min-w-0 flex-col gap-6
           sm:gap-7 lg:col-span-7
           motion-safe:animate-[fade-up_800ms_ease-out_both]"
              >
                <div class="min-w-0 space-y-5 sm:space-y-6">
                  <!-- INTRO LABEL -->
                  <div
                    class="flex flex-wrap items-center gap-2
               motion-safe:animate-[fade-up_700ms_50ms_ease-out_both]"
                  >
                    <span
                      class="h-1 w-7 rounded-full"
                      [style.background-color]="
                        data.landingPage.theme.primaryColor
                      "
                    ></span>

                    <span
                      class="text-[10px] font-bold uppercase tracking-[0.22em] opacity-65 sm:text-xs"
                    >
                      Discover the Experience
                    </span>
                  </div>

                  <!-- EVENT META -->
                  <div
                    class="flex flex-wrap items-center gap-x-2 gap-y-2
               text-[11px] font-medium opacity-70
               tabular-nums sm:text-xs md:text-sm
               motion-safe:animate-[fade-up_700ms_100ms_ease-out_both]"
                  >
                    <span
                      class="rounded-full border border-current/15
                 px-3 py-1.5 font-semibold
                 transition-all duration-300
                 hover:border-current/40 hover:bg-current/5"
                    >
                      {{ data.event.category }}
                    </span>

                    <span aria-hidden="true" class="opacity-40">·</span>
                    <span>{{ data.event.eventDate }}</span>

                    <span aria-hidden="true" class="opacity-40">·</span>
                    <span class="break-words">
                      {{ data.event.startTime }} – {{ data.event.endTime }}
                    </span>

                    <span aria-hidden="true" class="opacity-40">·</span>

                    <span class="break-words">
                      {{
                        data.event.mode === "online"
                          ? "Online Event"
                          : data.event.venueOrLocation
                      }}
                    </span>
                  </div>

                  <!-- MAIN HEADING -->
                  <div class="space-y-3 sm:space-y-4">
                    <h1
                      class="w-full break-words text-3xl font-extrabold
                 leading-[1.1] tracking-tight
                 [text-wrap:balance]
                 min-[390px]:text-4xl
                 sm:text-5xl md:text-6xl xl:text-7xl
                 motion-safe:animate-[fade-up_800ms_150ms_ease-out_both]"
                    >
                      {{ data.landingPage.heading }}
                    </h1>

                    <!-- ACCENT LINE -->
                    <div
                      class="h-1 w-12 rounded-full sm:w-16"
                      [style.background-color]="
                        data.landingPage.theme.primaryColor
                      "
                    ></div>
                  </div>

                  <!-- DESCRIPTION -->
                  <div
                    class="max-w-2xl space-y-2
               motion-safe:animate-[fade-up_800ms_250ms_ease-out_both]"
                  >
                    <p
                      class="text-sm leading-7 opacity-75
                 sm:text-base sm:leading-8 md:text-lg"
                    >
                      {{ data.landingPage.description }}
                    </p>

                    <p class="text-xs leading-relaxed opacity-50 sm:text-sm">
                      Be part of the experience, connect with others, and make
                      meaningful moments throughout this event.
                    </p>
                  </div>
                </div>

                <!-- HIGHLIGHTS -->
                @if (data.landingPage.highlights.length > 0) {
                  <div class="space-y-3">
                    <p
                      class="text-[10px] font-bold uppercase tracking-[0.18em] opacity-50 sm:text-xs"
                    >
                      What to expect
                    </p>

                    <ul
                      class="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4"
                    >
                      @for (hl of data.landingPage.highlights; track hl) {
                        <li
                          class="group flex min-w-0 items-start gap-3 rounded-xl
                     border border-current/10 p-3 text-sm leading-relaxed
                     transition-all duration-300 ease-out
                     hover:-translate-y-1 hover:border-current/25
                     hover:bg-current/[0.04] hover:shadow-lg
                     sm:p-4"
                        >
                          <span
                            class="flex h-6 w-6 shrink-0 items-center justify-center
                       rounded-full transition-transform duration-300
                       group-hover:scale-110"
                            [style.background-color]="
                              data.landingPage.theme.primaryColor + '20'
                            "
                          >
                            <mat-icon
                              class="!h-4 !w-4 !text-base"
                              [style.color]="accentTextColor()"
                            >
                              check
                            </mat-icon>
                          </span>

                          <span class="min-w-0 break-words font-medium">
                            {{ hl }}
                          </span>
                        </li>
                      }
                    </ul>
                  </div>
                }

                <!-- CTA AREA -->
                <div
                  class="flex min-w-0 flex-col items-stretch gap-4 pt-1
             sm:flex-row sm:flex-wrap sm:items-center
             motion-safe:animate-[fade-up_800ms_350ms_ease-out_both]"
                >
                  <a
                    href="#register-section"
                    [style.background-color]="
                      data.landingPage.theme.primaryColor
                    "
                    [class]="
                      'group inline-flex min-h-12 w-full items-center justify-center gap-2 ' +
                      'px-6 py-3.5 text-sm font-bold text-white shadow-lg ' +
                      'transition-all duration-300 ease-out ' +
                      'hover:-translate-y-1 hover:shadow-xl hover:brightness-105 ' +
                      'active:translate-y-0 active:scale-[0.97] ' +
                      'focus-visible:outline-none focus-visible:ring-2 ' +
                      'focus-visible:ring-offset-2 sm:w-auto sm:min-w-48 sm:px-7 ' +
                      buttonRadiusClass()
                    "
                  >
                    Claim Free Pass

                    <mat-icon
                      class="!text-lg transition-transform duration-300
                 group-hover:translate-x-1"
                    >
                      arrow_forward
                    </mat-icon>
                  </a>

                  <div class="flex min-w-0 items-center gap-2 sm:pl-1">
                    <span
                      class="flex h-9 w-9 shrink-0 items-center justify-center
                 rounded-full border border-current/10 bg-current/[0.03]"
                    >
                      <mat-icon class="!text-lg opacity-65">
                        confirmation_number
                      </mat-icon>
                    </span>

                    <div class="min-w-0">
                      <p class="text-xs font-bold tabular-nums sm:text-sm">
                        {{ data.event.remainingSeats }} /
                        {{ data.event.maxRegistrations }} seats left
                      </p>

                      <p class="mt-0.5 text-[10px] opacity-55 sm:text-xs">
                        Check availability and register
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- HERO IMAGE -->
              <div
                class="group relative min-w-0 w-full lg:col-span-5 motion-safe:animate-[fade-up_900ms_200ms_ease-out_both]"
              >
                @if (data.event.bannerUrl) {
                  <div
                    class="relative aspect-[4/3] w-full overflow-hidden
               rounded-2xl border border-current/10 shadow-xl
               transition-all duration-500
               group-hover:shadow-2xl
               sm:aspect-[16/10] sm:rounded-3xl
               lg:aspect-[4/5]"
                  >
                    <img
                      [src]="data.event.bannerUrl"
                      [alt]="data.landingPage.heading"
                      referrerpolicy="no-referrer"
                      class="absolute inset-0 h-full w-full object-cover
                 transition-transform duration-700 ease-out
                 group-hover:scale-105"
                    />

                    <div
                      class="absolute inset-0 bg-gradient-to-t
                 from-black/70 via-black/10 to-transparent"
                    ></div>

                    <!-- IMAGE CAPTION -->
                    <div
                      class="absolute inset-x-0 bottom-0 p-4 text-white
                 sm:p-6 lg:p-7 xl:p-8"
                    >
                      <p
                        class="text-[10px] font-bold uppercase tracking-[0.2em] text-white/70 sm:text-xs"
                      >
                        You're invited
                      </p>

                      <p
                        class="mt-2 max-w-md break-words text-xl font-extrabold
                   leading-tight sm:text-2xl lg:text-3xl"
                      >
                        {{ data.landingPage.heading }}
                      </p>

                      <div
                        class="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/80"
                      >
                        <mat-icon class="!text-base">calendar_month</mat-icon>
                        {{ data.event.eventDate }}
                      </div>
                    </div>
                  </div>
                } @else {
                  <div
                    [style.background-color]="
                      data.landingPage.theme.primaryColor
                    "
                    class="relative flex aspect-[4/3] w-full flex-col justify-between
               overflow-hidden rounded-2xl p-5 text-white shadow-xl
               transition-all duration-500 hover:shadow-2xl
               sm:aspect-[16/10] sm:rounded-3xl sm:p-7
               lg:aspect-[4/5] lg:p-8 xl:p-10"
                  >
                    <!-- DECORATIVE SHAPES -->
                    <div
                      class="pointer-events-none absolute -right-16 -top-16
                 h-64 w-64 rounded-full border border-white/15"
                    ></div>

                    <div
                      class="pointer-events-none absolute -right-8 -top-8
                 h-48 w-48 rounded-full border border-white/15"
                    ></div>

                    <div class="relative">
                      <p
                        class="text-xs font-bold uppercase tracking-[0.2em] opacity-75"
                      >
                        {{ data.event.category }}
                      </p>

                      <div class="mt-4 h-1 w-12 rounded-full bg-white/60"></div>
                    </div>

                    <div class="relative">
                      <p
                        class="break-words text-2xl font-extrabold leading-tight
                   min-[390px]:text-3xl sm:text-4xl"
                      >
                        {{ data.landingPage.heading }}
                      </p>

                      <p
                        class="mt-3 break-words text-sm leading-relaxed opacity-85"
                      >
                        {{ data.event.eventDate }}
                      </p>

                      <p class="mt-1 break-words text-xs opacity-75 sm:text-sm">
                        {{ data.event.venueOrLocation }}
                      </p>

                      <div
                        class="mt-5 flex items-center gap-2 border-t border-white/20 pt-4"
                      >
                        <mat-icon class="!text-lg">event_available</mat-icon>
                        <span class="text-xs font-semibold">
                          Be part of the experience
                        </span>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          <div
            [class]="
              'relative mt-8 w-full min-w-0 overflow-hidden rounded-3xl border p-3.5 ' +
              'sm:mt-10 sm:p-5 lg:mt-12 lg:p-6 ' +
              cardClass()
            "
          >
            <!-- DECORATIVE BACKGROUND -->
            <div
              class="pointer-events-none absolute -right-16 -top-20 h-48 w-48
           rounded-full bg-indigo-500/[0.06] blur-3xl"
            ></div>

            <!-- SECTION HEADER -->
            <div
              class="relative mb-5 flex flex-col gap-3
           sm:mb-6 sm:flex-row sm:items-end sm:justify-between"
            >
              <div class="max-w-2xl">
                <div class="mb-2 flex items-center gap-2">
                  <span class="h-1 w-6 rounded-full bg-indigo-500"></span>
                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-500 sm:text-xs"
                  >
                    Event at a glance
                  </p>
                </div>

                <h3
                  class="text-xl font-extrabold tracking-tight sm:text-2xl lg:text-3xl"
                >
                  Everything You Need to Know
                </h3>

                <p
                  class="mt-2 max-w-xl text-xs leading-relaxed opacity-60 sm:text-sm sm:leading-6"
                >
                  Get familiar with the event details before you join us.
                  Explore the schedule, venue, and admission information to plan
                  your experience with confidence.
                </p>
              </div>

              <span
                class="inline-flex w-fit shrink-0 items-center gap-2 rounded-full
             border border-emerald-500/20 bg-emerald-500/10
             px-3.5 py-2 text-[10px] font-bold text-emerald-600 sm:text-xs"
              >
                <span class="h-2 w-2 rounded-full bg-emerald-500"></span>
                Event Information
              </span>
            </div>

            <!-- INFORMATION GRID -->
            <div
              class="relative grid min-w-0 grid-cols-1 gap-2.5
           min-[420px]:grid-cols-2
           sm:gap-3
           xl:grid-cols-4 xl:gap-4"
            >
              <!-- DATE -->
              <div
                class="group flex min-w-0 items-start gap-3.5 rounded-2xl
             border border-current/10 bg-white/[0.025] p-3.5
             transition-all duration-300
             hover:-translate-y-1 hover:border-indigo-500/30
             hover:bg-indigo-500/[0.04] hover:shadow-lg
             sm:p-4 lg:p-5"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
               rounded-xl bg-indigo-500/10 text-indigo-500
               transition-all duration-300
               group-hover:scale-110 group-hover:bg-indigo-500
               group-hover:text-white sm:h-11 sm:w-11"
                >
                  <mat-icon class="!text-xl">calendar_month</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.15em] opacity-45"
                  >
                    Date
                  </p>

                  <p
                    class="mt-1.5 break-words text-sm font-bold leading-relaxed tabular-nums sm:text-base"
                  >
                    {{ data.event.eventDate }}
                  </p>

                  <p
                    class="mt-1 text-[10px] leading-relaxed opacity-50 sm:text-xs"
                  >
                    Mark your calendar for this event.
                  </p>
                </div>
              </div>

              <!-- TIME -->
              <div
                class="group flex min-w-0 items-start gap-3.5 rounded-2xl
             border border-current/10 bg-white/[0.025] p-3.5
             transition-all duration-300
             hover:-translate-y-1 hover:border-sky-500/30
             hover:bg-sky-500/[0.04] hover:shadow-lg
             sm:p-4 lg:p-5"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
               rounded-xl bg-sky-500/10 text-sky-500
               transition-all duration-300
               group-hover:scale-110 group-hover:bg-sky-500
               group-hover:text-white sm:h-11 sm:w-11"
                >
                  <mat-icon class="!text-xl">schedule</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.15em] opacity-45"
                  >
                    Schedule
                  </p>

                  <p
                    class="mt-1.5 break-words text-sm font-bold leading-relaxed tabular-nums sm:text-base"
                  >
                    {{ data.event.startTime }} – {{ data.event.endTime }}
                  </p>

                  <p
                    class="mt-1 text-[10px] leading-relaxed opacity-50 sm:text-xs"
                  >
                    Plan your day around the event timings.
                  </p>
                </div>
              </div>

              <!-- LOCATION -->
              <div
                class="group flex min-w-0 items-start gap-3.5 rounded-2xl
             border border-current/10 bg-white/[0.025] p-3.5
             transition-all duration-300
             hover:-translate-y-1 hover:border-violet-500/30
             hover:bg-violet-500/[0.04] hover:shadow-lg
             sm:p-4 lg:p-5"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
               rounded-xl bg-violet-500/10 text-violet-500
               transition-all duration-300
               group-hover:scale-110 group-hover:bg-violet-500
               group-hover:text-white sm:h-11 sm:w-11"
                >
                  <mat-icon class="!text-xl">
                    {{
                      data.event.mode === "online" ? "videocam" : "location_on"
                    }}
                  </mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.15em] opacity-45"
                  >
                    {{ data.event.mode === "online" ? "Format" : "Location" }}
                  </p>

                  <p
                    class="mt-1.5 break-words text-sm font-bold leading-relaxed sm:text-base"
                  >
                    {{ data.event.venueOrLocation }}
                  </p>

                  <p
                    class="mt-1 text-[10px] leading-relaxed opacity-50 sm:text-xs"
                  >
                    {{
                      data.event.mode === "online"
                        ? "Join the experience online."
                        : "Know where to join us."
                    }}
                  </p>
                </div>
              </div>

              <!-- ADMISSION -->
              <div
                class="group flex min-w-0 items-start gap-3.5 rounded-2xl
             border border-current/10 bg-white/[0.025] p-3.5
             transition-all duration-300
             hover:-translate-y-1 hover:border-emerald-500/30
             hover:bg-emerald-500/[0.04] hover:shadow-lg
             sm:p-4 lg:p-5"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
               rounded-xl bg-emerald-500/10 text-emerald-500
               transition-all duration-300
               group-hover:scale-110 group-hover:bg-emerald-500
               group-hover:text-white sm:h-11 sm:w-11"
                >
                  <mat-icon class="!text-xl">confirmation_number</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.15em] opacity-45"
                  >
                    Admission
                  </p>

                  <p
                    class="mt-1.5 break-words text-sm font-bold leading-relaxed tabular-nums sm:text-base"
                  >
                    Free · {{ data.event.remainingSeats }} left
                  </p>

                  <p
                    class="mt-1 text-[10px] leading-relaxed opacity-50 sm:text-xs"
                  >
                    Check seat availability before registering.
                  </p>
                </div>
              </div>
            </div>
          </div>

          @if (
            data.event.galleryImages.length > 0 || data.event.promoVideoUrl
          ) {
            <div
              class="mt-8 w-full min-w-0 space-y-8
             sm:mt-10 sm:space-y-10
             lg:mt-12 lg:space-y-12"
            >
              <!-- EVENT GALLERY -->
              @if (data.event.galleryImages.length > 0) {
                <div class="min-w-0">
                  <div
                    class="mb-4 flex items-center justify-between gap-3
                   sm:mb-5"
                  >
                    <h2
                      class="text-lg font-bold tracking-tight
                     sm:text-xl md:text-2xl"
                    >
                      Event Gallery
                    </h2>
                  </div>

                  <div
                    class="grid min-w-0 grid-cols-1 gap-3
                   min-[480px]:grid-cols-2
                   sm:gap-4
                   xl:grid-cols-3 xl:gap-5"
                  >
                    @for (imgUrl of data.event.galleryImages; track imgUrl) {
                      <div
                        class="group relative aspect-[4/3] min-w-0
                       overflow-hidden rounded-xl
                       border border-black/10 shadow-sm
                       transition-all duration-500
                       hover:-translate-y-1 hover:shadow-xl
                       sm:rounded-2xl"
                      >
                        <img
                          [src]="imgUrl"
                          [alt]="data.event.name"
                          referrerpolicy="no-referrer"
                          loading="lazy"
                          class="h-full w-full object-cover
                         transition-transform duration-700
                         ease-out group-hover:scale-110"
                        />

                        <div
                          class="absolute inset-0
                         bg-gradient-to-t from-black/30
                         via-transparent to-transparent
                         opacity-0 transition-opacity duration-500
                         group-hover:opacity-100"
                        ></div>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- PROMOTIONAL VIDEO -->
              @if (data.event.promoVideoUrl) {
                <div
                  [class]="
                    'group flex min-w-0 flex-col gap-4 rounded-2xl border p-4 ' +
                    'transition-all duration-300 ' +
                    'hover:border-current/25 hover:shadow-lg ' +
                    'sm:p-5 md:flex-row md:items-center md:justify-between ' +
                    cardClass()
                  "
                >
                  <div class="flex min-w-0 flex-1 items-center gap-3">
                    <div
                      class="flex h-12 w-12 shrink-0 items-center
                     justify-center rounded-xl bg-current/5
                     transition-all duration-300
                     group-hover:scale-105"
                    >
                      <mat-icon
                        class="!text-2xl transition-transform duration-300
                       group-hover:scale-110"
                      >
                        play_circle
                      </mat-icon>
                    </div>

                    <div class="min-w-0 flex-1">
                      <p class="break-words text-sm font-bold sm:text-base">
                        Event Promotional Video
                      </p>

                      <p
                        class="mt-1 max-w-full break-all text-xs
                       leading-relaxed opacity-65
                       sm:break-words"
                      >
                        {{ data.event.promoVideoUrl }}
                      </p>
                    </div>
                  </div>

                  <a
                    [href]="data.event.promoVideoUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="group/button inline-flex min-h-11 w-full
                   shrink-0 items-center justify-center gap-2
                   rounded-xl border border-current/20
                   px-5 py-2.5 text-xs font-bold
                   transition-all duration-300
                   hover:-translate-y-0.5
                   hover:border-current/40
                   hover:bg-current/5 hover:shadow-md
                   active:scale-[0.97]
                   md:w-auto"
                  >
                    Watch Video

                    <mat-icon
                      class="!text-base transition-transform duration-300
                     group-hover/button:translate-x-0.5"
                    >
                      open_in_new
                    </mat-icon>
                  </a>
                </div>
              }
            </div>
          }
        </section>

        <!-- DYNAMIC LANDING PAGE SECTIONS -->
        <div
          class="w-full max-w-7xl mx-auto min-w-0 px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16 lg:space-y-20 pb-14 sm:pb-18 lg:pb-24"
        >
          @for (sec of visibleSections(); track sec.id) {
            <section
              [id]="'section-' + sec.id"
              [class]="'pt-8 sm:pt-10 lg:pt-14 border-t ' + dividerClass()"
            >
              <div class="max-w-3xl mb-6 sm:mb-8 lg:mb-10">
                <h2
                  class="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight"
                >
                  {{ sec.title }}
                </h2>
                @if (sec.subtitle) {
                  <p
                    class="text-sm sm:text-base lg:text-lg opacity-70 mt-2.5 sm:mt-3 leading-relaxed max-w-2xl"
                  >
                    {{ sec.subtitle }}
                  </p>
                }
              </div>

              @switch (sec.type) {
                @case ("about") {
                  <div
                    class="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 xl:gap-12 items-center"
                  >
                    <div
                      [class]="
                        sec.imageUrl
                          ? 'lg:col-span-7 min-w-0'
                          : 'lg:col-span-12 min-w-0'
                      "
                    >
                      <p
                        class="text-sm sm:text-base lg:text-lg leading-7 sm:leading-8 opacity-90 whitespace-pre-line"
                      >
                        {{ sec.content }}
                      </p>
                    </div>
                    @if (sec.imageUrl) {
                      <div class="lg:col-span-5 min-w-0">
                        <img
                          [src]="sec.imageUrl"
                          [alt]="sec.title"
                          referrerpolicy="no-referrer"
                          class="w-full aspect-[4/3] md:aspect-[16/10] lg:aspect-[4/3] object-cover rounded-2xl sm:rounded-3xl border border-black/10 shadow-lg transition-transform duration-500 hover:scale-[1.02]"
                        />
                      </div>
                    }
                  </div>
                }
                @case ("schedule") {
                  @if (sec.content) {
                    <p class="text-sm opacity-80 mb-5 sm:mb-6 leading-relaxed">
                      {{ sec.content }}
                    </p>
                  }
                  <div class="space-y-3">
                    @for (item of sec.scheduleItems || []; track $index) {
                      <div
                        [class]="
                          'p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-3xl border flex flex-col sm:flex-row gap-3 sm:gap-5 lg:gap-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ' +
                          cardClass()
                        "
                      >
                        <div
                          class="sm:w-32 lg:w-40 shrink-0 text-xs font-bold opacity-70 tabular-nums pt-1 flex items-center gap-2"
                        >
                          <mat-icon class="!text-base">schedule</mat-icon>
                          {{ item.time }}
                        </div>
                        <div class="min-w-0 flex-1 space-y-1.5">
                          <h3 class="text-base sm:text-lg font-bold">
                            {{ item.title }}
                          </h3>
                          @if (item.speaker) {
                            <p class="text-xs font-semibold opacity-70">
                              {{ item.speaker }}
                            </p>
                          }
                          @if (item.description) {
                            <p class="text-sm opacity-80 leading-relaxed">
                              {{ item.description }}
                            </p>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }
                @case ("speakers") {
                  <div
                    class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6"
                  >
                    @for (sp of sec.speakers || []; track $index) {
                      <div
                        [class]="
                          'p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-3xl border space-y-4 sm:space-y-5 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 ' +
                          cardClass()
                        "
                      >
                        <div class="flex items-center gap-4">
                          @if (sp.photoUrl) {
                            <img
                              [src]="sp.photoUrl"
                              [alt]="sp.name"
                              referrerpolicy="no-referrer"
                              class="w-14 h-14 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl object-cover border border-black/10 shrink-0"
                            />
                          } @else {
                            <div
                              class="w-14 h-14 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-slate-800 text-white flex items-center justify-center text-xl font-bold shrink-0"
                            >
                              {{ sp.name.slice(0, 1).toUpperCase() }}
                            </div>
                          }
                          <div class="min-w-0">
                            <h3 class="text-base font-bold truncate">
                              {{ sp.name }}
                            </h3>
                            <p class="text-xs opacity-70 mt-1">{{ sp.role }}</p>
                          </div>
                        </div>
                        @if (sp.bio) {
                          <p class="text-sm opacity-80 leading-relaxed">
                            {{ sp.bio }}
                          </p>
                        }
                      </div>
                    }
                  </div>
                }
                @case ("sponsors") {
                  <div
                    class="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-5"
                  >
                    @for (spon of sec.sponsors || []; track $index) {
                      <div
                        [class]="
                          'p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-3xl border hover:-translate-y-1 hover:shadow-lg transition-all duration-300 ' +
                          cardClass()
                        "
                      >
                        <p
                          class="text-xs font-semibold opacity-60 uppercase tracking-wider"
                        >
                          {{ spon.tier || "Partner" }}
                        </p>
                        <h3 class="text-base font-bold mt-2">
                          {{ spon.name }}
                        </h3>
                        @if (spon.websiteUrl) {
                          <a
                            [href]="spon.websiteUrl"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="inline-flex items-center gap-1.5 text-xs underline opacity-75 hover:opacity-100 mt-3"
                          >
                            Visit website
                            <mat-icon class="!text-sm">open_in_new</mat-icon>
                          </a>
                        }
                      </div>
                    }
                  </div>
                }
                @case ("venue") {
                  <div
                    [class]="
                      'p-5 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl border grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 lg:gap-10 ' +
                      cardClass()
                    "
                  >
                    <div class="space-y-3 min-w-0">
                      <div class="flex items-center gap-2 opacity-60">
                        <mat-icon>location_on</mat-icon>
                        <p class="text-xs font-bold uppercase tracking-wider">
                          Venue / Access Details
                        </p>
                      </div>
                      <p class="text-sm sm:text-base font-bold break-words">
                        {{ sec.venueAddress || data.event.venueOrLocation }}
                      </p>
                      @if (sec.content) {
                        <p class="text-sm opacity-80 leading-relaxed">
                          {{ sec.content }}
                        </p>
                      }
                    </div>
                    <div class="space-y-3 min-w-0">
                      <div class="flex items-center gap-2 opacity-60">
                        <mat-icon>info</mat-icon>
                        <p class="text-xs font-bold uppercase tracking-wider">
                          Attendee Notes
                        </p>
                      </div>
                      <p class="text-sm opacity-80 leading-relaxed">
                        {{
                          sec.venueNotes ||
                            "Arrive 15 minutes early for check-in."
                        }}
                      </p>
                    </div>
                  </div>
                }
                @case ("faqs") {
                  <div
                    class="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3 sm:gap-4 sm:gap-4 lg:gap-5"
                  >
                    @for (faq of sec.faqs || []; track $index) {
                      <div
                        [class]="
                          'p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-3xl border space-y-3.5 hover:shadow-md transition-shadow duration-300 ' +
                          cardClass()
                        "
                      >
                        <div class="flex items-start gap-3">
                          <mat-icon class="opacity-60 shrink-0"
                            >help_outline</mat-icon
                          >
                          <h3 class="text-sm sm:text-base font-bold min-w-0">
                            {{ faq.question }}
                          </h3>
                        </div>
                        <p class="text-sm opacity-80 leading-relaxed pl-8">
                          {{ faq.answer }}
                        </p>
                      </div>
                    }
                  </div>
                }
                @case ("contact") {
                  <div
                    [class]="
                      'p-5 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7 lg:gap-8 ' +
                      cardClass()
                    "
                  >
                    <div class="min-w-0">
                      <p
                        class="text-xs font-bold opacity-60 uppercase tracking-wider"
                      >
                        Organizer
                      </p>
                      <p class="text-sm font-semibold mt-2 break-words">
                        {{ data.event.organizerDetails }}
                      </p>
                    </div>
                    <div class="min-w-0">
                      <p
                        class="text-xs font-bold opacity-60 uppercase tracking-wider"
                      >
                        Direct Contact
                      </p>
                      <p class="text-sm font-semibold mt-2 break-words">
                        {{ sec.contactEmail || data.event.contactInformation }}
                      </p>
                      @if (sec.contactPhone) {
                        <p class="text-xs opacity-75 mt-1 tabular-nums">
                          {{ sec.contactPhone }}
                        </p>
                      }
                    </div>
                    <div class="min-w-0">
                      <p
                        class="text-xs font-bold opacity-60 uppercase tracking-wider"
                      >
                        Support Hours
                      </p>
                      <p class="text-sm font-semibold mt-2">
                        {{ sec.contactHours || "Mon–Fri, 09:00–17:00" }}
                      </p>
                    </div>
                  </div>
                }
              }
            </section>
          }

          <!-- REGISTRATION SECTION -->
          <section
            id="register-section"
            [class]="'pt-10 sm:pt-14 lg:pt-20 border-t ' + dividerClass()"
          >
            <div class="max-w-3xl mx-auto min-w-0 w-full">
              <div class="text-center mb-8 sm:mb-10 lg:mb-12">
                <div
                  class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl mx-auto flex items-center justify-center mb-4"
                  [style.background-color]="
                    data.landingPage.theme.primaryColor + '18'
                  "
                >
                  <mat-icon class="!text-2xl" [style.color]="accentTextColor()"
                    >confirmation_number</mat-icon
                  >
                </div>

                <h2
                  class="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight"
                >
                  Event Registration
                </h2>

                <p class="text-sm sm:text-base opacity-70 mt-3 leading-relaxed">
                  All tickets are free. Select an available ticket category and
                  complete the organizer's registration form.
                </p>
              </div>

              @if (!data.registrationEligibility.isOpen && !previewMode()) {
                <div
                  [class]="
                    'p-5 sm:p-7 lg:p-9 rounded-2xl sm:rounded-3xl border text-center space-y-3 sm:space-y-4 shadow-sm ' +
                    cardClass()
                  "
                >
                  <div
                    class="w-12 h-12 rounded-full bg-current/5 mx-auto flex items-center justify-center"
                  >
                    <mat-icon class="!text-2xl">event_busy</mat-icon>
                  </div>
                  <h3 class="text-lg font-bold">
                    Registration Currently Unavailable
                  </h3>
                  <p class="text-sm opacity-75">
                    {{ data.registrationEligibility.reason }}
                  </p>
                </div>
              } @else {
                <form
                  (submit)="onSubmitRegistration($event)"
                  [class]="
                    'p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl border shadow-sm space-y-7 sm:space-y-9 transition-shadow duration-300 ' +
                    cardClass()
                  "
                >
                  <!-- TICKET CATEGORY -->
                  <div class="space-y-4">
                    <div class="flex items-center gap-3">
                      <span
                        class="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0"
                        [style.background-color]="
                          data.landingPage.theme.primaryColor
                        "
                      >
                        1
                      </span>
                      <div class="min-w-0">
                        <h3 class="text-sm sm:text-base font-bold">
                          Select Ticket Category
                        </h3>
                        <p class="text-xs opacity-65 mt-0.5">
                          Choose your preferred ticket. All tickets are free.
                        </p>
                      </div>
                    </div>

                    <div
                      class="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3 sm:gap-4"
                    >
                      @for (tkt of data.tickets; track tkt.id) {
                        <button
                          type="button"
                          [disabled]="tkt.remainingCount <= 0 && !previewMode()"
                          (click)="selectTicket(tkt.id)"
                          [class]="
                            selectedTicketId() === tkt.id
                              ? 'text-left w-full min-w-0 p-4 sm:p-5 rounded-2xl border-2 transition-all duration-300 shadow-sm hover:shadow-md ' +
                                selectedTicketBorder()
                              : 'text-left w-full min-w-0 p-4 sm:p-5 rounded-2xl border border-current/15 hover:border-current/40 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-45 disabled:cursor-not-allowed disabled:transform-none'
                          "
                        >
                          <div class="flex items-center justify-between gap-3">
                            <span
                              class="text-sm font-bold min-w-0 break-words"
                              >{{ tkt.name }}</span
                            >
                            <span
                              class="text-xs font-bold px-2.5 py-1 rounded-full bg-current/5 tabular-nums shrink-0"
                            >
                              @if (tkt.remainingCount > 0) {
                                {{ tkt.remainingCount }} left
                              } @else {
                                Full
                              }
                            </span>
                          </div>

                          @if (tkt.description) {
                            <p class="text-xs opacity-70 mt-2 leading-relaxed">
                              {{ tkt.description }}
                            </p>
                          }

                          <div
                            class="flex items-center justify-between mt-4 pt-3 border-t border-current/10"
                          >
                            <span class="text-xs opacity-65">Admission</span>
                            <span class="text-sm font-extrabold">FREE</span>
                          </div>
                        </button>
                      }
                    </div>

                    @if (ticketError()) {
                      <p class="text-xs text-rose-500 font-medium">
                        {{ ticketError() }}
                      </p>
                    }
                  </div>

                  <!-- PARTICIPANT INFORMATION -->
                  <div class="space-y-5 pt-6 border-t border-current/10">
                    <div class="flex items-center gap-3 mb-5">
                      <span
                        class="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0"
                        [style.background-color]="
                          data.landingPage.theme.primaryColor
                        "
                      >
                        2
                      </span>
                      <div class="min-w-0">
                        <h3 class="text-sm sm:text-base font-bold">
                          Participant Information
                        </h3>
                        <p class="text-xs opacity-65 mt-0.5">
                          Fill in the required details below.
                        </p>
                      </div>
                    </div>

                    @for (field of sortedFields(); track field.id) {
                      <div class="space-y-2 min-w-0">
                        <label
                          [for]="'reg-field-' + field.key"
                          class="block text-sm font-semibold"
                        >
                          {{ field.label }}
                          @if (field.required) {
                            <span class="text-rose-500 ml-0.5">*</span>
                          }
                        </label>

                        @switch (field.type) {
                          @case ("long_text") {
                            <textarea
                              [id]="'reg-field-' + field.key"
                              rows="4"
                              [value]="getStringAnswer(field.key)"
                              [placeholder]="field.placeholder"
                              (input)="
                                setFieldValue(
                                  field.key,
                                  $any($event.target).value
                                )
                              "
                              [class]="inputClass()"
                            ></textarea>
                          }
                          @case ("dropdown") {
                            <select
                              [id]="'reg-field-' + field.key"
                              [value]="getStringAnswer(field.key)"
                              (change)="
                                setFieldValue(
                                  field.key,
                                  $any($event.target).value
                                )
                              "
                              [class]="inputClass()"
                            >
                              <option value="">Select an option</option>
                              @for (opt of field.options; track opt) {
                                <option [value]="opt">{{ opt }}</option>
                              }
                            </select>
                          }
                          @case ("radio") {
                            <div class="space-y-3 pt-2">
                              @for (opt of field.options; track opt) {
                                <label
                                  class="flex items-center gap-3 text-sm cursor-pointer min-h-10"
                                >
                                  <input
                                    type="radio"
                                    [name]="'radio-' + field.key"
                                    [value]="opt"
                                    [checked]="
                                      getStringAnswer(field.key) === opt
                                    "
                                    (change)="setFieldValue(field.key, opt)"
                                    class="w-4 h-4 accent-current shrink-0"
                                  />
                                  <span class="min-w-0">{{ opt }}</span>
                                </label>
                              }
                            </div>
                          }
                          @case ("checkbox") {
                            <div class="space-y-3 pt-2">
                              @for (opt of field.options; track opt) {
                                <label
                                  class="flex items-center gap-3 text-sm cursor-pointer min-h-10"
                                >
                                  <input
                                    type="checkbox"
                                    [checked]="isCheckedOption(field.key, opt)"
                                    (change)="
                                      toggleCheckboxOption(
                                        field.key,
                                        opt,
                                        $any($event.target).checked
                                      )
                                    "
                                    class="w-4 h-4 rounded accent-current shrink-0"
                                  />
                                  <span class="min-w-0">{{ opt }}</span>
                                </label>
                              }
                            </div>
                          }
                          @case ("file_upload") {
                            <div
                              class="p-4 sm:p-5 rounded-2xl border border-dashed border-current/20 min-w-0 transition-colors hover:border-current/40"
                            >
                              <input
                                type="file"
                                [id]="'reg-field-' + field.key"
                                accept=".pdf,.png,.jpg,.jpeg,.webp"
                                (change)="onFormFileSelected(field.key, $event)"
                                class="block w-full min-w-0 text-xs"
                              />

                              @if (uploadingFieldKey() === field.key) {
                                <p class="text-xs opacity-70 mt-2">
                                  Uploading...
                                </p>
                              } @else if (fileName(field.key)) {
                                <p
                                  class="text-xs opacity-80 mt-2 flex items-center gap-1.5 break-all"
                                >
                                  <mat-icon class="!text-sm shrink-0"
                                    >check_circle</mat-icon
                                  >
                                  {{ fileName(field.key) }} attached
                                </p>
                              }
                            </div>
                          }
                          @default {
                            <input
                              [id]="'reg-field-' + field.key"
                              [type]="htmlInputType(field.type)"
                              [value]="getStringAnswer(field.key)"
                              [placeholder]="field.placeholder"
                              (input)="
                                setFieldValue(
                                  field.key,
                                  $any($event.target).value
                                )
                              "
                              [class]="inputClass()"
                            />
                          }
                        }
                        @if (fieldErrors()[field.key]) {
                          <p class="text-xs text-rose-500 font-medium">
                            {{ fieldErrors()[field.key] }}
                          </p>
                        }
                      </div>
                    }
                  </div>

                  <!-- SUBMISSION FEEDBACK -->
                  @if (submitError()) {
                    <div
                      class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-sm"
                    >
                      <div class="flex items-start gap-2">
                        <mat-icon class="!text-lg shrink-0"
                          >error_outline</mat-icon
                        >
                        {{ submitError() }}
                      </div>
                    </div>
                  }
                  @if (previewMode()) {
                    <div
                      class="p-4 rounded-xl border border-current/20 text-xs opacity-75 flex items-start gap-2"
                    >
                      <mat-icon class="!text-base shrink-0"
                        >visibility</mat-icon
                      >
                      Preview mode: form submission is disabled until the event
                      is published.
                    </div>
                  }

                  <button
                    type="submit"
                    [disabled]="submitting() || previewMode()"
                    [style.background-color]="
                      data.landingPage.theme.primaryColor
                    "
                    [class]="
                      'w-full min-h-12 sm:min-h-14 py-3.5 sm:py-4 px-5 sm:px-6 text-sm sm:text-base font-bold text-white flex items-center justify-center gap-2.5 rounded-xl shadow-lg hover:opacity-90 hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ' +
                      buttonRadiusClass()
                    "
                  >
                    <mat-icon class="!text-lg">confirmation_number</mat-icon>
                    <span>{{
                      submitting()
                        ? "Completing Registration..."
                        : "Complete Free  Registration"
                    }}</span>
                  </button>

                  <p class="text-center text-xs opacity-55 leading-relaxed">
                    Please review your information before submitting your
                    registration.
                  </p>
                </form>
              }
            </div>
          </section>
        </div>
        <!-- FOOTER -->

        <footer
          [class]="
            'w-full border-t px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12 ' +
            dividerClass()
          "
        >
          <div class="max-w-7xl mx-auto">
            <!-- FOOTER CONTENT -->
            <div
              class="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left"
            >
              <!--
      <p class="text-xs sm:text-sm opacity-65 leading-relaxed">
        Hosted by {{ data.organization.name }} · Powered by EventForge
      </p>
      -->

              <!--
      @if (!previewMode()) {
        <button
          type="button"
          (click)="toggleReportPanel()"
          class="inline-flex min-h-11 items-center justify-center gap-2
                 rounded-xl border border-current/15 px-4 py-2.5
                 text-xs font-semibold opacity-70
                 transition-all duration-300
                 hover:border-rose-500/40 hover:bg-rose-500/5
                 hover:text-rose-600 hover:opacity-100
                 focus-visible:outline-none focus-visible:ring-2
                 focus-visible:ring-rose-500"
        >
          <mat-icon class="!text-base">flag</mat-icon>
          Report inappropriate event
        </button>
      }
      -->
            </div>

            <!-- REPORT PANEL -->
            @if (showReportPanel() && !previewMode()) {
              <div
                class="mx-auto mt-6 w-full max-w-2xl overflow-hidden
               rounded-2xl border border-current/10
               bg-current/[0.02] shadow-sm
               transition-all duration-300
               sm:mt-8 sm:rounded-3xl"
              >
                <!-- PANEL HEADER -->
                <div
                  class="flex items-start gap-3 border-b border-current/10
                 p-4 sm:p-5 lg:p-6"
                >
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center
                   rounded-xl bg-rose-500/10 text-rose-600"
                  >
                    <mat-icon>report_problem</mat-icon>
                  </div>

                  <div class="min-w-0 flex-1">
                    <h3 class="text-sm font-bold sm:text-base">
                      Report Event to Platform Administration
                    </h3>

                    <p
                      class="mt-1 text-xs leading-relaxed opacity-60 sm:text-sm"
                    >
                      Please explain the issue so the administration team can
                      review it.
                    </p>
                  </div>
                </div>

                <!-- PANEL BODY -->
                <div class="space-y-4 p-4 sm:p-5 lg:p-6">
                  <div class="space-y-2">
                    <label
                      for="event-report-reason"
                      class="block text-xs font-semibold sm:text-sm"
                    >
                      Reason for reporting
                    </label>

                    <textarea
                      id="event-report-reason"
                      rows="4"
                      [value]="reportReason()"
                      (input)="reportReason.set($any($event.target).value)"
                      placeholder="Describe the issue with this event..."
                      [class]="
                        inputClass() +
                        ' min-h-28 w-full resize-y rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40'
                      "
                    ></textarea>
                  </div>

                  <!-- ACTION BUTTONS -->
                  <div
                    class="flex flex-col-reverse gap-2
                   sm:flex-row sm:justify-end sm:gap-3"
                  >
                    <button
                      type="button"
                      (click)="toggleReportPanel()"
                      class="inline-flex min-h-11 items-center justify-center
                     rounded-xl border border-current/15
                     px-5 py-2.5 text-xs font-semibold
                     transition-all duration-200
                     hover:bg-current/5
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-current/30 sm:min-w-28"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      (click)="submitReport()"
                      [disabled]="reportSubmitting()"
                      class="inline-flex min-h-11 items-center justify-center gap-2
                     rounded-xl bg-rose-600 px-5 py-2.5
                     text-xs font-bold text-white shadow-sm
                     transition-all duration-300
                     hover:-translate-y-0.5 hover:bg-rose-700 hover:shadow-md
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-rose-500 focus-visible:ring-offset-2
                     disabled:cursor-not-allowed disabled:opacity-50
                     disabled:transform-none sm:min-w-36"
                    >
                      @if (reportSubmitting()) {
                        <mat-icon class="!text-base">hourglass_top</mat-icon>
                        Submitting...
                      } @else {
                        <mat-icon class="!text-base">send</mat-icon>
                        Submit Report
                      }
                    </button>
                  </div>

                  <!-- FEEDBACK -->
                  @if (reportMessage()) {
                    <div
                      class="rounded-xl border border-current/10
                     bg-current/[0.03] p-3 sm:p-4"
                    >
                      <p class="text-xs font-medium leading-relaxed sm:text-sm">
                        {{ reportMessage() }}
                      </p>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </footer>
      </div>
    }
  `,
})
export class LandingRenderer {
  private readonly api = inject(ApiClient);

  readonly bundle = input<PublicEventBundle | null>(null);
  readonly previewMode = input<boolean>(false);
  readonly registered = output<RegistrationConfirmation>();

  protected readonly selectedTicketId = signal<string>("");
  protected readonly answers = signal<Record<string, unknown>>({});
  protected readonly fieldErrors = signal<Record<string, string>>({});
  protected readonly ticketError = signal<string>("");
  protected readonly submitError = signal<string>("");
  protected readonly submitting = signal(false);
  protected readonly uploadingFieldKey = signal<string | null>(null);

  protected readonly showReportPanel = signal(false);
  protected readonly reportReason = signal("");
  protected readonly reportSubmitting = signal(false);
  protected readonly reportMessage = signal("");

  protected readonly visibleSections = computed<LandingSection[]>(() => {
    const lp = this.bundle()?.landingPage;
    if (!lp) return [];
    return [...lp.sections]
      .filter((s) => s.isVisible !== false)
      .sort((a, b) => a.order - b.order);
  });

  protected readonly sortedFields = computed<RegistrationFormField[]>(() => {
    const schema = this.bundle()?.formSchema;
    if (!schema) return [];
    return [...schema.fields].sort((a, b) => a.order - b.order);
  });

  protected readonly isDarkTheme = computed(() => {
    const lp = this.bundle()?.landingPage;
    return (
      lp?.templateKey === "modern_dark" || lp?.theme.backgroundStyle === "dark"
    );
  });

  /**
   * WHAT:  CSS classes for the page background/font by theme.
   * WHY:   Template theming.
   * WHERE: Template.
   */
  protected wrapperClass(): string {
    const lp = this.bundle()?.landingPage;
    if (this.isDarkTheme()) {
      return "min-h-screen bg-slate-950 text-slate-100";
    }
    if (lp?.theme.backgroundStyle === "soft") {
      return "min-h-screen bg-slate-100 text-slate-900";
    }
    return "min-h-screen bg-white text-slate-900";
  }

  /**
   * WHAT:  Header styling by theme.
   * WHY:   Template theming.
   * WHERE: Template.
   */
  protected headerClass(): string {
    return this.isDarkTheme()
      ? "border-b border-slate-800 bg-slate-950/90 backdrop-blur sticky top-0 z-20"
      : "border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-20";
  }

  /**
   * WHAT:  Card styling by theme.
   * WHY:   Template theming.
   * WHERE: Template.
   */
  protected cardClass(): string {
    return this.isDarkTheme()
      ? "bg-slate-900 border-slate-800 text-slate-100"
      : "bg-slate-50 border-slate-200 text-slate-900";
  }

  /**
   * WHAT:  Divider styling.
   * WHY:   Template theming.
   * WHERE: Template.
   */
  protected dividerClass(): string {
    return this.isDarkTheme() ? "border-slate-800" : "border-slate-200";
  }

  /**
   * WHAT:  Highlight of the chosen ticket.
   * WHY:   Visual feedback.
   * WHERE: Ticket cards.
   */
  protected selectedTicketBorder(): string {
    return this.isDarkTheme()
      ? "border-sky-400 bg-slate-800"
      : "border-slate-900 bg-white";
  }

  /**
   * WHAT:  Input styling by theme.
   * WHY:   Template theming.
   * WHERE: Form inputs.
   */
  protected inputClass(): string {
    return this.isDarkTheme()
      ? "w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-sky-400"
      : "w-full px-3.5 py-2.5 text-sm rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-slate-900";
  }

  /**
   * WHAT:  Button shape (rounded/sharp/soft).
   * WHY:   Theme option.
   * WHERE: Buttons.
   */
  protected buttonRadiusClass(): string {
    const style = this.bundle()?.landingPage.theme.buttonStyle;
    if (style === "sharp") return "rounded-none";
    if (style === "soft") return "rounded-2xl";
    return "rounded-lg";
  }

  /**
   * WHAT:  Readable text colour on the accent colour.
   * WHY:   Contrast.
   * WHERE: Buttons.
   */
  protected accentTextColor(): string {
    return this.isDarkTheme()
      ? "#38bdf8"
      : this.bundle()?.landingPage.theme.primaryColor || "#0f172a";
  }

  /**
   * WHAT:  CSS font stack for the chosen font.
   * WHY:   Theme option.
   * WHERE: Wrapper.
   */
  protected fontStack(): string {
    const font = this.bundle()?.landingPage.theme.fontFamily || "Outfit";
    if (font === "Playfair Display")
      return `'Playfair Display', Georgia, serif`;
    return `'${font}', 'Plus Jakarta Sans', sans-serif`;
  }

  /**
   * WHAT:  Maps a form field type to an HTML input type.
   * WHY:   email/tel/number/date.
   * WHERE: Form inputs.
   */
  protected htmlInputType(type: string): string {
    if (type === "email") return "email";
    if (type === "phone") return "tel";
    if (type === "number") return "number";
    if (type === "date") return "date";
    return "text";
  }

  /**
   * WHAT:  Selects a ticket category.
   * WHY:   Registration needs a ticket id.
   * WHERE: Ticket cards.
   */
  protected selectTicket(id: string): void {
    this.selectedTicketId.set(id);
    this.ticketError.set("");
  }

  /**
   * WHAT:  Reads a text answer by field key.
   * WHY:   Form binding.
   * WHERE: Inputs.
   */
  protected getStringAnswer(key: string): string {
    const val = this.answers()[key];
    return val === undefined || val === null || typeof val === "object"
      ? ""
      : String(val);
  }

  /** Name of the file attached to a file field, or '' when none (file answers are objects, not strings). */
  protected fileName(key: string): string {
    const val = this.answers()[key] as { name?: string } | undefined;
    return val && typeof val === "object" && typeof val.name === "string"
      ? val.name
      : "";
  }

  /**
   * WHAT:  Stores an answer by field key.
   * WHY:   Answers are sent keyed by field key.
   * WHERE: Inputs.
   */
  protected setFieldValue(key: string, value: unknown): void {
    this.answers.update((prev) => ({ ...prev, [key]: value }));
    this.fieldErrors.update((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  /**
   * WHAT:  Whether a checkbox option is selected.
   * WHY:   Checkbox groups.
   * WHERE: Template.
   */
  protected isCheckedOption(key: string, option: string): boolean {
    const val = this.answers()[key];
    return Array.isArray(val) && val.includes(option);
  }

  /**
   * WHAT:  Adds/removes an option.
   * WHY:   Checkbox groups.
   * WHERE: Template.
   */
  protected toggleCheckboxOption(
    key: string,
    option: string,
    checked: boolean,
  ): void {
    const current = this.answers()[key];
    const arr = Array.isArray(current) ? [...current] : [];
    const next = checked
      ? arr.includes(option)
        ? arr
        : [...arr, option]
      : arr.filter((o) => o !== option);
    this.setFieldValue(key, next);
  }

  /**
   * WHAT:  Uploads a file field.
   * WHY:   Needs an organization token; not usable by visitors yet.
   * WHERE: File input.
   */
  protected async onFormFileSelected(key: string, event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;
    const slug = this.bundle()?.event.slug;
    const field = this.sortedFields().find((f) => f.key === key);
    const maxMb = Math.min(field?.validationRules?.maxFileSizeMb ?? 5, 5);
    // Same rules as the server (which checks again): PNG/JPEG/WebP/PDF within the size limit.
    if (
      !["image/png", "image/jpeg", "image/webp", "application/pdf"].includes(
        file.type,
      )
    ) {
      this.fieldErrors.update((prev) => ({
        ...prev,
        [key]: "Only PNG, JPEG, WebP or PDF files are allowed.",
      }));
      inputEl.value = "";
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      this.fieldErrors.update((prev) => ({
        ...prev,
        [key]: `File is too large. Maximum size is ${maxMb} MB.`,
      }));
      inputEl.value = "";
      return;
    }
    if (!slug || this.previewMode()) return;
    this.uploadingFieldKey.set(key);
    try {
      const uploaded = await this.api.uploadPublicFormFile(slug, key, file);
      this.setFieldValue(key, uploaded.file);
    } catch (err) {
      this.fieldErrors.update((prev) => ({
        ...prev,
        [key]: extractApiErrorMessage(err, "File upload failed."),
      }));
    } finally {
      this.uploadingFieldKey.set(null);
    }
  }

  /**
   * WHAT:  Validates and POSTs the registration; emits the confirmation.
   * WHY:   Core public action.
   * WHERE: Form submit.
   */
  protected async onSubmitRegistration(event: Event): Promise<void> {
    event.preventDefault();
    if (this.previewMode() || this.submitting()) return;

    const data = this.bundle();
    if (!data) return;

    const chosenTicket =
      this.selectedTicketId() ||
      (data.tickets.length === 1 && data.tickets[0].remainingCount > 0
        ? data.tickets[0].id
        : "");

    if (!chosenTicket) {
      this.ticketError.set("Please choose an available ticket category.");
      return;
    }

    const errors: Record<string, string> = {};
    const currentAnswers = this.answers();
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const phoneRe = /^[+\d][\d\s\-().]{6,19}$/;

    for (const field of this.sortedFields()) {
      const val = currentAnswers[field.key];
      const empty =
        val === undefined ||
        val === null ||
        (typeof val === "string" && val.trim() === "") ||
        (Array.isArray(val) && val.length === 0);
      if (field.required && empty) {
        errors[field.key] = `${field.label} is required.`;
        continue;
      }
      if (!empty && field.type === "file_upload" && !this.fileName(field.key)) {
        errors[field.key] = "Upload the file again.";
      }
      if (!empty && typeof val === "string") {
        const rules = field.validationRules ?? {};
        const text = val.trim();
        if (field.type === "email" && !emailRe.test(text)) {
          errors[field.key] = "Enter a valid email address.";
        } else if (field.type === "phone" && !phoneRe.test(text)) {
          errors[field.key] = "Enter a valid phone number.";
        } else if (field.type === "date" && Number.isNaN(Date.parse(text))) {
          errors[field.key] = "Enter a valid date.";
        } else if (field.type === "number") {
          const num = Number(text);
          if (!Number.isFinite(num))
            errors[field.key] = "Enter a valid number.";
          else if (typeof rules.minValue === "number" && num < rules.minValue)
            errors[field.key] =
              `${field.label} must be at least ${rules.minValue}.`;
          else if (typeof rules.maxValue === "number" && num > rules.maxValue)
            errors[field.key] =
              `${field.label} must be at most ${rules.maxValue}.`;
        } else if (field.type === "short_text" || field.type === "long_text") {
          if (
            typeof rules.minLength === "number" &&
            text.length < rules.minLength
          )
            errors[field.key] =
              `${field.label} must be at least ${rules.minLength} characters.`;
          else if (
            typeof rules.maxLength === "number" &&
            text.length > rules.maxLength
          )
            errors[field.key] =
              `${field.label} must be at most ${rules.maxLength} characters.`;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      this.fieldErrors.set(errors);
      this.submitError.set("Please complete all required fields accurately.");
      return;
    }

    this.submitting.set(true);
    this.submitError.set("");
    this.fieldErrors.set({});

    try {
      const res = await this.api.submitRegistration(data.event.slug, {
        ticketCategoryId: chosenTicket,
        answers: currentAnswers,
      });
      this.registered.emit(res.confirmation);
    } catch (err) {
      this.submitError.set(extractApiErrorMessage(err, "Registration failed."));
      const serverFieldErrs = extractFieldErrors(err);
      if (Object.keys(serverFieldErrs).length > 0) {
        this.fieldErrors.set(serverFieldErrs);
      }
    } finally {
      this.submitting.set(false);
    }
  }

  /**
   * WHAT:  Opens/closes the report panel.
   * WHY:   UI state.
   * WHERE: Button.
   */
  protected toggleReportPanel(): void {
    this.showReportPanel.update((v) => !v);
    this.reportMessage.set("");
  }

  /**
   * WHAT:  POST /public/events/:slug/report.
   * WHY:   Visitors can flag an event.
   * WHERE: Report form.
   */
  protected async submitReport(): Promise<void> {
    const slug = this.bundle()?.event.slug;
    if (!slug || !this.reportReason().trim()) return;
    this.reportSubmitting.set(true);
    try {
      await this.api.reportPublicEvent(slug, this.reportReason().trim(), "");
      this.reportMessage.set(
        "Thank you. Your report has been recorded for platform review.",
      );
      this.reportReason.set("");
    } catch (err) {
      this.reportMessage.set(extractApiErrorMessage(err));
    } finally {
      this.reportSubmitting.set(false);
    }
  }
}
