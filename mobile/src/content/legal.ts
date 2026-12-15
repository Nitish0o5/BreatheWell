// Copied VERBATIM from the web app (public/js/app.js openLegalModal). Product/clinical owner must
// review and supply the final consent / privacy text before any real patient release.
export const legal = {
  consent: {
    title: 'Telerehabilitation Informed Consent',
    body: 'By participating in home pulmonary telerehabilitation, you confirm you have been medically cleared for light-to-moderate exercise and understand when to pause activity and contact your care team.',
  },
  privacy: {
    title: 'Privacy & Health Data Protection',
    body: 'Your profile, symptom check-ins, and exercise logs are stored securely in your local clinical database to track rehabilitation progress and share summaries with your physiotherapist.',
  },
  terms: {
    title: 'Terms of Use',
    body: 'BreatheWell supports home-based pulmonary rehabilitation prescribed by your physiotherapy team. Always exercise within your prescribed Borg breathlessness target (typically 3–4) and stop immediately if you experience red-flag symptoms.',
  },
} as const;
