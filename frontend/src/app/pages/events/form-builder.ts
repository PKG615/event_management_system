/**
 * FILE: Step 3: registration form builder (fields, types, options, order).
 * Loads GET /events/:id/registration-form and saves PUT /events/:id/registration-form.
 */
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnInit,
  signal,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { Router } from "@angular/router";
import { ApiClient, extractApiErrorMessage } from "../../core/api.client";
import { EventStepper } from "../../shared/event-stepper";
import { WorkspaceShell } from "../../shared/workspace-shell";
import type {
  EventRecord,
  FormFieldType,
  RegistrationFormField,
} from "../../../shared/models";

const FIELD_TYPE_META: { type: FormFieldType; label: string }[] = [
  { type: "short_text", label: "Short Text" },
  { type: "long_text", label: "Long Text" },
  { type: "email", label: "Email" },
  { type: "phone", label: "Phone" },
  { type: "number", label: "Number" },
  { type: "dropdown", label: "Dropdown" },
  { type: "radio", label: "Radio Choice" },
  { type: "checkbox", label: "Checkboxes" },
  { type: "date", label: "Date" },
  { type: "file_upload", label: "File Upload" },
];

/**
 * WHAT:  Registration form builder component.
 * WHY:   Defines what visitors must fill in when registering.
 * WHERE: Route "/events/:id/form-builder".
 */
