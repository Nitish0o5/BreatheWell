// GENERATED VERBATIM from the web app's public/js/data.js (clinical content). Do not reword
// without clinical sign-off. Regenerate rather than hand-edit so web and mobile cannot drift.
export type ExerciseMode = 'breathing_pacer' | 'acbt_cycle' | 'walking_timer' | 'strength_reps';

export interface ExerciseVideo {
  /** Local asset or https URL. */
  uri: string;
  /** Only videos with clinicalApproved === true are ever shown to patients. */
  clinicalApproved: boolean;
  reviewedBy?: string;
  reviewedOn?: string;
}

export interface Exercise {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  defaultSeconds: number;
  level: string;
  mode: ExerciseMode;
  inhaleSec?: number;
  holdSec?: number;
  exhaleSec?: number;
  targetSets?: number;
  targetReps?: number;
  phases?: { name: string; durationSec: number; cue: string }[];
  instructions: string[];
  /** Optional, pending clinical validation. Leave undefined until a video has been approved. */
  video?: ExerciseVideo;
}

export interface ExerciseCategory {
  id: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  level: string;
  exercises: Exercise[];
}

export const categories: ExerciseCategory[] = [
  {
    "id": "breathing",
    "title": "Breathing exercises",
    "subtitle": "Breathing control & PLB",
    "durationLabel": "2–5 min",
    "level": "Beginner",
    "exercises": [
      {
        "id": "pursed_lip",
        "category": "breathing",
        "title": "Pursed-Lip Breathing",
        "subtitle": "Relieves shortness of breath and keeps airways open longer",
        "durationLabel": "2–5 min",
        "defaultSeconds": 180,
        "level": "Beginner",
        "mode": "breathing_pacer",
        "inhaleSec": 2,
        "holdSec": 0,
        "exhaleSec": 4,
        "instructions": [
          "Sit comfortably in an upright chair and relax your neck and shoulders.",
          "Inhale gently through your nose for 2 seconds with your mouth closed.",
          "Purse your lips lightly as if about to blow out a candle.",
          "Exhale slowly and comfortably through pursed lips for 4 seconds.",
          "Repeat calmly for 2–5 minutes or as instructed by your physiotherapist."
        ]
      },
      {
        "id": "diaphragmatic",
        "category": "breathing",
        "title": "Diaphragmatic Breathing",
        "subtitle": "Strengthens the diaphragm and reduces accessory muscle fatigue",
        "durationLabel": "3–5 min",
        "defaultSeconds": 240,
        "level": "Beginner",
        "mode": "breathing_pacer",
        "inhaleSec": 3,
        "holdSec": 1,
        "exhaleSec": 5,
        "instructions": [
          "Sit comfortably with one hand on your chest and the other on your abdomen.",
          "Breathe in slowly through your nose so your abdomen rises gently.",
          "Keep your chest and shoulders as relaxed and still as possible.",
          "Exhale softly through pursed lips while letting your abdomen fall.",
          "Pause briefly if dizzy and resume at your comfortable pace."
        ]
      }
    ]
  },
  {
    "id": "airway_clearance",
    "title": "Airway clearance",
    "subtitle": "ACBT and huff coughing",
    "durationLabel": "5–10 min",
    "level": "Intermediate",
    "exercises": [
      {
        "id": "acbt",
        "category": "airway_clearance",
        "title": "ACBT and Huff Cough",
        "subtitle": "Active Cycle of Breathing Techniques to clear mucus safely",
        "durationLabel": "5–10 min",
        "defaultSeconds": 360,
        "level": "Intermediate",
        "mode": "acbt_cycle",
        "phases": [
          {
            "name": "1. Controlled Breathing",
            "durationSec": 45,
            "cue": "Gentle, relaxed breaths using your lower chest."
          },
          {
            "name": "2. Deep Thoracic Expansion",
            "durationSec": 30,
            "cue": "Take 3–4 slow deep breaths in, hold 2–3s, relax out."
          },
          {
            "name": "3. Huff Cough",
            "durationSec": 20,
            "cue": "Medium breath in, then a firm, open-mouth 'huff' like steaming a mirror."
          },
          {
            "name": "4. Rest & Breathing Control",
            "durationSec": 25,
            "cue": "Settle your breathing before repeating the cycle."
          }
        ],
        "instructions": [
          "Controlled breathing (2–3 min): Gentle relaxed breaths at your normal depth.",
          "Deep breathing (3–4 breaths): Slow deep inhales with a 2–3 second hold to move air behind mucus.",
          "Huff cough (2–3 times): Exhale firmly with mouth open ('huff') instead of a harsh cough.",
          "Rest with controlled breathing and repeat 2–3 cycles until airways feel clearer."
        ]
      }
    ]
  },
  {
    "id": "aerobic",
    "title": "Aerobic training",
    "subtitle": "Walking & interval pacing",
    "durationLabel": "5–15 min",
    "level": "Prescribed",
    "exercises": [
      {
        "id": "walking",
        "category": "aerobic",
        "title": "Walking Session",
        "subtitle": "Guided home walking session with Borg breathlessness monitoring",
        "durationLabel": "5–15 min",
        "defaultSeconds": 300,
        "level": "Prescribed",
        "mode": "walking_timer",
        "instructions": [
          "Wear comfortable footwear and ensure a clear, well-lit indoor or flat walking path.",
          "Keep your rescue inhaler nearby and use pursed-lip breathing while walking.",
          "Aim for a moderate effort (Borg 3–4) where you can still speak short sentences.",
          "Use the intra-session check-in below if you feel breathless, tired, or need to stop."
        ]
      }
    ]
  },
  {
    "id": "strength",
    "title": "Strength training",
    "subtitle": "Upper and lower limb",
    "durationLabel": "10 reps · 2 sets",
    "level": "Beginner",
    "exercises": [
      {
        "id": "sit_to_stand",
        "category": "strength",
        "title": "Sit to Stand",
        "subtitle": "Lower limb strengthening for daily independence",
        "durationLabel": "10 reps · 2 sets",
        "defaultSeconds": 240,
        "targetSets": 2,
        "targetReps": 10,
        "level": "Beginner",
        "mode": "strength_reps",
        "instructions": [
          "Sit on a sturdy chair with back support and feet flat on the floor hip-width apart.",
          "Exhale through pursed lips as you lean slightly forward and stand up smoothly.",
          "Pause upright for a steady breath, keeping knees aligned over toes.",
          "Lower yourself back down onto the chair in a slow, controlled manner.",
          "Complete 10 repetitions, rest 30–45 seconds, and repeat for 2 sets."
        ]
      },
      {
        "id": "seated_arm_raise",
        "category": "strength",
        "title": "Seated Arm Raises",
        "subtitle": "Upper limb endurance for daily tasks like dressing and reaching",
        "durationLabel": "10 reps · 2 sets",
        "defaultSeconds": 210,
        "targetSets": 2,
        "targetReps": 10,
        "level": "Beginner",
        "mode": "strength_reps",
        "instructions": [
          "Sit tall on a supportive chair with arms relaxed by your sides.",
          "Inhale gently, then exhale through pursed lips while raising both arms to shoulder height.",
          "Lower your arms slowly as you inhale through your nose.",
          "Stop if you experience shoulder pain or dizziness; rest between sets."
        ]
      }
    ]
  },
  {
    "id": "mobility",
    "title": "Mobility & Stretching",
    "subtitle": "Chest opening & posture",
    "durationLabel": "5 min",
    "level": "Beginner",
    "exercises": [
      {
        "id": "thoracic_mobility",
        "category": "mobility",
        "title": "Chest & Shoulder Mobility",
        "subtitle": "Relieves ribcage stiffness and eases breathing mechanics",
        "durationLabel": "8 reps · 2 sets",
        "defaultSeconds": 180,
        "targetSets": 2,
        "targetReps": 8,
        "level": "Beginner",
        "mode": "strength_reps",
        "instructions": [
          "Sit upright near the front edge of a stable chair with feet planted.",
          "Roll your shoulders slowly backward in smooth circles 5 times.",
          "Clasp hands gently or rest fingertips on shoulders and rotate your upper torso left and right.",
          "Coordinate each movement with calm, unhurried pursed-lip exhalations."
        ]
      }
    ]
  }
];

export const redFlags: string[] = [
  "Severe breathlessness at rest that does not settle with reliever inhaler or recovery posture",
  "Chest pain, tightness, or pressure spreading to arm, jaw, or back",
  "New confusion, extreme drowsiness, or difficulty speaking full words",
  "Blue or grey tint on lips, tongue, or fingernails",
  "Severe respiratory distress or coughing up blood"
];

export function findExercise(id: string): Exercise | undefined {
  for (const c of categories) {
    const e = c.exercises.find((x) => x.id === id);
    if (e) return e;
  }
  return undefined;
}

export function approvedVideo(ex: Exercise): ExerciseVideo | null {
  return ex.video && ex.video.clinicalApproved ? ex.video : null;
}

export const text = {
  programme: 'My exercise programme',
  chooseCategory: 'Choose your prescribed category',
  start: 'Start exercise',
  markCompleted: 'Mark as completed',
  safetyTitle: 'Exercise safety',
  safetyBody: "Stop immediately if you feel dizzy, chest pain, or severe breathlessness. Follow your physiotherapist's instructions.",
};
