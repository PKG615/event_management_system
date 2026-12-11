/**
 * FILE: Step 2: landing page builder (template, theme, drag-and-drop sections, uploads, preview).
 * Loads GET /events/:id/landing-page and saves PUT /events/:id/landing-page.
 */
import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { ApiClient, extractApiErrorMessage } from '../../core/api.client';
import { AuthStore } from '../../core/auth.store';
import { EventStepper } from '../../shared/event-stepper';
import { LandingRenderer } from '../../shared/landing-renderer';
import { WorkspaceShell } from '../../shared/workspace-shell';
import type {
  EventRecord,
  LandingPageConfig,
  LandingSection,
  LandingSectionType,
  LandingTemplateKey,
  LandingThemeSettings,
  PublicEventBundle,
  RegistrationFormSchema,
  TicketCategory,
} from '../../../shared/models';

const SECTION_LABELS: Record<LandingSectionType, string> = {
  about: 'About the Event',
  schedule: 'Event Schedule',
  speakers: 'Speakers / Guests',
  sponsors: 'Sponsors',
  venue: 'Venue Details',
  faqs: 'FAQs',
  contact: 'Contact Information',
};

/**
 * WHAT:  Landing page builder component.
 * WHY:   Organizers design the public page without code.
 * WHERE: Route "/events/:id/page-builder".
 */
