# What's Your HR Archetype?

An interactive HR analytics quiz that helps people understand how they are likely to be perceived by an organization along dimensions like engagement, motivation, risk, and retention.

This app presents a short assessment and then classifies the respondent into one of several HR archetypes such as "The Purposeful Driver" or "The Exit Risk", with a summary explaining the likely drivers behind their profile.

## What this project does

- Runs a multi-step employee/personality assessment in the browser
- Scores engagement, motivation, stability, burnout risk, and attrition risk
- Maps the result to a human-readable HR archetype
- Stores submissions in Firebase Firestore
- Displays analytics and breakdowns for the identified profile

## Tech stack

- React + TypeScript
- Vite
- Firebase Firestore
- Recharts for analytics visuals
- Tailwind-inspired styling via CSS

## Local setup

Prerequisites:
- Node.js 18+
- npm

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the app:
   ```bash
   npm run dev
   ```
3. Open the app in your browser at:
   ```text
   http://localhost:3000
   ```

## Production build

```bash
npm run build
```

## Project structure

```text
.
├── src/
│   ├── App.tsx             # Quiz flow and archetype logic
│   ├── firebase.ts         # Firebase initialization
│   ├── types.ts            # Quiz and archetype typings
│   └── main.tsx           # App entry point
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Notes

- The Firebase settings are configured via `firebase-applet-config.json`.
- This is designed as an interactive assessment/demo rather than a formal HR diagnostic or employment decisioning tool.
- If you want to use your own Firestore backend, update the Firebase config file and any related rules before deploying.

## License

This project is provided as-is for learning and demo purposes.
