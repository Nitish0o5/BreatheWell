// GENERATED VERBATIM from the web app's public/js/data.js (educationModules); emergency and
// page wording copied from public/js/app.js. Clinical content: do not reword without sign-off.
export interface EducationModule {
  id: string;
  title: string;
  readTime: string;
  summary: string;
  points: string[];
}

export const educationModules: EducationModule[] = [
  {
    "id": "understanding_copd",
    "title": "Understanding COPD & Pulmonary Rehab",
    "readTime": "3 min read",
    "summary": "How structured breathing and movement training improve oxygen efficiency and reduce breathlessness.",
    "points": [
      "COPD narrows small airways and can trap air in the lungs during exertion.",
      "Regular exercise does not harm the lungs — it trains leg and arm muscles to require less oxygen.",
      "Aiming for a Borg breathlessness score of 3–4 during exercise is safe and builds stamina."
    ]
  },
  {
    "id": "inhaler_pacing",
    "title": "Bronchodilators & Activity Pacing",
    "readTime": "4 min read",
    "summary": "Timing your prescribed inhalers and pacing daily activities to avoid sudden breathlessness.",
    "points": [
      "Use prescribed pre-exercise reliever inhalers 15–20 minutes prior to walking if advised by your doctor.",
      "Break tasks like climbing stairs or showering into steady stages with recovery breaths.",
      "Exhale during effort (for example, when standing up or lifting groceries)."
    ]
  },
  {
    "id": "airway_hygiene",
    "title": "Clearing Airways & Preventing Flare-ups",
    "readTime": "3 min read",
    "summary": "Recognizing early sputum changes and using ACBT huffing to protect lung health.",
    "points": [
      "Stay well hydrated unless restricted by your physician, as fluids help thin airway secretions.",
      "Use huffing rather than repeated harsh coughing, which can collapse sensitive airways.",
      "Log any sudden increase in sputum thickness or yellow/green colour in your Daily Check-in."
    ]
  },
  {
    "id": "energy_conservation",
    "title": "Recovery Positions & Energy Conservation",
    "readTime": "2 min read",
    "summary": "Forward-leaning resting postures that immediately ease diaphragm workload.",
    "points": [
      "Try the seated forward-lean posture: rest forearms on thighs and relax your shoulders.",
      "Standing against a wall or leaning forearms on a kitchen counter also unlocks accessory breathing.",
      "Combine recovery positions with 2-second nose inhale and 4-second pursed-lip exhale."
    ]
  }
];

export const learnText = {
  title: 'Understanding COPD',
  subtitle: 'Evidence-based physiotherapy guidance',
  library: 'Patient Library',
  redFlagTitle: 'Stop & Seek Medical Help Immediately If You Experience:',
  emergencyBtn: 'Emergency Instructions',
  reviewNote:
    'Emergency contact and action-plan thresholds should be clinically reviewed and configured for your location with your care team.',
  markComplete: 'Mark Lesson Completed',
  completedToast: 'Lesson marked as completed!',
};

export const emergency = {
  title: 'Emergency Red-Flag Action Plan',
  lead: 'Seek urgent medical care immediately if you experience any of the symptoms below:',
  stepsTitle: 'Immediate steps while waiting for help:',
  steps: [
    'Stop all physical activity and sit upright leaning slightly forward on your forearms.',
    'Use your prescribed quick-relief (rescue) inhaler as directed by your doctor.',
    'Practice slow nose-in, pursed-lip-out breathing if you can do so comfortably.',
    'Call local emergency services (e.g., 911 / 112 / 108) or alert a caregiver nearby.',
  ],
  note: "Clinical note: Emergency contacts and action thresholds should always follow your treating pulmonologist's written COPD Action Plan.",
};
