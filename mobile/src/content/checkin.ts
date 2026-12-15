// Clinical wording copied VERBATIM from the web app (public/js/data.js, i18n.js, app.js).
// Do not reword without clinical sign-off. English only for now; Tamil strings live in the web i18n.js.
import type { Checkin } from '@/api/types';

export const borgDescriptions = [
  '0 — Nothing at all',
  '1 — Very, very slight',
  '2 — Slight breathlessness',
  '3 — Moderate (target zone)',
  '4 — Somewhat severe',
  '5 — Severe',
  '6 — Severe+',
  '7 — Very severe',
  '8 — Very, very severe',
  '9 — Almost maximal',
  '10 — Maximal',
];

export const NO_CHANGE = 'No significant change';

export const coughOptions = [
  NO_CHANGE,
  'Increased cough',
  'More sputum than usual',
  'Sputum colour changed (yellow/green)',
  'New wheezing',
];

export const text = {
  title: 'Daily Symptom Check-in',
  subtitle: 'Monitor daily COPD symptoms before starting rehabilitation.',
  howBreathing: 'How is your breathing today?',
  borgTitle: 'Breathlessness (Modified Borg Scale)',
  fatigueTitle: 'Fatigue — How tired do you feel?',
  coughTitle: 'Cough and sputum changes',
  readyTitle: 'Are you ready to exercise today?',
  notesLabel: 'Optional notes for your physiotherapist',
  notesPlaceholder: 'e.g., Slept well, used reliever inhaler at 8am...',
  submit: 'Submit check-in',
  saved: 'Daily symptom check-in saved!',
  cautionTitle: 'Clinical Safety Notice:',
  cautionBody:
    'Your symptom rating suggests resting today. Avoid strenuous training, practice gentle breathing control, and contact your physiotherapist or doctor if symptoms worsen.',
  restTitle: 'Rest & Contact Guidance',
  restBody:
    'Your check-in was saved. Because you reported elevated symptoms, we recommend resting today or using only gentle Pursed-Lip Breathing. You can message your physiotherapist anytime from Profile & Settings.',
  recent: 'Recent Symptom Check-ins',
  none: 'No check-ins logged yet.',
};

export const breathingOptions = [
  { id: 'usual', label: 'Usual', sub: 'Baseline comfort' },
  { id: 'worse', label: 'Worse', sub: 'Slightly harder' },
  { id: 'severe', label: 'Severe', sub: 'Very difficult' },
] as const;

export const fatigueLevels = ['none', 'mild', 'moderate', 'severe'] as const;

export const readyOptions = [
  { id: 'yes', label: 'Yes, ready' },
  { id: 'modified', label: 'Light pacing only' },
  { id: 'no', label: 'No / Need assistance' },
] as const;

export interface CheckinForm {
  breathing_status: Checkin['breathing_status'];
  borg_score: number;
  fatigue: Checkin['fatigue'];
  cough_sputum: string[];
  ready_to_exercise: Checkin['ready_to_exercise'];
  notes: string;
}

export const defaultCheckinForm: CheckinForm = {
  breathing_status: 'usual',
  borg_score: 3,
  fatigue: 'mild',
  cough_sputum: [NO_CHANGE],
  ready_to_exercise: 'yes',
  notes: '',
};

// Same rule as the web app.
export const needsCaution = (f: CheckinForm) =>
  f.breathing_status === 'severe' || f.borg_score >= 7 || f.ready_to_exercise === 'no';

export function toggleCough(current: string[], value: string): string[] {
  if (value === NO_CHANGE) return [NO_CHANGE];
  const without = current.filter((x) => x !== NO_CHANGE);
  const next = without.includes(value) ? without.filter((x) => x !== value) : [...without, value];
  return next.length === 0 ? [NO_CHANGE] : next;
}