@Component({
  selector: "app-form-builder",
  imports: [MatIconModule, WorkspaceShell, EventStepper],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Registration form builder component. Why: Defines what visitors must fill in when registering. Used at: Route "/events/:id/form-builder". -->

    <app-workspace-shell
      breadcrumb="Event Setup · Step 3 of 5"
      pageTitle="Registration Form Builder"
    >
      <!-- Event Stepper -->
      <div class="mb-5 w-full min-w-0 sm:mb-6">
        <app-event-stepper [event]="event()" />
      </div>

      @if (loading()) {
        <!-- Loading -->
        <div class="flex w-full min-w-0 flex-col gap-4 sm:gap-5">
          <div
            class="h-32 w-full animate-pulse rounded-2xl bg-slate-100 sm:h-28"
          ></div>
          <div
            class="h-72 w-full animate-pulse rounded-2xl bg-slate-100 sm:h-96"
          ></div>
        </div>
      } @else {
        <!-- Save Toolbar -->
        <section
          class="form-builder-toolbar animate-enter flex w-full min-w-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between"
        >
          <!-- Toolbar Information -->
          <div
            class="form-builder-toolbar__info flex min-w-0 items-start gap-3 sm:items-center"
          >
            <div
              class="toolbar-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 sm:h-12 sm:w-12"
            >
              <mat-icon>description</mat-icon>
            </div>

            <div class="min-w-0">
              <h3
                class="break-words text-base font-bold text-slate-900 sm:text-lg"
              >
                Registration Form Configuration
              </h3>
              <p class="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                Configure participant questions for your event.
              </p>
            </div>
          </div>

          <!-- Toolbar Actions -->
          <div
            class="form-builder-toolbar__actions flex min-w-0 w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto lg:justify-end"
          >
            @if (savedMessage()) {
              <span
                class="form-feedback success-feedback flex min-w-0 items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 sm:text-sm"
              >
                <mat-icon class="shrink-0 !text-base">check_circle</mat-icon>
                <span class="min-w-0 break-words">{{ savedMessage() }}</span>
              </span>
            }

            @if (errorMessage()) {
              <span
                class="form-feedback error-feedback flex min-w-0 items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 sm:text-sm"
              >
                <mat-icon class="shrink-0 !text-base">error_outline</mat-icon>
                <span class="min-w-0 break-words">{{ errorMessage() }}</span>
              </span>
            }

            <!-- Save Form -->
            <button
              type="button"
              (click)="save(false)"
              [disabled]="saving()"
              class="builder-btn builder-btn--secondary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <mat-icon class="shrink-0">save</mat-icon>
              <span>{{ saving() ? "Saving..." : "Save Form" }}</span>
            </button>

            <!-- Save and Continue -->
            <button
              type="button"
              (click)="save(true)"
              [disabled]="saving()"
              class="builder-btn builder-btn--primary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <span>Save &amp; Continue</span>
              <mat-icon class="shrink-0">arrow_forward</mat-icon>
            </button>
          </div>
        </section>

        <!-- Main Builder Layout -->
        <div
          class="form-builder-layout mt-5 grid w-full min-w-0 grid-cols-1 items-start gap-5 sm:mt-6 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] 2xl:grid-cols-[minmax(0,1fr)_400px]"
        >
          <!-- LEFT: FIELD BUILDER -->
          <div class="form-builder-main flex min-w-0 flex-col gap-5 sm:gap-6">
            <!-- Add Field Palette -->
            <section
              class="builder-panel field-palette animate-enter min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:p-6"
            >
              <!-- Panel Heading -->
              <div
                class="panel-heading flex min-w-0 items-start justify-between gap-3"
              >
                <div class="min-w-0">
                  <h3 class="text-base font-bold text-slate-900 sm:text-lg">
                    Add Form Field
                  </h3>
                  <p class="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                    Choose a field type to add it to your registration form.
                  </p>
                </div>

                <span
                  class="panel-heading-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600"
                >
                  <mat-icon>add_circle_outline</mat-icon>
                </span>
              </div>

              <!-- Field Types -->
              <div
                class="field-type-list mt-5 grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
              >
                @for (ft of fieldTypes; track ft.type) {
                  <button
                    type="button"
                    (click)="addField(ft.type, ft.label)"
                    class="field-type-btn inline-flex min-h-11 min-w-0 items-center justify-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.97] sm:text-sm"
                  >
                    <mat-icon class="shrink-0 !text-base">add</mat-icon>
                    <span class="min-w-0 break-words">{{ ft.label }}</span>
                  </button>
                }
              </div>

              <!-- Quick Presets -->
              <div class="quick-presets mt-6 border-t border-slate-100 pt-5">
                <div
                  class="quick-presets__heading mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"
                >
                  <mat-icon class="text-amber-500">bolt</mat-icon>
                  <span>Quick presets</span>
                </div>

                <div class="quick-presets__list flex min-w-0 flex-wrap gap-2">
                  <button
                    type="button"
                    (click)="
                      addPreset('college', 'College / University', 'short_text')
                    "
                    class="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.97] sm:text-sm"
                  >
                    + College / University
                  </button>

                  <button
                    type="button"
                    (click)="
                      addPreset(
                        'company',
                        'Company / Organization',
                        'short_text'
                      )
                    "
                    class="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.97] sm:text-sm"
                  >
                    + Company
                  </button>

                  <button
                    type="button"
                    (click)="
                      addPreset(
                        'designation',
                        'Role / Designation',
                        'short_text'
                      )
                    "
                    class="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.97] sm:text-sm"
                  >
                    + Designation
                  </button>

                  <button
                    type="button"
                    (click)="addPreset('age', 'Age', 'number')"
                    class="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.97] sm:text-sm"
                  >
                    + Age
                  </button>

                  <button
                    type="button"
                    (click)="
                      addPreset('course', 'Course / Branch', 'short_text')
                    "
                    class="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.97] sm:text-sm"
                  >
                    + Course / Branch
                  </button>

                  <button
                    type="button"
                    (click)="
                      addPreset('year_of_study', 'Year of Study', 'dropdown', [
                        '1st Year',
                        '2nd Year',
                        '3rd Year',
                        '4th Year',
                        'Postgraduate',
                        'Other',
                      ])
                    "
                    class="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.97] sm:text-sm"
                  >
                    + Year of Study
                  </button>

                  <button
                    type="button"
                    (click)="
                      addPreset('gender', 'Gender', 'dropdown', [
                        'Male',
                        'Female',
                        'Other',
                        'Prefer not to say',
                      ])
                    "
                    class="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.97] sm:text-sm"
                  >
                    + Gender
                  </button>

                  <button
                    type="button"
                    (click)="addPreset('address', 'Address', 'long_text')"
                    class="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.97] sm:text-sm"
                  >
                    + Address
                  </button>
                </div>
              </div>
            </section>

            <!-- Field Editor -->
            <section
              class="field-editor-list flex min-w-0 flex-col gap-4 sm:gap-5"
            >
              <!-- Field Editor Heading -->
              <div
                class="field-editor-heading flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div class="min-w-0">
                  <h3 class="text-base font-bold text-slate-900 sm:text-lg">
                    Form Fields
                  </h3>
                  <p class="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                    Customize labels, validation and field settings.
                  </p>
                </div>

                <span
                  class="field-count inline-flex w-fit shrink-0 items-center rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 sm:text-sm"
                >
                  {{ fields().length }} Fields
                </span>
              </div>

              <!-- Individual Field Cards -->
              @for (field of fields(); track field.id) {
                <article
                  class="field-editor-card animate-enter flex min-w-0 flex-col gap-5 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:border-violet-200 sm:gap-6 sm:p-5 lg:p-6"
                >
                  <!-- Field Header -->
                  <div
                    class="field-editor-card__header flex min-w-0 flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div
                      class="field-editor-card__title flex min-w-0 items-center gap-3"
                    >
                      <span
                        class="field-index flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-xs font-bold text-violet-700"
                      >
                        #{{ $index + 1 }}
                      </span>

                      <div class="min-w-0">
                        <h4
                          class="break-words text-sm font-bold text-slate-900 sm:text-base"
                        >
                          {{ field.label || "Untitled Field" }}
                        </h4>
                        <span class="mt-0.5 block text-xs text-slate-500">
                          {{ fieldTypeLabel(field.type) }}
                        </span>
                      </div>
                    </div>

                    <!-- Field Controls -->
                    <div
                      class="field-editor-controls flex shrink-0 items-center gap-2"
                    >
                      <button
                        type="button"
                        [disabled]="$index === 0"
                        (click)="moveField($index, -1)"
                        aria-label="Move field up"
                        title="Move up"
                        class="icon-action-btn flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <mat-icon class="!text-lg">arrow_upward</mat-icon>
                      </button>

                      <button
                        type="button"
                        [disabled]="$index === fields().length - 1"
                        (click)="moveField($index, 1)"
                        aria-label="Move field down"
                        title="Move down"
                        class="icon-action-btn flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <mat-icon class="!text-lg">arrow_downward</mat-icon>
                      </button>

                      <button
                        type="button"
                        [disabled]="fields().length <= 1"
                        (click)="removeField(field.id)"
                        aria-label="Remove field"
                        title="Delete field"
                        class="icon-action-btn delete-action-btn flex h-9 w-9 items-center justify-center rounded-lg border border-rose-100 text-rose-500 transition-all duration-200 hover:border-rose-300 hover:bg-rose-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <mat-icon class="!text-lg">delete_outline</mat-icon>
                      </button>
                    </div>
                  </div>

                  <!-- Basic Field Configuration -->
                  <div
                    class="field-config-grid grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5"
                  >
                    <!-- Field Label -->
                    <div class="form-control flex min-w-0 flex-col gap-2">
                      <label
                        [for]="'fld-label-' + field.id"
                        class="text-xs font-semibold text-slate-700 sm:text-sm"
                      >
                        Field Label <span class="text-rose-500">*</span>
                      </label>
                      <input
                        [id]="'fld-label-' + field.id"
                        type="text"
                        [value]="field.label"
                        (input)="
                          updateFieldLabel(field.id, $any($event.target).value)
                        "
                        placeholder="Enter field label"
                        class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                      />
                    </div>

                    <!-- Field Key -->
                    <div class="form-control flex min-w-0 flex-col gap-2">
                      <label
                        [for]="'fld-key-' + field.id"
                        class="text-xs font-semibold text-slate-700 sm:text-sm"
                      >
                        Field Key (Machine ID)
                      </label>
                      <input
                        [id]="'fld-key-' + field.id"
                        type="text"
                        [value]="field.key"
                        (input)="
                          updateFieldProp(
                            field.id,
                            'key',
                            $any($event.target).value
                          )
                        "
                        placeholder="field_key"
                        class="machine-key-input min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                      />
                    </div>

                    <!-- Field Type -->
                    <div class="form-control flex min-w-0 flex-col gap-2">
                      <label
                        [for]="'fld-type-' + field.id"
                        class="text-xs font-semibold text-slate-700 sm:text-sm"
                      >
                        Field Type
                      </label>
                      <select
                        [id]="'fld-type-' + field.id"
                        [value]="field.type"
                        (change)="
                          updateFieldType(field.id, $any($event.target).value)
                        "
                        class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all duration-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                      >
                        @for (ft of fieldTypes; track ft.type) {
                          <option [value]="ft.type">{{ ft.label }}</option>
                        }
                      </select>
                    </div>

                    <!-- Required -->
                    <div
                      class="required-control flex min-w-0 items-center sm:pt-6"
                    >
                      <label
                        class="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors duration-200 hover:border-violet-200 hover:bg-violet-50"
                      >
                        <input
                          type="checkbox"
                          [checked]="field.required"
                          (change)="
                            updateFieldProp(
                              field.id,
                              'required',
                              $any($event.target).checked
                            )
                          "
                          class="h-4 w-4 shrink-0 rounded border-slate-300 accent-violet-600 focus:ring-violet-500"
                        />
                        <span class="custom-checkbox"></span>
                        <span>Required field</span>
                      </label>
                    </div>
                  </div>

                  <!-- File Upload Configuration -->
                  @if (field.type === "file_upload") {
                    <div
                      class="field-extra-config border-t border-slate-100 pt-5"
                    >
                      <div class="form-control flex min-w-0 flex-col gap-2">
                        <label
                          [for]="'fld-maxmb-' + field.id"
                          class="text-xs font-semibold text-slate-700 sm:text-sm"
                        >
                          Max file size (MB, up to 5)
                        </label>
                        <input
                          [id]="'fld-maxmb-' + field.id"
                          type="number"
                          min="0.1"
                          max="5"
                          step="0.1"
                          [value]="field.validationRules.maxFileSizeMb ?? ''"
                          (input)="
                            updateValidationRule(
                              field.id,
                              'maxFileSizeMb',
                              $any($event.target).value
                            )
                          "
                          placeholder="5"
                          class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-all duration-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 sm:max-w-xs"
                        />
                        <small class="text-xs leading-5 text-slate-500">
                          Visitors can upload PNG, JPEG, WebP or PDF files.
                        </small>
                      </div>
                    </div>
                  }

                  <!-- Placeholder and Validation -->
                  @if (
                    field.type !== "dropdown" &&
                    field.type !== "radio" &&
                    field.type !== "checkbox" &&
                    field.type !== "file_upload"
                  ) {
                    <div
                      class="field-extra-config grid min-w-0 grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:gap-5"
                    >
                      <div
                        class="form-control flex min-w-0 flex-col gap-2 sm:col-span-2"
                      >
                        <label
                          [for]="'fld-ph-' + field.id"
                          class="text-xs font-semibold text-slate-700 sm:text-sm"
                        >
                          Placeholder
                        </label>
                        <input
                          [id]="'fld-ph-' + field.id"
                          type="text"
                          [value]="field.placeholder"
                          (input)="
                            updateFieldProp(
                              field.id,
                              'placeholder',
                              $any($event.target).value
                            )
                          "
                          placeholder="Enter placeholder text"
                          class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-all duration-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                        />
                      </div>

                      @if (
                        field.type === "short_text" ||
                        field.type === "long_text"
                      ) {
                        <div class="form-control flex min-w-0 flex-col gap-2">
                          <label
                            [for]="'fld-minl-' + field.id"
                            class="text-xs font-semibold text-slate-700 sm:text-sm"
                          >
                            Min Length
                          </label>
                          <input
                            [id]="'fld-minl-' + field.id"
                            type="number"
                            [value]="field.validationRules.minLength ?? ''"
                            (input)="
                              updateValidationRule(
                                field.id,
                                'minLength',
                                $any($event.target).value
                              )
                            "
                            placeholder="Minimum"
                            class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-all duration-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                          />
                        </div>

                        <div class="form-control flex min-w-0 flex-col gap-2">
                          <label
                            [for]="'fld-maxl-' + field.id"
                            class="text-xs font-semibold text-slate-700 sm:text-sm"
                          >
                            Max Length
                          </label>
                          <input
                            [id]="'fld-maxl-' + field.id"
                            type="number"
                            [value]="field.validationRules.maxLength ?? ''"
                            (input)="
                              updateValidationRule(
                                field.id,
                                'maxLength',
                                $any($event.target).value
                              )
                            "
                            placeholder="Maximum"
                            class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-all duration-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                          />
                        </div>
                      }

                      @if (field.type === "number") {
                        <div class="form-control flex min-w-0 flex-col gap-2">
                          <label
                            [for]="'fld-minv-' + field.id"
                            class="text-xs font-semibold text-slate-700 sm:text-sm"
                          >
                            Minimum Value
                          </label>
                          <input
                            [id]="'fld-minv-' + field.id"
                            type="number"
                            [value]="field.validationRules.minValue ?? ''"
                            (input)="
                              updateValidationRule(
                                field.id,
                                'minValue',
                                $any($event.target).value
                              )
                            "
                            placeholder="Minimum"
                            class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-all duration-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                          />
                        </div>

                        <div class="form-control flex min-w-0 flex-col gap-2">
                          <label
                            [for]="'fld-maxv-' + field.id"
                            class="text-xs font-semibold text-slate-700 sm:text-sm"
                          >
                            Maximum Value
                          </label>
                          <input
                            [id]="'fld-maxv-' + field.id"
                            type="number"
                            [value]="field.validationRules.maxValue ?? ''"
                            (input)="
                              updateValidationRule(
                                field.id,
                                'maxValue',
                                $any($event.target).value
                              )
                            "
                            placeholder="Maximum"
                            class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-all duration-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                          />
                        </div>
                      }
                    </div>
                  }

                  <!-- Dropdown / Radio / Checkbox Options -->
                  @if (
                    field.type === "dropdown" ||
                    field.type === "radio" ||
                    field.type === "checkbox"
                  ) {
                    <div
                      class="field-options-section min-w-0 border-t border-slate-100 pt-5"
                    >
                      <div
                        class="field-options-heading flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div class="min-w-0">
                          <h5 class="text-sm font-bold text-slate-800">
                            Configured Options
                          </h5>
                          <p class="mt-1 text-xs leading-5 text-slate-500">
                            Add the choices participants can select.
                          </p>
                        </div>

                        <button
                          type="button"
                          (click)="addOption(field.id)"
                          class="add-option-btn inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-100 active:scale-[0.98] sm:w-fit sm:text-sm"
                        >
                          <mat-icon class="!text-base">add</mat-icon>
                          Add Option
                        </button>
                      </div>

                      <div
                        class="field-options-list mt-4 flex min-w-0 flex-col gap-2.5"
                      >
                        @for (opt of field.options; track $index) {
                          <div
                            class="field-option-row flex min-w-0 items-center gap-2"
                          >
                            <span
                              class="option-index flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-500"
                            >
                              {{ $index + 1 }}
                            </span>

                            <input
                              type="text"
                              [value]="opt"
                              (input)="
                                updateOption(
                                  field.id,
                                  $index,
                                  $any($event.target).value
                                )
                              "
                              placeholder="Enter option"
                              [attr.aria-label]="'Option ' + ($index + 1)"
                              class="min-h-10 w-full min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                            />

                            <button
                              type="button"
                              [disabled]="field.options.length <= 1"
                              (click)="removeOption(field.id, $index)"
                              class="remove-option-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-100 text-rose-500 transition-all duration-200 hover:border-rose-300 hover:bg-rose-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
                              aria-label="Remove option"
                            >
                              <mat-icon class="!text-lg">close</mat-icon>
                            </button>
                          </div>
                        }
                      </div>
                    </div>
                  }
                </article>
              }

              @if (fields().length === 0) {
                <div
                  class="no-fields-state flex min-w-0 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center sm:py-14"
                >
                  <mat-icon class="!text-4xl text-slate-300"
                    >playlist_add</mat-icon
                  >
                  <h3 class="mt-3 text-base font-bold text-slate-800">
                    No form fields added
                  </h3>
                  <p
                    class="mt-2 max-w-sm text-xs leading-6 text-slate-500 sm:text-sm"
                  >
                    Choose a field type above to start building your
                    registration form.
                  </p>
                </div>
              }
            </section>
          </div>

          <!-- RIGHT: LIVE PREVIEW -->
          <aside class="form-preview-column min-w-0 w-full xl:sticky xl:top-5">
            <section
              class="form-preview-card min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <!-- Preview Header -->
              <div
                class="form-preview-header flex min-w-0 items-center gap-3 border-b border-slate-100 p-4 sm:p-5"
              >
                <div
                  class="preview-heading-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600"
                >
                  <mat-icon>visibility</mat-icon>
                </div>

                <div class="min-w-0">
                  <span
                    class="text-[10px] font-bold tracking-widest text-violet-600 sm:text-xs"
                  >
                    LIVE PREVIEW
                  </span>
                  <h3
                    class="mt-0.5 break-words text-sm font-bold text-slate-900 sm:text-base"
                  >
                    Participant Registration
                  </h3>
                </div>
              </div>

              <div
                class="preview-description border-b border-slate-100 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500 sm:px-5 sm:text-sm"
              >
                Preview how participants will see your registration fields.
              </div>

              <!-- Preview Form -->
              <div
                class="preview-form-content flex min-w-0 flex-col gap-5 p-4 sm:p-5"
              >
                @for (field of fields(); track field.id) {
                  <div
                    class="preview-field animate-enter flex min-w-0 flex-col gap-2"
                  >
                    <label
                      class="preview-field-label break-words text-xs font-semibold text-slate-700 sm:text-sm"
                    >
                      {{ field.label || "Untitled Field" }}

                      @if (field.required) {
                        <span class="text-rose-500">*</span>
                      }
                    </label>

                    @switch (field.type) {
                      @case ("long_text") {
                        <textarea
                          rows="3"
                          disabled
                          [placeholder]="field.placeholder"
                          class="w-full min-w-0 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-500 placeholder:text-slate-400"
                        ></textarea>
                      }

                      @case ("dropdown") {
                        <select
                          disabled
                          class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500"
                        >
                          <option>Select an option</option>
                          @for (opt of field.options; track opt) {
                            <option>{{ opt }}</option>
                          }
                        </select>
                      }

                      @case ("radio") {
                        <div
                          class="preview-choice-list flex min-w-0 flex-col gap-2.5"
                        >
                          @for (opt of field.options; track opt) {
                            <label
                              class="preview-choice flex min-w-0 items-start gap-2.5 text-sm text-slate-600"
                            >
                              <input
                                type="radio"
                                disabled
                                class="mt-0.5 h-4 w-4 shrink-0 accent-violet-600"
                              />
                              <span class="min-w-0 break-words">{{ opt }}</span>
                            </label>
                          }
                        </div>
                      }

                      @case ("checkbox") {
                        <div
                          class="preview-choice-list flex min-w-0 flex-col gap-2.5"
                        >
                          @for (opt of field.options; track opt) {
                            <label
                              class="preview-choice flex min-w-0 items-start gap-2.5 text-sm text-slate-600"
                            >
                              <input
                                type="checkbox"
                                disabled
                                class="mt-0.5 h-4 w-4 shrink-0 rounded accent-violet-600"
                              />
                              <span class="min-w-0 break-words">{{ opt }}</span>
                            </label>
                          }
                        </div>
                      }

                      @case ("file_upload") {
                        <div
                          class="preview-file-upload flex min-w-0 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center"
                        >
                          <mat-icon class="!text-3xl text-slate-400"
                            >cloud_upload</mat-icon
                          >
                          <span
                            class="mt-2 text-xs font-semibold text-slate-700 sm:text-sm"
                          >
                            Upload PDF or Image
                          </span>
                          <small class="mt-1 text-xs text-slate-400">
                            Maximum file size: 5MB
                          </small>
                        </div>
                      }

                      @default {
                        <input
                          [type]="
                            field.type === 'number'
                              ? 'number'
                              : field.type === 'date'
                                ? 'date'
                                : 'text'
                          "
                          disabled
                          [placeholder]="field.placeholder"
                          class="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500 placeholder:text-slate-400"
                        />
                      }
                    }
                  </div>
                }

                @if (fields().length === 0) {
                  <div
                    class="preview-empty flex min-w-0 flex-col items-center justify-center py-10 text-center"
                  >
                    <mat-icon class="!text-4xl text-slate-300"
                      >dynamic_form</mat-icon
                    >
                    <p class="mt-3 text-xs text-slate-500 sm:text-sm">
                      Your form preview will appear here.
                    </p>
                  </div>
                }
              </div>

              <!-- Preview Footer -->
              <div
                class="preview-footer flex min-w-0 items-start gap-2 border-t border-slate-100 bg-slate-50 p-4 text-xs leading-5 text-slate-500 sm:p-5"
              >
                <mat-icon class="mt-0.5 shrink-0 !text-base text-violet-500"
                  >info_outline</mat-icon
                >
                <span class="min-w-0 break-words">
                  This is a preview. Participants will see the live form on your
                  public event page.
                </span>
              </div>
            </section>
          </aside>
        </div>
      }
    </app-workspace-shell>
  `,
})
export class FormBuilderPage implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);

  readonly eventId = input.required<string>();
  protected readonly fieldTypes = FIELD_TYPE_META;

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal("");
  protected readonly savedMessage = signal("");
  protected readonly event = signal<EventRecord | null>(null);
  protected readonly fields = signal<RegistrationFormField[]>([]);

  /**
   * WHAT:  Loads the event and its saved fields.
   * WHY:   Start from what exists.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    try {
      const id = this.eventId();
      const [evRes, formRes] = await Promise.all([
        this.api.getEvent(id),
        this.api.getRegistrationForm(id),
      ]);
      this.event.set(evRes.event);
      this.fields.set(formRes.formSchema.fields);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * WHAT:  Readable label for a field type.
   * WHY:   UI text.
   * WHERE: Template.
   */
  protected fieldTypeLabel(type: FormFieldType): string {
    return FIELD_TYPE_META.find((t) => t.type === type)?.label || type;
  }

  /**
   * WHAT:  Adds a custom field with a unique key.
   * WHY:   Keys link answers to fields.
   * WHERE: Add buttons.
   */
  protected addField(type: FormFieldType, label: string): void {
    const id = `fld-${Math.random().toString(36).slice(2, 10)}`;
    const needsOpts =
      type === "dropdown" || type === "radio" || type === "checkbox";
    const key = `${type}_${this.fields().length + 1}`;
    this.fields.update((prev) => [
      ...prev,
      {
        id,
        key,
        label,
        type,
        required: false,
        order: prev.length + 1,
        placeholder: "",
        options: needsOpts ? ["Option 1", "Option 2"] : [],
        validationRules: {},
      },
    ]);
  }

  /**
   * WHAT:  Adds a ready-made field (name, e-mail, phone, ...).
   * WHY:   Quick start.
   * WHERE: Preset buttons.
   */
  protected addPreset(
    key: string,
    label: string,
    type: FormFieldType,
    options: string[] = [],
  ): void {
    if (this.fields().some((f) => f.key === key)) return; // each preset can be added once
    const id = `fld-${Math.random().toString(36).slice(2, 10)}`;
    this.fields.update((prev) => [
      ...prev,
      {
        id,
        key,
        label,
        type,
        required: false,
        order: prev.length + 1,
        placeholder: `Enter ${label.toLowerCase()}`,
        options,
        validationRules: {},
      },
    ]);
  }

  /**
   * WHAT:  Removes a field.
   * WHY:   Local until save.
   * WHERE: Button.
   */
  protected removeField(id: string): void {
    this.fields.update((prev) =>
      prev
        .filter((f) => f.id !== id)
        .map((f, idx) => ({ ...f, order: idx + 1 })),
    );
  }

  /**
   * WHAT:  Moves a field up/down.
   * WHY:   Display order.
   * WHERE: Arrow buttons.
   */
  protected moveField(index: number, delta: -1 | 1): void {
    this.fields.update((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy.map((f, idx) => ({ ...f, order: idx + 1 }));
    });
  }

  /**
   * WHAT:  Edits a label (and key for new fields).
   * WHY:   Visible question text.
   * WHERE: Input.
   */
  protected updateFieldLabel(id: string, label: string): void {
    const autoKey = label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    this.fields.update((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, label, key: autoKey || f.key } : f,
      ),
    );
  }

  /**
   * WHAT:  Changes the type and resets options when needed.
   * WHY:   Options exist only for choice types.
   * WHERE: Select.
   */
  protected updateFieldType(id: string, type: FormFieldType): void {
    const needsOpts =
      type === "dropdown" || type === "radio" || type === "checkbox";
    this.fields.update((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              type,
              options:
                needsOpts && f.options.length === 0
                  ? ["Option 1", "Option 2"]
                  : f.options,
            }
          : f,
      ),
    );
  }

  protected updateFieldProp<K extends keyof RegistrationFormField>(
    id: string,
    prop: K,
    value: RegistrationFormField[K],
  ): void {
    this.fields.update((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [prop]: value } : f)),
    );
  }

  /**
   * WHAT:  Updates one validation rule (min/max length, min/max value, max file size) of a field.
   * WHY:   The same rules are enforced again by the backend.
   * WHERE: Rule inputs in the field editor
   */
  protected updateValidationRule(
    id: string,
    rule: "minLength" | "maxLength" | "minValue" | "maxValue" | "maxFileSizeMb",
    rawVal: string,
  ): void {
    const val = rawVal.trim() === "" ? null : Number(rawVal);
    this.fields.update((prev) =>
      prev.map((f) =>
        f.id === id
          ? { ...f, validationRules: { ...f.validationRules, [rule]: val } }
          : f,
      ),
    );
  }

  /**
   * WHAT:  Adds an option to a choice field.
   * WHY:   Dropdown/radio/checkbox choices.
   * WHERE: Button.
   */
  protected addOption(id: string): void {
    this.fields.update((prev) =>
      prev.map((f) =>
        f.id === id
          ? { ...f, options: [...f.options, `Option ${f.options.length + 1}`] }
          : f,
      ),
    );
  }

  /**
   * WHAT:  Edits an option.
   * WHY:   Choices.
   * WHERE: Input.
   */
  protected updateOption(id: string, idx: number, value: string): void {
    this.fields.update((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const options = [...f.options];
        options[idx] = value;
        return { ...f, options };
      }),
    );
  }

  /**
   * WHAT:  Removes an option.
   * WHY:   Choices.
   * WHERE: Button.
   */
  protected removeOption(id: string, idx: number): void {
    this.fields.update((prev) =>
      prev.map((f) =>
        f.id === id
          ? { ...f, options: f.options.filter((_, i) => i !== idx) }
          : f,
      ),
    );
  }

  /**
   * WHAT:  Saves the fields (PUT) and optionally goes to tickets.
   * WHY:   Persists the form; the backend normalises keys.
   * WHERE: Save buttons.
   */
  protected async save(goNext: boolean): Promise<void> {
    this.saving.set(true);
    this.errorMessage.set("");
    this.savedMessage.set("");
    try {
      const res = await this.api.saveRegistrationForm(
        this.eventId(),
        this.fields(),
      );
      this.fields.set(res.formSchema.fields);
      this.savedMessage.set("Form schema saved.");
      if (goNext) {
        await this.router.navigate(["/events", this.eventId(), "tickets"]);
      }
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }
}
