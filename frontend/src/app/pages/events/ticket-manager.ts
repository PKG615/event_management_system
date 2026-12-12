/**
 * FILE: Step 4: ticket categories and capacity.
 * Uses GET/POST/PATCH/DELETE /events/:id/tickets and PUT /events/:id/capacity.
 */
import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ApiClient, extractApiErrorMessage } from '../../core/api.client';
import { EventStepper } from '../../shared/event-stepper';
import { WorkspaceShell } from '../../shared/workspace-shell';
import type { EventRecord, TicketCategory } from '../../../shared/models';

/**
 * WHAT:  Ticket manager component.
 * WHY:   At least one ticket category is needed before an event can be published.
 * WHERE: Route "/events/:id/tickets".
 */
@Component({
  selector: 'app-ticket-manager',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, WorkspaceShell, EventStepper],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Ticket manager component. Why: At least one ticket category is needed before an event can be published. Used at: Route "/events/:id/tickets". -->
    

<app-workspace-shell breadcrumb="Event Setup · Step 4 of 5" pageTitle="Tickets & Capacity">
  <div class="ticket-capacity-page w-full min-w-0 max-w-full space-y-5 sm:space-y-6">
    <app-event-stepper [event]="event()" />

    @if (loading()) {
      <div class="mt-5 grid w-full min-w-0 grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 lg:gap-6">
        <div class="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-4 sm:h-72 sm:p-6 lg:p-8"></div>
        <div class="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-4 sm:h-72 sm:p-6 lg:p-8"></div>
      </div>
    } @else {
      @if (errorMessage()) {
        <div class="ticket-alert ticket-alert-error mb-4 flex min-w-0 items-start gap-2 break-words sm:mb-5">
          <mat-icon class="shrink-0">error_outline</mat-icon>
          <span class="min-w-0 break-words">{{ errorMessage() }}</span>
        </div>
      }

      @if (savedMessage()) {
        <div class="ticket-alert ticket-alert-success mb-4 flex min-w-0 items-start gap-2 break-words sm:mb-5">
          <mat-icon class="shrink-0">check_circle</mat-icon>
          <span class="min-w-0 break-words">{{ savedMessage() }}</span>
        </div>
      }

      <!-- Page Heading -->
      <div class="ticket-page-heading flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="min-w-0">
          <span class="ticket-eyebrow block break-words text-xs">EVENT CONFIGURATION · STEP 04</span>
          <h2 class="mt-1 break-words text-xl font-bold sm:text-2xl lg:text-3xl">
            Tickets & Capacity
          </h2>
          <p class="mt-1 max-w-2xl break-words text-sm text-slate-500 sm:text-base">
            Manage your event registration limits, ticket categories and availability.
          </p>
        </div>

        <a
          [routerLink]="['/events', eventId(), 'manage']"
          class="ticket-next-button flex w-full shrink-0 items-center justify-center gap-2 sm:w-auto"
        >
          <span>Next: Publish</span>
          <mat-icon>arrow_forward</mat-icon>
        </a>
      </div>

      <!-- Main Content -->
      <div class="ticket-main-grid grid min-w-0 grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-12 lg:gap-6">

        <!-- Capacity & Registration Window -->
        <section class="ticket-panel capacity-panel min-w-0 w-full lg:col-span-5">
          <div class="ticket-panel-heading flex min-w-0 items-start gap-3">
            <div class="ticket-heading-icon flex shrink-0 items-center justify-center">
              <mat-icon>event_available</mat-icon>
            </div>
            <div class="min-w-0">
              <h3 class="break-words text-base font-semibold sm:text-lg">
                Event Capacity & Window
              </h3>
              <p class="mt-1 break-words text-sm">
                Configure registration limits and availability dates.
              </p>
            </div>
          </div>

          <div class="capacity-info mt-4 flex min-w-0 items-start gap-2 rounded-xl p-3 sm:p-4">
            <mat-icon class="shrink-0">info</mat-icon>
            <p class="min-w-0 break-words text-sm leading-relaxed">
              All registrations are 100% free. Registrations automatically stop
              when capacity is reached or the registration period ends.
            </p>
          </div>

          <!-- ACTION saveCapacity(): Saves maximum registrations and the sale window. Why: Applies to all tickets. -->
          <form [formGroup]="capacityForm" (ngSubmit)="saveCapacity()" class="mt-5 space-y-4 sm:space-y-5">
            <div class="ticket-field min-w-0">
              <label for="tkt-max-reg" class="block break-words">
                Maximum Event Registrations <span>*</span>
              </label>
              <div class="ticket-input-wrap flex min-w-0 items-center">
                <mat-icon class="shrink-0">groups</mat-icon>
                <input
                  id="tkt-max-reg"
                  type="number"
                  formControlName="maxRegistrations"
                  min="1"
                  placeholder="Enter maximum registrations"
                  class="w-full min-w-0"
                />
              </div>
              <small class="block break-words">
                Total number of attendees allowed for this event.
              </small>
            </div>

            <div class="ticket-field min-w-0">
              <label for="tkt-reg-start" class="flex flex-wrap items-center gap-2">
                <span>Registration Opens At</span>
                <span class="optional-label">OPTIONAL</span>
              </label>
              <div class="ticket-input-wrap flex min-w-0 items-center">
                <mat-icon class="shrink-0">calendar_today</mat-icon>
                <input
                  id="tkt-reg-start"
                  type="datetime-local"
                  formControlName="registrationStartAt"
                  class="w-full min-w-0"
                />
              </div>
            </div>

            <div class="ticket-field min-w-0">
              <label for="tkt-reg-end" class="flex flex-wrap items-center gap-2">
                <span>Registration Closes At</span>
                <span class="optional-label">OPTIONAL</span>
              </label>
              <div class="ticket-input-wrap flex min-w-0 items-center">
                <mat-icon class="shrink-0">event_busy</mat-icon>
                <input
                  id="tkt-reg-end"
                  type="datetime-local"
                  formControlName="registrationEndAt"
                  class="w-full min-w-0"
                />
              </div>
            </div>

            <button
              type="submit"
              [disabled]="savingCapacity()"
              class="ticket-primary-button flex w-full items-center justify-center gap-2"
            >
              <mat-icon>{{ savingCapacity() ? 'sync' : 'save' }}</mat-icon>
              <span class="break-words">
                {{ savingCapacity() ? 'Updating...' : 'Save Capacity & Window' }}
              </span>
            </button>
          </form>
        </section>

        <!-- Ticket Categories -->
        
<section class="min-w-0 w-full space-y-6 sm:space-y-8 lg:col-span-7">

  <!-- EXISTING TICKETS -->
  <div class="min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg hover:shadow-indigo-100/40">

    <!-- HEADER -->
    <div class="flex min-w-0 items-start gap-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 via-white to-white p-4 sm:p-5 lg:p-6">

      <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200 transition duration-300 hover:rotate-6 hover:scale-110 sm:h-12 sm:w-12">
        <mat-icon>confirmation_number</mat-icon>
      </div>

      <div class="min-w-0 flex-1">
        <h3 class="break-words text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
          Free Ticket Categories
        </h3>
        <p class="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
          Create and manage passes for your attendees.
        </p>
      </div>

      <span class="shrink-0 rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-[10px] font-bold text-indigo-700 shadow-sm sm:text-xs">
        FREE PASSES
      </span>
    </div>

    <!-- TICKET LIST -->
    <div class="space-y-4 p-4 sm:p-5 lg:p-6">

      @for (tkt of tickets(); track tkt.id) {
        <article
          class="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-100/50 sm:p-5"
        >

          <!-- HOVER ACCENT -->
          <div class="absolute inset-y-0 left-0 w-1 origin-bottom scale-y-0 rounded-full bg-indigo-500 transition-transform duration-300 group-hover:scale-y-100"></div>

          <!-- TICKET CONTENT -->
          <div class="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">

            <!-- ICON -->
            <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-indigo-600 group-hover:text-white sm:h-12 sm:w-12">
              <mat-icon>local_activity</mat-icon>
            </div>

            <!-- DETAILS -->
            <div class="min-w-0 flex-1">

              <div class="flex min-w-0 flex-wrap items-center gap-2">
                <h4 class="min-w-0 break-words text-sm font-extrabold text-slate-900 sm:text-base">
                  {{ tkt.name }}
                </h4>

                <span class="shrink-0 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[9px] font-extrabold tracking-wider text-emerald-700">
                  FREE
                </span>
              </div>

              @if (tkt.description) {
                <p class="mt-1.5 break-words text-xs leading-relaxed text-slate-500 sm:text-sm">
                  {{ tkt.description }}
                </p>
              }

              <!-- TICKET STATISTICS -->
              <div class="mt-4 grid grid-cols-3 gap-2 sm:gap-3">

                <div class="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-2.5 transition-colors duration-300 group-hover:bg-indigo-50/60 sm:p-3">
                  <div class="flex flex-wrap items-center gap-1 text-[10px] font-semibold text-slate-500 sm:text-xs">
                    <mat-icon class="text-sm text-indigo-500">confirmation_number</mat-icon>
                    Allocated
                  </div>
                  <strong class="mt-2 block break-words text-lg font-extrabold tabular-nums text-slate-900 sm:text-xl">
                    {{ tkt.quantity }}
                  </strong>
                </div>

                <div class="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-2.5 transition-colors duration-300 group-hover:bg-indigo-50/60 sm:p-3">
                  <div class="flex flex-wrap items-center gap-1 text-[10px] font-semibold text-slate-500 sm:text-xs">
                    <mat-icon class="text-sm text-emerald-500">check_circle</mat-icon>
                    Confirmed
                  </div>
                  <strong class="mt-2 block break-words text-lg font-extrabold tabular-nums text-slate-900 sm:text-xl">
                    {{ tkt.confirmedCount }}
                  </strong>
                </div>

                <div class="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-2.5 transition-colors duration-300 group-hover:bg-indigo-50/60 sm:p-3">
                  <div class="flex flex-wrap items-center gap-1 text-[10px] font-semibold text-slate-500 sm:text-xs">
                    <mat-icon class="text-sm text-amber-500">event_seat</mat-icon>
                    Remaining
                  </div>
                  <strong class="mt-2 block break-words text-lg font-extrabold tabular-nums text-slate-900 sm:text-xl">
                    {{ tkt.remainingCount }}
                  </strong>
                </div>

              </div>
            </div>
          </div>

          <!-- ACTIONS -->
          <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 sm:justify-end">

            <button
              type="button"
              (click)="adjustTicketQuantity(tkt, tkt.quantity + 10)"
              class="inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-600 hover:bg-indigo-600 hover:text-white hover:shadow-md hover:shadow-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:flex-none sm:px-4"
            >
              <mat-icon class="text-base">add</mat-icon>
              <span>10</span>
            </button>

            <button
              type="button"
              (click)="startEditTicket(tkt)"
              class="inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:flex-none sm:px-4"
            >
              <mat-icon class="text-base">edit</mat-icon>
              <span>Edit</span>
            </button>

            <button
              type="button"
              [disabled]="tkt.confirmedCount > 0"
              (click)="removeTicket(tkt.id)"
              class="inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition-all duration-300 hover:-translate-y-0.5 hover:border-rose-500 hover:bg-rose-600 hover:text-white hover:shadow-md hover:shadow-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:bg-rose-50 disabled:hover:text-rose-600 sm:flex-none sm:px-4"
            >
              <mat-icon class="text-base">delete_outline</mat-icon>
              <span>Delete</span>
            </button>

          </div>
        </article>
      }
    </div>
  </div>

  <!-- ADD / EDIT TICKET FORM -->
  <form
    [formGroup]="ticketForm"
    (ngSubmit)="saveTicket()"
    class="min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg hover:shadow-indigo-100/40"
  >

    <!-- FORM HEADER -->
    <div class="flex min-w-0 flex-wrap items-start gap-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 via-white to-white p-4 sm:p-5 lg:p-6">

      <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200 transition duration-300 hover:rotate-6 hover:scale-110 sm:h-12 sm:w-12">
        <mat-icon>
          {{ editingTicketId() ? 'edit_note' : 'add_circle_outline' }}
        </mat-icon>
      </div>

      <div class="min-w-0 flex-1">
        <h3 class="break-words text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
          {{ editingTicketId() ? 'Edit Ticket Category' : 'Add Ticket Category' }}
        </h3>

        <p class="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
          Configure the name, allocation and details of your pass.
        </p>
      </div>

      @if (editingTicketId()) {
        <button
          type="button"
          (click)="cancelEdit()"
          class="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition-all duration-300 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <mat-icon class="text-base">close</mat-icon>
          Cancel edit
        </button>
      }
    </div>

    <!-- FORM BODY -->
    <div class="space-y-5 p-4 sm:p-5 lg:p-6">

      <div class="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-4">

        <!-- CATEGORY NAME -->
        <div class="min-w-0 sm:col-span-2">
          <label for="tkt-cat-name" class="mb-2 block text-xs font-bold text-slate-700 sm:text-sm">
            Category Name <span class="text-rose-500">*</span>
          </label>

          <div class="group relative">
            <mat-icon class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-slate-400 transition-colors group-focus-within:text-indigo-600">
              sell
            </mat-icon>

            <input
              id="tkt-cat-name"
              type="text"
              formControlName="name"
              placeholder="e.g., Student Pass"
              class="box-border min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </div>
        </div>

        <!-- QUANTITY -->
        <div class="min-w-0">
          <label for="tkt-cat-qty" class="mb-2 block text-xs font-bold text-slate-700 sm:text-sm">
            Quantity <span class="text-rose-500">*</span>
          </label>

          <div class="group relative">
            <mat-icon class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-slate-400 transition-colors group-focus-within:text-indigo-600">
              numbers
            </mat-icon>

            <input
              id="tkt-cat-qty"
              type="number"
              formControlName="quantity"
              min="1"
              placeholder="e.g., 100"
              class="box-border min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </div>
        </div>

        <!-- DESCRIPTION -->
        <div class="min-w-0 sm:col-span-3">
          <label for="tkt-cat-desc" class="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-700 sm:text-sm">
            Description
            <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-slate-500">
              OPTIONAL
            </span>
          </label>

          <div class="group relative">
            <mat-icon class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-slate-400 transition-colors group-focus-within:text-indigo-600">
              description
            </mat-icon>

            <input
              id="tkt-cat-desc"
              type="text"
              formControlName="description"
              placeholder="Optional eligibility or pass details"
              class="box-border min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </div>
        </div>
      </div>

      <!-- FORM FOOTER -->
      <div class="flex min-w-0 flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">

        <p class="text-xs leading-relaxed text-slate-400">
          <mat-icon class="mr-1 inline-block align-middle text-sm">info</mat-icon>
          Fields marked with * are required.
        </p>

        <button
          type="submit"
          [disabled]="savingTicket()"
          class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-indigo-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-xl hover:shadow-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:w-auto"
        >
          @if (savingTicket()) {
            <mat-icon class="animate-spin">refresh</mat-icon>
            <span>Please wait...</span>
          } @else {
            <mat-icon>
              {{ editingTicketId() ? 'save' : 'add' }}
            </mat-icon>
            <span>
              {{ editingTicketId() ? 'Update Category' : 'Create Category' }}
            </span>
          }
        </button>
      </div>
    </div>
  </form>
</section>

      </div>
    }
  </div>
</app-workspace-shell>


  `,
})
export class TicketManager implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiClient);

  readonly eventId = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly savingCapacity = signal(false);
  protected readonly savingTicket = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly savedMessage = signal('');
  protected readonly event = signal<EventRecord | null>(null);
  protected readonly tickets = signal<TicketCategory[]>([]);
  protected readonly editingTicketId = signal<string | null>(null);

  protected readonly capacityForm = this.fb.nonNullable.group({
    maxRegistrations: [100, [Validators.required, Validators.min(1)]],
    registrationStartAt: [''],
    registrationEndAt: [''],
  });

  protected readonly ticketForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    description: [''],
    quantity: [50, [Validators.required, Validators.min(1)]],
  });

  /**
   * WHAT:  Loads tickets and event capacity.
   * WHY:   First render.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    try {
      const res = await this.api.getTickets(this.eventId());
      this.event.set(res.event);
      this.tickets.set(res.tickets);
      this.capacityForm.patchValue({
        maxRegistrations: res.event.maxRegistrations,
        registrationStartAt: res.event.registrationStartAt ? res.event.registrationStartAt.slice(0, 16) : '',
        registrationEndAt: res.event.registrationEndAt ? res.event.registrationEndAt.slice(0, 16) : '',
      });
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * WHAT:  Saves maximum registrations and the sale window.
   * WHY:   Applies to all tickets.
   * WHERE: Capacity form.
   */
  protected async saveCapacity(): Promise<void> {
    if (this.capacityForm.invalid) return;
    this.savingCapacity.set(true);
    this.errorMessage.set('');
    this.savedMessage.set('');
    const raw = this.capacityForm.getRawValue();
    try {
      const res = await this.api.updateCapacity(this.eventId(), {
        maxRegistrations: Number(raw.maxRegistrations),
        registrationStartAt: raw.registrationStartAt ? new Date(raw.registrationStartAt).toISOString() : null,
        registrationEndAt: raw.registrationEndAt ? new Date(raw.registrationEndAt).toISOString() : null,
      });
      this.event.set(res.event);
      const tktRes = await this.api.getTickets(this.eventId());
      this.tickets.set(tktRes.tickets);
      this.savedMessage.set('Capacity and registration window updated.');
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.savingCapacity.set(false);
    }
  }

  /**
   * WHAT:  Loads a ticket into the edit form.
   * WHY:   Edit mode.
   * WHERE: Edit button.
   */
  protected startEditTicket(tkt: TicketCategory): void {
    this.editingTicketId.set(tkt.id);
    this.ticketForm.patchValue({
      name: tkt.name,
      description: tkt.description,
      quantity: tkt.quantity,
    });
  }

  /**
   * WHAT:  Leaves edit mode.
   * WHY:   Reset form.
   * WHERE: Cancel button.
   */
  protected cancelEdit(): void {
    this.editingTicketId.set(null);
    this.ticketForm.reset({ name: '', description: '', quantity: 50 });
  }

  /**
   * WHAT:  Creates or updates a ticket.
   * WHY:   Core ticket action.
   * WHERE: Ticket form.
   */
  protected async saveTicket(): Promise<void> {
    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      return;
    }
    this.savingTicket.set(true);
    this.errorMessage.set('');
    this.savedMessage.set('');
    const raw = this.ticketForm.getRawValue();
    const payload = { name: raw.name, description: raw.description, quantity: Number(raw.quantity) };

    try {
      const editId = this.editingTicketId();
      if (editId) {
        const res = await this.api.updateTicket(this.eventId(), editId, payload);
        this.tickets.set(res.tickets);
        this.savedMessage.set('Ticket category updated.');
        this.cancelEdit();
      } else {
        const res = await this.api.createTicket(this.eventId(), payload);
        this.tickets.set(res.tickets);
        this.savedMessage.set('Ticket category created.');
        this.ticketForm.reset({ name: '', description: '', quantity: 50 });
      }
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.savingTicket.set(false);
    }
  }

  /**
   * WHAT:  Quick quantity change.
   * WHY:   Fast capacity tweaks.
   * WHERE: Plus/minus buttons.
   */
  protected async adjustTicketQuantity(tkt: TicketCategory, quantity: number): Promise<void> {
    try {
      const res = await this.api.updateTicket(this.eventId(), tkt.id, {
        name: tkt.name,
        description: tkt.description,
        quantity,
      });
      this.tickets.set(res.tickets);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Deletes an unused ticket.
   * WHY:   Cannot delete sold tickets (server enforces).
   * WHERE: Delete button.
   */
  protected async removeTicket(ticketId: string): Promise<void> {
    try {
      await this.api.deleteTicket(this.eventId(), ticketId);
      this.tickets.update((prev) => prev.filter((t) => t.id !== ticketId));
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }
}
