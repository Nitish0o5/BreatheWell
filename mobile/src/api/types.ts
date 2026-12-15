// Shapes verified against server.py / db.py (see docs/PROJECT_AUDIT.md in the backend repo).
export interface Patient {
  id: number;
  email: string;
  name: string;
  age: number;
  height_cm: number;
  weight_kg: number;
  bmi: number | null;
  diagnosis: string;
  preferred_language: 'en' | 'ta';
  reminders_enabled: boolean;
  reminder_time: string;
  font_scale: 'standard' | 'large' | 'xlarge';
  audio_cues: boolean;
  consent_accepted: boolean;
  weekly_goal: number;
  created_at: string;
}

export interface AuthResponse {
  patient: Patient;
  token: string;
}

export interface Checkin {
  id: number;
  checkin_date: string;
  breathing_status: 'usual' | 'worse' | 'severe';
  borg_score: number;
  fatigue: 'none' | 'mild' | 'moderate' | 'severe';
  cough_sputum: string[];
  ready_to_exercise: 'yes' | 'modified' | 'no';
  notes: string;
  created_at: string;
}

export interface ExerciseLog {
  id: number;
  category: string;
  exercise_id: string;
  exercise_title: string;
  duration_seconds: number;
  sets_completed: number;
  reps_completed: number;
  borg_post: number | null;
  feeling: string;
  status: 'completed' | 'stopped_early';
  completed_date: string;
}

export interface PhysioMessage {
  id: number;
  urgency: 'routine' | 'urgent';
  subject: string;
  message: string;
  reply: string | null;
  status: string;
  created_at: string;
}

export interface Dashboard {
  patient: Patient;
  today: string;
  today_checkin: Checkin | null;
  today_exercises: ExerciseLog[];
  weekly_sessions: number;
  weekly_goal: number;
  total_minutes: number;
  avg_borg: number | null;
  streak_days: number;
  weekly_bars: { day: string; date: string; sessions: number; minutes: number }[];
  checkins: Checkin[];
  exercise_logs: ExerciseLog[];
  completed_education: string[];
  physio_messages: PhysioMessage[];
}
