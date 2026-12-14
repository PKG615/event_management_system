import { ChangeDetectionStrategy, Component, computed, inject, input,output,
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
          [class]="
            'sticky top-0 z-50 w-full border-b border-orange-100 ' +
            'bg-white/95 shadow-sm shadow-stone-900/[0.04] backdrop-blur-xl ' +
            headerClass()
          "
        >
          <div class="mx-auto w-full max-w-7xl px-3 sm:px-5 md:px-6 lg:px-8">
            <div
              class="flex min-h-16 items-center justify-between gap-2
             sm:min-h-[72px] sm:gap-5 lg:min-h-[76px]"
            >
              <!-- ORGANIZATION BRANDING -->
              <div
                class="flex min-w-0 flex-1 items-center gap-2
               sm:gap-3 lg:flex-none"
              >
                @if (data.event.eventLogoUrl || data.organization.logoUrl) {
                  <img
                    [src]="data.event.eventLogoUrl || data.organization.logoUrl"
                    [alt]="data.organization.name"
                    referrerpolicy="no-referrer"
                    class="h-9 w-9 shrink-0 rounded-xl
                   border border-orange-100 bg-orange-50
                   object-cover shadow-sm
                   sm:h-10 sm:w-10"
                  />
                }

                <span
                  class="max-w-[145px] truncate text-sm font-bold
                 tracking-tight text-stone-900
                 sm:max-w-[220px] sm:text-base
                 lg:max-w-none lg:text-lg"
                >
                  {{ data.organization.name }}
                </span>
              </div>

              <!-- DESKTOP NAVIGATION -->
              <nav
                class="hidden flex-1 items-center justify-center
               gap-5 text-sm font-semibold text-stone-600
               lg:flex xl:gap-7"
                aria-label="Main navigation"
              >
                @for (sec of visibleSections(); track sec.id) {
                  <a
                    [href]="'#section-' + sec.id"
                    class="relative whitespace-nowrap py-2
                   transition-colors duration-200
                   hover:text-orange-600
                   after:absolute after:bottom-0 after:left-0
                   after:h-0.5 after:w-0 after:rounded-full
                   after:bg-orange-500
                   after:transition-all after:duration-200
                   hover:after:w-full
                   focus-visible:outline-none
                   focus-visible:text-orange-600"
                  >
                    {{ sec.title }}
                  </a>
                }
              </nav>

              <!-- REGISTRATION BUTTON -->
              <a
                href="#register-section"
                [style.background-color]="data.landingPage.theme.primaryColor"
                [class]="
                  'inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 ' +
                  'rounded-xl px-3 py-2 text-[11px] font-bold text-white ' +
                  'shadow-md shadow-orange-900/10 transition-all duration-300 ' +
                  'hover:-translate-y-0.5 hover:shadow-lg hover:shadow-orange-900/15 hover:brightness-105 ' +
                  'active:scale-95 focus-visible:outline-none focus-visible:ring-2 ' +
                  'focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white ' +
                  'sm:min-h-11 sm:gap-2 sm:px-5 sm:text-sm ' +
                  buttonRadiusClass()
                "
              >
                <span > <a href="registationstar"> Register Free </a></span>

                <mat-icon
                  class="!h-4 !w-4 !text-base transition-transform duration-300
                 group-hover:translate-x-1"
                >
                  arrow_forward
                </mat-icon>
              </a>
            </div>
          </div>
        </header>

        <!-- HERO SECTION -->

        <section
          class="relative mx-auto w-full min-w-0 max-w-7xl overflow-hidden rounded-2xl
         border border-orange-100  bg-white
         px-3 py-8  shadow-sm shadow-stone-900/[0.03]
         sm:px-5 sm:py-10
         md:px-6 md:py-12
         lg:px-8 lg:py-14
         xl:py-16"
        >
          @if (data.landingPage.templateKey === "minimal_clean") {
            <div
              class="mx-auto flex w-full min-w-0 max-w-4xl
         flex-col items-center text-center text-stone-800"
            >
              <!-- EVENT META -->
              <div
                class="mb-5 flex w-full flex-wrap items-center justify-center
           gap-x-2 gap-y-2 text-[11px] font-semibold
           text-stone-500 tabular-nums
           sm:mb-6 sm:text-xs
           md:mb-7 md:text-sm
           motion-safe:animate-[fade-up_700ms_ease-out_both]"
              >
                <span
                  class="rounded-full border border-orange-200
             bg-orange-50 px-3 py-1.5 text-orange-700
             transition-all duration-300
             hover:border-orange-300 hover:bg-orange-100"
                >
                  {{ data.event.category }}
                </span>

                <span aria-hidden="true" class="text-orange-300">·</span>
                <span>{{ data.event.eventDate }}</span>

                <span aria-hidden="true" class="text-orange-300">·</span>
                <span class="break-words">
                  {{ data.event.startTime }} – {{ data.event.endTime }}
                </span>

                <span aria-hidden="true" class="text-orange-300">·</span>
                <span>
                  {{ data.event.mode === "online" ? "Online" : "In-Person" }}
                </span>
              </div>

              <!-- HEADING -->
              <h1
                class="w-full break-words text-3xl font-extrabold
           leading-[1.12] tracking-tight text-stone-900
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
           text-sm font-normal leading-7 text-stone-600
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
                    'px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-900/10 ' +
                    'transition-all duration-300 ease-out ' +
                    'hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-900/15 hover:brightness-105 ' +
                    'active:translate-y-0 active:scale-[0.97] ' +
                    'focus-visible:outline-none focus-visible:ring-2 ' +
                    'focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white ' +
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
                  class="text-center text-xs font-medium leading-relaxed
             text-stone-500 tabular-nums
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
               bg-orange-100/70 opacity-70 blur-xl
               transition-all duration-500
               group-hover:opacity-100 group-hover:blur-2xl
               sm:-inset-2 sm:rounded-3xl"
                  ></div>

                  <img
                    [src]="data.event.bannerUrl"
                    [alt]="data.landingPage.heading"
                    referrerpolicy="no-referrer"
                    class="relative aspect-[4/3] w-full
               rounded-2xl border border-orange-100
               bg-orange-50 object-cover
               shadow-xl shadow-stone-900/10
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
         text-stone-800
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
                      class="h-1 w-7 rounded-full bg-orange-500"
                      [style.background-color]="
                        data.landingPage.theme.primaryColor
                      "
                    ></span>

                    <span
                      class="text-[10px] font-bold uppercase tracking-[0.22em]
                 text-orange-700 sm:text-xs"
                    >
                      Discover the Experience
                    </span>
                  </div>

                  <!-- EVENT META -->
                  <div
                    class="flex flex-wrap items-center gap-x-2 gap-y-2
               text-[11px] font-medium text-stone-500
               tabular-nums sm:text-xs md:text-sm
               motion-safe:animate-[fade-up_700ms_100ms_ease-out_both]"
                  >
                    <span
                      class="rounded-full border border-orange-200
                 bg-orange-50 px-3 py-1.5 font-semibold
                 text-orange-700 transition-all duration-300
                 hover:border-orange-300 hover:bg-orange-100"
                    >
                      {{ data.event.category }}
                    </span>

                    <span aria-hidden="true" class="text-orange-300">·</span>
                    <span>{{ data.event.eventDate }}</span>

                    <span aria-hidden="true" class="text-orange-300">·</span>
                    <span class="break-words">
                      {{ data.event.startTime }} – {{ data.event.endTime }}
                    </span>

                    <span aria-hidden="true" class="text-orange-300">·</span>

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
                 leading-[1.1] tracking-tight text-stone-900
                 [text-wrap:balance]
                 min-[390px]:text-4xl
                 sm:text-5xl md:text-6xl xl:text-7xl
                 motion-safe:animate-[fade-up_800ms_150ms_ease-out_both]"
                    >
                      {{ data.landingPage.heading }}
                    </h1>

                    <!-- ACCENT LINE -->
                    <div
                      class="h-1 w-12 rounded-full bg-orange-500 sm:w-16"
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
                      class="text-sm leading-7 text-stone-600
                 sm:text-base sm:leading-8 md:text-lg"
                    >
                      {{ data.landingPage.description }}
                    </p>

                    <p
                      class="text-xs leading-relaxed text-stone-500 sm:text-sm"
                    >
                      Be part of the experience, connect with others, and make
                      meaningful moments throughout this event.
                    </p>
                  </div>
                </div>

                <!-- HIGHLIGHTS -->
                @if (data.landingPage.highlights.length > 0) {
                  <div class="space-y-3">
                    <p
                      class="text-[10px] font-bold uppercase tracking-[0.18em]
                 text-stone-500 sm:text-xs"
                    >
                      What to expect
                    </p>

                    <ul
                      class="grid min-w-0 grid-cols-1 gap-3
                 sm:grid-cols-2 sm:gap-4"
                    >
                      @for (hl of data.landingPage.highlights; track hl) {
                        <li
                          class="group flex min-w-0 items-start gap-3
                     rounded-xl border border-orange-100
                     bg-white p-3 text-sm leading-relaxed
                     text-stone-700 shadow-sm
                     transition-all duration-300 ease-out
                     hover:-translate-y-1 hover:border-orange-200
                     hover:bg-orange-50/60 hover:shadow-md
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
                      'px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-900/10 ' +
                      'transition-all duration-300 ease-out ' +
                      'hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-900/15 hover:brightness-105 ' +
                      'active:translate-y-0 active:scale-[0.97] ' +
                      'focus-visible:outline-none focus-visible:ring-2 ' +
                      'focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white ' +
                      'sm:w-auto sm:min-w-48 sm:px-7 ' +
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
                 rounded-full border border-orange-200
                 bg-orange-50 text-orange-600"
                    >
                      <mat-icon class="!text-lg">
                        confirmation_number
                      </mat-icon>
                    </span>

                    <div class="min-w-0">
                      <p
                        class="text-xs font-bold text-stone-800 tabular-nums sm:text-sm"
                      >
                        {{ data.event.remainingSeats }} /
                        {{ data.event.maxRegistrations }} seats left
                      </p>

                      <p class="mt-0.5 text-[10px] text-stone-500 sm:text-xs">
                        Check availability and register
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- HERO IMAGE -->
              <div
                class="group relative min-w-0 w-full
           lg:col-span-5
           motion-safe:animate-[fade-up_900ms_200ms_ease-out_both]"
              >
                @if (data.event.bannerUrl) {
                  <div
                    class="relative aspect-[4/3] w-full overflow-hidden
               rounded-2xl border border-orange-100
               bg-orange-50 shadow-xl shadow-stone-900/10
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
                 from-black/75 via-black/10 to-transparent"
                    ></div>

                    <!-- IMAGE CAPTION -->
                    <div
                      class="absolute inset-x-0 bottom-0 p-4 text-white
                 sm:p-6 lg:p-7 xl:p-8"
                    >
                      <p
                        class="text-[10px] font-bold uppercase tracking-[0.2em]
                   text-white/75 sm:text-xs"
                      >
                        You're invited
                      </p>

                      <p
                        class="mt-2 max-w-md break-words text-xl font-extrabold
                   leading-tight text-white sm:text-2xl lg:text-3xl"
                      >
                        {{ data.landingPage.heading }}
                      </p>

                      <div
                        class="mt-3 flex flex-wrap items-center gap-2
                   text-xs text-white/85"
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
               shadow-orange-900/10
               transition-all duration-500 hover:shadow-2xl
               sm:aspect-[16/10] sm:rounded-3xl sm:p-7
               lg:aspect-[4/5] lg:p-8 xl:p-10"
                  >
                    <!-- DECORATIVE SHAPES -->
                    <div
                      class="pointer-events-none absolute -right-16 -top-16
                 h-64 w-64 rounded-full border border-white/20"
                    ></div>

                    <div
                      class="pointer-events-none absolute -right-8 -top-8
                 h-48 w-48 rounded-full border border-white/20"
                    ></div>

                    <div class="relative">
                      <p
                        class="text-xs font-bold uppercase tracking-[0.2em]
                   text-white/85"
                      >
                        {{ data.event.category }}
                      </p>

                      <div class="mt-4 h-1 w-12 rounded-full bg-white/70"></div>
                    </div>

                    <div class="relative">
                      <p
                        class="break-words text-2xl font-extrabold leading-tight
                   text-white min-[390px]:text-3xl sm:text-4xl"
                      >
                        {{ data.landingPage.heading }}
                      </p>

                      <p
                        class="mt-3 break-words text-sm leading-relaxed text-white/90"
                      >
                        {{ data.event.eventDate }}
                      </p>

                      <p
                        class="mt-1 break-words text-xs text-white/80 sm:text-sm"
                      >
                        {{ data.event.venueOrLocation }}
                      </p>

                      <div
                        class="mt-5 flex items-center gap-2
                   border-t border-white/25 pt-4"
                      >
                        <mat-icon class="!text-lg">event_available</mat-icon>
                        <span class="text-xs font-semibold text-white">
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
              'relative mt-8 w-full min-w-0 overflow-hidden rounded-2xl sm:rounded-3xl border border-orange-100 bg-white p-3.5 shadow-sm shadow-stone-900/[0.03] ' +
              'sm:mt-10 sm:p-5 lg:mt-12 lg:p-6 ' +
              cardClass()
            "
          >
            <!-- DECORATIVE BACKGROUND -->
            <div
              class="pointer-events-none absolute -right-16 -top-20
           h-48 w-48 rounded-full bg-orange-400/[0.08] blur-3xl"
            ></div>

            <!-- SECTION HEADER -->
            <div
              class="relative mb-5 flex min-w-0 flex-col gap-3
           sm:mb-6 sm:flex-row sm:items-end sm:justify-between"
            >
              <div class="min-w-0 max-w-2xl">
                <div class="mb-2 flex items-center gap-2">
                  <span
                    class="h-1 w-6 shrink-0 rounded-full bg-orange-500"
                  ></span>

                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.2em]
                 text-orange-700 sm:text-xs"
                  >
                    Event at a glance
                  </p>
                </div>

                <h3
                  class="break-words text-xl font-extrabold tracking-tight
               text-stone-900 sm:text-2xl lg:text-3xl"
                >
                  Everything You Need to Know
                </h3>

                <p
                  class="mt-2 max-w-xl text-xs leading-relaxed text-stone-600
               sm:text-sm sm:leading-6"
                >
                  Get familiar with the event details before you join us.
                  Explore the schedule, venue, and admission information to plan
                  your experience with confidence.
                </p>
              </div>

              <span
                class="inline-flex w-fit max-w-full shrink-0 items-center gap-2
             rounded-full border border-emerald-200
             bg-emerald-50 px-3.5 py-2
             text-[10px] font-bold text-emerald-700 sm:text-xs"
              >
                <span
                  class="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                ></span>
                Event Information
              </span>
            </div>

            <!-- INFORMATION GRID -->
            <div
              class="relative grid min-w-0 grid-cols-1 gap-3
           min-[420px]:grid-cols-2
           sm:gap-3
           xl:grid-cols-4 xl:gap-4"
            >
              <!-- DATE -->
              <div
                class="group flex min-w-0 items-start gap-3
             rounded-xl border border-orange-100
             bg-white p-3.5 shadow-sm
             transition-all duration-300
             hover:-translate-y-1 hover:border-orange-300
             hover:bg-orange-50/50 hover:shadow-md
             sm:rounded-2xl sm:gap-3.5 sm:p-4 lg:p-5"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
               rounded-xl bg-orange-50 text-orange-600
               transition-all duration-300
               group-hover:scale-110 group-hover:bg-orange-500
               group-hover:text-white sm:h-11 sm:w-11"
                >
                  <mat-icon class="!text-xl">calendar_month</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.15em]
                 text-stone-500"
                  >
                    Date
                  </p>

                  <p
                    class="mt-1.5 break-words text-sm font-bold
                 leading-relaxed text-stone-900
                 tabular-nums sm:text-base"
                  >
                    {{ data.event.eventDate }}
                  </p>

                  <p
                    class="mt-1 text-[10px] leading-relaxed text-stone-500 sm:text-xs"
                  >
                    Mark your calendar for this event.
                  </p>
                </div>
              </div>

              <!-- TIME -->
              <div
                class="group flex min-w-0 items-start gap-3
             rounded-xl border border-orange-100
             bg-white p-3.5 shadow-sm
             transition-all duration-300
             hover:-translate-y-1 hover:border-orange-300
             hover:bg-orange-50/50 hover:shadow-md
             sm:rounded-2xl sm:gap-3.5 sm:p-4 lg:p-5"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
               rounded-xl bg-orange-50 text-orange-600
               transition-all duration-300
               group-hover:scale-110 group-hover:bg-orange-500
               group-hover:text-white sm:h-11 sm:w-11"
                >
                  <mat-icon class="!text-xl">schedule</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.15em]
                 text-stone-500"
                  >
                    Schedule
                  </p>

                  <p
                    class="mt-1.5 break-words text-sm font-bold
                 leading-relaxed text-stone-900
                 tabular-nums sm:text-base"
                  >
                    {{ data.event.startTime }} – {{ data.event.endTime }}
                  </p>

                  <p
                    class="mt-1 text-[10px] leading-relaxed text-stone-500 sm:text-xs"
                  >
                    Plan your day around the event timings.
                  </p>
                </div>
              </div>

              <!-- LOCATION -->
              <div
                class="group flex min-w-0 items-start gap-3
             rounded-xl border border-orange-100
             bg-white p-3.5 shadow-sm
             transition-all duration-300
             hover:-translate-y-1 hover:border-orange-300
             hover:bg-orange-50/50 hover:shadow-md
             sm:rounded-2xl sm:gap-3.5 sm:p-4 lg:p-5"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
               rounded-xl bg-orange-50 text-orange-600
               transition-all duration-300
               group-hover:scale-110 group-hover:bg-orange-500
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
                    class="text-[10px] font-bold uppercase tracking-[0.15em]
                 text-stone-500"
                  >
                    {{ data.event.mode === "online" ? "Format" : "Location" }}
                  </p>

                  <p
                    class="mt-1.5 break-words text-sm font-bold
                 leading-relaxed text-stone-900 sm:text-base"
                  >
                    {{ data.event.venueOrLocation }}
                  </p>

                  <p
                    class="mt-1 text-[10px] leading-relaxed text-stone-500 sm:text-xs"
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
                class="group flex min-w-0 items-start gap-3
             rounded-xl border border-orange-100
             bg-white p-3.5 shadow-sm
             transition-all duration-300
             hover:-translate-y-1 hover:border-orange-300
             hover:bg-orange-50/50 hover:shadow-md
             sm:rounded-2xl sm:gap-3.5 sm:p-4 lg:p-5"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center
               rounded-xl bg-orange-50 text-orange-600
               transition-all duration-300
               group-hover:scale-110 group-hover:bg-orange-500
               group-hover:text-white sm:h-11 sm:w-11"
                >
                  <mat-icon class="!text-xl">confirmation_number</mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <p
                    class="text-[10px] font-bold uppercase tracking-[0.15em]
                 text-stone-500"
                  >
                    Admission
                  </p>

                  <p
                    class="mt-1.5 break-words text-sm font-bold
                 leading-relaxed text-stone-900
                 tabular-nums sm:text-base"
                  >
                    Free · {{ data.event.remainingSeats }} left
                  </p>

                  <p
                    class="mt-1 text-[10px] leading-relaxed text-stone-500 sm:text-xs"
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
                  <!-- GALLERY HEADER -->
                  <div
                    class="mb-4 flex flex-wrap items-center justify-between gap-3
               sm:mb-5"
                  >
                    <div class="min-w-0">
                      <div class="mb-1.5 flex items-center gap-2">
                        <span class="h-1 w-6 rounded-full bg-orange-500"></span>
                        <p
                          class="text-[10px] font-bold uppercase tracking-[0.18em]
                     text-orange-700 sm:text-xs"
                        >
                          Event moments
                        </p>
                      </div>

                      <h2
                        class="break-words text-lg font-extrabold tracking-tight
                   text-stone-900 sm:text-xl md:text-2xl"
                      >
                        Event Gallery
                      </h2>

                      <p
                        class="mt-1 text-xs leading-relaxed text-stone-500 sm:text-sm"
                      >
                        Explore memorable moments and highlights from the event.
                      </p>
                    </div>

                    <span
                      class="inline-flex shrink-0 items-center rounded-full
                 border border-orange-200 bg-orange-50
                 px-3 py-1.5 text-[10px] font-bold
                 text-orange-700 sm:text-xs"
                    >
                      {{ data.event.galleryImages.length }} Photos
                    </span>
                  </div>

                  <!-- GALLERY GRID -->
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
                   border border-orange-100 bg-orange-50
                   shadow-sm shadow-stone-900/[0.04]
                   transition-all duration-500
                   hover:-translate-y-1 hover:border-orange-200
                   hover:shadow-xl hover:shadow-orange-900/10
                   sm:rounded-2xl"
                      >
                        <img
                          [src]="imgUrl"
                          [alt]="data.event.name"
                          referrerpolicy="no-referrer"
                          loading="lazy"
                          class="h-full w-full object-cover
                     transition-transform duration-700 ease-out
                     group-hover:scale-110"
                        />

                        <!-- IMAGE OVERLAY -->
                        <div
                          class="pointer-events-none absolute inset-0
                     bg-gradient-to-t from-black/35
                     via-transparent to-transparent
                     opacity-0 transition-opacity duration-500
                     group-hover:opacity-100"
                        ></div>

                        <!-- IMAGE ACCENT -->
                        <div
                          class="pointer-events-none absolute inset-x-0 bottom-0
                     h-1 bg-gradient-to-r from-orange-400
                     via-orange-500 to-rose-400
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
                    'group relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-2xl border border-orange-100 bg-white p-4 shadow-sm shadow-stone-900/[0.03] ' +
                    'transition-all duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-lg hover:shadow-orange-900/[0.06] ' +
                    'sm:p-5 md:flex-row md:items-center md:justify-between ' +
                    cardClass()
                  "
                >
                  <!-- DECORATIVE BACKGROUND -->
                  <div
                    class="pointer-events-none absolute -right-12 -top-16
               h-40 w-40 rounded-full bg-orange-400/[0.07]
               blur-3xl transition-opacity duration-500
               group-hover:bg-orange-400/[0.12]"
                  ></div>

                  <!-- VIDEO INFORMATION -->
                  <div
                    class="relative flex min-w-0 flex-1 items-center gap-3 sm:gap-4"
                  >
                    <div
                      class="flex h-12 w-12 shrink-0 items-center justify-center
                 rounded-xl border border-orange-100
                 bg-orange-50 text-orange-600
                 transition-all duration-300
                 group-hover:scale-105 group-hover:bg-orange-500
                 group-hover:text-white sm:h-14 sm:w-14"
                    >
                      <mat-icon
                        class="!text-2xl transition-transform duration-300
                   group-hover:scale-110"
                      >
                        play_circle
                      </mat-icon>
                    </div>

                    <div class="min-w-0 flex-1">
                      <p
                        class="break-words text-sm font-bold text-stone-900
                   sm:text-base"
                      >
                        Event Promotional Video
                      </p>

                      <p
                        class="mt-1 max-w-full break-all text-xs
                   leading-relaxed text-stone-500
                   sm:break-words"
                      >
                        {{ data.event.promoVideoUrl }}
                      </p>

                      <p
                        class="mt-1 text-[10px] font-medium text-orange-700 sm:text-xs"
                      >
                        Watch the event preview and discover what's waiting for
                        you.
                      </p>
                    </div>
                  </div>

                  <!-- WATCH VIDEO BUTTON -->
                  <a
                    [href]="data.event.promoVideoUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="group/button relative inline-flex min-h-11 w-full
               shrink-0 items-center justify-center gap-2
               rounded-xl border border-orange-200
               bg-orange-50 px-5 py-2.5
               text-xs font-bold text-orange-700
               transition-all duration-300
               hover:-translate-y-0.5
               hover:border-orange-500 hover:bg-orange-500
               hover:text-white hover:shadow-lg
               hover:shadow-orange-500/20
               active:scale-[0.97]
               focus-visible:outline-none focus-visible:ring-2
               focus-visible:ring-orange-500 focus-visible:ring-offset-2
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
          class="mx-auto w-full min-w-0 max-w-7xl space-y-10 px-3 pb-12  sm:space-y-12 sm:px-5 sm:pb-14 md:space-y-16 md:px-6 md:pb-16 lg:space-y-20 lg:px-8 lg:pb-20 xl:space-y-24 xl:pb-24"
        >
          @for (sec of visibleSections(); track sec.id) {
            <section
              [id]="'section-' + sec.id"
              [class]="
                'group relative isolate w-full min-w-0 overflow-hidden border-t border-orange-100 ' +
                'pt-8 sm:pt-10 lg:pt-14 xl:pt-16 ' +
                dividerClass()
              "
            >
              <!-- SUBTLE SECTION DECORATION -->
              <div
                class="pointer-events-none absolute -right-20 top-8 -z-10
           h-48 w-48 rounded-full bg-orange-500/[0.05]
           blur-3xl transition-opacity duration-500
           group-hover:opacity-100"
              ></div>

              <!-- SECTION HEADER -->
              <div class="relative mb-7 max-w-3xl space-y-2.5 sm:mb-9 lg:mb-11">
                <div class="flex items-center gap-2">
                  <span
                    class="h-1 w-7 rounded-full bg-orange-600 sm:w-9"
                  ></span>

                  <span
                    class="text-[10px] font-bold uppercase tracking-[0.18em]
               text-orange-600 sm:text-xs"
                  >
                    Event Information
                  </span>
                </div>

                <h2
                  class="break-words text-xl font-extrabold leading-tight
             tracking-tight text-stone-900
             sm:text-2xl md:text-3xl lg:text-4xl"
                >
                  {{ sec.title }}
                </h2>

                @if (sec.subtitle) {
                  <p
                    class="max-w-2xl break-words text-sm leading-7
               text-stone-600 sm:text-base sm:leading-8 lg:text-lg"
                  >
                    {{ sec.subtitle }}
                  </p>
                }
              </div>

              @switch (sec.type) {
                <!-- ABOUT SECTION -->
                @case ("about") {
                  <div
                    class="grid min-w-0 grid-cols-1 items-stretch gap-4
               sm:gap-5 lg:grid-cols-12 lg:items-center
               lg:gap-8 xl:gap-10"
                  >
                    <!-- EVENT DESCRIPTION -->
                    <div
                      [class]="
                        sec.imageUrl
                          ? 'min-w-0 lg:col-span-7'
                          : 'min-w-0 lg:col-span-12'
                      "
                    >
                      <div
                        class="group/about relative h-full overflow-hidden
                   rounded-2xl border border-orange-100 bg-white
                   p-4 shadow-sm transition-all duration-300
                   hover:border-orange-200 hover:shadow-xl
                   hover:shadow-orange-100/50
                   sm:rounded-3xl sm:p-6 lg:p-7 xl:p-8"
                      >
                        <!-- DECORATIVE BACKGROUND -->
                        <div
                          class="pointer-events-none absolute -right-12 -top-12
                     h-40 w-40 rounded-full bg-orange-500/[0.05]
                     blur-3xl transition-all duration-500
                     group-hover/about:bg-orange-500/[0.10]"
                        ></div>

                        <div
                          class="pointer-events-none absolute bottom-0 left-0
                     h-0.5 w-0 bg-gradient-to-r from-orange-600
                     to-rose-400 transition-all duration-500
                     group-hover/about:w-full"
                        ></div>

                        <div class="relative">
                          <!-- SECTION LABEL -->
                          <div
                            class="mb-5 flex flex-wrap items-center gap-3 sm:mb-6"
                          >
                            <div
                              class="flex h-10 w-10 shrink-0 items-center justify-center
                         rounded-xl border border-orange-100
                         bg-orange-50 text-orange-600
                         transition-all duration-300
                         group-hover/about:bg-orange-600
                         group-hover/about:text-white
                         sm:h-11 sm:w-11 sm:rounded-2xl"
                            >
                              <mat-icon class="!text-xl">auto_awesome</mat-icon>
                            </div>

                            <div class="min-w-0">
                              <p
                                class="text-[10px] font-bold uppercase tracking-[0.18em]
                           text-orange-600 sm:text-xs"
                              >
                                Discover the experience
                              </p>

                              <h3
                                class="mt-0.5 text-base font-extrabold text-stone-900 sm:text-lg"
                              >
                                About This Event
                              </h3>
                            </div>
                          </div>

                          <!-- DESCRIPTION -->
                          <div class="border-t border-orange-100 pt-4 sm:pt-5">
                            <p
                              class="whitespace-pre-line break-words text-sm
                         leading-7 text-stone-600
                         sm:text-base sm:leading-8
                         lg:text-[16px] xl:text-[17px]"
                            >
                              {{ sec.content }}
                            </p>
                          </div>

                          <!-- BOTTOM ACCENT -->
                          <div
                            class="mt-6 flex items-center gap-2
                       border-t border-orange-100 pt-4
                       sm:mt-7 sm:pt-5"
                          >
                            <span
                              class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                            ></span>

                            <span
                              class="text-[10px] font-semibold uppercase
                         tracking-wider text-stone-500 sm:text-xs"
                            >
                              Everything you need to know
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- EVENT IMAGE -->
                    @if (sec.imageUrl) {
                      <div class="min-w-0 lg:col-span-5">
                        <div
                          class="group/image relative overflow-hidden rounded-2xl
                     border border-orange-100 bg-orange-50
                     shadow-md transition-all duration-500
                     hover:border-orange-200 hover:shadow-xl
                     hover:shadow-orange-100/50 sm:rounded-3xl"
                        >
                          <img
                            [src]="sec.imageUrl"
                            [alt]="sec.title"
                            referrerpolicy="no-referrer"
                            loading="lazy"
                            class="aspect-[16/10] w-full object-cover
                       transition-transform duration-700 ease-out
                       motion-safe:group-hover/image:scale-105
                       sm:aspect-[16/9] lg:aspect-[4/5] xl:aspect-[5/6]"
                          />

                          <!-- IMAGE OVERLAY -->
                          <div
                            class="pointer-events-none absolute inset-0
                       bg-gradient-to-t from-stone-950/50
                       via-transparent to-stone-950/[0.05]
                       opacity-70 transition-opacity duration-500
                       group-hover/image:opacity-90"
                          ></div>

                          <!-- IMAGE LABEL -->
                          <div
                            class="absolute bottom-0 left-0 right-0 p-4 sm:p-5 lg:p-6"
                          >
                            <div
                              class="inline-flex items-center gap-2 rounded-full
                         border border-white/20 bg-stone-950/40
                         px-3 py-1.5 text-[10px] font-bold
                         uppercase tracking-wider text-white
                         shadow-lg backdrop-blur-md sm:text-xs"
                            >
                              <mat-icon class="!text-sm">photo_camera</mat-icon>
                              Event Highlights
                            </div>
                          </div>

                          <!-- DECORATIVE CORNER -->
                          <div
                            class="pointer-events-none absolute right-3 top-3
                       h-10 w-10 rounded-tr-2xl border-r-2
                       border-t-2 border-white/50
                       sm:right-5 sm:top-5 sm:h-12 sm:w-12"
                          ></div>
                        </div>
                      </div>
                    }
                  </div>
                }

                <!-- SCHEDULE SECTION -->
                @case ("schedule") {
                  @if (sec.content) {
                    <div
                      class="mb-6 max-w-3xl rounded-xl border border-orange-100
                 bg-orange-50/70 p-4 sm:mb-8 sm:rounded-2xl sm:p-5"
                    >
                      <div class="flex items-start gap-3">
                        <mat-icon class="shrink-0 text-orange-600">
                          info_outline
                        </mat-icon>

                        <p
                          class="break-words text-sm leading-7 text-stone-600 sm:text-base"
                        >
                          {{ sec.content }}
                        </p>
                      </div>
                    </div>
                  }

                  <div
                    class="relative min-w-0 space-y-3 sm:space-y-4 lg:space-y-5"
                  >
                    @for (item of sec.scheduleItems || []; track $index) {
                      <article
                        [class]="
                          'group/item relative flex min-w-0 flex-col gap-4 overflow-hidden ' +
                          'rounded-2xl border border-orange-100 bg-white p-4 shadow-sm ' +
                          'transition-all duration-300 ease-out sm:gap-5 sm:rounded-3xl ' +
                          'sm:p-5 md:flex-row md:items-stretch lg:gap-6 lg:p-6 ' +
                          'motion-safe:hover:-translate-y-1 hover:border-orange-200 ' +
                          'hover:shadow-xl hover:shadow-orange-100/50 ' +
                          cardClass()
                        "
                      >
                        <!-- DECORATIVE BACKGROUND -->
                        <div
                          class="pointer-events-none absolute -right-10 -top-10
                     h-32 w-32 rounded-full bg-orange-500/[0.04]
                     blur-2xl transition-all duration-500
                     group-hover/item:bg-orange-500/[0.10]"
                        ></div>

                        <div
                          class="pointer-events-none absolute bottom-0 left-0
                     h-0.5 w-0 bg-gradient-to-r from-orange-600
                     to-rose-400 transition-all duration-500
                     group-hover/item:w-full"
                        ></div>

                        <!-- SCHEDULE TIME -->
                        <div
                          class="relative flex min-w-0 items-center gap-3 rounded-xl
                     border border-orange-100 bg-gradient-to-br
                     from-orange-50 to-rose-50/50 p-3
                     sm:gap-3.5 sm:p-4 md:w-36 md:shrink-0
                     md:flex-col md:items-start md:justify-center lg:w-44"
                        >
                          <div
                            class="flex h-10 w-10 shrink-0 items-center justify-center
                       rounded-xl bg-white text-orange-600 shadow-sm
                       ring-1 ring-orange-100 transition-all duration-300
                       group-hover/item:bg-orange-600
                       group-hover/item:text-white
                       group-hover/item:ring-orange-600
                       sm:h-11 sm:w-11"
                          >
                            <mat-icon class="!text-xl sm:!text-2xl"
                              >schedule</mat-icon
                            >
                          </div>

                          <div class="min-w-0 flex-1 md:flex-none">
                            <p
                              class="text-[9px] font-extrabold uppercase
                         tracking-[0.16em] text-orange-600 sm:text-[10px]"
                            >
                              Session Time
                            </p>

                            <p
                              class="mt-1 break-words text-sm font-extrabold
                         leading-snug tabular-nums text-stone-800
                         sm:text-base lg:text-lg"
                            >
                              {{ item.time }}
                            </p>
                          </div>

                          <span
                            class="ml-auto h-2 w-2 shrink-0 rounded-full
                       bg-emerald-500 ring-4 ring-emerald-100 md:hidden"
                          ></span>
                        </div>

                        <!-- SCHEDULE DETAILS -->
                        <div
                          class="relative min-w-0 flex-1 border-t border-orange-100
                     pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0 lg:pl-7"
                        >
                          <div class="flex min-w-0 items-start gap-3">
                            <div
                              class="mt-0.5 hidden h-8 w-8 shrink-0 items-center
                         justify-center rounded-lg bg-orange-50
                         text-orange-600 md:flex"
                            >
                              <mat-icon class="!text-lg">event_note</mat-icon>
                            </div>

                            <div class="min-w-0 flex-1">
                              <p
                                class="mb-1 text-[9px] font-bold uppercase
                           tracking-[0.15em] text-stone-500 sm:text-[10px]"
                              >
                                Schedule Session
                              </p>

                              <h3
                                class="break-words text-base font-extrabold
                           leading-snug text-stone-900
                           transition-colors duration-300
                           group-hover/item:text-orange-700
                           sm:text-lg lg:text-xl"
                              >
                                {{ item.title }}
                              </h3>

                              @if (item.speaker) {
                                <div
                                  class="mt-3 inline-flex max-w-full items-center gap-2
                             rounded-full border border-orange-100
                             bg-orange-50/70 px-3 py-1.5"
                                >
                                  <mat-icon
                                    class="shrink-0 !text-base text-orange-600"
                                  >
                                    person_outline
                                  </mat-icon>

                                  <p
                                    class="min-w-0 break-words text-xs font-semibold
                               text-orange-700 sm:text-sm"
                                  >
                                    {{ item.speaker }}
                                  </p>
                                </div>
                              }

                              @if (item.description) {
                                <p
                                  class="mt-3 break-words text-xs leading-6
                             text-stone-600 sm:text-sm sm:leading-7 lg:text-base"
                                >
                                  {{ item.description }}
                                </p>
                              }
                            </div>
                          </div>
                        </div>

                        <!-- DESKTOP STATUS INDICATOR -->
                        <div
                          class="relative hidden shrink-0 items-start pt-1 md:flex"
                        >
                          <span
                            class="flex h-8 w-8 items-center justify-center
                       rounded-full bg-emerald-50 text-emerald-600
                       ring-1 ring-emerald-100 transition-all duration-300
                       group-hover/item:bg-emerald-500
                       group-hover/item:text-white"
                          >
                            <mat-icon class="!text-lg">check_circle</mat-icon>
                          </span>
                        </div>
                      </article>
                    }
                  </div>
                }

                <!-- SPEAKERS SECTION -->
                @case ("speakers") {
                  <div
                    class="grid min-w-0 grid-cols-1 gap-3
               min-[420px]:grid-cols-2 sm:gap-4
               lg:gap-5 xl:grid-cols-3"
                  >
                    @for (sp of sec.speakers || []; track $index) {
                      <article
                        [class]="
                          'group/speaker relative flex min-w-0 flex-col overflow-hidden ' +
                          'rounded-2xl border border-orange-100 bg-white p-4 shadow-sm ' +
                          'transition-all duration-300 ease-out sm:rounded-3xl sm:p-5 lg:p-6 ' +
                          'motion-safe:hover:-translate-y-1 hover:border-orange-200 ' +
                          'hover:shadow-xl hover:shadow-orange-100/50 ' +
                          cardClass()
                        "
                      >
                        <!-- DECORATIVE BACKGROUND -->
                        <div
                          class="pointer-events-none absolute -right-10 -top-10
                     h-32 w-32 rounded-full bg-orange-500/[0.04]
                     blur-2xl transition-all duration-500
                     group-hover/speaker:bg-orange-500/[0.12]"
                        ></div>

                        <div
                          class="pointer-events-none absolute bottom-0 left-0
                     h-0.5 w-0 bg-gradient-to-r from-orange-600
                     to-rose-400 transition-all duration-500
                     group-hover/speaker:w-full"
                        ></div>

                        <!-- SPEAKER PROFILE -->
                        <div
                          class="relative flex min-w-0 items-center gap-3 sm:gap-4"
                        >
                          @if (sp.photoUrl) {
                            <div
                              class="h-14 w-14 shrink-0 overflow-hidden rounded-2xl
                         border border-orange-100 bg-orange-50 shadow-sm
                         sm:h-[72px] sm:w-[72px]"
                            >
                              <img
                                [src]="sp.photoUrl"
                                [alt]="sp.name"
                                referrerpolicy="no-referrer"
                                loading="lazy"
                                class="h-full w-full object-cover
                           transition-transform duration-500
                           group-hover/speaker:scale-110"
                              />
                            </div>
                          } @else {
                            <div
                              class="flex h-14 w-14 shrink-0 items-center justify-center
                         rounded-2xl bg-gradient-to-br from-orange-500
                         to-orange-700 text-xl font-extrabold text-white
                         shadow-md shadow-orange-200 transition-all duration-300
                         group-hover/speaker:shadow-lg
                         group-hover/speaker:shadow-orange-300
                         sm:h-[72px] sm:w-[72px] sm:text-2xl"
                            >
                              {{ sp.name.slice(0, 1).toUpperCase() }}
                            </div>
                          }

                          <div class="min-w-0 flex-1">
                            <div class="flex flex-wrap items-center gap-1.5">
                              <span
                                class="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                              ></span>

                              <span
                                class="text-[9px] font-bold uppercase
                           tracking-[0.16em] text-stone-500 sm:text-[10px]"
                              >
                                Featured Speaker
                              </span>
                            </div>

                            <h3
                              class="mt-1.5 break-words text-sm font-extrabold
                         leading-snug text-stone-900
                         transition-colors duration-300
                         group-hover/speaker:text-orange-700
                         sm:text-base lg:text-lg"
                            >
                              {{ sp.name }}
                            </h3>

                            <p
                              class="mt-1 break-words text-xs font-medium
                         leading-relaxed text-orange-600 sm:text-sm"
                            >
                              {{ sp.role }}
                            </p>
                          </div>
                        </div>

                        <!-- SPEAKER BIOGRAPHY -->
                        @if (sp.bio) {
                          <div
                            class="relative mt-4 border-t border-orange-100
                       pt-3.5 sm:mt-5 sm:pt-4"
                          >
                            <div class="mb-2 flex items-center gap-2">
                              <mat-icon
                                class="!h-4 !w-4 !text-base !leading-4 text-orange-500"
                              >
                                format_quote
                              </mat-icon>

                              <span
                                class="text-[10px] font-bold uppercase
                           tracking-[0.14em] text-stone-500 sm:text-xs"
                              >
                                About the speaker
                              </span>
                            </div>

                            <p
                              class="break-words text-xs leading-6
                         text-stone-600 sm:text-sm sm:leading-7"
                            >
                              {{ sp.bio }}
                            </p>
                          </div>
                        } @else {
                          <div
                            class="relative mt-4 border-t border-orange-100
                       pt-3.5 sm:mt-5 sm:pt-4"
                          >
                            <p class="text-xs font-medium text-stone-500">
                              Speaker profile
                            </p>
                          </div>
                        }
                      </article>
                    }
                  </div>
                }

                <!-- SPONSORS SECTION -->
                @case ("sponsors") {
                  <div
                    class="grid min-w-0 grid-cols-1 gap-3
               min-[420px]:grid-cols-2 sm:gap-4
               lg:grid-cols-3 lg:gap-5 2xl:grid-cols-4"
                  >
                    @for (spon of sec.sponsors || []; track $index) {
                      <article
                        [class]="
                          'group/sponsor relative flex min-w-0 flex-col overflow-hidden ' +
                          'rounded-2xl border border-orange-100 bg-white p-4 shadow-sm ' +
                          'transition-all duration-300 ease-out sm:rounded-3xl sm:p-5 lg:p-6 ' +
                          'motion-safe:hover:-translate-y-1 hover:border-orange-200 ' +
                          'hover:shadow-xl hover:shadow-orange-100/40 ' +
                          cardClass()
                        "
                      >
                        <!-- DECORATIVE BACKGROUND -->
                        <div
                          class="pointer-events-none absolute -right-8 -top-8
                     h-28 w-28 rounded-full bg-orange-500/[0.04]
                     blur-2xl transition-all duration-500
                     group-hover/sponsor:bg-orange-500/[0.12]"
                        ></div>

                        <div
                          class="pointer-events-none absolute bottom-0 left-0
                     h-0.5 w-0 bg-orange-600 transition-all duration-500
                     group-hover/sponsor:w-full"
                        ></div>

                        <!-- SPONSOR HEADER -->
                        <div
                          class="relative flex min-w-0 items-start justify-between gap-2"
                        >
                          <div
                            class="flex h-11 w-11 shrink-0 items-center justify-center
                       rounded-xl border border-orange-100 bg-orange-50
                       text-orange-600 transition-all duration-300
                       group-hover/sponsor:border-orange-600
                       group-hover/sponsor:bg-orange-600
                       group-hover/sponsor:text-white
                       group-hover/sponsor:shadow-lg
                       group-hover/sponsor:shadow-orange-200
                       sm:h-12 sm:w-12 sm:rounded-2xl"
                          >
                            <mat-icon class="!text-xl sm:!text-2xl">
                              workspace_premium
                            </mat-icon>
                          </div>

                          <span
                            class="inline-flex max-w-[65%] items-center rounded-full
                       border border-orange-200 bg-orange-50
                       px-2.5 py-1 text-[9px] font-bold uppercase
                       tracking-wider text-orange-700 sm:px-3 sm:text-[10px]"
                          >
                            <span class="break-words">{{
                              spon.tier || "Partner"
                            }}</span>
                          </span>
                        </div>

                        <!-- SPONSOR DETAILS -->
                        <div class="relative mt-5 min-w-0 flex-1">
                          <p
                            class="text-[10px] font-semibold uppercase
                       tracking-[0.16em] text-stone-500 sm:text-xs"
                          >
                            Event Partner
                          </p>

                          <h3
                            class="mt-2 break-words text-base font-extrabold
                       leading-snug text-stone-900
                       transition-colors duration-300
                       group-hover/sponsor:text-orange-700 sm:text-lg"
                          >
                            {{ spon.name }}
                          </h3>

                          <div class="mt-3 flex items-center gap-2">
                            <span
                              class="h-1 w-5 rounded-full bg-orange-500
                         transition-all duration-300
                         group-hover/sponsor:w-9"
                            ></span>

                            <span
                              class="text-[10px] font-medium text-stone-500 sm:text-xs"
                            >
                              Proud Event Partner
                            </span>
                          </div>
                        </div>

                        <!-- WEBSITE ACTION -->
                        @if (spon.websiteUrl) {
                          <div
                            class="relative mt-5 border-t border-orange-100 pt-3 sm:mt-6 sm:pt-4"
                          >
                            <a
                              [href]="spon.websiteUrl"
                              target="_blank"
                              rel="noopener noreferrer"
                              class="inline-flex min-h-11 w-full items-center
                         justify-between gap-2 rounded-xl
                         border border-orange-200 bg-orange-50/60
                         px-3 py-2.5 text-xs font-bold text-stone-700
                         transition-all duration-300
                         hover:border-orange-300 hover:bg-orange-100
                         hover:text-orange-700
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-orange-500
                         sm:px-4 sm:text-sm"
                            >
                              <span>Visit website</span>

                              <mat-icon
                                class="!text-base transition-transform duration-300
                           group-hover/sponsor:translate-x-1"
                              >
                                open_in_new
                              </mat-icon>
                            </a>
                          </div>
                        } @else {
                          <div
                            class="relative mt-5 border-t border-orange-100 pt-3 sm:mt-6 sm:pt-4"
                          >
                            <p class="text-xs font-medium text-stone-500">
                              Event Partnership
                            </p>
                          </div>
                        }
                      </article>
                    }
                  </div>
                }

                <!-- VENUE SECTION -->
                @case ("venue") {
                  <div
                    [class]="
                      'group/venue relative grid min-w-0 grid-cols-1 gap-0 ' +
                      'overflow-hidden rounded-2xl border border-orange-100 bg-white ' +
                      'shadow-sm transition-all duration-300 sm:rounded-3xl md:grid-cols-2 ' +
                      'hover:border-orange-200 hover:shadow-lg hover:shadow-orange-100/40 ' +
                      cardClass()
                    "
                  >
                    <!-- VENUE INFORMATION -->
                    <div
                      class="relative min-w-0 p-4 transition-colors duration-300
                 hover:bg-orange-50/40 sm:p-5 md:p-6 lg:p-8"
                    >
                      <div
                        class="pointer-events-none absolute -right-10 -top-10
                   h-28 w-28 rounded-full bg-orange-500/[0.05] blur-2xl"
                      ></div>

                      <!-- HEADER -->
                      <div
                        class="relative mb-5 flex min-w-0 items-center gap-3 sm:gap-4"
                      >
                        <div
                          class="flex h-11 w-11 shrink-0 items-center justify-center
                     rounded-xl bg-orange-50 text-orange-600
                     ring-1 ring-orange-100 transition-all duration-300
                     group-hover/venue:bg-orange-600
                     group-hover/venue:text-white
                     group-hover/venue:shadow-lg
                     group-hover/venue:shadow-orange-200
                     sm:h-12 sm:w-12 sm:rounded-2xl"
                        >
                          <mat-icon class="!text-xl sm:!text-2xl"
                            >location_on</mat-icon
                          >
                        </div>

                        <div class="min-w-0 flex-1">
                          <p
                            class="text-[10px] font-bold uppercase
                       tracking-[0.16em] text-orange-600 sm:text-xs"
                          >
                            Location Details
                          </p>

                          <h3
                            class="mt-1 break-words text-base font-extrabold text-stone-900 sm:text-lg"
                          >
                            Venue Information
                          </h3>
                        </div>
                      </div>

                      <!-- VENUE ADDRESS -->
                      <div
                        class="relative rounded-xl border border-orange-100
                   bg-orange-50/50 p-3.5 sm:rounded-2xl sm:p-4"
                      >
                        <div class="mb-2 flex items-center gap-2">
                          <mat-icon class="!text-base text-orange-600"
                            >place</mat-icon
                          >

                          <span
                            class="text-[10px] font-bold uppercase
                       tracking-wider text-stone-500 sm:text-xs"
                          >
                            Venue / Access Details
                          </span>
                        </div>

                        <p
                          class="break-words text-sm font-bold leading-7 text-stone-800
                     [overflow-wrap:anywhere] sm:text-base"
                        >
                          {{ sec.venueAddress || data.event.venueOrLocation }}
                        </p>
                      </div>

                      <!-- ADDITIONAL VENUE CONTENT -->
                      @if (sec.content) {
                        <div class="relative mt-4 sm:mt-5">
                          <div class="mb-2 flex items-center gap-2">
                            <mat-icon class="!text-base text-stone-500"
                              >description</mat-icon
                            >

                            <span
                              class="text-[10px] font-bold uppercase
                         tracking-wider text-stone-500 sm:text-xs"
                            >
                              About The Venue
                            </span>
                          </div>

                          <p
                            class="break-words text-sm leading-7 text-stone-600 sm:text-base"
                          >
                            {{ sec.content }}
                          </p>
                        </div>
                      }

                      <div
                        class="pointer-events-none absolute bottom-0 left-4 right-4
                   h-px bg-gradient-to-r from-transparent
                   via-orange-200 to-transparent md:hidden"
                      ></div>
                    </div>

                    <!-- ATTENDEE NOTES -->
                    <div
                      class="relative min-w-0 p-4 transition-colors duration-300
                 hover:bg-amber-50/30 sm:p-5 md:border-l
                 md:border-slate-100 md:p-6 lg:p-8"
                    >
                      <div
                        class="pointer-events-none absolute -right-10 -top-10
                   h-28 w-28 rounded-full bg-amber-500/[0.05] blur-2xl"
                      ></div>

                      <!-- HEADER -->
                      <div
                        class="relative mb-5 flex min-w-0 items-center gap-3 sm:gap-4"
                      >
                        <div
                          class="flex h-11 w-11 shrink-0 items-center justify-center
                     rounded-xl bg-amber-50 text-amber-600
                     ring-1 ring-amber-100 transition-all duration-300
                     group-hover/venue:bg-amber-500
                     group-hover/venue:text-white
                     group-hover/venue:shadow-lg
                     group-hover/venue:shadow-amber-200
                     sm:h-12 sm:w-12 sm:rounded-2xl"
                        >
                          <mat-icon class="!text-xl sm:!text-2xl"
                            >info_outline</mat-icon
                          >
                        </div>

                        <div class="min-w-0 flex-1">
                          <p
                            class="text-[10px] font-bold uppercase
                       tracking-[0.16em] text-amber-600 sm:text-xs"
                          >
                            Before You Arrive
                          </p>

                          <h3
                            class="mt-1 break-words text-base font-extrabold text-stone-900 sm:text-lg"
                          >
                            Attendee Information
                          </h3>
                        </div>
                      </div>

                      <!-- IMPORTANT NOTES -->
                      <div
                        class="relative rounded-xl border border-amber-100
                   bg-amber-50/60 p-3.5 sm:rounded-2xl sm:p-4"
                      >
                        <div class="mb-2 flex items-center gap-2">
                          <mat-icon class="!text-base text-amber-600"
                            >lightbulb</mat-icon
                          >

                          <span
                            class="text-[10px] font-bold uppercase
                       tracking-wider text-stone-500 sm:text-xs"
                          >
                            Important Instructions
                          </span>
                        </div>

                        <p
                          class="break-words text-sm leading-7 text-stone-700 sm:text-base"
                        >
                          {{
                            sec.venueNotes ||
                              "Arrive 15 minutes early for check-in."
                          }}
                        </p>
                      </div>

                      <!-- CHECK-IN REMINDER -->
                      <div
                        class="relative mt-4 flex min-w-0 items-start gap-2.5
                   rounded-xl bg-stone-50 p-3 sm:mt-5 sm:p-4"
                      >
                        <mat-icon
                          class="mt-0.5 shrink-0 !text-lg text-emerald-600"
                        >
                          verified
                        </mat-icon>

                        <p
                          class="break-words text-xs leading-6 text-stone-600 sm:text-sm"
                        >
                          Please follow the event instructions and complete the
                          check-in process before entering the venue.
                        </p>
                      </div>
                    </div>
                  </div>
                }

                <!-- FAQ SECTION -->
                @case ("faqs") {
                  <div
                    class="grid min-w-0 grid-cols-1 gap-3
               sm:grid-cols-2 sm:gap-4 lg:gap-5 xl:gap-6"
                  >
                    @for (faq of sec.faqs || []; track $index) {
                      <article
                        [class]="
                          'group/faq relative flex min-w-0 flex-col overflow-hidden ' +
                          'rounded-2xl border border-orange-100 bg-white p-4 shadow-sm ' +
                          'transition-all duration-300 ease-out sm:rounded-3xl sm:p-5 lg:p-6 ' +
                          'motion-safe:hover:-translate-y-1 hover:border-orange-200 ' +
                          'hover:shadow-xl hover:shadow-orange-100/50 ' +
                          cardClass()
                        "
                      >
                        <!-- DECORATIVE BACKGROUND -->
                        <div
                          class="pointer-events-none absolute -right-10 -top-10
                     h-28 w-28 rounded-full bg-orange-500/[0.04]
                     blur-2xl transition-all duration-500
                     group-hover/faq:bg-orange-500/[0.10]"
                        ></div>

                        <!-- FAQ QUESTION -->
                        <div
                          class="relative flex min-w-0 items-start gap-3 sm:gap-4"
                        >
                          <div
                            class="flex h-10 w-10 shrink-0 items-center justify-center
                       rounded-xl bg-orange-50 text-orange-600
                       ring-1 ring-orange-100 transition-all duration-300
                       group-hover/faq:bg-orange-600
                       group-hover/faq:text-white
                       group-hover/faq:shadow-lg
                       group-hover/faq:shadow-orange-200
                       sm:h-11 sm:w-11 sm:rounded-2xl"
                          >
                            <mat-icon class="!text-xl">help_outline</mat-icon>
                          </div>

                          <div class="min-w-0 flex-1">
                            <div class="mb-1 flex flex-wrap items-center gap-2">
                              <span
                                class="text-[10px] font-bold uppercase
                           tracking-[0.15em] text-orange-600 sm:text-xs"
                              >
                                Frequently Asked
                              </span>
                            </div>

                            <h3
                              class="break-words text-sm font-bold leading-6
                         text-stone-900 transition-colors duration-300
                         group-hover/faq:text-orange-700
                         sm:text-base sm:leading-7"
                            >
                              {{ faq.question }}
                            </h3>
                          </div>
                        </div>

                        <!-- FAQ ANSWER -->
                        <div
                          class="relative mt-4 flex-1 border-t border-orange-100
                     pt-4 sm:mt-5 sm:pt-5"
                        >
                          <div
                            class="flex min-w-0 items-start gap-2.5 sm:gap-3"
                          >
                            <div
                              class="mt-1 flex h-6 w-6 shrink-0 items-center
                         justify-center rounded-lg bg-emerald-50
                         text-emerald-600"
                            >
                              <mat-icon class="!text-sm">check</mat-icon>
                            </div>

                            <p
                              class="min-w-0 break-words text-sm leading-7
                         text-stone-600 sm:text-[15px] sm:leading-7"
                            >
                              {{ faq.answer }}
                            </p>
                          </div>
                        </div>

                        <!-- BOTTOM ACCENT -->
                        <div
                          class="absolute bottom-0 left-0 h-0.5 w-0
                     bg-orange-600 transition-all duration-500
                     group-hover/faq:w-full"
                        ></div>
                      </article>
                    }
                  </div>
                }

                <!-- CONTACT SECTION -->
                @case ("contact") {
                  <div
                    [class]="
                      'grid min-w-0 grid-cols-1 gap-0 overflow-hidden rounded-2xl ' +
                      'border border-orange-100 bg-white shadow-sm transition-all duration-300 ' +
                      'sm:rounded-3xl sm:grid-cols-2 lg:grid-cols-3 ' +
                      cardClass()
                    "
                  >
                    <!-- EVENT ORGANIZER -->
                    <div
                      class="group/contact relative min-w-0 p-4
                 transition-colors duration-300 hover:bg-orange-50/40
                 sm:p-5 md:p-6 lg:p-7"
                    >
                      <div class="flex min-w-0 items-start gap-3 sm:gap-4">
                        <div
                          class="flex h-11 w-11 shrink-0 items-center justify-center
                     rounded-xl bg-orange-50 text-orange-600
                     ring-1 ring-orange-100 transition-all duration-300
                     group-hover/contact:bg-orange-600
                     group-hover/contact:text-white
                     group-hover/contact:shadow-lg
                     group-hover/contact:shadow-orange-200
                     sm:h-12 sm:w-12 sm:rounded-2xl"
                        >
                          <mat-icon class="!text-xl sm:!text-2xl"
                            >business</mat-icon
                          >
                        </div>

                        <div class="min-w-0 flex-1 pt-0.5">
                          <p
                            class="text-[10px] font-bold uppercase
                       tracking-[0.16em] text-stone-500 sm:text-xs"
                          >
                            Event Organizer
                          </p>

                          <p
                            class="mt-2 break-words text-sm font-bold
                       leading-6 text-stone-800 sm:text-base sm:leading-7"
                          >
                            {{ data.event.organizerDetails }}
                          </p>

                          <div
                            class="mt-3 flex items-center gap-1.5
                       text-[11px] font-medium text-orange-600 sm:text-xs"
                          >
                            <mat-icon class="!text-sm">verified_user</mat-icon>
                            <span>Official Organizer</span>
                          </div>
                        </div>
                      </div>

                      <div
                        class="pointer-events-none absolute bottom-0 left-4 right-4
                   h-px bg-gradient-to-r from-transparent
                   via-orange-200 to-transparent sm:hidden"
                      ></div>
                    </div>

                    <!-- DIRECT CONTACT -->
                    <div
                      class="group/contact relative min-w-0 border-t border-orange-100
                 p-4 transition-colors duration-300 hover:bg-emerald-50/30
                 sm:border-l sm:border-t-0 sm:p-5 md:p-6 lg:p-7"
                    >
                      <div class="flex min-w-0 items-start gap-3 sm:gap-4">
                        <div
                          class="flex h-11 w-11 shrink-0 items-center justify-center
                     rounded-xl bg-emerald-50 text-emerald-600
                     ring-1 ring-emerald-100 transition-all duration-300
                     group-hover/contact:bg-emerald-600
                     group-hover/contact:text-white
                     group-hover/contact:shadow-lg
                     group-hover/contact:shadow-emerald-200
                     sm:h-12 sm:w-12 sm:rounded-2xl"
                        >
                          <mat-icon class="!text-xl sm:!text-2xl"
                            >support_agent</mat-icon
                          >
                        </div>

                        <div class="min-w-0 flex-1 pt-0.5">
                          <p
                            class="text-[10px] font-bold uppercase
                       tracking-[0.16em] text-stone-500 sm:text-xs"
                          >
                            Direct Contact
                          </p>

                          <p
                            class="mt-2 break-words text-sm font-bold
                       leading-6 text-stone-800 sm:text-base
                       sm:leading-7 [overflow-wrap:anywhere]"
                          >
                            {{
                              sec.contactEmail || data.event.contactInformation
                            }}
                          </p>

                          @if (sec.contactPhone) {
                            <p
                              class="mt-2 break-all text-xs font-semibold
                         leading-6 text-stone-600 tabular-nums sm:text-sm"
                            >
                              {{ sec.contactPhone }}
                            </p>
                          }

                          <div
                            class="mt-3 flex items-center gap-1.5
                       text-[11px] font-medium text-emerald-600 sm:text-xs"
                          >
                            <mat-icon class="!text-sm">headset_mic</mat-icon>
                            <span>Contact Support</span>
                          </div>
                        </div>
                      </div>

                      <div
                        class="pointer-events-none absolute bottom-0 left-4 right-4
                   h-px bg-gradient-to-r from-transparent
                   via-orange-200 to-transparent sm:hidden"
                      ></div>
                    </div>

                    <!-- SUPPORT HOURS -->
                    <div
                      class="group/contact relative min-w-0 border-t border-orange-100
                 p-4 transition-colors duration-300 hover:bg-amber-50/30
                 sm:col-span-2 sm:p-5 md:p-6 lg:col-span-1
                 lg:border-l lg:p-7"
                    >
                      <div class="flex min-w-0 items-start gap-3 sm:gap-4">
                        <div
                          class="flex h-11 w-11 shrink-0 items-center justify-center
                     rounded-xl bg-amber-50 text-amber-600
                     ring-1 ring-amber-100 transition-all duration-300
                     group-hover/contact:bg-amber-500
                     group-hover/contact:text-white
                     group-hover/contact:shadow-lg
                     group-hover/contact:shadow-amber-200
                     sm:h-12 sm:w-12 sm:rounded-2xl"
                        >
                          <mat-icon class="!text-xl sm:!text-2xl"
                            >schedule</mat-icon
                          >
                        </div>

                        <div class="min-w-0 flex-1 pt-0.5">
                          <p
                            class="text-[10px] font-bold uppercase
                       tracking-[0.16em] text-stone-500 sm:text-xs"
                          >
                            Support Hours
                          </p>

                          <p
                            class="mt-2 break-words text-sm font-bold
                       leading-6 text-stone-800 sm:text-base sm:leading-7"
                          >
                            {{ sec.contactHours || "Mon–Fri, 09:00–17:00" }}
                          </p>

                          <div
                            class="mt-3 inline-flex max-w-full items-center gap-1.5
                       rounded-full bg-amber-50 px-2.5 py-1
                       text-[10px] font-semibold text-amber-700 sm:text-xs"
                          >
                            <span
                              class="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500"
                            ></span>

                            <span>Available during support hours</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                }
              }
            </section>
          }

          <!-- REGISTRATION SECTION -->

          <section
            id="register-section"
            [class]="
              'relative isolate min-w-0 overflow-hidden border-t pt-6 sm:pt-8 lg:pt-12 ' +
              dividerClass()
            "
          >
            <!-- Decorative background -->
            <div
              class="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-orange-400/[0.07] blur-3xl sm:h-80 sm:w-80"
            ></div>
            <div
              class="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-rose-400/[0.06] blur-3xl"
            ></div>

            <div id="registationstart" class="relative mx-auto w-full min-w-0 max-w-4xl">
              <!-- SECTION HEADER -->
              <div
                class="mx-auto mb-8 w-full max-w-2xl text-center sm:mb-10 lg:mb-12"
              >
                <div
                  class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm ring-1 ring-orange-200/70 transition-transform duration-300 hover:scale-105 sm:h-16 sm:w-16 sm:rounded-3xl"
                  [style.background-color]="
                    data.landingPage.theme.primaryColor + '18'
                  "
                >
                  <mat-icon
                    class="!text-2xl sm:!text-3xl"
                    [style.color]="accentTextColor()"
                  >
                    confirmation_number
                  </mat-icon>
                </div>

                <span
                  class="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-700 sm:text-xs"
                >
                  <span
                    class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
                  ></span>
                  Registration Portal
                </span>

                <h2
                  class="mt-4 break-words text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl lg:text-4xl"
                >
                  Event Registration
                </h2>

                <p
                  class="mx-auto mt-3 max-w-xl text-sm leading-6 text-stone-600 sm:text-base sm:leading-7"
                >
                  All tickets are free. Select an available ticket category and
                  complete the organizer's registration form to reserve your
                  place.
                </p>

                <div
                  class="mx-auto mt-5 flex max-w-md flex-wrap items-center justify-center gap-x-4 gap-y-3 sm:gap-x-6"
                >
                  <div
                    class="flex items-center gap-1.5 text-xs font-semibold text-stone-500"
                  >
                    <mat-icon class="!text-base text-emerald-500"
                      >verified_user</mat-icon
                    >
                    Secure registration
                  </div>
                  <div
                    class="flex items-center gap-1.5 text-xs font-semibold text-stone-500"
                  >
                    <mat-icon class="!text-base text-orange-500"
                      >confirmation_number</mat-icon
                    >
                    Free admission
                  </div>
                </div>
              </div>

              <!-- REGISTRATION CLOSED -->
              @if (!data.registrationEligibility.isOpen && !previewMode()) {
                <div
                  [class]="
                    'relative overflow-hidden rounded-2xl border border-orange-200 bg-white p-5 text-center shadow-sm transition-shadow duration-300 hover:shadow-md sm:rounded-3xl sm:p-9 ' +
                    cardClass()
                  "
                >
                  <div
                    class="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-rose-400/[0.07] blur-3xl"
                  ></div>

                  <div
                    class="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 ring-1 ring-rose-200 sm:h-20 sm:w-20"
                  >
                    <mat-icon class="!text-3xl sm:!text-4xl"
                      >event_busy</mat-icon
                    >
                  </div>

                  <span
                    class="mt-5 inline-flex rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-rose-600 sm:text-xs"
                  >
                    Registration Closed
                  </span>

                  <h3
                    class="mt-3 break-words text-lg font-extrabold text-stone-900 sm:text-xl"
                  >
                    Registration Currently Unavailable
                  </h3>

                  <p
                    class="mx-auto mt-2 max-w-lg break-words text-sm leading-7 text-stone-600"
                  >
                    {{ data.registrationEligibility.reason }}
                  </p>
                </div>
              } @else {
                <!-- REGISTRATION FORM -->
                <form
                  (submit)="onSubmitRegistration($event)"
                  [class]="
                    'relative min-w-0 overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-xl shadow-orange-950/[0.04] sm:rounded-3xl ' +
                    cardClass()
                  "
                >
                  <!-- Form top accent -->
                  <div
                    class="h-1.5 w-full"
                    [style.background-color]="
                      data.landingPage.theme.primaryColor
                    "
                  ></div>

                  <div
                    class="space-y-7 p-3.5 sm:space-y-9 sm:p-6 md:p-7 lg:space-y-10 lg:p-9"
                  >
                    <!-- STEP 1: TICKET CATEGORY -->
                    <section class="min-w-0 space-y-5">
                      <div class="flex min-w-0 items-start gap-3 sm:gap-4">
                        <div
                          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-sm sm:h-10 sm:w-10"
                          [style.background-color]="
                            data.landingPage.theme.primaryColor
                          "
                        >
                          01
                        </div>

                        <div class="min-w-0 flex-1">
                          <div class="flex flex-wrap items-center gap-2">
                            <h3
                              class="text-base font-extrabold text-stone-900 sm:text-lg"
                            >
                              Select Ticket Category
                            </h3>
                            <span
                              class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-emerald-700"
                            >
                              Free
                            </span>
                          </div>
                          <p
                            class="mt-1 text-xs leading-5 text-stone-500 sm:text-sm"
                          >
                            Choose your preferred ticket category.
                          </p>
                        </div>
                      </div>

                      <!-- TICKET CARDS -->
                      <div
                        class="grid min-w-0 grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4"
                      >
                        @for (tkt of data.tickets; track tkt.id) {
                          <button
                            type="button"
                            [disabled]="
                              tkt.remainingCount <= 0 && !previewMode()
                            "
                            [attr.aria-pressed]="selectedTicketId() === tkt.id"
                            (click)="selectTicket(tkt.id)"
                            [class]="
                              selectedTicketId() === tkt.id
                                ? 'group/ticket relative flex min-w-0 flex-col overflow-hidden rounded-2xl border-2 p-4 text-left shadow-md shadow-orange-100 transition-all duration-300 hover:-translate-y-0.5 sm:p-5 ' +
                                  selectedTicketBorder()
                                : 'group/ticket relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-orange-200 bg-white p-4 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-lg hover:shadow-orange-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 disabled:hover:shadow-sm sm:p-5'
                            "
                          >
                            @if (selectedTicketId() === tkt.id) {
                              <div
                                class="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-orange-400/[0.08] blur-2xl"
                              ></div>
                            }

                            <div
                              class="relative flex min-w-0 items-start justify-between gap-3"
                            >
                              <div class="flex min-w-0 items-center gap-2.5">
                                <div
                                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300"
                                  [class]="
                                    selectedTicketId() === tkt.id
                                      ? 'bg-orange-600 text-white'
                                      : 'bg-orange-50 text-orange-600 group-hover/ticket:bg-orange-100'
                                  "
                                >
                                  <mat-icon class="!text-xl"
                                    >confirmation_number</mat-icon
                                  >
                                </div>

                                <div class="min-w-0">
                                  <p
                                    class="break-words text-sm font-extrabold leading-snug text-stone-900"
                                  >
                                    {{ tkt.name }}
                                  </p>
                                  <p
                                    class="mt-1 text-[10px] font-medium text-stone-500"
                                  >
                                    Event admission
                                  </p>
                                </div>
                              </div>

                              <div
                                class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-300"
                                [class]="
                                  selectedTicketId() === tkt.id
                                    ? 'border-orange-600 bg-orange-600 text-white'
                                    : 'border-orange-200 bg-white text-transparent'
                                "
                              >
                                <mat-icon class="!text-sm">check</mat-icon>
                              </div>
                            </div>

                            @if (tkt.description) {
                              <p
                                class="relative mt-4 min-h-10 break-words text-xs leading-6 text-stone-600"
                              >
                                {{ tkt.description }}
                              </p>
                            }

                            <div
                              class="relative mt-4 flex items-center justify-between gap-2 border-t border-orange-100 pt-3"
                            >
                              <span class="text-xs font-medium text-stone-500">
                                Admission
                              </span>
                              <span
                                class="text-sm font-extrabold text-emerald-600"
                              >
                                FREE
                              </span>
                            </div>

                            <div
                              class="relative mt-3 flex flex-wrap items-center justify-between gap-2"
                            >
                              @if (tkt.remainingCount > 0) {
                                <span
                                  class="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700"
                                >
                                  <span
                                    class="h-1.5 w-1.5 rounded-full bg-emerald-500"
                                  ></span>
                                  {{ tkt.remainingCount }} available
                                </span>
                              } @else {
                                <span
                                  class="inline-flex items-center gap-1.5 rounded-full border border-rose-100 bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-600"
                                >
                                  <mat-icon class="!text-sm">block</mat-icon>
                                  Sold out
                                </span>
                              }

                              @if (selectedTicketId() === tkt.id) {
                                <span
                                  class="text-[10px] font-bold text-orange-600"
                                >
                                  Selected
                                </span>
                              }
                            </div>
                          </button>
                        }
                      </div>

                      @if (ticketError()) {
                        <div
                          role="alert"
                          class="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-700 sm:p-4"
                        >
                          <mat-icon class="!text-lg shrink-0"
                            >error_outline</mat-icon
                          >
                          <p
                            class="min-w-0 break-words text-xs font-semibold leading-5 sm:text-sm"
                          >
                            {{ ticketError() }}
                          </p>
                        </div>
                      }
                    </section>

                    <!-- STEP DIVIDER -->
                    <div class="border-t border-orange-100"></div>

                    <!-- STEP 2: PARTICIPANT INFORMATION -->
                    <section class="min-w-0 space-y-6">
                      <div class="flex min-w-0 items-start gap-3 sm:gap-4">
                        <div
                          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-sm sm:h-10 sm:w-10"
                          [style.background-color]="
                            data.landingPage.theme.primaryColor
                          "
                        >
                          02
                        </div>

                        <div class="min-w-0 flex-1">
                          <h3
                            class="text-base font-extrabold text-stone-900 sm:text-lg"
                          >
                            Participant Information
                          </h3>
                          <p
                            class="mt-1 text-xs leading-5 text-stone-500 sm:text-sm"
                          >
                            Provide accurate information to complete your
                            registration.
                          </p>
                        </div>
                      </div>

                      <!-- REQUIRED FIELD NOTE -->
                      <div
                        class="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3"
                      >
                        <mat-icon class="!text-base text-amber-600"
                          >info</mat-icon
                        >
                        <p class="text-xs leading-5 text-amber-900">
                          Fields marked with
                          <span class="font-extrabold text-rose-500">*</span>
                          are required.
                        </p>
                      </div>

                      <!-- DYNAMIC FORM FIELDS -->
                      <div
                        class="grid min-w-0 grid-cols-1 gap-x-5 gap-y-5 sm:gap-y-6 md:grid-cols-2"
                      >
                        @for (field of sortedFields(); track field.id) {
                          <div
                            class="min-w-0 space-y-2"
                            [class.md:col-span-2]="
                              field.type === 'long_text' ||
                              field.type === 'file_upload' ||
                              field.type === 'checkbox' ||
                              field.type === 'radio'
                            "
                          >
                            <!-- FIELD LABEL -->
                            <label
                              [for]="'reg-field-' + field.key"
                              class="flex flex-wrap items-center gap-1 text-xs font-bold text-stone-700 sm:text-sm"
                            >
                              {{ field.label }}

                              @if (field.required) {
                                <span class="text-rose-500">*</span>
                              }

                              @if (fieldErrors()[field.key]) {
                                <span
                                  class="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600"
                                >
                                  <mat-icon class="!text-sm"
                                    >error_outline</mat-icon
                                  >
                                  Invalid
                                </span>
                              }
                            </label>

                            <!-- DYNAMIC FIELD TYPES -->
                            @switch (field.type) {
                              @case ("long_text") {
                                <textarea
                                  [id]="'reg-field-' + field.key"
                                  rows="4"
                                  [value]="getStringAnswer(field.key)"
                                  [placeholder]="field.placeholder"
                                  [attr.aria-required]="field.required"
                                  [attr.aria-invalid]="
                                    !!fieldErrors()[field.key]
                                  "
                                  [attr.aria-describedby]="
                                    fieldErrors()[field.key]
                                      ? 'error-' + field.key
                                      : null
                                  "
                                  (input)="
                                    setFieldValue(
                                      field.key,
                                      $any($event.target).value
                                    )
                                  "
                                  [class]="
                                    inputClass() +
                                    ' min-h-32 w-full resize-y rounded-xl !border !border-orange-200 bg-stone-50 px-4 py-3 text-sm leading-6 text-stone-800 transition-all duration-200 placeholder:text-stone-400 hover:!border-orange-300 focus:!border-orange-500 focus:!bg-white focus:!ring-4 focus:!ring-orange-500/10'
                                  "
                                ></textarea>
                              }

                              @case ("dropdown") {
                                <select
                                  [id]="'reg-field-' + field.key"
                                  [value]="getStringAnswer(field.key)"
                                  [attr.aria-required]="field.required"
                                  [attr.aria-invalid]="
                                    !!fieldErrors()[field.key]
                                  "
                                  (change)="
                                    setFieldValue(
                                      field.key,
                                      $any($event.target).value
                                    )
                                  "
                                  [class]="
                                    inputClass() +
                                    ' min-h-12 w-full cursor-pointer rounded-xl !border !border-orange-200 bg-stone-50 px-4 py-3 text-sm text-stone-800 transition-all duration-200 hover:!border-orange-300 focus:!border-orange-500 focus:!bg-white focus:!ring-4 focus:!ring-orange-500/10'
                                  "
                                >
                                  <option value="">Select an option</option>
                                  @for (opt of field.options; track opt) {
                                    <option [value]="opt">{{ opt }}</option>
                                  }
                                </select>
                              }

                              @case ("radio") {
                                <div
                                  class="space-y-2 rounded-xl border border-orange-200 bg-orange-50/40 p-3.5 sm:p-4"
                                  role="radiogroup"
                                  [attr.aria-label]="field.label"
                                  [attr.aria-required]="field.required"
                                >
                                  @for (opt of field.options; track opt) {
                                    <label
                                      class="group/option flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-transparent px-2.5 py-2 transition-all duration-200 hover:border-orange-200 hover:bg-white"
                                    >
                                      <input
                                        type="radio"
                                        [name]="'radio-' + field.key"
                                        [value]="opt"
                                        [checked]="
                                          getStringAnswer(field.key) === opt
                                        "
                                        (change)="setFieldValue(field.key, opt)"
                                        class="h-4 w-4 shrink-0 cursor-pointer accent-orange-600"
                                      />
                                      <span
                                        class="min-w-0 break-words text-xs font-medium text-stone-600 group-hover/option:text-stone-900 sm:text-sm"
                                      >
                                        {{ opt }}
                                      </span>
                                    </label>
                                  }
                                </div>
                              }

                              @case ("checkbox") {
                                <div
                                  class="grid min-w-0 grid-cols-1 gap-2 rounded-xl border border-orange-200 bg-orange-50/40 p-3.5 min-[480px]:grid-cols-2 sm:p-4"
                                >
                                  @for (opt of field.options; track opt) {
                                    <label
                                      class="group/option flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-lg border border-transparent px-2.5 py-2 transition-all duration-200 hover:border-orange-200 hover:bg-white"
                                    >
                                      <input
                                        type="checkbox"
                                        [checked]="
                                          isCheckedOption(field.key, opt)
                                        "
                                        (change)="
                                          toggleCheckboxOption(
                                            field.key,
                                            opt,
                                            $any($event.target).checked
                                          )
                                        "
                                        class="h-4 w-4 shrink-0 cursor-pointer rounded accent-orange-600"
                                      />
                                      <span
                                        class="min-w-0 break-words text-xs font-medium text-stone-600 group-hover/option:text-stone-900 sm:text-sm"
                                      >
                                        {{ opt }}
                                      </span>
                                    </label>
                                  }
                                </div>
                              }

                              @case ("file_upload") {
                                <div
                                  class="group/upload relative min-w-0 overflow-hidden rounded-xl border border-dashed border-orange-300 bg-orange-50/50 p-4 transition-all duration-300 hover:border-orange-500 hover:bg-orange-50 sm:p-5"
                                >
                                  <div class="flex min-w-0 items-start gap-3">
                                    <div
                                      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600 transition-colors group-hover/upload:bg-orange-600 group-hover/upload:text-white"
                                    >
                                      <mat-icon>cloud_upload</mat-icon>
                                    </div>

                                    <div class="min-w-0 flex-1">
                                      <p
                                        class="break-words text-xs font-bold text-stone-800 sm:text-sm"
                                      >
                                        Upload your document
                                      </p>
                                      <p
                                        class="mt-1 text-[10px] leading-5 text-stone-500 sm:text-xs"
                                      >
                                        PDF, PNG, JPG or WEBP
                                      </p>
                                    </div>
                                  </div>

                                  <input
                                    type="file"
                                    [id]="'reg-field-' + field.key"
                                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                                    [attr.aria-required]="field.required"
                                    (change)="
                                      onFormFileSelected(field.key, $event)
                                    "
                                    class="mt-4 block min-h-11 w-full min-w-0 cursor-pointer rounded-lg text-xs text-stone-600 file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-orange-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-orange-700 hover:file:bg-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                                  />

                                  @if (uploadingFieldKey() === field.key) {
                                    <div
                                      class="mt-3 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-2.5 text-blue-700"
                                    >
                                      <mat-icon class="!text-base"
                                        >sync</mat-icon
                                      >
                                      <span class="text-xs font-semibold">
                                        Uploading your file...
                                      </span>
                                    </div>
                                  } @else if (fileName(field.key)) {
                                    <div
                                      class="mt-3 flex min-w-0 items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-emerald-700"
                                    >
                                      <mat-icon class="!text-base shrink-0"
                                        >check_circle</mat-icon
                                      >
                                      <p
                                        class="min-w-0 break-all text-xs font-semibold leading-5"
                                      >
                                        {{ fileName(field.key) }} attached
                                      </p>
                                    </div>
                                  }
                                </div>
                              }

                              @default {
                                <input
                                  [id]="'reg-field-' + field.key"
                                  [type]="htmlInputType(field.type)"
                                  [value]="getStringAnswer(field.key)"
                                  [placeholder]="field.placeholder"
                                  [attr.aria-required]="field.required"
                                  [attr.aria-invalid]="
                                    !!fieldErrors()[field.key]
                                  "
                                  [attr.aria-describedby]="
                                    fieldErrors()[field.key]
                                      ? 'error-' + field.key
                                      : null
                                  "
                                  (input)="
                                    setFieldValue(
                                      field.key,
                                      $any($event.target).value
                                    )
                                  "
                                  [class]="
                                    inputClass() +
                                    ' min-h-12 w-full rounded-xl !border !border-orange-200 bg-stone-50 px-4 py-3 text-sm text-stone-800 transition-all duration-200 placeholder:text-stone-400 hover:!border-orange-300 focus:!border-orange-500 focus:!bg-white focus:!ring-4 focus:!ring-orange-500/10'
                                  "
                                />
                              }
                            }

                            <!-- FIELD VALIDATION ERROR -->
                            @if (fieldErrors()[field.key]) {
                              <p
                                [id]="'error-' + field.key"
                                role="alert"
                                class="flex items-start gap-1.5 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-medium leading-5 text-rose-600"
                              >
                                <mat-icon class="!text-sm shrink-0"
                                  >error_outline</mat-icon
                                >
                                <span class="min-w-0 break-words">
                                  {{ fieldErrors()[field.key] }}
                                </span>
                              </p>
                            }
                          </div>
                        }
                      </div>
                    </section>

                    <!-- SUBMISSION ERROR -->
                    @if (submitError()) {
                      <div
                        role="alert"
                        class="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700 sm:p-5"
                      >
                        <div
                          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-100"
                        >
                          <mat-icon class="!text-xl">error_outline</mat-icon>
                        </div>
                        <div class="min-w-0 flex-1">
                          <p class="text-sm font-bold">
                            Registration unsuccessful
                          </p>
                          <p class="mt-1 break-words text-xs leading-6">
                            {{ submitError() }}
                          </p>
                        </div>
                      </div>
                    }

                    <!-- PREVIEW NOTICE -->
                    @if (previewMode()) {
                      <div
                        class="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
                      >
                        <mat-icon class="!text-xl shrink-0"
                          >visibility</mat-icon
                        >
                        <div class="min-w-0">
                          <p class="text-xs font-bold">Preview Mode</p>
                          <p class="mt-1 text-xs leading-5">
                            Form submission is disabled until the event is
                            published.
                          </p>
                        </div>
                      </div>
                    }

                    <!-- SUBMIT SECTION -->
                    <div class="border-t border-orange-100 pt-6 sm:pt-7">
                      <button
                        type="submit"
                        [disabled]="submitting() || previewMode()"
                        [style.background-color]="
                          data.landingPage.theme.primaryColor
                        "
                        [class]="
                          'group/submit flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:opacity-95 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20 focus-visible:ring-offset-2 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-lg sm:min-h-14 sm:rounded-2xl sm:px-5 sm:text-base ' +
                          buttonRadiusClass()
                        "
                      >
                        @if (submitting()) {
                          <mat-icon class="!text-xl animate-spin"
                            >progress_activity</mat-icon
                          >
                          <span>Completing Registration...</span>
                        } @else {
                          <mat-icon
                            class="!text-xl transition-transform duration-300 group-hover/submit:scale-110"
                          >
                            confirmation_number
                          </mat-icon>
                          <span>Complete Free Registration</span>
                          <mat-icon
                            class="!text-lg transition-transform duration-300 group-hover/submit:translate-x-1"
                          >
                            arrow_forward
                          </mat-icon>
                        }
                      </button>

                      <div
                        class="mt-4 flex flex-col items-center justify-center gap-2 text-center sm:flex-row sm:gap-3"
                      >
                        <mat-icon class="!text-base text-emerald-500"
                          >verified_user</mat-icon
                        >
                        <p
                          class="text-[10px] leading-5 text-stone-500 sm:text-xs"
                        >
                          Please review your information before submitting your
                          registration.
                        </p>
                      </div>
                    </div>
                  </div>
                </form>
              }
            </div>
          </section>
        </div>
        <!-- FOOTER -->

        <footer
          [class]="
            'w-full border-t border-orange-200 bg-white px-3 py-8 ' +
            'sm:px-5 sm:py-10 md:px-6 lg:px-8 lg:py-12 ' +
            dividerClass()
          "
        >
          <div class="mx-auto w-full max-w-7xl min-w-0">
            <!-- FOOTER CONTENT -->
            <div
              class="flex min-w-0 flex-col items-center justify-between
             gap-4 text-center sm:flex-row sm:text-left"
            >
              <p class="text-xs leading-relaxed text-stone-500 sm:text-sm">
                Hosted by {{ data.organization.name }} · Powered by EventForge
              </p>

              @if (!previewMode()) {
                <button
                  type="button"
                  (click)="toggleReportPanel()"
                  class="inline-flex min-h-11 items-center justify-center gap-2
                 rounded-xl border border-orange-200 bg-white
                 px-4 py-2.5 text-xs font-semibold text-stone-600
                 transition-all duration-300
                 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600
                 focus-visible:outline-none focus-visible:ring-2
                 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                >
                  <mat-icon class="!text-base">flag</mat-icon>
                  Report inappropriate event
                </button>
              }
            </div>

            <!-- REPORT PANEL -->
            @if (showReportPanel() && !previewMode()) {
              <div
                class="mx-auto mt-6 w-full max-w-2xl min-w-0 overflow-hidden
               rounded-2xl border border-orange-200 bg-white
               shadow-lg shadow-orange-900/[0.04]
               transition-all duration-300
               sm:mt-8 sm:rounded-3xl"
              >
                <!-- PANEL HEADER -->
                <div
                  class="flex min-w-0 items-start gap-3
                 border-b border-orange-100 bg-orange-50/70
                 p-4 sm:gap-4 sm:p-5 lg:p-6"
                >
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center
                   rounded-xl border border-rose-100 bg-rose-50
                   text-rose-600 sm:h-12 sm:w-12 sm:rounded-2xl"
                  >
                    <mat-icon class="!text-xl sm:!text-2xl">
                      report_problem
                    </mat-icon>
                  </div>

                  <div class="min-w-0 flex-1">
                    <h3
                      class="text-sm font-bold leading-snug text-stone-900
                     sm:text-base lg:text-lg"
                    >
                      Report Event to Platform Administration
                    </h3>

                    <p
                      class="mt-1.5 text-xs leading-relaxed text-stone-600
                     sm:text-sm"
                    >
                      Please explain the issue so the administration team can
                      review it.
                    </p>
                  </div>
                </div>

                <!-- PANEL BODY -->
                <div class="space-y-5 p-4 sm:p-5 lg:space-y-6 lg:p-6">
                  <!-- REASON FIELD -->
                  <div class="min-w-0 space-y-2">
                    <label
                      for="event-report-reason"
                      class="block text-xs font-bold text-stone-800
                     sm:text-sm"
                    >
                      Reason for reporting
                      <span class="ml-1 text-rose-500">*</span>
                    </label>

                    <textarea
                      id="event-report-reason"
                      rows="4"
                      [value]="reportReason()"
                      (input)="reportReason.set($any($event.target).value)"
                      placeholder="Describe the issue with this event..."
                      [class]="
                        inputClass() +
                        ' min-h-32 w-full min-w-0 resize-y rounded-xl ' +
                        'border border-orange-200 bg-white px-3.5 py-3 ' +
                        'text-sm leading-relaxed text-stone-800 ' +
                        'placeholder:text-stone-400 ' +
                        'transition-all duration-200 ' +
                        'focus-visible:outline-none focus-visible:ring-2 ' +
                        'focus-visible:ring-rose-500/30 focus-visible:border-rose-300 ' +
                        'sm:min-h-36 sm:rounded-2xl sm:px-4 sm:py-3.5'
                      "
                    ></textarea>

                    <p
                      class="text-[11px] leading-relaxed text-stone-500 sm:text-xs"
                    >
                      Provide clear details to help the administration team
                      investigate your report.
                    </p>
                  </div>

                  <!-- ACTION BUTTONS -->
                  <div
                    class="flex flex-col-reverse gap-2.5
                   border-t border-orange-100 pt-4
                   sm:flex-row sm:justify-end sm:gap-3 sm:pt-5"
                  >
                    <button
                      type="button"
                      (click)="toggleReportPanel()"
                      class="inline-flex min-h-11 w-full items-center justify-center
                     rounded-xl border border-orange-200 bg-white
                     px-5 py-2.5 text-sm font-semibold text-stone-700
                     transition-all duration-200
                     hover:border-orange-300 hover:bg-orange-50
                     hover:text-stone-900
                     active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-orange-500 focus-visible:ring-offset-2
                     sm:w-auto sm:min-w-28"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      (click)="submitReport()"
                      [disabled]="reportSubmitting()"
                      class="inline-flex min-h-11 w-full items-center justify-center
                     gap-2 rounded-xl bg-rose-600 px-5 py-2.5
                     text-sm font-bold text-white
                     shadow-md shadow-rose-900/10
                     transition-all duration-300
                     hover:-translate-y-0.5 hover:bg-rose-700 hover:shadow-lg
                     active:scale-[0.98]
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-rose-500 focus-visible:ring-offset-2
                     disabled:cursor-not-allowed disabled:opacity-50
                     disabled:transform-none sm:w-auto sm:min-w-36"
                    >
                      @if (reportSubmitting()) {
                        <mat-icon class="!text-base">hourglass_top</mat-icon>
                        <span>Submitting...</span>
                      } @else {
                        <mat-icon class="!text-base">send</mat-icon>
                        <span>Submit Report</span>
                      }
                    </button>
                  </div>

                  <!-- FEEDBACK -->
                  @if (reportMessage()) {
                    <div
                      class="flex min-w-0 items-start gap-2.5 rounded-xl
                     border border-orange-200 bg-orange-50
                     p-3.5 sm:rounded-2xl sm:p-4"
                      role="status"
                      aria-live="polite"
                    >
                      <mat-icon
                        class="mt-0.5 shrink-0 !text-lg text-orange-600"
                      >
                        info
                      </mat-icon>

                      <p
                        class="min-w-0 break-words text-xs font-medium
                       leading-relaxed text-stone-700 sm:text-sm"
                      >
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
