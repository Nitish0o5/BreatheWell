window.BW_DATA = {
  borgDescriptions: [
    "0 — Nothing at all",
    "1 — Very, very slight",
    "2 — Slight breathlessness",
    "3 — Moderate (target zone)",
    "4 — Somewhat severe",
    "5 — Severe",
    "6 — Severe+",
    "7 — Very severe",
    "8 — Very, very severe",
    "9 — Almost maximal",
    "10 — Maximal"
  ],

  coughOptions: [
    "No significant change",
    "Increased cough",
    "More sputum than usual",
    "Sputum colour changed (yellow/green)",
    "New wheezing"
  ],

  categories: [
    {
      id: "breathing",
      title: "Breathing exercises",
      subtitle: "Breathing control & PLB",
      durationLabel: "2–5 min",
      level: "Beginner",
      exercises: [
        {
          id: "pursed_lip",
          category: "breathing",
          title: "Pursed-Lip Breathing",
          subtitle: "Relieves shortness of breath and keeps airways open longer",
          durationLabel: "2–5 min",
          defaultSeconds: 180,
          level: "Beginner",
          mode: "breathing_pacer",
          inhaleSec: 2,
          holdSec: 0,
          exhaleSec: 4,
          instructions: [
            "Sit comfortably in an upright chair and relax your neck and shoulders.",
            "Inhale gently through your nose for 2 seconds with your mouth closed.",
            "Purse your lips lightly as if about to blow out a candle.",
            "Exhale slowly and comfortably through pursed lips for 4 seconds.",
            "Repeat calmly for 2–5 minutes or as instructed by your physiotherapist."
          ]
        },
        {
          id: "diaphragmatic",
          category: "breathing",
          title: "Diaphragmatic Breathing",
          subtitle: "Strengthens the diaphragm and reduces accessory muscle fatigue",
          durationLabel: "3–5 min",
          defaultSeconds: 240,
          level: "Beginner",
          mode: "breathing_pacer",
          inhaleSec: 3,
          holdSec: 1,
          exhaleSec: 5,
          instructions: [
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
      id: "airway_clearance",
      title: "Airway clearance",
      subtitle: "ACBT and huff coughing",
      durationLabel: "5–10 min",
      level: "Intermediate",
      exercises: [
        {
          id: "acbt",
          category: "airway_clearance",
          title: "ACBT and Huff Cough",
          subtitle: "Active Cycle of Breathing Techniques to clear mucus safely",
          durationLabel: "5–10 min",
          defaultSeconds: 360,
          level: "Intermediate",
          mode: "acbt_cycle",
          phases: [
            { name: "1. Controlled Breathing", durationSec: 45, cue: "Gentle, relaxed breaths using your lower chest." },
            { name: "2. Deep Thoracic Expansion", durationSec: 30, cue: "Take 3–4 slow deep breaths in, hold 2–3s, relax out." },
            { name: "3. Huff Cough", durationSec: 20, cue: "Medium breath in, then a firm, open-mouth 'huff' like steaming a mirror." },
            { name: "4. Rest & Breathing Control", durationSec: 25, cue: "Settle your breathing before repeating the cycle." }
          ],
          instructions: [
            "Controlled breathing (2–3 min): Gentle relaxed breaths at your normal depth.",
            "Deep breathing (3–4 breaths): Slow deep inhales with a 2–3 second hold to move air behind mucus.",
            "Huff cough (2–3 times): Exhale firmly with mouth open ('huff') instead of a harsh cough.",
            "Rest with controlled breathing and repeat 2–3 cycles until airways feel clearer."
          ]
        }
      ]
    },
    {
      id: "aerobic",
      title: "Aerobic training",
      subtitle: "Walking & interval pacing",
      durationLabel: "5–15 min",
      level: "Prescribed",
      exercises: [
        {
          id: "walking",
          category: "aerobic",
          title: "Walking Session",
          subtitle: "Guided home walking session with Borg breathlessness monitoring",
          durationLabel: "5–15 min",
          defaultSeconds: 300,
          level: "Prescribed",
          mode: "walking_timer",
          instructions: [
            "Wear comfortable footwear and ensure a clear, well-lit indoor or flat walking path.",
            "Keep your rescue inhaler nearby and use pursed-lip breathing while walking.",
            "Aim for a moderate effort (Borg 3–4) where you can still speak short sentences.",
            "Use the intra-session check-in below if you feel breathless, tired, or need to stop."
          ]
        }
      ]
    },
    {
      id: "strength",
      title: "Strength training",
      subtitle: "Upper and lower limb",
      durationLabel: "10 reps · 2 sets",
      level: "Beginner",
      exercises: [
        {
          id: "sit_to_stand",
          category: "strength",
          title: "Sit to Stand",
          subtitle: "Lower limb strengthening for daily independence",
          durationLabel: "10 reps · 2 sets",
          defaultSeconds: 240,
          targetSets: 2,
          targetReps: 10,
          level: "Beginner",
          mode: "strength_reps",
          instructions: [
            "Sit on a sturdy chair with back support and feet flat on the floor hip-width apart.",
            "Exhale through pursed lips as you lean slightly forward and stand up smoothly.",
            "Pause upright for a steady breath, keeping knees aligned over toes.",
            "Lower yourself back down onto the chair in a slow, controlled manner.",
            "Complete 10 repetitions, rest 30–45 seconds, and repeat for 2 sets."
          ]
        },
        {
          id: "seated_arm_raise",
          category: "strength",
          title: "Seated Arm Raises",
          subtitle: "Upper limb endurance for daily tasks like dressing and reaching",
          durationLabel: "10 reps · 2 sets",
          defaultSeconds: 210,
          targetSets: 2,
          targetReps: 10,
          level: "Beginner",
          mode: "strength_reps",
          instructions: [
            "Sit tall on a supportive chair with arms relaxed by your sides.",
            "Inhale gently, then exhale through pursed lips while raising both arms to shoulder height.",
            "Lower your arms slowly as you inhale through your nose.",
            "Stop if you experience shoulder pain or dizziness; rest between sets."
          ]
        }
      ]
    },
    {
      id: "mobility",
      title: "Mobility & Stretching",
      subtitle: "Chest opening & posture",
      durationLabel: "5 min",
      level: "Beginner",
      exercises: [
        {
          id: "thoracic_mobility",
          category: "mobility",
          title: "Chest & Shoulder Mobility",
          subtitle: "Relieves ribcage stiffness and eases breathing mechanics",
          durationLabel: "8 reps · 2 sets",
          defaultSeconds: 180,
          targetSets: 2,
          targetReps: 8,
          level: "Beginner",
          mode: "strength_reps",
          instructions: [
            "Sit upright near the front edge of a stable chair with feet planted.",
            "Roll your shoulders slowly backward in smooth circles 5 times.",
            "Clasp hands gently or rest fingertips on shoulders and rotate your upper torso left and right.",
            "Coordinate each movement with calm, unhurried pursed-lip exhalations."
          ]
        }
      ]
    }
  ],

  educationModules: [
    {
      id: "understanding_copd",
      title: "Understanding COPD & Pulmonary Rehab",
      readTime: "3 min read",
      summary: "How structured breathing and movement training improve oxygen efficiency and reduce breathlessness.",
      points: [
        "COPD narrows small airways and can trap air in the lungs during exertion.",
        "Regular exercise does not harm the lungs — it trains leg and arm muscles to require less oxygen.",
        "Aiming for a Borg breathlessness score of 3–4 during exercise is safe and builds stamina."
      ]
    },
    {
      id: "inhaler_pacing",
      title: "Bronchodilators & Activity Pacing",
      readTime: "4 min read",
      summary: "Timing your prescribed inhalers and pacing daily activities to avoid sudden breathlessness.",
      points: [
        "Use prescribed pre-exercise reliever inhalers 15–20 minutes prior to walking if advised by your doctor.",
        "Break tasks like climbing stairs or showering into steady stages with recovery breaths.",
        "Exhale during effort (for example, when standing up or lifting groceries)."
      ]
    },
    {
      id: "airway_hygiene",
      title: "Clearing Airways & Preventing Flare-ups",
      readTime: "3 min read",
      summary: "Recognizing early sputum changes and using ACBT huffing to protect lung health.",
      points: [
        "Stay well hydrated unless restricted by your physician, as fluids help thin airway secretions.",
        "Use huffing rather than repeated harsh coughing, which can collapse sensitive airways.",
        "Log any sudden increase in sputum thickness or yellow/green colour in your Daily Check-in."
      ]
    },
    {
      id: "energy_conservation",
      title: "Recovery Positions & Energy Conservation",
      readTime: "2 min read",
      summary: "Forward-leaning resting postures that immediately ease diaphragm workload.",
      points: [
        "Try the seated forward-lean posture: rest forearms on thighs and relax your shoulders.",
        "Standing against a wall or leaning forearms on a kitchen counter also unlocks accessory breathing.",
        "Combine recovery positions with 2-second nose inhale and 4-second pursed-lip exhale."
      ]
    }
  ],

  redFlags: [
    "Severe breathlessness at rest that does not settle with reliever inhaler or recovery posture",
    "Chest pain, tightness, or pressure spreading to arm, jaw, or back",
    "New confusion, extreme drowsiness, or difficulty speaking full words",
    "Blue or grey tint on lips, tongue, or fingernails",
    "Severe respiratory distress or coughing up blood"
  ]
};
