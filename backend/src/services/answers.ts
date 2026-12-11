/**
 * FILE: Validation of registration answers against the event's own dynamic form.
 */
import { CHOICE_TYPES, type FieldType, type RegistrationFormDoc } from '../models/index.js';
import { AppError } from '../errors.js';

type AnswerRow = { fieldId: any; fieldKey: string; fieldLabel: string; fieldType: FieldType; value: unknown };
export interface FileValue { url: string; name: string; size: number; mimeType: string }
export interface FieldRules { minLength?: number | null; maxLength?: number | null; minValue?: number | null; maxValue?: number | null; maxFileSizeMb?: number | null }

/**
 * WHAT:  Converts and validates one answer by field type (number, date, e-mail, phone, choice, checkbox, text) and by the
 *        organizer's custom rules (min/max length, min/max number).
 * WHY:   The backend is the authority: the browser validates for convenience, but only this check protects the data.
 * WHERE: buildAnswers.
 */
function convert(type: string, options: string[], raw: unknown, label: string, rules: FieldRules = {}): unknown {
  const fail = (message = `Invalid value for "${label}"`): never => { throw new AppError('INVALID', message); };
  if (type === 'checkbox') {
    if (!Array.isArray(raw) || !raw.every((v) => typeof v === 'string' && options.includes(v))) return fail();
    return [...new Set(raw)];
  }
  if (type === 'number') {
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
    if (!Number.isFinite(n)) return fail();
    if (typeof rules.minValue === 'number' && n < rules.minValue) return fail(`"${label}" must be at least ${rules.minValue}`);
    if (typeof rules.maxValue === 'number' && n > rules.maxValue) return fail(`"${label}" must be at most ${rules.maxValue}`);
    return n;
  }
  if (typeof raw !== 'string') return fail();
  const text = raw.trim();
  if (CHOICE_TYPES.includes(type)) return options.includes(text) ? text : fail();
  if (type === 'date') {
    const d = new Date(`${text}T00:00:00Z`);
    // round-trip rejects impossible dates such as 2026-02-30
    return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(text) ? d : fail();
  }
  if (type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return fail();
  if (type === 'phone' && !/^\+?[0-9 ()-]{7,20}$/.test(text)) return fail();
  if (typeof rules.minLength === 'number' && text.length < rules.minLength) return fail(`"${label}" must be at least ${rules.minLength} characters`);
  const hardMax = type === 'long_text' ? 5000 : 500;
  const max = typeof rules.maxLength === 'number' ? Math.min(rules.maxLength, hardMax) : hardMax;
  if (text.length > max) return fail(`"${label}" must be at most ${max} characters`);
  return text;
}

/**
 * WHAT:  Checks unknown keys and required fields and snapshots each field (id, key, label, type, value).
 *        File fields take their value from `files`, which the registration service has already verified against the Upload records.
 * WHY:   Later form edits never change historical answers, and a client can never invent a file reference.
 * WHERE: register().
 */
export function buildAnswers(form: RegistrationFormDoc, input: Record<string, unknown>, files: Record<string, FileValue> = {}) {
  const known = new Set(form.fields.map((f) => f.fieldKey));
  const unknown = Object.keys(input).filter((k) => !known.has(k));
  if (unknown.length) throw new AppError('INVALID', `Unknown fields: ${unknown.join(', ')}`);

  return [...form.fields].sort((a, b) => a.displayOrder - b.displayOrder).flatMap((f): AnswerRow[] => {
    if (f.fieldType === 'file_upload') {
      const file = files[f.fieldKey];
      if (!file) {
        if (f.isRequired) throw new AppError('INVALID', `"${f.label}" is required`);
        return [];
      }
      return [{ fieldId: (f as any)._id, fieldKey: f.fieldKey, fieldLabel: f.label, fieldType: f.fieldType, value: file }];
    }
    const raw = Object.hasOwn(input, f.fieldKey) ? input[f.fieldKey] : undefined;
    const empty = raw === undefined || raw === null || (typeof raw === 'string' && !raw.trim())
      || (Array.isArray(raw) && raw.length === 0);
    if (empty) {
      if (f.isRequired) throw new AppError('INVALID', `"${f.label}" is required`);
      return [];
    }
    return [{
      fieldId: (f as any)._id, fieldKey: f.fieldKey, fieldLabel: f.label, fieldType: f.fieldType,
      value: convert(f.fieldType, [...f.options], raw, f.label, ((f as any).validationRules ?? {}) as FieldRules),
    }];
  });
}
