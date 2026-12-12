/**
 * FILE: Layout for the organization workspace: sidebar/header, mobile menu and sign-out.
 */
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { AuthStore } from "../core/auth.store";

/**
 * WHAT:  Workspace shell component.
 * WHY:   Common frame for dashboard, events and profile pages.
 * WHERE: Most guarded pages.
 */
@Component({
  selector: "app-workspace-shell",
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Workspace shell component. Why: Common frame for dashboard, events and profile pages. Used at: Most guarded pages. -->

    <div
      class="min-h-screen w-full min-w-0 overflow-x-hidden bg-slate-50 text-slate-900 flex flex-col lg:flex-row"
    >
      <!-- MOBILE HEADER -->

      <!-- MOBILE HEADER -->
      <header
        class="sticky top-0 z-30 flex w-full min-w-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/90 px-3 py-2.5 shadow-[0_4px_20px_rgba(15,23,42,0.04)] backdrop-blur-2xl transition-all duration-300 motion-safe:animate-[slideDown_0.4s_ease-out] sm:gap-4 sm:px-5 sm:py-3 lg:hidden"
      >
        <!-- BRAND -->
        <a
          routerLink="/dashboard"
          class="group flex min-w-0 items-center gap-2.5 rounded-xl outline-none transition-all duration-300 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 sm:gap-3"
        >
          <span
            class="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-violet-600 via-violet-600 to-indigo-700 text-white shadow-lg shadow-violet-200/70 transition-all duration-300 group-hover:rotate-[-5deg] group-hover:scale-105 group-hover:shadow-violet-300 sm:h-11 sm:w-11"
          >
            <span
              class="absolute inset-0 bg-white/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            ></span>
            <mat-icon class="relative !text-xl">event</mat-icon>
          </span>

          <span class="flex min-w-0 flex-col">
            <span
              class="truncate font-display text-base font-extrabold leading-tight tracking-tight text-slate-900 transition-colors duration-300 group-hover:text-violet-700 sm:text-lg"
            >
              EventForge
            </span>
            <span
              class="hidden text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400 min-[360px]:block sm:text-[10px]"
            >
              Event Management
            </span>
          </span>
        </a>

        <!-- ACTIONS -->
        <div class="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <!-- CREATE EVENT -->
          <a
            routerLink="/events/new"
            class="group relative inline-flex min-h-10 items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-md shadow-violet-200/60 transition-all duration-300 hover:-translate-y-0.5 hover:from-violet-700 hover:to-indigo-700 hover:shadow-lg hover:shadow-violet-300/50 active:translate-y-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 sm:min-h-11 sm:gap-2 sm:px-4 sm:text-sm"
          >
            <mat-icon
              class="!text-base transition-transform duration-300 group-hover:rotate-90"
            >
              add
            </mat-icon>
            <span class="whitespace-nowrap">New Event</span>
          </a>

          <!-- MENU TOGGLE -->
          <button
            type="button"
            (click)="toggleMobileMenu()"
            [attr.aria-expanded]="mobileMenuOpen()"
            aria-label="Toggle workspace menu"
            class="group relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-all duration-300 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 hover:shadow-md active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 sm:h-11 sm:w-11"
          >
            <span
              class="absolute inset-0 scale-0 rounded-xl bg-violet-100/70 transition-transform duration-300 group-hover:scale-100"
            ></span>

            <mat-icon
              class="relative !text-xl transition-all duration-300"
              [class.rotate-90]="mobileMenuOpen()"
            >
              {{ mobileMenuOpen() ? "close" : "menu" }}
            </mat-icon>
          </button>
        </div>
      </header>

      <!-- SIDEBAR NAVIGATION -->

      <!-- RESPONSIVE SIDEBAR -->
      <aside
        [class]="
          mobileMenuOpen()
            ? 'fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(19rem,88vw)] max-w-full flex-col overflow-hidden border-r border-slate-200/80 bg-white shadow-2xl shadow-slate-950/20 transition-transform duration-300 ease-out translate-x-0 lg:static lg:z-20 lg:h-dvh lg:w-64 lg:translate-x-0 lg:shadow-none xl:w-72'
            : 'fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(19rem,88vw)] max-w-full -translate-x-full flex-col overflow-hidden border-r border-slate-200/80 bg-white shadow-2xl shadow-slate-950/20 transition-transform duration-300 ease-out lg:static lg:z-20 lg:h-dvh lg:w-64 lg:translate-x-0 lg:shadow-none xl:w-72'
        "
      >
        <!-- SIDEBAR SCROLL AREA -->
        <div
          class="flex min-h-0 flex-1 flex-col gap-7 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pb-5 pt-4 [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent] sm:gap-8 sm:px-5 sm:pt-5 lg:px-4 xl:px-5"
        >
          <!-- BRAND -->
          <div class="flex shrink-0 items-center justify-between gap-3">
            <a
              routerLink="/dashboard"
              (click)="closeMobileMenu()"
              class="group flex min-w-0 items-center gap-3 rounded-xl outline-none transition-all duration-300 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
            >
              <span
                class="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-lg shadow-violet-200/70 transition-all duration-300 group-hover:rotate-[-5deg] group-hover:scale-105 sm:h-11 sm:w-11"
              >
                <span
                  class="absolute inset-0 bg-white/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                ></span>
                <mat-icon class="relative !text-xl">event</mat-icon>
              </span>

              <span class="min-w-0">
                <span
                  class="block truncate font-display text-lg font-extrabold tracking-tight text-slate-900 transition-colors duration-300 group-hover:text-violet-700 sm:text-xl"
                >
                  EventForge
                </span>
                <span
                  class="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:text-[10px]"
                >
                  Event Management
                </span>
              </span>
            </a>

            <!-- MOBILE CLOSE -->
            <button
              type="button"
              (click)="closeMobileMenu()"
              aria-label="Close workspace menu"
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all duration-300 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-95 lg:hidden"
            >
              <mat-icon class="!text-xl">close</mat-icon>
            </button>
          </div>

          <!-- WORKSPACE NAVIGATION -->
          <div class="shrink-0">
            <div class="mb-3 flex items-center justify-between px-3">
              <p
                class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400"
              >
                Workspace
              </p>
              <span
                class="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
              ></span>
            </div>

            <nav
              class="space-y-1.5"
              aria-label="Organization workspace navigation"
            >
              <!-- DASHBOARD -->
              <a
                routerLink="/dashboard"
                routerLinkActive="!bg-violet-50 !text-violet-700 !font-bold !shadow-sm before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-violet-600"
                [routerLinkActiveOptions]="{ exact: true }"
                (click)="closeMobileMenu()"
                class="group relative flex min-h-12 items-center gap-3 overflow-hidden rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition-all duration-300 hover:translate-x-1 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98]"
              >
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-all duration-300 group-hover:bg-violet-100 group-hover:text-violet-700"
                >
                  <mat-icon class="!text-xl">dashboard</mat-icon>
                </span>
                <span class="min-w-0 flex-1 truncate">Dashboard</span>
                <mat-icon
                  class="!text-lg text-slate-300 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-violet-500"
                >
                  chevron_right
                </mat-icon>
              </a>

              <!-- EVENTS -->
              <a
                routerLink="/events"
                routerLinkActive="!bg-violet-50 !text-violet-700 !font-bold !shadow-sm before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-violet-600"
                [routerLinkActiveOptions]="{ exact: true }"
                (click)="closeMobileMenu()"
                class="group relative flex min-h-12 items-center gap-3 overflow-hidden rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition-all duration-300 hover:translate-x-1 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98]"
              >
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-all duration-300 group-hover:bg-violet-100 group-hover:text-violet-700"
                >
                  <mat-icon class="!text-xl">event</mat-icon>
                </span>
                <span class="min-w-0 flex-1 truncate">Events</span>
                <mat-icon
                  class="!text-lg text-slate-300 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-violet-500"
                >
                  chevron_right
                </mat-icon>
              </a>

              <!-- CREATE EVENT -->
              <a
                routerLink="/events/new"
                routerLinkActive="!bg-violet-50 !text-violet-700 !font-bold !shadow-sm before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-violet-600"
                (click)="closeMobileMenu()"
                class="group relative flex min-h-12 items-center gap-3 overflow-hidden rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition-all duration-300 hover:translate-x-1 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98]"
              >
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-all duration-300 group-hover:bg-violet-100 group-hover:text-violet-700"
                >
                  <mat-icon class="!text-xl">add_circle_outline</mat-icon>
                </span>

                <span class="min-w-0 flex-1 truncate">Create Event</span>

                <span
                  class="shrink-0 rounded-md border border-violet-100 bg-violet-50 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-violet-600 transition-colors group-hover:bg-violet-600 group-hover:text-white"
                >
                  New
                </span>
              </a>

              <!-- ORGANIZATION -->
              <a
                routerLink="/organization"
                routerLinkActive="!bg-violet-50 !text-violet-700 !font-bold !shadow-sm before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-violet-600"
                (click)="closeMobileMenu()"
                class="group relative flex min-h-12 items-center gap-3 overflow-hidden rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition-all duration-300 hover:translate-x-1 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98]"
              >
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-all duration-300 group-hover:bg-violet-100 group-hover:text-violet-700"
                >
                  <mat-icon class="!text-xl">business</mat-icon>
                </span>
                <span class="min-w-0 flex-1 truncate"
                  >Organization Profile</span
                >
                <mat-icon
                  class="!text-lg text-slate-300 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-violet-500"
                >
                  chevron_right
                </mat-icon>
              </a>
            </nav>
          </div>

          <!-- GENERAL LINKS -->
          <div class="shrink-0 border-t border-slate-100 pt-5">
            <p
              class="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400"
            >
              General
            </p>

            <nav class="space-y-1.5">
              <a
                routerLink="/"
                (click)="closeMobileMenu()"
                class="group flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition-all duration-300 hover:translate-x-1 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98]"
              >
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-all duration-300 group-hover:bg-violet-100 group-hover:text-violet-700"
                >
                  <mat-icon class="!text-xl">public</mat-icon>
                </span>

                <span class="min-w-0 flex-1 truncate">Public Directory</span>

                <mat-icon
                  class="!text-base text-slate-400 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-violet-600"
                >
                  open_in_new
                </mat-icon>
              </a>
            </nav>
          </div>
        </div>

        <!-- BOTTOM ORGANIZATION PANEL -->
        <div
          class="z-10 shrink-0 space-y-3 border-t border-slate-200 bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:p-5 lg:p-4 xl:p-5"
        >
          @if (auth.organization(); as org) {
            <!-- ORGANIZATION CARD -->
            <div
              class="group overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-3 transition-all duration-300 hover:border-violet-200 hover:shadow-md hover:shadow-violet-100/60"
            >
              <div class="flex min-w-0 items-center gap-3">
                @if (org.logoUrl) {
                  <img
                    [src]="org.logoUrl"
                    [alt]="org.name"
                    referrerpolicy="no-referrer"
                    class="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-white object-cover shadow-sm transition-transform duration-300 group-hover:scale-105"
                  />
                } @else {
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 text-sm font-extrabold text-white shadow-md shadow-violet-200"
                  >
                    {{ org.name.slice(0, 1).toUpperCase() }}
                  </div>
                }

                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-bold text-slate-900">
                    {{ org.name }}
                  </p>
                  <p class="mt-0.5 truncate text-xs text-slate-500">
                    {{ org.email }}
                  </p>
                </div>

                <span
                  class="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-white bg-emerald-500 shadow-sm"
                  title="Organization account"
                ></span>
              </div>
            </div>
          }

          <!-- SIGN OUT -->
          <button
            type="button"
            (click)="signOut()"
            class="group flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm transition-all duration-300 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 hover:shadow-md hover:shadow-rose-100/60 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
          >
            <mat-icon
              class="!text-lg transition-transform duration-300 group-hover:-translate-x-0.5"
            >
              logout
            </mat-icon>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <!-- MOBILE SIDEBAR OVERLAY -->
      @if (mobileMenuOpen()) {
        <button
          type="button"
          aria-label="Close overlay"
          (click)="closeMobileMenu()"
          class="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] z-30 lg:hidden"
        ></button>
      }

      <!-- MAIN WORKSPACE -->
      <div class="flex-1 min-w-0 w-full flex flex-col">
        @if (auth.supportSession(); as support) {
          <!-- ADMIN SUPPORT SESSION: only a platform admin can be here (token issued by POST /admin/organizations/:id/support-session) -->
          <div
            class="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-xs font-semibold text-white"
          >
            <span class="inline-flex items-center gap-1.5">
              <mat-icon class="!text-base">admin_panel_settings</mat-icon>
              Admin mode: you are managing "{{ support.orgName }}". Every change
              is saved to this organization.
            </span>
            <button
              type="button"
              (click)="exitSupport()"
              class="rounded-lg bg-white/20 px-3 py-1.5 font-bold hover:bg-white/30"
            >
              Back to admin dashboard
            </button>
          </div>
        }
        <!-- DESKTOP TOP HEADER -->
        <header
          class="hidden lg:flex sticky top-0 z-20 items-center justify-between gap-6 xl:gap-8 px-6 xl:px-10 py-4 bg-white/95 backdrop-blur-xl border-b border-slate-200"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-2 text-xs text-slate-400 mb-1">
              <mat-icon class="!text-sm !w-4 !h-4">home</mat-icon>
              <span class="truncate">{{ breadcrumb() }}</span>
            </div>

            <h1
              class="font-display text-xl font-bold tracking-tight text-slate-900 truncate"
            >
              {{ pageTitle() }}
            </h1>
          </div>

          <div class="flex items-center gap-3 shrink-0">
            <a
              routerLink="/events/new"
              class="inline-flex items-center justify-center gap-2 min-h-11 px-4 xl:px-5 py-3 text-sm font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-xl shadow-sm shadow-violet-200 hover:shadow-md hover:-translate-y-0.5 transition-all whitespace-nowrap"
            >
              <mat-icon class="!text-lg">add</mat-icon>
              <span>Create Event</span>
            </a>
          </div>
        </header>

        <!-- PAGE CONTENT -->
        <main
          class="flex-1 min-w-0 w-full px-3 py-4 sm:px-5 sm:py-6 md:px-6 lg:px-8 xl:px-10 lg:py-8 max-w-[1600px] mx-auto"
        >
          <ng-content />
        </main>
      </div>
    </div>
  `,
})
export class WorkspaceShell {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  readonly breadcrumb = input<string>("Organization Workspace");
  readonly pageTitle = input<string>("Dashboard");

  protected readonly mobileMenuOpen = signal(false);

  /**
   * WHAT:  Opens/closes the mobile menu.
   * WHY:   Responsive layout.
   * WHERE: Button.
   */
  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  /**
   * WHAT:  Closes the mobile menu.
   * WHY:   After navigation.
   * WHERE: Links.
   */
  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  /**
   * WHAT:  Logs out and goes to /login.
   * WHY:   Revokes the server token.
   * WHERE: Sign-out button.
   */
  protected async signOut(): Promise<void> {
    const wasSupport = !!this.auth.supportSession();
    await this.auth.logout();
    await this.router.navigate([wasSupport ? "/admin" : "/login"]);
  }

  /**
   * WHAT:  Leaves the admin support session and returns to the admin dashboard.
   * WHERE: Amber support banner.
   */
  protected async exitSupport(): Promise<void> {
    this.auth.endSupportSession();
    await this.router.navigate(["/admin"]);
  }
}