@Component({
  selector: 'app-page-builder',
  imports: [MatIconModule, CdkDropList, CdkDrag, WorkspaceShell, EventStepper, LandingRenderer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- SCREEN: Landing page builder component. Why: Organizers design the public page without code. Used at: Route "/events/:id/page-builder". -->
    
<app-workspace-shell breadcrumb="Event Setup · Step 2 of 5" pageTitle="Landing Page Builder">
  <div class="w-full min-w-0 max-w-full space-y-5 sm:space-y-6">

    <app-event-stepper [event]="event()" />

    @if (loading()) {
      <div class="h-48 sm:h-64 w-full rounded-xl border border-slate-200 bg-white p-5 sm:p-8 animate-pulse"></div>
    } @else if (config(); as cfg) {

      <!-- Top Builder Toolbar -->
      <section class="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-4 mb-5 sm:mb-6 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">

        <div class="flex flex-col min-w-0 sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <!-- ACTION openPreview(): Opens desktop preview -->
          <button
            type="button"
            (click)="openPreview('desktop')"
            class="inline-flex w-full sm:w-auto justify-center items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] rounded-lg transition-all duration-200"
          >
            <mat-icon class="text-base">visibility</mat-icon>
            <span>Preview Desktop</span>
          </button>

          <!-- ACTION openPreview(): Opens mobile preview -->
          <button
            type="button"
            (click)="openPreview('mobile')"
            class="inline-flex w-full sm:w-auto justify-center items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] rounded-lg transition-all duration-200"
          >
            <mat-icon class="text-base">smartphone</mat-icon>
            <span>Preview Mobile</span>
          </button>
        </div>

        <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 min-w-0">
          @if (savedMessage()) {
            <span class="text-xs font-medium text-emerald-700 break-words">{{ savedMessage() }}</span>
          }

          @if (errorMessage()) {
            <span class="text-xs font-medium text-rose-600 break-words">{{ errorMessage() }}</span>
          }

          <!-- ACTION save(): Saves the landing page -->
          <button
            type="button"
            (click)="save(false)"
            [disabled]="saving()"
            class="inline-flex w-full sm:w-auto justify-center items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg disabled:opacity-50 transition-all duration-200 active:scale-[0.98]"
          >
            <mat-icon class="text-base">save</mat-icon>
            <span>{{ saving() ? 'Saving...' : 'Save Page' }}</span>
          </button>

          <button
            type="button"
            (click)="save(true)"
            [disabled]="saving()"
            class="inline-flex w-full sm:w-auto justify-center items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50 transition-all duration-200 active:scale-[0.98]"
          >
            <span>Save &amp; Continue</span>
            <mat-icon class="text-base">arrow_forward</mat-icon>
          </button>
        </div>
      </section>

      <!-- Main Builder Layout -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start min-w-0">

        <!-- LEFT COLUMN -->
        <div class="min-w-0 w-full lg:col-span-5 space-y-5 sm:space-y-6">

          <!-- Template Picker -->
          <section class="min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            <h3 class="font-display text-sm font-semibold text-slate-900">
              1. Choose Layout Template
            </h3>

            <div class="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 gap-2">
              @for (tpl of templates; track tpl.key) {
                <button
                  type="button"
                  (click)="setTemplate(tpl.key)"
                  [class]="
                    cfg.templateKey === tpl.key
                      ? 'min-w-0 p-3 text-left rounded-lg border-2 border-slate-900 bg-slate-50 transition-all duration-200'
                      : 'min-w-0 p-3 text-left rounded-lg border border-slate-200 hover:border-slate-400 transition-all duration-200'
                  "
                >
                  <p class="text-xs font-semibold text-slate-900 break-words">{{ tpl.label }}</p>
                  <p class="text-[11px] text-slate-500 mt-1 leading-relaxed break-words">{{ tpl.hint }}</p>
                </button>
              }
            </div>
          </section>

          <!-- Hero Content & Highlights -->
          <section class="min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            <h3 class="font-display text-sm font-semibold text-slate-900">
              2. Hero Heading &amp; Highlights
            </h3>

            <div class="min-w-0">
              <label for="pb-heading" class="block text-xs font-medium text-slate-700 mb-1.5">
                Page Heading
              </label>
              <input
                id="pb-heading"
                type="text"
                [value]="cfg.heading"
                (input)="updateRootField('heading', $any($event.target).value)"
                class="w-full min-w-0 px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
              />
            </div>

            <div class="min-w-0">
              <label for="pb-description" class="block text-xs font-medium text-slate-700 mb-1.5">
                Hero Description
              </label>
              <textarea
                id="pb-description"
                rows="3"
                [value]="cfg.description"
                (input)="updateRootField('description', $any($event.target).value)"
                class="w-full min-w-0 px-3 py-2.5 text-sm border border-slate-300 rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
              ></textarea>
            </div>

            <!-- Event Highlights -->
            <div class="space-y-3 min-w-0">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="text-xs font-medium text-slate-700">Event Highlights</p>
                <button
                  type="button"
                  (click)="addHighlight()"
                  class="text-xs font-medium text-slate-700 hover:text-slate-900 underline underline-offset-2"
                >
                  + Add Highlight
                </button>
              </div>

              @for (hl of cfg.highlights; track $index) {
                <div class="flex items-center gap-2 min-w-0">
                  <input
                    type="text"
                    [attr.aria-label]="'Event highlight ' + ($index + 1)"
                    [value]="hl"
                    (input)="updateHighlight($index, $any($event.target).value)"
                    class="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                  <button
                    type="button"
                    (click)="removeHighlight($index)"
                    aria-label="Remove highlight"
                    class="shrink-0 p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                  >
                    <mat-icon class="text-base">delete</mat-icon>
                  </button>
                </div>
              }
            </div>

            <!-- Banner Image -->
            <div class="min-w-0 space-y-2">
              <p class="text-xs font-medium text-slate-700">Banner Image</p>

              <div class="flex flex-col min-[400px]:flex-row min-[400px]:items-center gap-3 min-w-0">
                @if (event()?.bannerUrl) {
                  <img
                    [src]="event()!.bannerUrl"
                    alt="Banner"
                    referrerpolicy="no-referrer"
                    class="w-full min-[400px]:w-20 h-32 min-[400px]:h-14 shrink-0 rounded-lg object-cover border border-slate-200"
                  />
                }

                <label class="inline-flex w-full min-[400px]:w-auto justify-center items-center gap-2 px-3 py-2.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors">
                  <mat-icon class="text-sm">upload</mat-icon>
                  <span>Upload Custom Banner</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    (change)="onUploadBanner($event)"
                    class="hidden"
                  />
                </label>
              </div>
            </div>
          </section>

          <!-- Theme & Appearance -->
          <section class="min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            <h3 class="font-display text-sm font-semibold text-slate-900">
              3. Colors, Fonts &amp; Appearance
            </h3>

            <div class="grid grid-cols-1 min-[420px]:grid-cols-2 gap-4">

              <div class="min-w-0">
                <label for="pb-primary-color" class="block text-xs font-medium text-slate-700 mb-2">
                  Accent Color
                </label>
                <div class="flex items-center gap-2 min-w-0">
                  <input
                    id="pb-primary-color"
                    type="color"
                    [value]="cfg.theme.primaryColor"
                    (input)="updateTheme('primaryColor', $any($event.target).value)"
                    class="w-10 h-10 shrink-0 rounded border border-slate-300 cursor-pointer"
                  />
                  <span class="min-w-0 text-xs font-mono text-slate-600 break-all">{{ cfg.theme.primaryColor }}</span>
                </div>
              </div>

              <div class="min-w-0">
                <label for="pb-bg-style" class="block text-xs font-medium text-slate-700 mb-2">
                  Surface Theme
                </label>
                <select
                  id="pb-bg-style"
                  [value]="cfg.theme.backgroundStyle"
                  (change)="updateTheme('backgroundStyle', $any($event.target).value)"
                  class="w-full min-w-0 px-2.5 py-2.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="light">Crisp White</option>
                  <option value="soft">Soft Neutral</option>
                  <option value="dark">Deep Dark Slate</option>
                </select>
              </div>

              <div class="min-w-0">
                <label for="pb-font-family" class="block text-xs font-medium text-slate-700 mb-2">
                  Typography
                </label>
                <select
                  id="pb-font-family"
                  [value]="cfg.theme.fontFamily"
                  (change)="updateTheme('fontFamily', $any($event.target).value)"
                  class="w-full min-w-0 px-2.5 py-2.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="Outfit">Outfit (Geometric)</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Playfair Display">Playfair Display (Editorial)</option>
                  <option value="DM Sans">DM Sans</option>
                  <option value="Manrope">Manrope</option>
                </select>
              </div>

              <div class="min-w-0">
                <label for="pb-button-style" class="block text-xs font-medium text-slate-700 mb-2">
                  Button Style
                </label>
                <select
                  id="pb-button-style"
                  [value]="cfg.theme.buttonStyle"
                  (change)="updateTheme('buttonStyle', $any($event.target).value)"
                  class="w-full min-w-0 px-2.5 py-2.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="rounded">Rounded</option>
                  <option value="soft">Soft Pill</option>
                  <option value="sharp">Sharp Editorial</option>
                </select>
              </div>
            </div>
          </section>

          <!-- Section Order & Add Controls -->
          <section class="min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            <div>
              <h3 class="font-display text-sm font-semibold text-slate-900">
                4. Page Sections
              </h3>
              <p class="text-xs text-slate-500 mt-1">Drag or use arrows to reorder sections.</p>
            </div>

            <div class="flex flex-wrap gap-2">
              @for (stype of sectionTypes; track stype) {
                <button
                  type="button"
                  (click)="addSection(stype)"
                  class="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <mat-icon class="text-sm">add</mat-icon>
                  <span>{{ sectionLabel(stype) }}</span>
                </button>
              }
            </div>

            <!-- Section Drag and Drop -->
            <div
              cdkDropList
              (cdkDropListDropped)="onDropSection($event)"
              class="space-y-2 min-w-0"
            >
              @for (sec of cfg.sections; track sec.id) {
                <div
                  cdkDrag
                  [class]="
                    selectedSectionId() === sec.id
                      ? 'min-w-0 p-3 rounded-lg border-2 border-slate-900 bg-slate-50 flex items-center justify-between gap-2'
                      : 'min-w-0 p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between gap-2 hover:border-slate-400'
                  "
                >
                  <button
                    type="button"
                    (click)="selectedSectionId.set(sec.id)"
                    class="flex items-center gap-2 min-w-0 flex-1 text-left"
                  >
                    <mat-icon class="text-base text-slate-400 cursor-grab shrink-0">drag_indicator</mat-icon>
                    <div class="min-w-0 flex-1">
                      <p class="text-xs font-semibold text-slate-900 break-words">
                        {{ $index + 1 }}. {{ sec.title }}
                      </p>
                      <p class="text-[11px] text-slate-500 mt-0.5 break-words">
                        {{ sectionLabel(sec.type) }} · {{ sec.isVisible ? 'Visible' : 'Hidden' }}
                      </p>
                    </div>
                  </button>

                  <div class="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      [disabled]="$index === 0"
                      (click)="moveSection($index, -1)"
                      aria-label="Move section up"
                      class="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded disabled:opacity-30"
                    >
                      <mat-icon class="text-base">arrow_upward</mat-icon>
                    </button>

                    <button
                      type="button"
                      [disabled]="$index === cfg.sections.length - 1"
                      (click)="moveSection($index, 1)"
                      aria-label="Move section down"
                      class="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded disabled:opacity-30"
                    >
                      <mat-icon class="text-base">arrow_downward</mat-icon>
                    </button>

                    <button
                      type="button"
                      (click)="removeSection(sec.id)"
                      aria-label="Remove section"
                      class="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                    >
                      <mat-icon class="text-base">delete</mat-icon>
                    </button>
                  </div>
                </div>
              }
            </div>
          </section>
        </div>

        <!-- RIGHT COLUMN: Active Section Editor -->
        <div class="min-w-0 w-full lg:col-span-7">
          @if (selectedSection(); as sec) {
            <section class="min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 lg:p-6 space-y-5 lg:sticky lg:top-6">

              <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
                <div class="min-w-0">
                  <p class="text-xs text-slate-500">{{ sectionLabel(sec.type) }}</p>
                  <h3 class="font-display text-base sm:text-lg font-semibold text-slate-900 break-words">
                    {{ sec.title }}
                  </h3>
                </div>

                <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    [checked]="sec.isVisible"
                    (change)="updateSectionField(sec.id, 'isVisible', $any($event.target).checked)"
                    class="w-4 h-4 rounded"
                  />
                  <span>Show on Public Page</span>
                </label>
              </div>

              <!-- Section Title and Subtitle -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 min-w-0">
                <div class="min-w-0">
                  <label [for]="'pb-sec-title-' + sec.id" class="block text-xs font-medium text-slate-700 mb-1.5">
                    Section Title
                  </label>
                  <input
                    [id]="'pb-sec-title-' + sec.id"
                    type="text"
                    [value]="sec.title"
                    (input)="updateSectionField(sec.id, 'title', $any($event.target).value)"
                    class="w-full min-w-0 px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div class="min-w-0">
                  <label [for]="'pb-sec-sub-' + sec.id" class="block text-xs font-medium text-slate-700 mb-1.5">
                    Subtitle
                  </label>
                  <input
                    [id]="'pb-sec-sub-' + sec.id"
                    type="text"
                    [value]="sec.subtitle"
                    (input)="updateSectionField(sec.id, 'subtitle', $any($event.target).value)"
                    class="w-full min-w-0 px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              <!-- Body Content -->
              <div class="min-w-0">
                <label [for]="'pb-sec-content-' + sec.id" class="block text-xs font-medium text-slate-700 mb-1.5">
                  Body Content
                </label>
                <textarea
                  [id]="'pb-sec-content-' + sec.id"
                  rows="3"
                  [value]="sec.content"
                  (input)="updateSectionField(sec.id, 'content', $any($event.target).value)"
                  class="w-full min-w-0 px-3 py-2.5 text-sm border border-slate-300 rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                ></textarea>
              </div>

              <!-- ABOUT SECTION -->
              @if (sec.type === 'about') {
                <div class="space-y-3 min-w-0">
                  <p class="text-xs font-medium text-slate-700">Section Image (Optional)</p>

                  <div class="flex flex-col min-[400px]:flex-row min-[400px]:items-center gap-3 min-w-0">
                    @if (sec.imageUrl) {
                      <img
                        [src]="sec.imageUrl"
                        alt="Section media"
                        referrerpolicy="no-referrer"
                        class="w-full min-[400px]:w-20 h-32 min-[400px]:h-14 shrink-0 rounded-lg object-cover border border-slate-200"
                      />
                    }

                    <label class="inline-flex w-full min-[400px]:w-auto justify-center items-center gap-2 px-3 py-2.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors">
                      <mat-icon class="text-sm">upload</mat-icon>
                      <span>Upload Section Image</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        (change)="onUploadSectionImage(sec.id, $event)"
                        class="hidden"
                      />
                    </label>
                  </div>
                </div>
              }

              <!-- SCHEDULE SECTION -->
              @if (sec.type === 'schedule') {
                <div class="space-y-3 pt-4 border-t border-slate-100 min-w-0">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs font-semibold text-slate-800">Schedule Sessions</p>
                    <button
                      type="button"
                      (click)="addScheduleItem(sec.id)"
                      class="text-xs font-medium underline underline-offset-2"
                    >
                      + Add Session
                    </button>
                  </div>

                  @for (item of sec.scheduleItems || []; track $index) {
                    <div class="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 min-w-0">
                      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 min-w-0">
                        <input
                          type="text"
                          placeholder="09:00 – 10:00"
                          [value]="item.time"
                          (input)="updateScheduleItem(sec.id, $index, 'time', $any($event.target).value)"
                          class="w-full min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          placeholder="Session Title"
                          [value]="item.title"
                          (input)="updateScheduleItem(sec.id, $index, 'title', $any($event.target).value)"
                          class="w-full min-w-0 sm:col-span-2 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
                        <input
                          type="text"
                          placeholder="Speaker / Track"
                          [value]="item.speaker"
                          (input)="updateScheduleItem(sec.id, $index, 'speaker', $any($event.target).value)"
                          class="flex-1 min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          (click)="removeScheduleItem(sec.id, $index)"
                          class="shrink-0 text-xs text-rose-600 hover:text-rose-700 px-2 py-2 text-left sm:text-center"
                        >
                          Remove
                        </button>
                      </div>

                      <input
                        type="text"
                        placeholder="Session summary"
                        [value]="item.description"
                        (input)="updateScheduleItem(sec.id, $index, 'description', $any($event.target).value)"
                        class="w-full min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  }
                </div>
              }

              <!-- SPEAKERS SECTION -->
              @if (sec.type === 'speakers') {
                <div class="space-y-3 pt-4 border-t border-slate-100 min-w-0">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs font-semibold text-slate-800">Speakers &amp; Guests</p>
                    <button
                      type="button"
                      (click)="addSpeakerItem(sec.id)"
                      class="text-xs font-medium underline underline-offset-2"
                    >
                      + Add Speaker
                    </button>
                  </div>

                  @for (sp of sec.speakers || []; track $index) {
                    <div class="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 min-w-0">
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
                        <input
                          type="text"
                          placeholder="Speaker Name"
                          [value]="sp.name"
                          (input)="updateSpeakerItem(sec.id, $index, 'name', $any($event.target).value)"
                          class="w-full min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          placeholder="Role & Organization"
                          [value]="sp.role"
                          (input)="updateSpeakerItem(sec.id, $index, 'role', $any($event.target).value)"
                          class="w-full min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <input
                        type="text"
                        placeholder="Short speaker bio"
                        [value]="sp.bio"
                        (input)="updateSpeakerItem(sec.id, $index, 'bio', $any($event.target).value)"
                        class="w-full min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />

                      <div class="flex flex-col min-[400px]:flex-row min-[400px]:items-center justify-between gap-3">
                        <label class="inline-flex w-full min-[400px]:w-auto justify-center items-center gap-2 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
                          <mat-icon class="text-sm">upload</mat-icon>
                          <span>{{ sp.photoUrl ? 'Change Photo' : 'Upload Photo' }}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            (change)="onUploadSpeakerPhoto(sec.id, $index, $event)"
                            class="hidden"
                          />
                        </label>

                        <button
                          type="button"
                          (click)="removeSpeakerItem(sec.id, $index)"
                          class="text-xs text-rose-600 hover:text-rose-700 text-left min-[400px]:text-right"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  }
                </div>
              }

              <!-- SPONSORS SECTION -->
              @if (sec.type === 'sponsors') {
                <div class="space-y-3 pt-4 border-t border-slate-100 min-w-0">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs font-semibold text-slate-800">Sponsors</p>
                    <button
                      type="button"
                      (click)="addSponsorItem(sec.id)"
                      class="text-xs font-medium underline underline-offset-2"
                    >
                      + Add Sponsor
                    </button>
                  </div>

                  @for (spon of sec.sponsors || []; track $index) {
                    <div class="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 items-center min-w-0">
                      <input
                        type="text"
                        placeholder="Sponsor Name"
                        [value]="spon.name"
                        (input)="updateSponsorItem(sec.id, $index, 'name', $any($event.target).value)"
                        class="w-full min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />

                      <input
                        type="text"
                        placeholder="Tier (e.g. Gold)"
                        [value]="spon.tier"
                        (input)="updateSponsorItem(sec.id, $index, 'tier', $any($event.target).value)"
                        class="w-full min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />

                      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0 sm:col-span-2 xl:col-span-1">
                        <input
                          type="url"
                          placeholder="https://..."
                          [value]="spon.websiteUrl"
                          (input)="updateSponsorItem(sec.id, $index, 'websiteUrl', $any($event.target).value)"
                          class="flex-1 min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          (click)="removeSponsorItem(sec.id, $index)"
                          class="shrink-0 text-xs text-rose-600 hover:text-rose-700 text-left sm:text-center px-1 py-2"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  }
                </div>
              }

              <!-- VENUE SECTION -->
              @if (sec.type === 'venue') {
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 min-w-0">
                  <div class="min-w-0">
                    <label [for]="'pb-venue-addr-' + sec.id" class="block text-xs font-medium text-slate-700 mb-1.5">
                      Venue Address / Platform
                    </label>
                    <input
                      [id]="'pb-venue-addr-' + sec.id"
                      type="text"
                      [value]="sec.venueAddress || ''"
                      (input)="updateSectionField(sec.id, 'venueAddress', $any($event.target).value)"
                      class="w-full min-w-0 px-3 py-2.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div class="min-w-0">
                    <label [for]="'pb-venue-notes-' + sec.id" class="block text-xs font-medium text-slate-700 mb-1.5">
                      Arrival / Access Instructions
                    </label>
                    <input
                      [id]="'pb-venue-notes-' + sec.id"
                      type="text"
                      [value]="sec.venueNotes || ''"
                      (input)="updateSectionField(sec.id, 'venueNotes', $any($event.target).value)"
                      class="w-full min-w-0 px-3 py-2.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              }

              <!-- FAQ SECTION -->
              @if (sec.type === 'faqs') {
                <div class="space-y-3 pt-4 border-t border-slate-100 min-w-0">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs font-semibold text-slate-800">FAQ Pairs</p>
                    <button
                      type="button"
                      (click)="addFaqItem(sec.id)"
                      class="text-xs font-medium underline underline-offset-2"
                    >
                      + Add FAQ
                    </button>
                  </div>

                  @for (faq of sec.faqs || []; track $index) {
                    <div class="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 min-w-0">
                      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
                        <input
                          type="text"
                          placeholder="Question"
                          [value]="faq.question"
                          (input)="updateFaqItem(sec.id, $index, 'question', $any($event.target).value)"
                          class="flex-1 min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          (click)="removeFaqItem(sec.id, $index)"
                          class="shrink-0 text-xs text-rose-600 hover:text-rose-700 text-left sm:text-center px-1 py-2"
                        >
                          Remove
                        </button>
                      </div>

                      <textarea
                        rows="2"
                        placeholder="Answer"
                        [value]="faq.answer"
                        (input)="updateFaqItem(sec.id, $index, 'answer', $any($event.target).value)"
                        class="w-full min-w-0 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg resize-y"
                      ></textarea>
                    </div>
                  }
                </div>
              }

              <!-- CONTACT SECTION -->
              @if (sec.type === 'contact') {
                <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 pt-4 border-t border-slate-100 min-w-0">
                  <div class="min-w-0">
                    <label [for]="'pb-contact-email-' + sec.id" class="block text-xs font-medium text-slate-700 mb-1.5">
                      Contact Email
                    </label>
                    <input
                      [id]="'pb-contact-email-' + sec.id"
                      type="email"
                      [value]="sec.contactEmail || ''"
                      (input)="updateSectionField(sec.id, 'contactEmail', $any($event.target).value)"
                      class="w-full min-w-0 px-3 py-2.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div class="min-w-0">
                    <label [for]="'pb-contact-phone-' + sec.id" class="block text-xs font-medium text-slate-700 mb-1.5">
                      Contact Phone
                    </label>
                    <input
                      [id]="'pb-contact-phone-' + sec.id"
                      type="text"
                      [value]="sec.contactPhone || ''"
                      (input)="updateSectionField(sec.id, 'contactPhone', $any($event.target).value)"
                      class="w-full min-w-0 px-3 py-2.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div class="min-w-0 sm:col-span-2 xl:col-span-1">
                    <label [for]="'pb-contact-hours-' + sec.id" class="block text-xs font-medium text-slate-700 mb-1.5">
                      Support Hours
                    </label>
                    <input
                      [id]="'pb-contact-hours-' + sec.id"
                      type="text"
                      [value]="sec.contactHours || ''"
                      (input)="updateSectionField(sec.id, 'contactHours', $any($event.target).value)"
                      class="w-full min-w-0 px-3 py-2.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              }

            </section>
          } @else {
            <div class="w-full min-w-0 bg-white border border-slate-200 rounded-xl p-6 sm:p-10 text-center">
              <p class="text-sm text-slate-500 leading-relaxed">
                Select or add a section on the left to edit its content.
              </p>
            </div>
          }
        </div>
      </div>
    }

    <!-- Live Pre-Publish Preview Modal -->
    @if (previewBundle(); as bundle) {
      <div class="fixed inset-0 z-50 bg-slate-900/70 flex flex-col overflow-hidden">

        <!-- Modal Header -->
        <div class="shrink-0 bg-white border-b border-slate-200 px-3 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">

          <div class="flex flex-col min-[420px]:flex-row min-[420px]:items-center gap-3 min-w-0">
            <span class="text-xs sm:text-sm font-semibold text-slate-900 break-words">
              Pre-Publish Preview (Draft State)
            </span>

            <div class="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit shrink-0">
              <button
                type="button"
                (click)="previewViewport.set('desktop')"
                [class]="previewViewport() === 'desktop' ? 'px-3 py-1.5 text-xs font-semibold bg-white rounded shadow-sm' : 'px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900'"
              >
                Desktop
              </button>

              <button
                type="button"
                (click)="previewViewport.set('mobile')"
                [class]="previewViewport() === 'mobile' ? 'px-3 py-1.5 text-xs font-semibold bg-white rounded shadow-sm' : 'px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900'"
              >
                Mobile
              </button>
            </div>
          </div>

          <button
            type="button"
            (click)="previewBundle.set(null)"
            class="inline-flex w-full sm:w-auto shrink-0 justify-center items-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <mat-icon class="text-base">close</mat-icon>
            <span>Close Preview</span>
          </button>
        </div>

        <!-- Preview Content -->
        <div class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-slate-200 p-2 sm:p-6">
          <div
            [class]="
              previewViewport() === 'mobile'
                ? 'w-full max-w-[390px] mx-auto rounded-xl sm:rounded-2xl overflow-hidden shadow-xl border border-slate-300'
                : 'w-full max-w-6xl mx-auto rounded-xl overflow-hidden shadow-xl border border-slate-300'
            "
          >
            <app-landing-renderer [bundle]="bundle" [previewMode]="true" />
          </div>
        </div>
      </div>
    }

  </div>
</app-workspace-shell>

  `,
})
export class PageBuilder implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  readonly eventId = input.required<string>();

  protected readonly templates: { key: LandingTemplateKey; label: string; hint: string }[] = [
    { key: 'editorial', label: 'Editorial', hint: 'Clean split hero' },
    { key: 'modern_dark', label: 'Obsidian', hint: 'Dark stage' },
    { key: 'minimal_clean', label: 'Minimal', hint: 'Centered type' },
  ];

  protected readonly sectionTypes: LandingSectionType[] = [
    'about',
    'schedule',
    'speakers',
    'sponsors',
    'venue',
    'faqs',
    'contact',
  ];

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly savedMessage = signal('');
  protected readonly event = signal<EventRecord | null>(null);
  protected readonly config = signal<LandingPageConfig | null>(null);
  protected readonly formSchema = signal<RegistrationFormSchema | null>(null);
  protected readonly tickets = signal<TicketCategory[]>([]);
  protected readonly selectedSectionId = signal<string>('');
  protected readonly previewBundle = signal<PublicEventBundle | null>(null);
  protected readonly previewViewport = signal<'desktop' | 'mobile'>('desktop');

  protected readonly selectedSection = computed(() => {
    const cfg = this.config();
    if (!cfg) return null;
    return cfg.sections.find((s) => s.id === this.selectedSectionId()) || cfg.sections[0] || null;
  });

  /**
   * WHAT:  Human label for a section type.
   * WHY:   UI text.
   * WHERE: Template.
   */
  protected sectionLabel(type: LandingSectionType): string {
    return SECTION_LABELS[type];
  }

  /**
   * WHAT:  Loads the saved page (or defaults).
   * WHY:   Start from what exists.
   * WHERE: Angular lifecycle.
   */
  async ngOnInit(): Promise<void> {
    try {
      const id = this.eventId();
      const [lpRes, formRes, tktRes] = await Promise.all([
        this.api.getLandingPage(id),
        this.api.getRegistrationForm(id),
        this.api.getTickets(id),
      ]);
      this.event.set(lpRes.event);
      this.config.set(lpRes.landingPage);
      this.formSchema.set(formRes.formSchema);
      this.tickets.set(tktRes.tickets);
      if (lpRes.landingPage.sections.length > 0) {
        this.selectedSectionId.set(lpRes.landingPage.sections[0].id);
      }
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * WHAT:  Selects the template (editorial, modern dark, minimal clean).
   * WHY:   Changes the look in preview.
   * WHERE: Template buttons.
   */
  protected setTemplate(templateKey: LandingTemplateKey): void {
    this.config.update((prev) =>
      prev
        ? {
          ...prev,
          templateKey,
          theme: {
            ...prev.theme,
            backgroundStyle: templateKey === 'modern_dark' ? 'dark' : 'light',
          },
        }
        : prev,
    );
  }

  /**
   * WHAT:  Edits heading/description.
   * WHY:   Top-level page text.
   * WHERE: Inputs.
   */
  protected updateRootField(field: 'heading' | 'description', value: string): void {
    this.config.update((prev) => (prev ? { ...prev, [field]: value } : prev));
  }

  protected updateTheme<K extends keyof LandingThemeSettings>(key: K, value: LandingThemeSettings[K]): void {
    this.config.update((prev) => (prev ? { ...prev, theme: { ...prev.theme, [key]: value } } : prev));
  }

  /**
   * WHAT:  Adds a highlight chip.
   * WHY:   Short selling points.
   * WHERE: Button.
   */
  protected addHighlight(): void {
    this.config.update((prev) => (prev ? { ...prev, highlights: [...prev.highlights, 'New event highlight'] } : prev));
  }

  /**
   * WHAT:  Edits one highlight.
   * WHY:   Local state.
   * WHERE: Input.
   */
  protected updateHighlight(index: number, value: string): void {
    this.config.update((prev) => {
      if (!prev) return prev;
      const highlights = [...prev.highlights];
      highlights[index] = value;
      return { ...prev, highlights };
    });
  }

  /**
   * WHAT:  Removes one highlight.
   * WHY:   Local state.
   * WHERE: Button.
   */
  protected removeHighlight(index: number): void {
    this.config.update((prev) =>
      prev ? { ...prev, highlights: prev.highlights.filter((_, idx) => idx !== index) } : prev,
    );
  }

  /**
   * WHAT:  Uploads the hero banner and saves its URL on the event.
   * WHY:   Hero image of the page.
   * WHERE: File input.
   */
  protected async onUploadBanner(ev: Event): Promise<void> {
    const file = (ev.target as HTMLInputElement).files?.[0];
    const currentEvent = this.event();
    if (!file || !currentEvent) return;
    try {
      const uploaded = await this.api.uploadImage(file);
      const updated = await this.api.updateEvent(currentEvent.id, { bannerUrl: uploaded.url });
      this.event.set(updated.event);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Adds a section (about, schedule, speakers, sponsors, venue, faqs, contact).
   * WHY:   Builds the page content.
   * WHERE: Add-section buttons.
   */
  protected addSection(type: LandingSectionType): void {
    const id = `sec-${Math.random().toString(36).slice(2, 10)}`;
    const newSec: LandingSection = {
      id,
      type,
      title: SECTION_LABELS[type],
      subtitle: '',
      content: '',
      imageUrl: '',
      order: (this.config()?.sections.length ?? 0) + 1,
      isVisible: true,
      scheduleItems:
        type === 'schedule' ? [{ time: '10:00 – 11:00', title: 'Main Session', speaker: '', description: '' }] : undefined,
      speakers: type === 'speakers' ? [{ name: 'Guest Speaker', role: 'Title / Company', bio: '', photoUrl: '' }] : undefined,
      sponsors: type === 'sponsors' ? [{ name: 'Partner Name', tier: 'Community Partner', websiteUrl: '' }] : undefined,
      faqs: type === 'faqs' ? [{ question: 'Sample Question?', answer: 'Provide a concise answer.' }] : undefined,
      venueAddress: type === 'venue' ? this.event()?.venueOrLocation || '' : undefined,
      venueNotes: type === 'venue' ? '' : undefined,
      contactEmail: type === 'contact' ? this.auth.organization()?.email || '' : undefined,
      contactPhone: type === 'contact' ? this.auth.organization()?.phone || '' : undefined,
      contactHours: type === 'contact' ? 'Mon–Fri, 09:00–17:00' : undefined,
    };

    this.config.update((prev) => (prev ? { ...prev, sections: [...prev.sections, newSec] } : prev));
    this.selectedSectionId.set(id);
  }

  /**
   * WHAT:  Deletes a section.
   * WHY:   Local state.
   * WHERE: Button.
   */
  protected removeSection(id: string): void {
    this.config.update((prev) => {
      if (!prev) return prev;
      const next = prev.sections.filter((s) => s.id !== id).map((s, idx) => ({ ...s, order: idx + 1 }));
      return { ...prev, sections: next };
    });
  }

  /**
   * WHAT:  Moves a section up/down.
   * WHY:   Reorders.
   * WHERE: Arrow buttons.
   */
  protected moveSection(index: number, delta: -1 | 1): void {
    this.config.update((prev) => {
      if (!prev) return prev;
      const target = index + delta;
      if (target < 0 || target >= prev.sections.length) return prev;
      const copy = [...prev.sections];
      moveItemInArray(copy, index, target);
      return { ...prev, sections: copy.map((s, idx) => ({ ...s, order: idx + 1 })) };
    });
  }

  /**
   * WHAT:  Reorders sections by drag and drop.
   * WHY:   Faster ordering.
   * WHERE: CDK drag-drop.
   */
  protected onDropSection(event: CdkDragDrop<LandingSection[]>): void {
    this.config.update((prev) => {
      if (!prev) return prev;
      const copy = [...prev.sections];
      moveItemInArray(copy, event.previousIndex, event.currentIndex);
      return { ...prev, sections: copy.map((s, idx) => ({ ...s, order: idx + 1 })) };
    });
  }

  protected updateSectionField<K extends keyof LandingSection>(id: string, field: K, value: LandingSection[K]): void {
    this.config.update((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: prev.sections.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
      };
    });
  }

  /**
   * WHAT:  Uploads an image for a section.
   * WHY:   Section pictures.
   * WHERE: File input.
   */
  protected async onUploadSectionImage(secId: string, ev: Event): Promise<void> {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const uploaded = await this.api.uploadImage(file);
      this.updateSectionField(secId, 'imageUrl', uploaded.url);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Adds a schedule row.
   * WHY:   Agenda.
   * WHERE: Button.
   */
  protected addScheduleItem(secId: string): void {
    this.updateSectionList(secId, 'scheduleItems', { time: '11:00 – 12:00', title: '', speaker: '', description: '' });
  }

  /**
   * WHAT:  Edits a schedule row.
   * WHY:   Agenda.
   * WHERE: Inputs.
   */
  protected updateScheduleItem(secId: string, idx: number, field: string, value: string): void {
    this.patchSectionListItem(secId, 'scheduleItems', idx, field, value);
  }

  /**
   * WHAT:  Removes a schedule row.
   * WHY:   Agenda.
   * WHERE: Button.
   */
  protected removeScheduleItem(secId: string, idx: number): void {
    this.removeSectionListItem(secId, 'scheduleItems', idx);
  }

  /**
   * WHAT:  Adds a speaker.
   * WHY:   Speakers section.
   * WHERE: Button.
   */
  protected addSpeakerItem(secId: string): void {
    this.updateSectionList(secId, 'speakers', { name: '', role: '', bio: '', photoUrl: '' });
  }

  /**
   * WHAT:  Edits a speaker.
   * WHY:   Speakers section.
   * WHERE: Inputs.
   */
  protected updateSpeakerItem(secId: string, idx: number, field: string, value: string): void {
    this.patchSectionListItem(secId, 'speakers', idx, field, value);
  }

  /**
   * WHAT:  Removes a speaker.
   * WHY:   Speakers section.
   * WHERE: Button.
   */
  protected removeSpeakerItem(secId: string, idx: number): void {
    this.removeSectionListItem(secId, 'speakers', idx);
  }

  /**
   * WHAT:  Uploads a speaker photo.
   * WHY:   Speaker portraits.
   * WHERE: File input.
   */
  protected async onUploadSpeakerPhoto(secId: string, idx: number, ev: Event): Promise<void> {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const uploaded = await this.api.uploadImage(file);
      this.updateSpeakerItem(secId, idx, 'photoUrl', uploaded.url);
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    }
  }

  /**
   * WHAT:  Adds a sponsor.
   * WHY:   Sponsors section.
   * WHERE: Button.
   */
  protected addSponsorItem(secId: string): void {
    this.updateSectionList(secId, 'sponsors', { name: '', tier: 'Partner', websiteUrl: '' });
  }

  /**
   * WHAT:  Edits a sponsor.
   * WHY:   Sponsors section.
   * WHERE: Inputs.
   */
  protected updateSponsorItem(secId: string, idx: number, field: string, value: string): void {
    this.patchSectionListItem(secId, 'sponsors', idx, field, value);
  }

  /**
   * WHAT:  Removes a sponsor.
   * WHY:   Sponsors section.
   * WHERE: Button.
   */
  protected removeSponsorItem(secId: string, idx: number): void {
    this.removeSectionListItem(secId, 'sponsors', idx);
  }

  /**
   * WHAT:  Adds an FAQ.
   * WHY:   FAQ section.
   * WHERE: Button.
   */
  protected addFaqItem(secId: string): void {
    this.updateSectionList(secId, 'faqs', { question: '', answer: '' });
  }

  /**
   * WHAT:  Edits an FAQ.
   * WHY:   FAQ section.
   * WHERE: Inputs.
   */
  protected updateFaqItem(secId: string, idx: number, field: string, value: string): void {
    this.patchSectionListItem(secId, 'faqs', idx, field, value);
  }

  /**
   * WHAT:  Removes an FAQ.
   * WHY:   FAQ section.
   * WHERE: Button.
   */
  protected removeFaqItem(secId: string, idx: number): void {
    this.removeSectionListItem(secId, 'faqs', idx);
  }

  /**
   * WHAT:  Immutable update of a list inside a section.
   * WHY:   Keeps signals consistent.
   * WHERE: All item editors.
   */
  private updateSectionList(secId: string, key: 'scheduleItems' | 'speakers' | 'sponsors' | 'faqs', newItem: unknown): void {
    this.config.update((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: prev.sections.map((s) => {
          if (s.id !== secId) return s;
          const arr = Array.isArray(s[key]) ? [...(s[key] as unknown[])] : [];
          return { ...s, [key]: [...arr, newItem] };
        }),
      };
    });
  }

  /**
   * WHAT:  Changes one item inside a section list (schedule, speaker, sponsor, FAQ).
   * WHY:   Immutable update so the preview refreshes.
   * WHERE: Item input handlers in the section editor
   */
  private patchSectionListItem(
    secId: string,
    key: 'scheduleItems' | 'speakers' | 'sponsors' | 'faqs',
    idx: number,
    field: string,
    value: string,
  ): void {
    this.config.update((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: prev.sections.map((s) => {
          if (s.id !== secId) return s;
          const arr = Array.isArray(s[key]) ? [...(s[key] as unknown as Record<string, unknown>[])] : [];
          if (!arr[idx]) return s;
          arr[idx] = { ...arr[idx], [field]: value };
          return { ...s, [key]: arr };
        }),
      };
    });
  }

  /**
   * WHAT:  Removes one item from a section list.
   * WHY:   Organizers can delete a speaker, sponsor or FAQ entry.
   * WHERE: Remove buttons in the section editor
   */
  private removeSectionListItem(
    secId: string,
    key: 'scheduleItems' | 'speakers' | 'sponsors' | 'faqs',
    idx: number,
  ): void {
    this.config.update((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: prev.sections.map((s) => {
          if (s.id !== secId) return s;
          const arr = Array.isArray(s[key]) ? [...(s[key] as unknown[])] : [];
          return { ...s, [key]: arr.filter((_, i) => i !== idx) };
        }),
      };
    });
  }

  /**
   * WHAT:  Posts the unsaved draft to /landing-page/preview and shows desktop/mobile preview.
   * WHY:   See the page before saving.
   * WHERE: Preview buttons.
   */
  protected async openPreview(viewport: 'desktop' | 'mobile'): Promise<void> {
    const cfg = this.config();
    const ev = this.event();
    if (!cfg || !ev) return;
    this.previewViewport.set(viewport);
    try {
      const res = await this.api.previewLandingPage(ev.id, cfg);
      this.previewBundle.set(res.preview);
    } catch {
      const org = this.auth.organization();
      this.previewBundle.set({
        event: ev,
        organization: {
          name: org?.name || 'Organization',
          logoUrl: org?.logoUrl || '',
          description: org?.description || '',
        },
        landingPage: cfg,
        formSchema: this.formSchema() || { eventId: ev.id, version: 1, fields: [] },
        tickets: this.tickets(),
        registrationEligibility: { isOpen: true, reason: null },
      });
    }
  }

  /**
   * WHAT:  Saves the landing page (PUT) and optionally goes to the form builder.
   * WHY:   Persists the design.
   * WHERE: Save buttons.
   */
  protected async save(goNext: boolean): Promise<void> {
    const cfg = this.config();
    if (!cfg) return;
    this.saving.set(true);
    this.errorMessage.set('');
    this.savedMessage.set('');
    try {
      const res = await this.api.saveLandingPage(this.eventId(), cfg);
      this.config.set(res.landingPage);
      this.savedMessage.set('Landing page saved.');
      if (goNext) {
        await this.router.navigate(['/events', this.eventId(), 'form-builder']);
      }
    } catch (err) {
      this.errorMessage.set(extractApiErrorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }
}
