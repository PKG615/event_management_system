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
        <section class="ticket-category-column min-w-0 w-full space-y-4 sm:space-y-6 lg:col-span-7">

          <!-- Existing Tickets -->
          <div class="ticket-panel min-w-0 w-full">
            <div class="ticket-panel-heading ticket-category-heading flex min-w-0 items-start gap-3">
              <div class="ticket-heading-icon flex shrink-0 items-center justify-center">
                <mat-icon>confirmation_number</mat-icon>
              </div>
              <div class="min-w-0">
                <h3 class="break-words text-base font-semibold sm:text-lg">
                  Free Ticket Categories
                </h3>
                <p class="mt-1 break-words text-sm">
                  Create and manage passes for your attendees.
                </p>
              </div>
            </div>

            <div class="ticket-list mt-4 min-w-0 space-y-3 sm:mt-5">
              <!-- LIST: renders one block for every tkt in tickets() (track keeps rows stable on updates) -->
              @for (tkt of tickets(); track tkt.id) {
                <article class="ticket-item flex min-w-0 flex-col gap-4 rounded-xl p-3 sm:p-4">
                  <div class="ticket-item-main flex min-w-0 items-start gap-3">
                    <div class="ticket-item-icon flex shrink-0 items-center justify-center">
                      <mat-icon>local_activity</mat-icon>
                    </div>

                    <div class="min-w-0 flex-1">
                      <div class="ticket-item-title-row flex min-w-0 flex-wrap items-center gap-2">
                        <h4 class="min-w-0 break-words text-sm font-semibold sm:text-base">
                          {{ tkt.name }}
                        </h4>
                        <span class="free-ticket-badge shrink-0">FREE</span>
                      </div>

                      @if (tkt.description) {
                        <p class="ticket-description mt-1 break-words text-sm">
                          {{ tkt.description }}
                        </p>
                      }

                      <div class="ticket-stats mt-3 grid grid-cols-3 gap-2 sm:gap-4">
                        <div class="min-w-0">
                          <span class="block break-words text-xs sm:text-sm">Allocated</span>
                          <strong class="block break-words text-base sm:text-lg">
                            {{ tkt.quantity }}
                          </strong>
                        </div>
                        <div class="min-w-0">
                          <span class="block break-words text-xs sm:text-sm">Confirmed</span>
                          <strong class="block break-words text-base sm:text-lg">
                            {{ tkt.confirmedCount }}
                          </strong>
                        </div>
                        <div class="min-w-0">
                          <span class="block break-words text-xs sm:text-sm">Remaining</span>
                          <strong class="block break-words text-base sm:text-lg">
                            {{ tkt.remainingCount }}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Ticket Actions -->
                  <div class="ticket-item-actions flex w-full flex-wrap items-center gap-2 border-t border-slate-100 pt-3 sm:justify-end">
                    <!-- ACTION adjustTicketQuantity(): Quick quantity change. Why: Fast capacity tweaks. -->
                    <button
                      type="button"
                      (click)="adjustTicketQuantity(tkt, tkt.quantity + 10)"
                      class="ticket-action-button flex min-w-0 flex-1 items-center justify-center gap-1 sm:flex-none"
                    >
                      <mat-icon>add</mat-icon>
                      <span>10</span>
                    </button>

                    <!-- ACTION startEditTicket(): Loads a ticket into the edit form. Why: Edit mode. -->
                    <button
                      type="button"
                      (click)="startEditTicket(tkt)"
                      class="ticket-action-button flex min-w-0 flex-1 items-center justify-center gap-1 sm:flex-none"
                    >
                      <mat-icon>edit</mat-icon>
                      <span>Edit</span>
                    </button>

                    <!-- ACTION removeTicket(): Deletes an unused ticket. Why: Cannot delete sold tickets (server enforces). -->
                    <button
                      type="button"
                      [disabled]="tkt.confirmedCount > 0"
                      (click)="removeTicket(tkt.id)"
                      class="ticket-action-button ticket-delete-button flex min-w-0 flex-1 items-center justify-center gap-1 sm:flex-none"
                    >
                      <mat-icon>delete_outline</mat-icon>
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              }
            </div>
          </div>

          <!-- Add / Edit Ticket Category -->
          <!-- ACTION saveTicket(): Creates or updates a ticket. Why: Core ticket action. -->
          <form
            [formGroup]="ticketForm"
            (ngSubmit)="saveTicket()"
            class="ticket-panel ticket-form-panel min-w-0 w-full"
          >
            <div class="ticket-panel-heading ticket-form-heading flex min-w-0 flex-wrap items-start gap-3">
              <div class="ticket-heading-icon flex shrink-0 items-center justify-center">
                <mat-icon>{{ editingTicketId() ? 'edit_note' : 'add_circle_outline' }}</mat-icon>
              </div>

              <div class="min-w-0 flex-1">
                <h3 class="break-words text-base font-semibold sm:text-lg">
                  {{ editingTicketId() ? 'Edit Ticket Category' : 'Add Ticket Category' }}
                </h3>
                <p class="mt-1 break-words text-sm">
                  Configure the name, allocation and details of your pass.
                </p>
              </div>

              @if (editingTicketId()) {
                <!-- ACTION cancelEdit(): Leaves edit mode. Why: Reset form. -->
                <button
                  type="button"
                  (click)="cancelEdit()"
                  class="ticket-cancel-button flex shrink-0 items-center justify-center"
                >
                  Cancel edit
                </button>
              }
            </div>

            <div class="mt-5 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
              <div class="ticket-field min-w-0 sm:col-span-2">
                <label for="tkt-cat-name" class="block">
                  Category Name <span>*</span>
                </label>
                <input
                  id="tkt-cat-name"
                  type="text"
                  formControlName="name"
                  placeholder="e.g., Student Pass"
                  class="ticket-plain-input box-border w-full min-w-0"
                />
              </div>

              <div class="ticket-field min-w-0">
                <label for="tkt-cat-qty" class="block">
                  Quantity <span>*</span>
                </label>
                <input
                  id="tkt-cat-qty"
                  type="number"
                  formControlName="quantity"
                  min="1"
                  placeholder="e.g., 100"
                  class="ticket-plain-input box-border w-full min-w-0"
                />
              </div>

              <div class="ticket-field min-w-0 sm:col-span-3">
                <label for="tkt-cat-desc" class="flex flex-wrap items-center gap-2">
                  <span>Description</span>
                  <span class="optional-label">OPTIONAL</span>
                </label>
                <input
                  id="tkt-cat-desc"
                  type="text"
                  formControlName="description"
                  placeholder="Optional eligibility or pass details"
                  class="ticket-plain-input box-border w-full min-w-0"
                />
              </div>
            </div>

            <div class="ticket-form-footer mt-5 flex min-w-0 flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="submit"
                [disabled]="savingTicket()"
                class="ticket-primary-button flex w-full items-center justify-center gap-2 sm:w-auto"
              >
                <mat-icon>{{ editingTicketId() ? 'save' : 'add' }}</mat-icon>
                <span class="break-words">
                  {{ editingTicketId() ? 'Update Category' : 'Create Category' }}
                </span>
              </button>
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
