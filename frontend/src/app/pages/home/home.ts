/**
 * FILE: Public home page: hero, search/category filters, event directory and contact form.
 */
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
} from "@angular/core";

import { MatIconModule } from "@angular/material/icon";
import { RouterLink } from "@angular/router";
import {
  ApiClient,
  extractApiErrorMessage,
  type PublicEventDirectoryItem,
} from "../../core/api.client";
import { AuthStore } from "../../core/auth.store";

/**
 * WHAT:  Home page component.
 * WHY:   First thing visitors see; lists every published event.
 * WHERE: Route "/".
 */
@Component({
  selector: "app-home",
  standalone: true,
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,

  template: `
    <!-- SCREEN: Home page component. Why: First thing visitors see; lists every published event. Used at: Route "/". -->
    <div
      class="min-h-screen w-full overflow-x-clip bg-[#FFFCF8] text-[#171B3B]"
    >
      <!-- NAVBAR -->
      <header
        class="sticky top-0 z-50 border-b border-[#EEEAF1] bg-white/95 backdrop-blur-xl"
        (keydown.escape)="closeMobileMenu()"
      >
        <div class="mx-auto w-full max-w-7xl px-3 sm:px-5 md:px-6 lg:px-8">
          <div
            class="flex h-16 items-center justify-between gap-3 sm:h-[72px] lg:h-[76px]"
          >
            <!-- LOGO -->
            <a
              routerLink="/"
              (click)="closeMobileMenu()"
              class="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5"
            >
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF5D9] text-[#E9A91F] transition duration-300 hover:rotate-12 sm:h-11 sm:w-11"
              >
                <mat-icon class="text-2xl sm:text-3xl">auto_awesome</mat-icon>
              </div>

              <div class="min-w-0">
                <h2
                  class="text-lg font-extrabold tracking-tight text-[#151A42] sm:text-2xl"
                >
                  Event<span class="text-[#E9A91F]">Forge</span>
                </h2>
                <p
                  class="hidden text-[9px] font-semibold tracking-wider text-slate-500 min-[360px]:block"
                >
                  PLAN · ORGANIZE · CELEBRATE
                </p>
              </div>
            </a>

            <!-- DESKTOP NAVIGATION -->
            <nav
              class="hidden items-center gap-3 text-sm font-semibold lg:flex xl:gap-5 2xl:gap-7"
            >
              <a
                routerLink="/"
                class="text-[#151A42] transition-colors duration-200 hover:text-[#E9A91F]"
                >Home</a
              >
              <a
                href="#about"
                class="text-slate-600 transition-colors duration-200 hover:text-[#E9A91F]"
                >About</a
              >
              <a
                href="#live-events"
                class="text-slate-600 transition-colors duration-200 hover:text-[#E9A91F]"
                >Events</a
              >
              <a
                href="#organize"
                class="text-slate-600 transition-colors duration-200 hover:text-[#E9A91F]"
                >Organize</a
              >
              <a
                href="#capabilities"
                class="text-slate-600 transition-colors duration-200 hover:text-[#E9A91F]"
                >Features</a
              >
              <a
                href="#testimonials"
                class="text-slate-600 transition-colors duration-200 hover:text-[#E9A91F]"
                >Testimonials</a
              >
              <a
                href="#footer"
                class="text-slate-600 transition-colors duration-200 hover:text-[#E9A91F]"
                >Contact</a
              >
            </nav>

            <!-- RIGHT ACTIONS -->
            <div class="flex shrink-0 items-center gap-2 sm:gap-3">
              <a
                href="#live-events"
                aria-label="Search events"
                class="hidden h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-[#151A42] transition hover:border-[#E9A91F] hover:bg-[#FFF5D9] lg:flex"
              >
                <mat-icon>search</mat-icon>
              </a>

              @if (auth.isOrgAuthenticated()) {
                <a
                  routerLink="/dashboard"
                  class="hidden items-center gap-2 rounded-full bg-[#151A42] px-4 py-2.5 text-sm font-bold text-white transition duration-300 hover:-translate-y-0.5 hover:bg-[#252B60] sm:inline-flex lg:px-5"
                >
                  Dashboard
                  <mat-icon class="text-lg">arrow_forward</mat-icon>
                </a>
              } @else {
                <a
                  routerLink="/login"
                  class="hidden px-2 py-2 text-sm font-bold text-[#151A42] transition-colors hover:text-[#E9A91F] sm:block"
                >
                  Login
                </a>

                <a
                  routerLink="/signup"
                  class="hidden items-center gap-2 rounded-full bg-gradient-to-r from-[#F8D66D] to-[#E9A91F] px-4 py-2.5 text-sm font-extrabold text-[#151A42] transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:inline-flex lg:px-5"
                >
                  Get Started
                  <mat-icon class="text-lg">arrow_forward</mat-icon>
                </a>
              }

              <!-- MOBILE MENU BUTTON -->
              <button
                type="button"
                (click)="toggleMobileMenu()"
                [attr.aria-expanded]="mobileMenuOpen()"
                aria-controls="mobile-navigation"
                [attr.aria-label]="
                  mobileMenuOpen() ? 'Close menu' : 'Open menu'
                "
                class="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EEEAF1] bg-white text-[#151A42] transition duration-200 hover:border-[#E9A91F] hover:bg-[#FFF5D9] sm:h-11 sm:w-11 lg:hidden"
              >
                <mat-icon class="text-2xl">
                  {{ mobileMenuOpen() ? "close" : "menu" }}
                </mat-icon>
              </button>
            </div>
          </div>

          <!-- MOBILE MENU -->
          @if (mobileMenuOpen()) {
            <div
              id="mobile-navigation"
              class="border-t border-[#EEEAF1] bg-white py-4 lg:hidden"
            >
              <nav class="flex flex-col gap-1">
                @for (item of mobileNavItems; track item.label) {
                  <a
                    [routerLink]="item.route"
                    [attr.href]="item.anchor"
                    (click)="closeMobileMenu()"
                    class="flex min-h-11 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 transition duration-200 hover:bg-[#FFF5D9] hover:text-[#151A42]"
                  >
                    <mat-icon class="text-[#D99A0B]">{{ item.icon }}</mat-icon>
                    {{ item.label }}
                  </a>
                }
              </nav>

              <!-- MOBILE AUTH -->
              <div
                class="mt-4 grid grid-cols-2 gap-3 border-t border-[#EEEAF1] pt-4"
              >
                @if (auth.isOrgAuthenticated()) {
                  <a
                    routerLink="/dashboard"
                    (click)="closeMobileMenu()"
                    class="col-span-2 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#151A42] py-3 text-sm font-bold text-white transition hover:bg-[#252B60]"
                  >
                    <mat-icon>dashboard</mat-icon>
                    Dashboard
                  </a>
                } @else {
                  <a
                    routerLink="/login"
                    (click)="closeMobileMenu()"
                    class="flex min-h-12 items-center justify-center rounded-xl border border-[#151A42]/20 py-3 text-sm font-bold text-[#151A42] transition hover:bg-[#F5F2FC]"
                  >
                    Login
                  </a>

                  <a
                    routerLink="/signup"
                    (click)="closeMobileMenu()"
                    class="flex min-h-12 items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#F8D66D] to-[#E9A91F] py-3 text-sm font-extrabold text-[#151A42]"
                  >
                    Get Started
                    <mat-icon class="text-lg">arrow_forward</mat-icon>
                  </a>
                }
              </div>
            </div>
          }
        </div>
      </header>

      <!-- HERO SECTION -->
      <section class="relative isolate overflow-hidden bg-[#FFFCF8]">
        <div
          class="absolute right-0 top-0 hidden h-full w-1/2 rounded-bl-[180px] bg-[#F5F2FC] lg:block"
        ></div>

        <div
          class="relative mx-auto w-full max-w-7xl px-3 py-10 sm:px-5 sm:py-14 md:px-6 md:py-16 lg:px-8 lg:py-20"
        >
          <div
            class="grid grid-cols-1 items-center gap-10 md:gap-12 lg:grid-cols-2 lg:gap-12 xl:gap-14"
          >
            <!-- HERO CONTENT -->
            <div class="relative z-10 min-w-0">
              <div
                class="mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-[#EEEAF1] bg-white px-3 py-2 text-[11px] font-bold text-[#151A42] shadow-sm sm:mb-7 sm:px-4 sm:text-xs"
              >
                <mat-icon class="shrink-0 text-[#E9A91F]"
                  >event_available</mat-icon
                >
                <span>Smart Event Management Platform</span>
              </div>

              <h1
                class="text-3xl font-extrabold leading-[1.15] tracking-tight text-[#151A42] min-[390px]:text-4xl sm:text-5xl md:text-[52px] lg:text-[54px] xl:text-[62px]"
              >
                Plan. Organize.
                <span class="block">
                  <span class="text-[#E9A91F]">Celebrate</span> Together.
                </span>
              </h1>

              <p
                class="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:mt-6 sm:text-base md:text-lg"
              >
                Create, manage and explore amazing events — from conferences and
                concerts to workshops and more, all in one place.
              </p>

              <!-- CTA BUTTONS -->
              <div
                class="mt-6 flex flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap sm:mt-8"
              >
                <a
                  href="#live-events"
                  class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#151A42] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-950/15 transition duration-300 hover:-translate-y-1 hover:bg-[#252B60] min-[480px]:w-auto"
                >
                  Explore Events
                  <mat-icon>arrow_forward</mat-icon>
                </a>

                <a
                  href="#capabilities"
                  class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[#151A42]/30 px-6 py-3.5 text-sm font-bold text-[#151A42] transition duration-300 hover:-translate-y-1 hover:bg-[#F5F2FC] min-[480px]:w-auto"
                >
                  <mat-icon>play_circle_outline</mat-icon>
                  Discover Features
                </a>
              </div>

              <!-- COMMUNITY -->
              <div
                class="mt-7 flex flex-wrap items-center gap-3 sm:mt-9 sm:gap-4"
              >
                <div class="flex shrink-0 -space-x-3">
                  @for (avatar of avatars; track avatar) {
                    <img
                      [src]="avatar"
                      alt="Event community member"
                      loading="lazy"
                      class="h-9 w-9 rounded-full border-[3px] border-white object-cover transition duration-300 hover:z-10 hover:scale-110 sm:h-10 sm:w-10"
                    />
                  }
                </div>

                <div class="min-w-0">
                  <p class="text-xs font-extrabold text-[#151A42] sm:text-sm">
                    Join the EventForge community
                  </p>
                  <p
                    class="mt-1 text-[11px] leading-relaxed text-slate-500 sm:text-sm"
                  >
                    Discover experiences and connect with people.
                  </p>
                </div>
              </div>
            </div>

            <!-- HERO IMAGE -->
            <div
              class="relative mx-auto w-full min-w-0 max-w-xl pb-5 lg:max-w-none lg:pb-0"
            >
              <div
                class="absolute -inset-2 rounded-[2rem] bg-[#E9A91F]/15 blur-2xl sm:-inset-5 sm:rounded-[3rem]"
              ></div>

              <div
                class="relative h-[260px] overflow-hidden rounded-2xl shadow-2xl min-[390px]:h-[300px] sm:h-[380px] md:h-[420px] lg:h-[440px] lg:rounded-[2rem] xl:h-[490px]"
              >
                <img
                  src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=85"
                  alt="Live concert and audience enjoying an event"
                  fetchpriority="high"
                  class="h-full w-full object-cover transition duration-700 hover:scale-105"
                />

                <div
                  class="absolute inset-0 bg-gradient-to-t from-[#080B25]/85 via-[#080B25]/10 to-transparent"
                ></div>

                <div
                  class="absolute bottom-5 left-4 right-4 text-white sm:bottom-8 sm:left-7 sm:right-7"
                >
                  <p
                    class="text-[9px] font-bold uppercase tracking-[0.2em] text-[#F8D66D] sm:text-xs sm:tracking-widest"
                  >
                    Create unforgettable memories
                  </p>

                  <h2
                    class="mt-2 text-xl font-extrabold leading-tight sm:mt-3 sm:text-3xl md:text-4xl"
                  >
                    Make Every Event
                    <span class="block text-[#F8D66D]">Unforgettable.</span>
                  </h2>
                </div>
              </div>

              <!-- FLOATING CARD -->
              <div
                class="absolute -bottom-1 left-2 flex items-center gap-2.5 rounded-xl bg-white p-3 shadow-xl sm:-bottom-5 sm:-left-5 sm:gap-3 sm:rounded-2xl sm:p-4"
              >
                <div
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF5D9] text-[#E9A91F] sm:h-11 sm:w-11"
                >
                  <mat-icon>celebration</mat-icon>
                </div>

                <div>
                  <p class="text-sm font-extrabold text-[#151A42] sm:text-lg">
                    One Platform
                  </p>
                  <p class="text-[9px] text-slate-500 sm:text-xs">
                    Every Event Experience
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ABOUT SECTION -->
      <section id="about" class="py-12 sm:py-16 lg:py-24">
        <div class="mx-auto w-full max-w-7xl px-3 sm:px-5 md:px-6 lg:px-8">
          <div
            class="grid grid-cols-1 items-center gap-9 rounded-2xl bg-[#F5F2FC] p-4 sm:gap-12 sm:rounded-3xl sm:p-7 md:p-9 lg:grid-cols-2 lg:gap-12 lg:p-12 xl:gap-14"
          >
            <!-- IMAGE -->
            <div class="relative mx-auto w-full min-w-0 max-w-xl lg:max-w-none">
              <div class="overflow-hidden rounded-2xl shadow-xl sm:rounded-3xl">
                <img
                  src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=85"
                  alt="Audience enjoying a live music event"
                  loading="lazy"
                  class="h-[240px] w-full object-cover transition duration-700 hover:scale-105 sm:h-[340px] md:h-[380px] lg:h-[420px]"
                />
              </div>

              <div
                class="absolute -bottom-4 right-2 rounded-xl bg-white p-3 shadow-xl sm:-bottom-6 sm:right-6 sm:rounded-2xl sm:p-5"
              >
                <div class="flex items-center gap-2.5 sm:gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFF5D9] text-[#E9A91F] sm:h-12 sm:w-12"
                  >
                    <mat-icon>emoji_events</mat-icon>
                  </div>

                  <div>
                    <p
                      class="text-lg font-extrabold text-[#151A42] sm:text-2xl"
                    >
                      All-in-One
                    </p>
                    <p class="text-[10px] text-slate-500 sm:text-xs">
                      Event Management
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <!-- CONTENT -->
            <div class="min-w-0 pt-4 sm:pt-6 lg:pt-0">
              <p
                class="text-xs font-extrabold uppercase tracking-widest text-[#D99A0B]"
              >
                <span aria-hidden="true">━━</span> Why Choose Us
              </p>

              <h2
                class="mt-3 text-2xl font-extrabold leading-tight text-[#151A42] sm:mt-4 sm:text-3xl lg:text-4xl"
              >
                Your Perfect Event Partner
              </h2>

              <p
                class="mt-4 text-sm leading-relaxed text-slate-600 sm:mt-5 sm:text-base"
              >
                We provide a seamless platform to discover, create, manage and
                enjoy events with a simple and powerful experience.
              </p>

              <div class="mt-6 space-y-4 sm:mt-7">
                @for (point of reasons; track point) {
                  <div class="flex items-start gap-3">
                    <mat-icon class="mt-0.5 shrink-0 text-[#D99A0B]"
                      >check_circle</mat-icon
                    >
                    <span
                      class="text-sm font-semibold leading-relaxed text-[#151A42] sm:text-base"
                    >
                      {{ point }}
                    </span>
                  </div>
                }
              </div>

              <a
                routerLink="/signup"
                class="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#151A42] px-7 py-3.5 text-sm font-bold text-white shadow-md transition duration-300 hover:-translate-y-0.5 hover:bg-[#252B60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A91F] focus-visible:ring-offset-2 sm:mt-8 sm:w-auto"
              >
                Get Started
                <mat-icon>arrow_forward</mat-icon>
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- FEATURE STRIP -->
      <section
        class="relative z-10 mx-auto mt-6 w-full max-w-7xl px-3 sm:mt-10 sm:px-5 md:px-6 lg:px-8"
      >
        <div
          class="grid grid-cols-2 overflow-hidden rounded-2xl border border-[#EEEAF1] bg-white shadow-lg shadow-slate-200/40 sm:grid-cols-3 lg:grid-cols-5 divide-x divide-y divide-[#EEEAF1] sm:divide-y-0"
        >
          @for (item of benefits; track item.title) {
            <div
              class="group flex flex-col items-center px-3 py-5 text-center transition duration-300 hover:bg-[#FFFCF8] sm:px-5 sm:py-7"
            >
              <div
                class="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1EEFF] text-indigo-700 transition duration-300 group-hover:scale-110 group-hover:bg-[#FFF3D2] group-hover:text-[#D99A0B] sm:h-12 sm:w-12"
              >
                <mat-icon>{{ item.icon }}</mat-icon>
              </div>

              <h3
                class="mt-3 text-xs font-extrabold leading-snug text-[#151A42] sm:text-sm"
              >
                {{ item.title }}
              </h3>

              <p
                class="mt-1 text-[10px] leading-relaxed text-slate-500 sm:text-xs"
              >
                {{ item.description }}
              </p>
            </div>
          }
        </div>
      </section>

      <!-- EVENT CATEGORIES -->
      <section id="categories" class="py-12 sm:py-16 lg:py-24">
        <div class="mx-auto w-full max-w-7xl px-3 sm:px-5 md:px-6 lg:px-8">
          <div class="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
            <p
              class="text-xs font-extrabold uppercase tracking-widest text-[#D99A0B]"
            >
              <span aria-hidden="true">━━</span>
              Explore Categories
              <span aria-hidden="true">━━</span>
            </p>

            <h2
              class="mt-3 text-2xl font-extrabold leading-tight text-[#151A42] sm:text-3xl lg:text-4xl"
            >
              Discover Events for Every Interest
            </h2>

            <p class="mt-3 text-sm leading-relaxed text-slate-500 sm:text-base">
              Find experiences that inspire you and bring people together.
            </p>
          </div>

          <!-- CATEGORY GRID -->
          <div
            class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6 lg:gap-5"
          >
            @for (category of categoryCards; track category.name) {
              <button
                type="button"
                (click)="selectCategory(category.filter)"
                [attr.aria-pressed]="selectedCategory() === category.filter"
                [attr.aria-label]="'Explore ' + category.name + ' events'"
                class="group flex min-h-[135px] flex-col items-center justify-center rounded-2xl border border-transparent p-3 text-center shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151A42] focus-visible:ring-offset-2 sm:min-h-[155px] sm:p-5"
                [style.background]="category.background"
                [class.ring-2]="selectedCategory() === category.filter"
                [class.ring-offset-2]="selectedCategory() === category.filter"
                [style.--tw-ring-color]="category.color"
              >
                <div
                  class="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 transition duration-300 group-hover:scale-110 sm:h-12 sm:w-12"
                  [style.color]="category.color"
                >
                  <mat-icon class="text-2xl sm:text-3xl">{{
                    category.icon
                  }}</mat-icon>
                </div>

                <h3
                  class="mt-3 text-xs font-extrabold leading-snug sm:text-sm"
                  [style.color]="category.textColor"
                >
                  {{ category.name }}
                </h3>

                <p
                  class="mt-1 text-[10px] opacity-75 sm:text-xs"
                  [style.color]="category.textColor"
                >
                  Explore Events
                </p>

                @if (selectedCategory() === category.filter) {
                  <span
                    class="mt-2 text-[10px] font-bold"
                    [style.color]="category.color"
                  >
                    Selected
                  </span>
                }
              </button>
            }
          </div>

          <div class="mt-6 text-center sm:mt-8">
            <button
              type="button"
              (click)="clearFilters()"
              class="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#EEEAF1] bg-white px-6 py-3 text-sm font-bold text-[#151A42] shadow-sm transition duration-300 hover:border-[#E9A91F] hover:bg-[#FFFCF8] hover:text-[#D99A0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151A42] focus-visible:ring-offset-2"
            >
              View All Categories
              <mat-icon class="text-lg">arrow_forward</mat-icon>
            </button>
          </div>
        </div>
      </section>

      <!-- UPCOMING EVENTS -->
      
<section id="live-events" class="bg-[#F8F6FC] py-12 sm:py-16 lg:py-20">
  <div class="mx-auto w-full max-w-7xl px-3 sm:px-5 md:px-6 lg:px-8">
    <div class="grid grid-cols-1 items-start gap-7 md:gap-9 lg:grid-cols-[0.85fr_2.15fr] lg:gap-10">

      <!-- LEFT INTRO -->
      <div class="min-w-0 lg:sticky lg:top-28">
        <p class="text-xs font-extrabold uppercase tracking-widest text-[#D99A0B]">
          <span aria-hidden="true">━━</span> Upcoming Events
        </p>

        <h2 class="mt-3 text-2xl font-extrabold leading-tight text-[#151A42] sm:text-3xl lg:text-4xl">
          Don't Miss Out!
        </h2>

        <p class="mt-3 text-sm leading-relaxed text-slate-600 sm:mt-4 sm:text-base">
          Be a part of exciting experiences. Explore events, meet new
          people and discover what's happening around you.
        </p>

        <!-- SEARCH FORM -->
        <form
          (submit)="searchEvents($event)"
          role="search"
          class="group mt-6 flex w-full items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm transition-all duration-300 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/40 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100 sm:mt-7 sm:gap-3 sm:p-2.5"
        >
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors duration-300 group-focus-within:bg-indigo-100 sm:h-11 sm:w-11">
            <mat-icon class="text-[21px]">search</mat-icon>
          </div>

          <input
            type="search"
            [value]="searchQuery()"
            (input)="updateSearch($event)"
            placeholder="Search events by name, category or location..."
            aria-label="Search events"
            class="min-h-11 w-full min-w-0 bg-transparent px-1 py-2 text-sm font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400 sm:text-base"
          />

          <button
            type="submit"
            aria-label="Submit event search"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition-all duration-300 hover:scale-[1.03] hover:bg-indigo-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-95 sm:h-11 sm:w-11"
          >
            <mat-icon class="text-xl">arrow_forward</mat-icon>
          </button>
        </form>

        <a
          routerLink="/login"
          class="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#151A42] px-6 py-3 text-sm font-bold text-white shadow-md transition duration-300 hover:-translate-y-0.5 hover:bg-[#252B60] sm:mt-6 sm:w-auto"
        >
          Organize an Event
          <mat-icon>arrow_forward</mat-icon>
        </a>
      </div>

      <!-- RIGHT EVENT LIST -->
      <div class="min-w-0">

        @if (loading()) {
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            @for (item of [1, 2, 3]; track item) {
              <div
                class="overflow-hidden rounded-2xl border border-[#EEEAF1] bg-white"
                aria-hidden="true"
              >
                <div class="h-44 animate-pulse bg-slate-200 sm:h-48"></div>
                <div class="space-y-3 p-4 sm:p-5">
                  <div class="h-3 w-1/3 animate-pulse rounded bg-slate-200"></div>
                  <div class="h-5 w-3/4 animate-pulse rounded bg-slate-200"></div>
                  <div class="h-3 w-full animate-pulse rounded bg-slate-200"></div>
                  <div class="h-3 w-1/2 animate-pulse rounded bg-slate-200"></div>
                  <div class="h-9 w-full animate-pulse rounded bg-slate-100"></div>
                </div>
              </div>
            }
          </div>

        } @else if (filteredEvents().length === 0) {
          <div class="flex flex-col items-center justify-center rounded-2xl border border-[#EEEAF1] bg-white px-5 py-12 text-center sm:rounded-3xl sm:px-10 sm:py-16">
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF5D9] text-[#E9A91F]">
              <mat-icon class="text-4xl">event_busy</mat-icon>
            </div>

            <h3 class="mt-4 text-xl font-extrabold text-[#151A42]">
              No Events Found
            </h3>

            <p class="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
              Try another category or search for something different.
            </p>

            <button
              type="button"
              (click)="clearFilters()"
              class="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-[#151A42] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#252B60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A91F] focus-visible:ring-offset-2"
            >
              Clear Filters
            </button>
          </div>

        } @else {

          <!-- EVENT COUNT HEADER -->
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-5">
            <div>
              <p class="text-sm font-extrabold text-[#151A42]">
                Explore Events
              </p>
              <p class="mt-1 text-xs text-slate-500">
                Discover experiences worth attending.
              </p>
            </div>

            <span class="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3 py-2 text-xs font-bold text-indigo-700 shadow-sm">
              <span class="h-2 w-2 rounded-full bg-indigo-500"></span>
              {{ filteredEvents().length }} Events
            </span>
          </div>

          <!-- SCROLLABLE EVENT CONTAINER -->
          <div
            [class]="filteredEvents().length > 4
              ? 'max-h-[680px] overflow-y-auto overscroll-contain pr-2 pb-2 scroll-smooth'
              : ''"
          >
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">

              @for (ev of filteredEvents(); track ev.id) {
                <a
                  [routerLink]="['/event', ev.slug]"
                  class="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#EEEAF1] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-100/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A91F] focus-visible:ring-offset-2"
                >

                  <!-- IMAGE -->
                  <div class="relative h-44 shrink-0 overflow-hidden bg-[#F1EEFF] sm:h-48">
                    @if (ev.bannerUrl) {
                      <img
                        [src]="ev.bannerUrl"
                        [alt]="ev.name"
                        loading="lazy"
                        class="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                      />
                    } @else {
                      <div class="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F1EEFF] to-[#FFF3D2]">
                        <mat-icon class="text-6xl text-indigo-400">event</mat-icon>
                      </div>
                    }

                    <div class="absolute left-3 top-3 rounded-xl bg-white/95 px-3 py-2 text-center shadow-sm backdrop-blur-sm">
                      <mat-icon class="text-base text-[#E9A91F]">calendar_month</mat-icon>
                      <p class="text-[10px] font-bold text-[#151A42]">EVENT</p>
                    </div>

                    <span class="absolute bottom-3 right-3 rounded-full bg-[#151A42]/90 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur-sm">
                      {{ ev.mode === "online" ? "Online" : "In Person" }}
                    </span>
                  </div>

                  <!-- DETAILS -->
                  <div class="flex flex-1 flex-col p-4 sm:p-5">
                    <span class="text-xs font-bold uppercase tracking-wider text-[#D99A0B]">
                      {{ ev.category }}
                    </span>

                    <h3 class="mt-2 line-clamp-2 text-base font-extrabold leading-snug text-[#151A42] transition group-hover:text-[#B9840C] sm:text-lg">
                      {{ ev.name }}
                    </h3>

                    <p class="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">
                      {{ ev.description }}
                    </p>

                    <div class="mt-4 flex min-w-0 items-center gap-2 text-xs text-slate-500">
                      <mat-icon class="shrink-0 text-base text-[#D99A0B]">calendar_today</mat-icon>
                      <span class="truncate">{{ ev.eventDate }}</span>
                    </div>

                    <div class="mt-2 flex min-w-0 items-center gap-2 text-xs text-slate-500">
                      <mat-icon class="shrink-0 text-base text-[#D99A0B]">apartment</mat-icon>
                      <span class="truncate">{{ ev.organizationName }}</span>
                    </div>

                    <div class="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-4">
                      <span class="min-w-0 truncate text-xs font-bold text-[#151A42]">
                        {{ ev.remainingSeats }} seats left
                      </span>

                      <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#151A42] text-white transition group-hover:bg-[#E9A91F] group-hover:text-[#151A42]">
                        <mat-icon>arrow_forward</mat-icon>
                      </span>
                    </div>
                  </div>
                </a>
              }

            </div>
          </div>

          <!-- SCROLL HINT -->
          @if (filteredEvents().length > 4) {
            <div class="mt-4 flex items-center justify-center gap-2 text-xs font-medium text-slate-400">
              <mat-icon class="text-base">south</mat-icon>
              Scroll to explore more events
            </div>
          }
        }
      </div>
    </div>

    <!-- BOTTOM CTA -->
    <div class="mt-8 text-center sm:mt-10">
      <a
        routerLink="/login"
        class="inline-flex flex-wrap items-center justify-center gap-2 text-center text-xs font-extrabold text-[#151A42] transition hover:text-[#D99A0B] sm:text-sm"
      >
        Have an event to organize? Start with EventForge
        <mat-icon>arrow_forward</mat-icon>
      </a>
    </div>
  </div>
</section>


      <!-- CAPABILITIES -->
      <section id="capabilities" class="bg-white py-12 sm:py-16 lg:py-20">
        <div class="mx-auto w-full max-w-7xl px-3 sm:px-5 md:px-6 lg:px-8">
          <div class="mx-auto mb-9 max-w-2xl text-center sm:mb-12 lg:mb-14">
            <p
              class="text-xs font-extrabold uppercase tracking-widest text-[#D99A0B]"
            >
              <span aria-hidden="true">━━</span>
              Powerful Platform
              <span aria-hidden="true">━━</span>
            </p>

            <h2
              class="mt-3 text-2xl font-extrabold leading-tight text-[#151A42] sm:mt-4 sm:text-3xl lg:text-4xl"
            >
              Everything You Need to Manage Events
            </h2>

            <p
              class="mt-3 text-sm leading-relaxed text-slate-500 sm:mt-4 sm:text-base"
            >
              Powerful tools for organizers to create, publish, manage and track
              their events.
            </p>
          </div>

          <div
            class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:gap-6 lg:grid-cols-4"
          >
            @for (feature of features; track feature.title) {
              <div
                class="group flex h-full min-w-0 flex-col rounded-2xl border border-[#EEEAF1] bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#E9A91F]/50 hover:shadow-xl hover:shadow-amber-100/50 sm:p-6 lg:p-7"
              >
                <div
                  class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F1EEFF] text-indigo-700 transition duration-300 group-hover:scale-110 group-hover:bg-[#FFF3D2] group-hover:text-[#D99A0B] sm:h-14 sm:w-14"
                >
                  <mat-icon class="text-2xl sm:text-3xl">{{
                    feature.icon
                  }}</mat-icon>
                </div>

                <h3
                  class="mt-5 text-base font-extrabold leading-snug text-[#151A42] transition group-hover:text-[#B9840C] sm:mt-6 sm:text-lg"
                >
                  {{ feature.title }}
                </h3>

                <p class="mt-2 text-sm leading-relaxed text-slate-500 sm:mt-3">
                  {{ feature.description }}
                </p>

                <div
                  class="mt-5 h-1 w-9 rounded-full bg-[#E9A91F]/40 transition-all duration-300 group-hover:w-16 group-hover:bg-[#E9A91F] sm:mt-6"
                ></div>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- TESTIMONIALS -->
      <section id="testimonials" class="bg-[#FFFCF8] py-12 sm:py-16 lg:py-20">
        <div class="mx-auto w-full max-w-7xl px-3 sm:px-5 md:px-6 lg:px-8">
          <div class="mx-auto mb-9 max-w-2xl text-center sm:mb-12">
            <p
              class="text-xs font-extrabold uppercase tracking-widest text-[#D99A0B]"
            >
              <span aria-hidden="true">━━</span>
              What Our Users Say
              <span aria-hidden="true">━━</span>
            </p>

            <h2
              class="mt-3 text-2xl font-extrabold leading-tight text-[#151A42] sm:mt-4 sm:text-3xl lg:text-4xl"
            >
              Trusted by Event Lovers
            </h2>

            <p class="mt-3 text-sm leading-relaxed text-slate-500 sm:text-base">
              Real experiences from people who discover and organize events with
              EventForge.
            </p>
          </div>

          <div
            class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6"
          >
            @for (review of testimonials; track review.name) {
              <article
                class="group flex h-full min-w-0 flex-col rounded-2xl border border-[#EEEAF1] bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#E9A91F]/40 hover:shadow-xl hover:shadow-amber-100/40 sm:p-6"
              >
                <div class="flex items-center gap-3 sm:gap-4">
                  <img
                    [src]="review.avatar"
                    [alt]="review.name"
                    loading="lazy"
                    class="h-11 w-11 shrink-0 rounded-full border-2 border-[#F8D66D] object-cover sm:h-14 sm:w-14"
                  />

                  <div class="min-w-0">
                    <h3
                      class="truncate text-sm font-extrabold text-[#151A42] sm:text-base"
                    >
                      {{ review.name }}
                    </h3>
                    <p class="mt-1 text-xs text-slate-500 sm:text-sm">
                      {{ review.role }}
                    </p>
                  </div>

                  <div
                    class="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF5D9] text-[#D99A0B]"
                  >
                    <mat-icon>format_quote</mat-icon>
                  </div>
                </div>

                <p class="mt-5 flex-1 text-sm leading-7 text-slate-600">
                  "{{ review.message }}"
                </p>

                <div
                  class="mt-5 flex items-center gap-1 border-t border-slate-100 pt-4 text-[#E9A91F]"
                  aria-label="5 out of 5 stars"
                >
                  @for (star of [1, 2, 3, 4, 5]; track star) {
                    <mat-icon class="text-lg">star</mat-icon>
                  }

                  <span
                    class="ml-2 text-[10px] font-semibold text-slate-500 sm:text-xs"
                  >
                    Excellent Experience
                  </span>
                </div>
              </article>
            }
          </div>
        </div>
      </section>

      <!-- FINAL CTA -->
      <section
        id="organize"
        class="relative mb-5 px-3 pb-8 sm:px-5 md:px-6 lg:px-8"
      >
        <div
          class="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl opacity-20"
        >
          <img
            src="https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80"
            alt=""
            loading="lazy"
            class="h-full w-full object-cover"
          />
        </div>

        <div
          class="relative mx-auto w-full max-w-7xl overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-[#202653] to-[#151A42] p-5 shadow-xl sm:rounded-3xl sm:p-8 lg:p-12"
        >
          <div
            class="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#E9A91F]/10 blur-3xl sm:h-72 sm:w-72"
          ></div>
          <div
            class="pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-indigo-400/10 blur-3xl"
          ></div>

          <div
            class="relative flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center lg:gap-10"
          >
            <div class="min-w-0 max-w-2xl">
              <span
                class="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#F8D66D] sm:text-xs"
              >
                <mat-icon class="text-base">celebration</mat-icon>
                Let's Make Something Amazing
              </span>

              <h2
                class="mt-4 text-2xl font-extrabold leading-tight text-white sm:text-3xl lg:text-4xl"
              >
                Have an Event in Mind?
                <span class="mt-1 block text-[#F8D66D]">
                  Let's Make It Happen.
                </span>
              </h2>

              <p
                class="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:mt-4 sm:text-base"
              >
                Discover exciting experiences or create your own event.
                Everything you need is right here.
              </p>
            </div>

            <div
              class="flex w-full shrink-0 flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap lg:w-auto"
            >
              <a
                href="#live-events"
                class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-[#151A42] transition duration-300 hover:-translate-y-0.5 hover:bg-[#F8D66D] min-[480px]:w-auto"
              >
                Explore Events
                <mat-icon class="text-lg">arrow_forward</mat-icon>
              </a>

              <a
                [routerLink]="
                  auth.isOrgAuthenticated() ? '/events/new' : '/signup'
                "
                class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#E9A91F] px-6 py-3.5 text-sm font-bold text-[#151A42] shadow-md transition duration-300 hover:-translate-y-0.5 hover:bg-[#F8D66D] min-[480px]:w-auto"
              >
                Create Event
                <mat-icon class="text-lg">arrow_forward</mat-icon>
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- CONTACT SECTION -->
      <section
        id="contact"
        class="relative overflow-hidden bg-[#FFFCF8] px-3 py-12 sm:px-5 sm:py-16 md:px-6 lg:px-8 lg:py-24"
      >
        <div class="mx-auto w-full max-w-7xl">
          <div class="mx-auto mb-9 max-w-2xl text-center sm:mb-14">
            <p
              class="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[#D99A0B]"
            >
              ━━ Get In Touch ━━
            </p>

            <h2
              class="text-2xl font-extrabold leading-tight text-[#151A42] sm:text-4xl lg:text-5xl"
            >
              Let's Make Your Next
              <span class="text-[#D99A0B]">Event Happen</span>
            </h2>

            <p class="mt-4 text-sm leading-7 text-slate-500 sm:text-base">
              Have questions or need help organizing an event? Our team is here
              to help you create unforgettable experiences.
            </p>
          </div>

          <div
            class="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2 lg:gap-10 xl:gap-12"
          >
            <!-- CONTACT INFORMATION -->
            <div
              class="rounded-2xl bg-gradient-to-br from-[#202653] to-[#10142F] p-5 text-white shadow-xl sm:rounded-3xl sm:p-8 lg:p-10"
            >
              <p
                class="text-xs font-bold uppercase tracking-widest text-[#F8D66D]"
              >
                Contact Information
              </p>

              <h3 class="mt-4 text-xl font-extrabold leading-snug sm:text-3xl">
                We'd Love to Hear From You
              </h3>

              <p class="mt-4 max-w-md text-sm leading-7 text-slate-300">
                Whether you're an event organizer, attendee, or partner, reach
                out to us. We're happy to assist you.
              </p>

              <div class="mt-7 space-y-5 sm:mt-9 sm:space-y-6">
                <!-- EMAIL -->
                <div class="flex min-w-0 items-center gap-3 sm:gap-4">
                  <div
                    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F8D66D] sm:h-12 sm:w-12"
                  >
                    <mat-icon>mail</mat-icon>
                  </div>

                  <div class="min-w-0">
                    <p class="text-xs text-slate-400">Email Us</p>
                    <a
                      href="mailto:contact@eventforge.com"
                      class="mt-1 break-all text-xs font-semibold text-white transition hover:text-[#F8D66D] sm:text-sm"
                    >
                      contact@eventforge.com
                    </a>
                  </div>
                </div>

                <!-- PHONE -->
                <div class="flex items-center gap-3 sm:gap-4">
                  <div
                    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F8D66D] sm:h-12 sm:w-12"
                  >
                    <mat-icon>call</mat-icon>
                  </div>

                  <div>
                    <p class="text-xs text-slate-400">Call Us</p>
                    <a
                      href="tel:+910000000000"
                      class="mt-1 text-xs font-semibold text-white transition hover:text-[#F8D66D] sm:text-sm"
                    >
                      +91 00000 00000
                    </a>
                  </div>
                </div>

                <!-- LOCATION -->
                <div class="flex items-center gap-3 sm:gap-4">
                  <div
                    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F8D66D] sm:h-12 sm:w-12"
                  >
                    <mat-icon>location_on</mat-icon>
                  </div>

                  <div>
                    <p class="text-xs text-slate-400">Our Location</p>
                    <p class="mt-1 text-xs font-semibold text-white sm:text-sm">
                      India
                    </p>
                  </div>
                </div>
              </div>

              <!-- SOCIAL LINKS -->
              <div class="mt-8 border-t border-white/10 pt-6 sm:mt-10 sm:pt-7">
                <p class="mb-4 text-sm font-bold text-white">
                  Follow EventForge
                </p>

                <div class="flex items-center gap-3">
                  <a
                    href="https://www.facebook.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    class="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition duration-300 hover:-translate-y-1 hover:bg-[#E9A91F] hover:text-[#151A42]"
                  >
                    <mat-icon>facebook</mat-icon>
                  </a>

                  <a
                    href="https://www.instagram.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    class="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition duration-300 hover:-translate-y-1 hover:bg-[#E9A91F] hover:text-[#151A42]"
                  >
                    <mat-icon>photo_camera</mat-icon>
                  </a>

                  <a
                    href="https://www.linkedin.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    class="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition duration-300 hover:-translate-y-1 hover:bg-[#E9A91F] hover:text-[#151A42]"
                  >
                    <mat-icon>work</mat-icon>
                  </a>
                </div>
              </div>
            </div>

            <!-- CONTACT FORM -->
            <div
              class="rounded-2xl border border-[#EEEAF1] bg-white p-5 shadow-sm sm:rounded-3xl sm:p-8 lg:p-10"
            >
              <h3 class="text-xl font-extrabold text-[#151A42] sm:text-2xl">
                Send Us a Message
              </h3>

              <p class="mt-2 text-sm leading-6 text-slate-500">
                Fill out the form below and we'll get back to you.
              </p>

              <form
                class="mt-6 space-y-4 sm:mt-8 sm:space-y-5"
                (submit)="$event.preventDefault(); submitContactMessage()"
              >
                <!-- NAME -->
                <div>
                  <label
                    for="contact-name"
                    class="mb-2 block text-sm font-semibold text-[#151A42]"
                  >
                    Full Name
                  </label>

                  <input
                    id="contact-name"
                    [value]="contactForm().name"
                    (input)="setContactField('name', $event)"
                    required
                    maxlength="120"
                    type="text"
                    name="name"
                    autocomplete="name"
                    placeholder="Enter your full name"
                    class="min-h-12 w-full rounded-xl border border-[#E7E5E4] bg-[#FFFCF8] px-4 py-3 text-sm text-[#151A42] outline-none transition placeholder:text-slate-400 focus:border-[#D99A0B] focus:ring-2 focus:ring-[#E9A91F]/20"
                  />
                </div>

                <!-- EMAIL -->
                <div>
                  <label
                    for="contact-email"
                    class="mb-2 block text-sm font-semibold text-[#151A42]"
                  >
                    Email Address
                  </label>

                  <input
                    id="contact-email"
                    [value]="contactForm().email"
                    (input)="setContactField('email', $event)"
                    required
                    maxlength="254"
                    type="email"
                    name="email"
                    autocomplete="email"
                    placeholder="Enter your email address"
                    class="min-h-12 w-full rounded-xl border border-[#E7E5E4] bg-[#FFFCF8] px-4 py-3 text-sm text-[#151A42] outline-none transition placeholder:text-slate-400 focus:border-[#D99A0B] focus:ring-2 focus:ring-[#E9A91F]/20"
                  />
                </div>

                <!-- SUBJECT -->
                <div>
                  <label
                    for="contact-subject"
                    class="mb-2 block text-sm font-semibold text-[#151A42]"
                  >
                    Subject
                  </label>

                  <input
                    id="contact-subject"
                    [value]="contactForm().subject"
                    (input)="setContactField('subject', $event)"
                    required
                    maxlength="160"
                    type="text"
                    name="subject"
                    placeholder="What is this regarding?"
                    class="min-h-12 w-full rounded-xl border border-[#E7E5E4] bg-[#FFFCF8] px-4 py-3 text-sm text-[#151A42] outline-none transition placeholder:text-slate-400 focus:border-[#D99A0B] focus:ring-2 focus:ring-[#E9A91F]/20"
                  />
                </div>

                <!-- MESSAGE -->
                <div>
                  <label
                    for="contact-message"
                    class="mb-2 block text-sm font-semibold text-[#151A42]"
                  >
                    Your Message
                  </label>

                  <textarea
                    id="contact-message"
                    [value]="contactForm().message"
                    (input)="setContactField('message', $event)"
                    required
                    minlength="10"
                    maxlength="5000"
                    name="message"
                    rows="4"
                    placeholder="Tell us how we can help..."
                    class="w-full resize-y rounded-xl border border-[#E7E5E4] bg-[#FFFCF8] px-4 py-3.5 text-sm text-[#151A42] outline-none transition placeholder:text-slate-400 focus:border-[#D99A0B] focus:ring-2 focus:ring-[#E9A91F]/20"
                  ></textarea>
                </div>

                @if (contactSuccess()) {
                  <p
                    role="status"
                    class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
                  >
                    {{ contactSuccess() }}
                  </p>
                }

                @if (contactError()) {
                  <p
                    role="alert"
                    class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                  >
                    {{ contactError() }}
                  </p>
                }

                <!-- SUBMIT -->
                <button
                  type="submit"
                  [disabled]="contactSubmitting()"
                  class="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E9A91F] px-6 py-4 text-sm font-extrabold text-[#151A42] shadow-md transition duration-300 hover:-translate-y-0.5 hover:bg-[#F8D66D] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A0B] focus-visible:ring-offset-2"
                >
                  @if (contactSubmitting()) {
                    Sending...
                    <mat-icon class="animate-spin">autorenew</mat-icon>
                  } @else {
                    Send Message
                    <mat-icon>arrow_forward</mat-icon>
                  }
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <!-- FOOTER -->
      <footer id="footer" class="overflow-hidden bg-[#10142F] text-white">
        <div
          class="mx-auto w-full max-w-7xl px-3 pb-8 pt-10 sm:px-5 sm:pb-10 sm:pt-16 md:px-6 lg:px-8"
        >
          <!-- FOOTER GRID -->
          <div
            class="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-5 lg:gap-8"
          >
            <!-- BRAND -->
            <div
              class="min-w-0 text-center sm:col-span-2 sm:text-left lg:col-span-2"
            >
              <a
                routerLink="/"
                aria-label="EventForge home"
                class="inline-flex items-center justify-center gap-3 sm:justify-start"
              >
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E9A91F] text-[#151A42] shadow-lg sm:h-12 sm:w-12 sm:rounded-2xl"
                >
                  <mat-icon class="text-2xl sm:text-3xl"
                    >event_available</mat-icon
                  >
                </div>

                <div>
                  <h2 class="text-xl font-extrabold tracking-tight sm:text-2xl">
                    Event<span class="text-[#E9A91F]">Forge</span>
                  </h2>

                  <p
                    class="mt-0.5 text-[9px] font-semibold tracking-widest text-slate-400 sm:text-[10px]"
                  >
                    PLAN · ORGANIZE · CELEBRATE
                  </p>
                </div>
              </a>

              <p
                class="mx-auto mt-5 max-w-sm text-sm leading-7 text-slate-400 sm:mx-0 sm:mt-6"
              >
                Your all-in-one event management platform. Discover experiences,
                connect with communities, organize events and create
                unforgettable memories.
              </p>

              <!-- SOCIAL LINKS -->
              <div
                class="mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-7 sm:justify-start"
              >
                <a
                  href="https://www.facebook.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  class="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition duration-300 hover:-translate-y-1 hover:bg-[#E9A91F] hover:text-[#151A42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D66D]"
                >
                  <mat-icon>facebook</mat-icon>
                </a>

                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  class="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition duration-300 hover:-translate-y-1 hover:bg-[#E9A91F] hover:text-[#151A42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D66D]"
                >
                  <mat-icon>photo_camera</mat-icon>
                </a>

                <a
                  href="https://www.linkedin.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  class="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition duration-300 hover:-translate-y-1 hover:bg-[#E9A91F] hover:text-[#151A42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D66D]"
                >
                  <mat-icon>work</mat-icon>
                </a>

                <a
                  href="https://www.youtube.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  class="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition duration-300 hover:-translate-y-1 hover:bg-[#E9A91F] hover:text-[#151A42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D66D]"
                >
                  <mat-icon>play_arrow</mat-icon>
                </a>
              </div>
            </div>

            <!-- EXPLORE -->
            <div class="min-w-0 text-center sm:text-left">
              <h3
                class="mb-5 text-sm font-extrabold text-white sm:mb-6 sm:text-base"
              >
                Explore Events
              </h3>

              <ul class="space-y-3.5 text-sm text-slate-400 sm:space-y-4">
                <li>
                  <a
                    href="#live-events"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Upcoming Events</a
                  >
                </li>
                <li>
                  <a
                    href="#categories"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Event Categories</a
                  >
                </li>
                <li>
                  <a
                    href="#live-events"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Featured Events</a
                  >
                </li>
                <li>
                  <a
                    href="#live-events"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Online Events</a
                  >
                </li>
                <li>
                  <a
                    href="#live-events"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >In-Person Events</a
                  >
                </li>
              </ul>
            </div>

            <!-- ORGANIZERS -->
            <div class="min-w-0 text-center sm:text-left">
              <h3
                class="mb-5 text-sm font-extrabold text-white sm:mb-6 sm:text-base"
              >
                For Organizers
              </h3>

              <ul class="space-y-3.5 text-sm text-slate-400 sm:space-y-4">
                <li>
                  <a
                    routerLink="/signup"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Create Organization</a
                  >
                </li>
                <li>
                  <a
                    routerLink="/login"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Organizer Login</a
                  >
                </li>
                <li>
                  <a
                    routerLink="/dashboard"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Organizer Dashboard</a
                  >
                </li>
                <li>
                  <a
                    href="#capabilities"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Event Management</a
                  >
                </li>
                <li>
                  <a
                    href="#organize"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Get Started</a
                  >
                </li>
              </ul>
            </div>

            <!-- PLATFORM -->
            <div class="min-w-0 text-center sm:text-left">
              <h3
                class="mb-5 text-sm font-extrabold text-white sm:mb-6 sm:text-base"
              >
                Platform
              </h3>

              <ul class="space-y-3.5 text-sm text-slate-400 sm:space-y-4">
                <li>
                  <a
                    href="#about"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >About EventForge</a
                  >
                </li>
                <li>
                  <a
                    href="#capabilities"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Our Features</a
                  >
                </li>
                <li>
                  <a
                    routerLink="/admin/login"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Admin Portal</a
                  >
                </li>
                <li>
                  <a
                    href="mailto:contact@eventforge.com"
                    class="transition-colors duration-200 hover:text-[#F8D66D]"
                    >Contact Us</a
                  >
                </li>
              </ul>
            </div>
          </div>

          <hr class="my-8 border-slate-700 sm:my-10" />

          <!-- BOTTOM FOOTER -->
          <div
            class="flex flex-col items-center justify-center gap-4 pt-5 text-center md:flex-row md:justify-between md:gap-4 md:text-left"
          >
            <p class="text-center text-xs leading-relaxed text-slate-400">
              © {{ currentYear }} EventForge. All rights reserved.
            </p>

            <div
              class="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 text-center text-xs text-slate-400 sm:gap-x-5"
            >
              <a href="#footer" class="transition-colors hover:text-[#F8D66D]"
                >Privacy Policy</a
              >
              <a href="#footer" class="transition-colors hover:text-[#F8D66D]"
                >Terms & Conditions</a
              >
              <a href="#footer" class="transition-colors hover:text-[#F8D66D]"
                >Cookie Policy</a
              >
            </div>

            <p class="text-center text-xs font-medium text-slate-300">
              Together, we make events happen.
              <span class="text-[#E9A91F]">♥</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class Home implements OnInit {
  private readonly api = inject(ApiClient);

  protected readonly auth = inject(AuthStore);

  protected readonly events = signal<PublicEventDirectoryItem[]>([]);
  protected readonly loading = signal(true);

  protected readonly searchQuery = signal("");
  protected readonly selectedCategory = signal("All");

  protected readonly contactForm = signal({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  protected readonly contactSubmitting = signal(false);
  protected readonly contactSuccess = signal("");
  protected readonly contactError = signal("");

  /**
   * WHAT:  Stores one contact-form field.
   * WHY:   Signal-based form state.
   * WHERE: Template inputs.
   */
  protected setContactField(
    field: "name" | "email" | "subject" | "message",
    event: Event,
  ): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement)
      .value;
    this.contactForm.update((form) => ({ ...form, [field]: value }));
  }

  /**
   * WHAT:  Validates and sends the contact form to POST /public/contact.
   * WHY:   Visitors can reach the platform team.
   * WHERE: Contact form submit.
   */
  protected async submitContactMessage(): Promise<void> {
    if (this.contactSubmitting()) return;
    this.contactSuccess.set("");
    this.contactError.set("");
    const payload = this.contactForm();
    if (
      !payload.name.trim() ||
      !payload.email.trim() ||
      !payload.subject.trim() ||
      payload.message.trim().length < 10
    ) {
      this.contactError.set(
        "Please complete all fields. Your message must contain at least 10 characters.",
      );
      return;
    }
    this.contactSubmitting.set(true);
    try {
      const result = await this.api.submitContactMessage({
        name: payload.name.trim(),
        email: payload.email.trim(),
        subject: payload.subject.trim(),
        message: payload.message.trim(),
      });
      this.contactSuccess.set(
        result.message || "Your message has been received.",
      );
      this.contactForm.set({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      this.contactError.set(
        extractApiErrorMessage(
          error,
          "Unable to send your message. Please try again.",
        ),
      );
    } finally {
      this.contactSubmitting.set(false);
    }
  }

  protected readonly currentYear = new Date().getFullYear();

  protected readonly categories = [
    { name: "All", icon: "apps" },
    { name: "Music", icon: "music_note" },
    { name: "Technology", icon: "computer" },
    { name: "Business", icon: "business_center" },
    { name: "Sports", icon: "sports" },
    { name: "Arts", icon: "palette" },
  ];

  protected readonly mobileMenuOpen = signal(false);

  protected readonly mobileNavItems = [
    { label: "Home", icon: "home", route: "/", anchor: null },
    { label: "Events", icon: "event", route: null, anchor: "#live-events" },
    {
      label: "Organize",
      icon: "add_circle_outline",
      route: null,
      anchor: "#organize",
    },
    { label: "About", icon: "info", route: null, anchor: "#about" },
    {
      label: "Features",
      icon: "grid_view",
      route: null,
      anchor: "#capabilities",
    },
    {
      label: "Testimonials",
      icon: "reviews",
      route: null,
      anchor: "#testimonials",
    },
    { label: "Contact", icon: "mail_outline", route: null, anchor: "#footer" },
  ];

  /**
   * WHAT:  Opens/closes the mobile menu.
   * WHY:   Responsive header.
   * WHERE: Header button.
   */
  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  /**
   * WHAT:  Closes the mobile menu.
   * WHY:   Used after navigation.
   * WHERE: Menu links.
   */
  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected readonly avatars = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop",
    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop",
    "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=100&h=100&fit=crop",
  ];

  protected readonly benefits = [
    {
      icon: "event_available",
      title: "Easy Event Creation",
      description: "Set up events in minutes.",
    },
    {
      icon: "groups",
      title: "Smart Registration",
      description: "Manage attendees easily.",
    },
    {
      icon: "payments",
      title: "Secure Payments",
      description: "Multiple payment options.",
    },
    {
      icon: "analytics",
      title: "Real-Time Analytics",
      description: "Track event performance.",
    },
    {
      icon: "notifications_active",
      title: "Instant Notifications",
      description: "Keep everyone informed.",
    },
  ];

  protected readonly categoryCards = [
    {
      name: "Concerts & Music",
      filter: "Music",
      icon: "mic",
      background: "#F3E8FF",
      color: "#A855F7",
      textColor: "#581C87",
    },
    {
      name: "Conferences",
      filter: "Technology",
      icon: "school",
      background: "#E8EDFF",
      color: "#3B82F6",
      textColor: "#1E3A8A",
    },
    {
      name: "Business Events",
      filter: "Business",
      icon: "groups",
      background: "#E8F7EF",
      color: "#16A34A",
      textColor: "#14532D",
    },
    {
      name: "Sports Events",
      filter: "Sports",
      icon: "emoji_events",
      background: "#FFF2E5",
      color: "#F59E0B",
      textColor: "#92400E",
    },
    {
      name: "Arts & Culture",
      filter: "Arts",
      icon: "palette",
      background: "#FFE9EF",
      color: "#EC4899",
      textColor: "#831843",
    },
    {
      name: "Community",
      filter: "Community",
      icon: "festival",
      background: "#E1F5F9",
      color: "#0891B2",
      textColor: "#164E63",
    },
  ];

  protected readonly reasons = [
    "User-Friendly Interface",
    "Secure and Reliable Platform",
    "Easy Event Registration",
    "Powerful Event Management Tools",
    "Centralized Attendee Management",
  ];

  protected readonly testimonials = [
    {
      name: "Priya Sharma",
      role: "Event Attendee",
      avatar:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop",
      message:
        "The event discovery experience is simple and convenient. Everything is easy to explore.",
    },
    {
      name: "Rahul Mehta",
      role: "Event Organizer",
      avatar:
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop",
      message:
        "Managing event information and registrations from one platform makes the workflow easier.",
    },
    {
      name: "Sneha Verma",
      role: "Event Attendee",
      avatar:
        "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=120&h=120&fit=crop",
      message:
        "The clean interface makes discovering different types of events enjoyable.",
    },
  ];

  protected readonly features = [
    {
      icon: "web",
      title: "Event Page Builder",
      description:
        "Create branded event pages with customizable sections and instant previews.",
    },
    {
      icon: "dynamic_form",
      title: "Dynamic Forms",
      description:
        "Configure custom registration fields and validate attendee submissions.",
    },
    {
      icon: "event_seat",
      title: "Smart Seat Allocation",
      description:
        "Manage event capacity and category-based seat limits safely.",
    },
    {
      icon: "analytics",
      title: "Event Analytics",
      description:
        "Track registrations, manage attendees and export participant records.",
    },
  ];

  protected readonly filteredEvents = () => {
    const query = this.searchQuery().trim().toLowerCase();
    const category = this.selectedCategory();

    return this.events().filter((event) => {
      const matchesSearch =
        !query ||
        event.name.toLowerCase().includes(query) ||
        event.description.toLowerCase().includes(query) ||
        event.organizationName.toLowerCase().includes(query);

      const matchesCategory =
        category === "All" ||
        event.category.toLowerCase() === category.toLowerCase();

      return matchesSearch && matchesCategory;
    });
  };

  /**
   * WHAT:  Updates the search text.
   * WHY:   Live filtering.
   * WHERE: Search input.
   */
  protected updateSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  /**
   * WHAT:  Applies the search on submit/enter.
   * WHY:   Same filter as typing.
   * WHERE: Search form.
   */
  protected searchEvents(event: Event): void {
    event.preventDefault();
  }

  /**
   * WHAT:  Selects a category chip.
   * WHY:   Filters the directory.
   * WHERE: Category buttons.
   */
  protected selectCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  /**
   * WHAT:  Resets search and category.
   * WHY:   Quick way back to all events.
   * WHERE: Clear button.
   */
  protected clearFilters(): void {
    this.searchQuery.set("");
    this.selectedCategory.set("All");
  }

  /**
   * WHAT:  Loads GET /public/events once. If the call fails the list stays empty.
   * WHY:   This is what shows newly published events to the public.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    void this.auth.ensureOrgSessionChecked();

    try {
      const response = await this.api.listPublicEvents();
      this.events.set(response.events);
    } catch {
      this.events.set([]);
    } finally {
      this.loading.set(false);
    }
  }
}
