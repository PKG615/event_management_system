/**
 * FILE: Events list page: every event of the organization with status and quick links.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { RouterLink } from "@angular/router";
import { ApiClient, extractApiErrorMessage } from "../../core/api.client";
import { WorkspaceShell } from "../../shared/workspace-shell";
import type { EventRecord } from "../../../shared/models";

/**
 * WHAT:  Events list component.
 * WHY:   GET /events.
 * WHERE: Route "/events" (guarded).
 */
@Component({
  selector: "app-events-list",
  imports: [RouterLink, MatIconModule, WorkspaceShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Events list component. Why: GET /events. Used at: Route "/events" (guarded). -->

    <app-workspace-shell
      breadcrumb="Organization Workspace"
      pageTitle="All Events"
    >
      <!-- Header / Search / Filters -->

      <section
        class="flex w-full min-w-0 flex-col gap-5 sm:gap-6 animate-enter"
      >
        <!-- Section Introduction -->
        <div class="flex min-w-0 flex-col gap-2">
          <span
            class="inline-flex w-fit items-center gap-1.5 rounded-full border border-violet-100 bg-violet-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700 sm:text-xs"
          >
            <mat-icon class="!h-4 !w-4 !text-sm">event_note</mat-icon>
            Event Management
          </span>

          <h2
            class="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl lg:text-3xl"
          >
            Manage Your Events
          </h2>

          <p
            class="max-w-2xl text-xs leading-relaxed text-slate-500 sm:text-sm"
          >
            Keep all your events organized in one place. Search by event name or
            category, filter by publication status, and create new experiences
            whenever you're ready.
          </p>
        </div>

        <!-- Search, Filters & Create -->
        <div
          class="flex w-full min-w-0 flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between"
        >
          <div
            class="flex min-w-0 w-full flex-col gap-3 sm:gap-4 md:flex-row md:items-center lg:flex-1"
          >
            <!-- Search -->
            <div
              class="flex min-w-0 w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm transition-all duration-200 focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-100 md:max-w-md lg:max-w-lg"
            >
              <mat-icon class="shrink-0 text-slate-400">search</mat-icon>

              <input
                type="search"
                [value]="searchQuery()"
                (input)="searchQuery.set($any($event.target).value)"
                placeholder="Search events by name or category..."
                aria-label="Search events by name or category"
                class="w-full min-w-0 border-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:ring-0"
              />
            </div>

            <!-- Status Filters -->
            <div
              class="flex w-full min-w-0 gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1 sm:w-fit sm:max-w-full"
              role="group"
              aria-label="Filter events by status"
            >
              @for (
                tab of ["all", "published", "draft", "unpublished"];
                track tab
              ) {
                <button
                  type="button"
                  (click)="statusFilter.set(tab)"
                  [class.active]="statusFilter() === tab"
                  [attr.aria-pressed]="statusFilter() === tab"
                  class="status-filter-btn shrink-0 rounded-lg px-3 py-2 text-xs font-semibold capitalize transition-all duration-200 hover:bg-white hover:text-violet-700 hover:shadow-sm active:scale-[0.97] sm:px-4 sm:text-sm"
                >
                  {{ tab }}
                </button>
              }
            </div>
          </div>

          <!-- Create Event -->
          <a
            routerLink="/events/new"
            class="create-event-btn inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] sm:w-fit"
          >
            <mat-icon class="shrink-0">add</mat-icon>
            <span>Create New Event</span>
          </a>
        </div>
      </section>

      <!-- Error Message -->
      @if (errorMessage()) {
        <div
          class="events-error mt-4 flex min-w-0 items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 animate-enter sm:mt-5 sm:p-4"
          role="alert"
        >
          <mat-icon class="shrink-0">error_outline</mat-icon>
          <span class="min-w-0 break-words">{{ errorMessage() }}</span>
        </div>
      }

      <!-- Loading Skeleton -->
      @if (loading()) {
        <div
          class="events-list mt-5 flex w-full min-w-0 flex-col gap-4 sm:mt-6"
        >
          @for (n of [1, 2, 3]; track n) {
            <div
              class="event-skeleton flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5 lg:gap-5"
            >
              <div
                class="skeleton-image h-40 w-full shrink-0 animate-pulse rounded-xl bg-slate-100 sm:h-28 sm:w-36 lg:h-32 lg:w-40"
              ></div>

              <div class="skeleton-content flex min-w-0 flex-1 flex-col gap-3">
                <div
                  class="skeleton-line skeleton-small h-3 w-24 max-w-full animate-pulse rounded bg-slate-100"
                ></div>
                <div
                  class="skeleton-line skeleton-title h-6 w-3/4 max-w-full animate-pulse rounded bg-slate-100"
                ></div>
                <div
                  class="skeleton-line skeleton-medium h-4 w-1/2 max-w-full animate-pulse rounded bg-slate-100"
                ></div>
              </div>

              <div
                class="skeleton-actions grid w-full grid-cols-2 gap-2 sm:w-32 sm:grid-cols-1 lg:w-36"
              >
                <div
                  class="skeleton-line h-9 animate-pulse rounded-lg bg-slate-100"
                ></div>
                <div
                  class="skeleton-line h-9 animate-pulse rounded-lg bg-slate-100"
                ></div>
              </div>
            </div>
          }
        </div>

        <!-- Empty State -->
      } @else if (filteredEvents().length === 0) {
        <div
          class="events-empty mx-auto mt-6 flex w-full max-w-xl flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center animate-enter sm:mt-8 sm:px-8 sm:py-14"
        >
          <div
            class="events-empty__icon mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 sm:h-20 sm:w-20"
          >
            <mat-icon class="!text-3xl sm:!text-4xl">event_busy</mat-icon>
          </div>

          <h3 class="text-lg font-bold text-slate-800 sm:text-xl">
            No matching events found
          </h3>

          <p class="mt-2 max-w-sm text-sm leading-6 text-slate-500">
            Create a new event or adjust your search filter.
          </p>

          <a
            routerLink="/events/new"
            class="create-event-btn mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] sm:w-fit"
          >
            <mat-icon class="shrink-0">add</mat-icon>
            <span>Create Event</span>
          </a>
        </div>

        <!-- Events List -->
      } @else {
        <div
          class="events-list mt-5 flex w-full min-w-0 flex-col gap-4 sm:mt-6 sm:gap-5"
        >
          @for (ev of filteredEvents(); track ev.id) {
            
<article
  class="event-card group relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm shadow-slate-200/40 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/60 motion-reduce:transform-none motion-reduce:transition-none sm:gap-5 sm:rounded-3xl sm:p-5 lg:flex-row lg:items-center lg:gap-5 lg:p-5 xl:gap-6 xl:p-6 animate-enter"
>
  <!-- Subtle Cinematic Accent -->
  <div
    class="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 opacity-80"
  ></div>

  <!-- Event Information -->
  <div
    class="event-card__main flex min-w-0 w-full flex-col gap-4 sm:gap-5 lg:flex-1 lg:flex-row lg:items-center"
  >
    <!-- Event Banner -->
    @if (ev.bannerUrl) {
      <div
        class="group/image relative h-40 w-full shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-violet-50 to-slate-100 sm:h-48 lg:h-28 lg:w-36 xl:h-32 xl:w-44"
      >
        <img
          [src]="ev.bannerUrl"
          [alt]="ev.name"
          referrerpolicy="no-referrer"
          class="event-card__image h-full w-full object-cover transition-transform duration-700 ease-out group-hover/image:scale-110 motion-reduce:transition-none"
        />

        <div
          class="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-transparent opacity-60"
        ></div>
      </div>
    }

    <!-- Event Content -->
    <div
      class="event-card__content flex min-w-0 flex-1 flex-col gap-3 sm:gap-3.5"
    >
      <!-- Event Meta -->
      <div
        class="event-card__meta flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2 text-[11px] sm:gap-x-3 sm:text-xs lg:text-sm"
      >
        <span
          class="event-category inline-flex min-w-0 items-center gap-1.5 rounded-lg bg-violet-50 px-2 py-1 font-semibold text-violet-700 ring-1 ring-inset ring-violet-100"
        >
          <mat-icon class="shrink-0 !text-[16px] !leading-4">category</mat-icon>
          <span class="break-words">{{ ev.category }}</span>
        </span>

        <span class="hidden text-slate-300 sm:inline">•</span>

        <span
          class="event-date inline-flex min-w-0 flex-wrap items-center gap-1.5 text-slate-500"
        >
          <mat-icon
            class="shrink-0 !text-[16px] !leading-4 text-slate-400"
          >
            calendar_today
          </mat-icon>

          <span class="break-words">
            {{ ev.eventDate }} {{ ev.startTime }}–{{ ev.endTime }}
          </span>
        </span>

        <span class="hidden text-slate-300 sm:inline">•</span>

        <span
          class="event-status inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[10px] font-bold capitalize tracking-wide ring-1 ring-inset sm:text-xs"
          [class.status-published]="ev.publicationStatus === 'published'"
          [class.status-draft]="ev.publicationStatus === 'draft'"
        >
          {{ ev.publicationStatus.replace("_", " ") }}
        </span>
      </div>

      <!-- Event Name -->
      <h3
        class="event-card__title min-w-0 break-words text-base font-bold leading-snug tracking-tight text-slate-900 transition-colors duration-200 group-hover:text-violet-800 sm:text-lg lg:text-lg xl:text-xl"
      >
        {{ ev.name }}
      </h3>

      <!-- Event Description -->
      <div class="event-card__description flex min-w-0 items-start gap-2">
        <div
          class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-100"
        >
          <mat-icon class="!text-[15px] !leading-4">
            description
          </mat-icon>
        </div>

        <p
          class="line-clamp-2 min-w-0 max-w-3xl text-xs leading-relaxed text-slate-500 sm:text-sm sm:leading-6"
        >
          @if (ev.description) {
            {{ ev.description }}
          } @else {
            Join us for this exciting event. Explore event details,
            registration information, and everything participants need to know.
          }
        </p>
      </div>

      <!-- Event Footer -->
      <div
        class="event-card__footer flex min-w-0 flex-col gap-2.5 text-xs text-slate-500 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-2 sm:text-sm"
      >
        <span
          class="event-slug inline-flex min-w-0 max-w-full items-start gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
        >
          <mat-icon class="shrink-0 !text-base text-slate-400">
            link
          </mat-icon>

          <span class="min-w-0 break-all font-medium text-slate-600">
            /event/{{ ev.slug }}
          </span>
        </span>

        <span
          class="event-seats inline-flex min-w-0 items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
        >
          <mat-icon class="shrink-0 !text-base text-violet-500">
            groups
          </mat-icon>

          <span class="break-words font-medium text-slate-600">
            {{ ev.confirmedRegistrations }} /
            {{ ev.maxRegistrations }} seats
          </span>
        </span>
      </div>
    </div>
  </div>

  <!-- Event Actions -->
  <div
    class="event-card__actions grid w-full min-w-0 grid-cols-2 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3 sm:gap-2.5 sm:pt-5 md:gap-3 lg:w-auto lg:min-w-[260px] lg:max-w-[340px] lg:shrink-0 lg:grid-cols-2 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0 xl:min-w-[340px] xl:max-w-[390px] xl:grid-cols-3 xl:pl-6"
  >
    <!-- Details -->
    <a
      [routerLink]="['/events', ev.id, 'edit']"
      class="event-action-btn group/btn inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 hover:shadow-md active:scale-95 motion-reduce:transform-none sm:gap-2 sm:text-sm"
    >
      <mat-icon
        class="shrink-0 !text-[17px] transition-transform duration-200 group-hover/btn:scale-110"
      >
        edit
      </mat-icon>
      <span>Details</span>
    </a>

    <!-- Page Builder -->
    <a
      [routerLink]="['/events', ev.id, 'page-builder']"
      class="event-action-btn group/btn inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 hover:shadow-md active:scale-95 motion-reduce:transform-none sm:gap-2 sm:text-sm"
    >
      <mat-icon
        class="shrink-0 !text-[17px] transition-transform duration-200 group-hover/btn:scale-110"
      >
        web
      </mat-icon>
      <span class="truncate">Page Builder</span>
    </a>

    <!-- Form Builder -->
    <a
      [routerLink]="['/events', ev.id, 'form-builder']"
      class="event-action-btn group/btn inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 hover:shadow-md active:scale-95 motion-reduce:transform-none sm:gap-2 sm:text-sm"
    >
      <mat-icon
        class="shrink-0 !text-[17px] transition-transform duration-200 group-hover/btn:scale-110"
      >
        dynamic_form
      </mat-icon>
      <span class="truncate">Form Builder</span>
    </a>

    <!-- Tickets -->
    <a
      [routerLink]="['/events', ev.id, 'tickets']"
      class="event-action-btn group/btn inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 hover:shadow-md active:scale-95 motion-reduce:transform-none sm:gap-2 sm:text-sm"
    >
      <mat-icon
        class="shrink-0 !text-[17px] transition-transform duration-200 group-hover/btn:scale-110"
      >
        confirmation_number
      </mat-icon>
      <span>Tickets</span>
    </a>

    <!-- Manage -->
    <a
      [routerLink]="['/events', ev.id, 'manage']"
      class="event-action-btn event-action-btn--primary group/manage col-span-2 inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-2.5 text-xs font-bold text-white shadow-md shadow-violet-200/60 transition-all duration-300 hover:-translate-y-0.5 hover:from-violet-700 hover:to-indigo-700 hover:shadow-lg hover:shadow-violet-300/50 active:scale-[0.97] motion-reduce:transform-none sm:col-span-1 sm:text-sm lg:col-span-2 xl:col-span-1"
    >
      <span>Manage</span>

      <mat-icon
        class="shrink-0 !text-[17px] transition-transform duration-300 group-hover/manage:translate-x-1"
      >
        arrow_forward
      </mat-icon>
    </a>
  </div>
</article>

          }
        </div>
      }
    </app-workspace-shell>
  `,
})
export class EventsList implements OnInit {
  private readonly api = inject(ApiClient);

  protected readonly loading = signal(true);
  protected readonly errorMessage = signal("");
  protected readonly events = signal<EventRecord[]>([]);
  protected readonly searchQuery = signal("");
  protected readonly statusFilter = signal<string>("all");

  protected readonly filteredEvents = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.statusFilter();
    return this.events().filter((ev) => {
      if (st !== "all" && ev.publicationStatus !== st) return false;
      if (!q) return true;
      return (
        ev.name.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
      );
    });
  });

  /**
   * WHAT:  Loads the events.
   * WHY:   First render.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    try {
      const res = await this.api.listEvents();
      this.events.set(res.events);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
