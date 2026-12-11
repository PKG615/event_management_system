/**
 * FILE: Registration form model: one per event, versioned list of fields (key, label, type, options, placeholder, rules).
 */
import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * WHAT:  Allowed form field types (short_text ... file_upload).
 * WHY:   Builder, validation and answer parsing agree on one list.
 * WHERE: models/registrationForm.ts, models/registration.ts, http/schemas.ts
 */
export const FIELD_TYPES = ['short_text', 'long_text', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date', 'file_upload'] as const;
/**
 * WHAT:  Field types that need options: dropdown, radio, checkbox.
 * WHY:   Answers must be one of the options.
 * WHERE: services/answers.ts, services/contract.ts
 */
export const CHOICE_TYPES: readonly string[] = ['dropdown', 'radio', 'checkbox'];
export type FieldType = (typeof FIELD_TYPES)[number];

const field = new Schema(
  {
    fieldKey: { type: String, required: true, match: /^[a-z][a-z0-9_]{0,49}$/ },
    label: { type: String, required: true, trim: true, maxlength: 200 },
    fieldType: { type: String, enum: FIELD_TYPES, required: true },
    isRequired: { type: Boolean, default: false },
    displayOrder: { type: Number, required: true, min: 0 },
    options: [String],
    placeholder: { type: String, maxlength: 200 },
    validationRules: Schema.Types.Mixed,
  },
  { timestamps: true },
);

const schema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, unique: true, immutable: true },
    version: { type: Number, default: 1 },
    fields: { type: [field], validate: [(v: unknown[]) => v.length <= 50, 'At most 50 fields'] },
  },
  { timestamps: true },
);

schema.pre('validate', function () {
  const keys = new Set<string>();
  for (const f of this.fields) {
    if (keys.has(f.fieldKey)) this.invalidate('fields', `Duplicate fieldKey "${f.fieldKey}"`);
    keys.add(f.fieldKey);
    const needsOptions = CHOICE_TYPES.includes(f.fieldType);
    if (needsOptions && f.options.length === 0) this.invalidate('fields', `"${f.fieldKey}" needs options`);
    if (!needsOptions && f.options.length > 0) this.invalidate('fields', `"${f.fieldKey}" cannot have options`);
  }
});

export type RegistrationFormDoc = InferSchemaType<typeof schema>;
/**
 * WHAT:  Mongoose model for the registration form (fields and rules) of one event.
 * WHY:   Backend re-checks every rule even if the browser did.
 * WHERE: services/registrations.ts, answers.ts, events.ts
 */
export const RegistrationForm = model('RegistrationForm', schema);
