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
      <header
        class="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5 py-3 bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-sm"
      >
        <a
          routerLink="/dashboard"
          class="flex items-center gap-2 sm:gap-2.5 font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap min-w-0"
        >
          <span
            class="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0"
          >
            <mat-icon class="!text-lg">event</mat-icon>
          </span>
          <span class="truncate">EventForge</span>
        </a>

        <div class="flex items-center gap-2 shrink-0">
          <a
            routerLink="/events/new"
            class="inline-flex items-center justify-center gap-1.5 min-h-10 px-2.5 sm:px-3.5 py-2 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-xl shadow-sm transition-colors whitespace-nowrap"
          >
            <mat-icon class="!text-base">add</mat-icon>
            <span>New Event</span>
          </a>

          <button
            type="button"
            (click)="toggleMobileMenu()"
            aria-label="Toggle workspace menu"
            class="w-10 h-10 flex items-center justify-center text-slate-600 hover:text-violet-700 hover:bg-violet-50 rounded-xl border border-slate-200 transition-colors shrink-0"
          >
            <mat-icon>{{ mobileMenuOpen() ? "close" : "menu" }}</mat-icon>
          </button>
        </div>
      </header>

      <!-- SIDEBAR NAVIGATION -->
      <aside
        [class]="
          mobileMenuOpen()
            ? 'fixed inset-y-0 left-0 z-40 w-[280px] max-w-[85vw] bg-white border-r border-slate-200 flex flex-col justify-between p-4 sm:p-5 shadow-2xl overflow-y-auto lg:overflow-y-visible lg:shadow-none lg:sticky lg:top-0 lg:h-screen lg:shrink-0'
            : 'hidden lg:flex w-64 xl:w-72 shrink-0 bg-white border-r border-slate-200 flex-col justify-between p-4 xl:p-5 sticky top-0 h-screen'
        "
      >
        <div class="space-y-6 sm:space-y-8">
          <!-- BRAND -->
          <div class="flex items-center justify-between">
            <a
              routerLink="/dashboard"
              class="flex items-center gap-2.5 font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap"
            >
              <span
                class="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-md shadow-violet-200 shrink-0"
              >
                <mat-icon class="!text-xl">event</mat-icon>
              </span>
              EventForge
            </a>

            <button
              type="button"
              (click)="closeMobileMenu()"
              class="lg:hidden w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
              aria-label="Close menu"
            >
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <!-- WORKSPACE LABEL -->
          <div>
            <p
              class="px-3 mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400"
            >
              Workspace
            </p>

            <nav
              class="space-y-1"
              aria-label="Organization workspace navigation"
            >
              <a
                routerLink="/dashboard"
                routerLinkActive="!bg-violet-50 !text-violet-700 !font-bold before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-violet-600"
                [routerLinkActiveOptions]="{ exact: true }"
                (click)="closeMobileMenu()"
                class="relative flex items-center gap-3 min-h-11 px-3 py-3 text-sm font-medium rounded-xl text-slate-600 hover:bg-slate-50 hover:text-violet-700 transition-all"
              >
                <mat-icon class="!text-xl shrink-0">dashboard</mat-icon>
                <span>Dashboard</span>
              </a>

              <a
                routerLink="/events"
                routerLinkActive="!bg-violet-50 !text-violet-700 !font-bold before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-violet-600"
                [routerLinkActiveOptions]="{ exact: true }"
                (click)="closeMobileMenu()"
                class="relative flex items-center gap-3 min-h-11 px-3 py-3 text-sm font-medium rounded-xl text-slate-600 hover:bg-slate-50 hover:text-violet-700 transition-all"
              >
                <mat-icon class="!text-xl shrink-0">event</mat-icon>
                <span>Events</span>
              </a>

              <a
                routerLink="/events/new"
                routerLinkActive="!bg-violet-50 !text-violet-700 !font-bold before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-violet-600"
                (click)="closeMobileMenu()"
                class="relative flex items-center gap-3 min-h-11 px-3 py-3 text-sm font-medium rounded-xl text-slate-600 hover:bg-slate-50 hover:text-violet-700 transition-all"
              >
                <mat-icon class="!text-xl shrink-0"
                  >add_circle_outline</mat-icon
                >
                <span>Create Event</span>
                <span
                  class="ml-auto text-[9px] font-bold uppercase tracking-wider text-violet-600 bg-violet-50 px-2 py-1 rounded-md shrink-0"
                >
                  New
                </span>
              </a>

              <a
                routerLink="/organization"
                routerLinkActive="!bg-violet-50 !text-violet-700 !font-bold before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-violet-600"
                (click)="closeMobileMenu()"
                class="relative flex items-center gap-3 min-h-11 px-3 py-3 text-sm font-medium rounded-xl text-slate-600 hover:bg-slate-50 hover:text-violet-700 transition-all"
              >
                <mat-icon class="!text-xl shrink-0">business</mat-icon>
                <span>Organization Profile</span>
              </a>
            </nav>
          </div>

          <!-- GENERAL LINKS -->
          <div class="pt-5 border-t border-slate-100">
            <p
              class="px-3 mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400"
            >
              General
            </p>

            <nav class="space-y-1">
              <a
                routerLink="/"
                class="flex items-center gap-3 min-h-11 px-3 py-3 text-sm font-medium text-slate-600 hover:text-violet-700 hover:bg-violet-50 rounded-xl transition-colors"
              >
                <mat-icon class="!text-xl shrink-0">public</mat-icon>
                <span>Public Directory</span>
                <mat-icon class="!text-base ml-auto opacity-50 shrink-0"
                  >open_in_new</mat-icon
                >
              </a>
            </nav>
          </div>
        </div>

        <!-- ORGANIZATION PROFILE & SIGN OUT -->
        <div class="pt-5 mt-6 border-t border-slate-200 space-y-4">
          @if (auth.organization(); as org) {
            <div class="p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <div class="flex items-center gap-3">
                @if (org.logoUrl) {
                  <img
                    [src]="org.logoUrl"
                    [alt]="org.name"
                    referrerpolicy="no-referrer"
                    class="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                  />
                } @else {
                  <div
                    class="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center text-sm font-bold shrink-0 shadow-sm"
                  >
                    {{ org.name.slice(0, 1).toUpperCase() }}
                  </div>
                }

                <div class="min-w-0 flex-1">
                  <p class="text-sm font-bold text-slate-900 truncate">
                    {{ org.name }}
                  </p>
                  <p class="text-xs text-slate-500 truncate mt-0.5">
                    {{ org.email }}
                  </p>
                </div>

                <span
                  class="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                  title="Organization account"
                ></span>
              </div>
            </div>
          }

          <button
            type="button"
            (click)="signOut()"
            class="w-full min-h-11 flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-100 rounded-xl transition-all"
          >
            <mat-icon class="!text-lg">logout</mat-icon>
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
          <div class="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-xs font-semibold text-white">
            <span class="inline-flex items-center gap-1.5">
              <mat-icon class="!text-base">admin_panel_settings</mat-icon>
              Admin mode: you are managing "{{ support.orgName }}". Every change is saved to this organization.
            </span>
            <button type="button" (click)="exitSupport()" class="rounded-lg bg-white/20 px-3 py-1.5 font-bold hover:bg-white/30">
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
