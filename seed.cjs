/**
 * Firestore Seed Script — HR Archetype Quiz
 * ==========================================
 * Generates realistic, weighted fake responses and pushes them to Firestore.
 *
 * SETUP:
 *   1. npm install firebase-admin
 *   2. Download your Firebase service account key from:
 *      Firebase Console → Project Settings → Service Accounts → Generate New Private Key
 *   3. Save it as serviceAccountKey.json in the same folder as this script
 *   4. node seed.js
 */

const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');

// ─────────────────────────────────────────────
//  CONFIGURATION  ← edit here
// ─────────────────────────────────────────────
const NUM_ENTRIES          = 13;                        // how many fake responses to generate
const SERVICE_ACCOUNT_PATH = './serviceAccountKey.json'; // path to your Firebase service account key
const COLLECTION_NAME      = 'responses';               // Firestore collection name
const SPREAD_OVER_DAYS     = 14;                        // timestamps spread over the last N days
// ─────────────────────────────────────────────

const serviceAccount = require(SERVICE_ACCOUNT_PATH);
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

// ── Archetype Keys & Names ───────────────────

const ARCHETYPES = {
  'high+safe+intrinsic':  'The Purposeful Driver',
  'high+safe+extrinsic':  'The Competitive Anchor',
  'high+atrisk+intrinsic': 'The Frustrated Visionary',
  'high+atrisk+extrinsic': 'The Undervalued Achiever',
  'low+safe+intrinsic':   'The Dormant Potential',
  'low+safe+extrinsic':   'The Quiet Coaster',
  'low+atrisk+intrinsic': 'The Burning Idealist',
  'low+atrisk+extrinsic': 'The Exit Risk',
};

// Realistic workplace distribution — adjust weights to taste
const ARCHETYPE_WEIGHTS = {
  'high+safe+intrinsic':   20,   // Purposeful Driver    — most common high performer
  'high+safe+extrinsic':   18,   // Competitive Anchor   — stable & incentive-driven
  'high+atrisk+intrinsic': 15,   // Frustrated Visionary — engaged but frustrated
  'high+atrisk+extrinsic': 14,   // Undervalued Achiever — performing but under-rewarded
  'low+safe+intrinsic':    12,   // Dormant Potential    — blocked by environment
  'low+safe+extrinsic':    11,   // Quiet Coaster        — present but disengaged
  'low+atrisk+intrinsic':   5,   // Burning Idealist     — idealism eroded
  'low+atrisk+extrinsic':   5,   // Exit Risk            — priority intervention
};

// ── Utility Helpers ──────────────────────────

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickWeighted(options) {
  const total = options.reduce((sum, o) => sum + o.w, 0);
  let r = Math.random() * total;
  for (const opt of options) {
    r -= opt.w;
    if (r <= 0) return opt.v;
  }
  return options[0].v;
}

function weightedRandomKey(weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const [key, weight] of Object.entries(weights)) {
    r -= weight;
    if (r <= 0) return key;
  }
  return Object.keys(weights)[0];
}

function randomTimestamp() {
  const msAgo = Math.random() * SPREAD_OVER_DAYS * 24 * 60 * 60 * 1000;
  return Timestamp.fromDate(new Date(Date.now() - msAgo));
}

function shuffleArray(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

// ── Q10: Ranked Performance Factors ──────────

const FACTORS = [
  'Workload level',
  'Quality of leadership',
  'My physical environment',
  'How much autonomy I have',
  'Having the right tools',
];

// ── Open-text Q13 pool ───────────────────────

const Q13_POOL = [
  'More autonomy over how I structure my day.',
  'A manager who actually notices what I deliver.',
  'Clearer goals and less ambiguity about priorities.',
  'Better tools — I waste too much time on friction.',
  'Recognition that matches my output.',
  'Fewer pointless meetings.',
  'A role that uses more of what I\'m actually good at.',
  'More ownership over the projects I care about.',
  'Less micromanagement.',
  'A team that\'s as committed as I am.',
  'Honest feedback instead of corporate pleasantries.',
  'An environment where I can actually focus for a few hours.',
  'More trust from leadership.',
  'A clear path forward — right now it\'s invisible.',
  '', '', '', // ~20% blank
];

// ── Derive scores exactly as the app does ────

const MOTIVATION_MAP = { 'Almost always': 3, 'Often': 2, 'Sometimes': 1, 'Rarely': 0 };
const HOURS_MAP      = { '6+ hours': 3, '4–6 hours': 2, '2–4 hours': 1, 'Less than 2 hours': 0 };
const TRIGGER_MAP    = { 'Under pressure': 2, 'With structure': 2, "When I'm curious": 2, "When I'm rested": 1 };
const INTRINSIC_Q6   = ['Meaning - doing work that actually matters', 'Learning and getting better at something'];

function computeScores(q) {
  // Engagement Index
  const engagementIndex =
    (MOTIVATION_MAP[q.q1] || 0) +
    (HOURS_MAP[q.q3]      || 0) +
    (TRIGGER_MAP[q.q9]    || 0);
  const engagement = engagementIndex >= 5 ? 'high' : 'low';

  // Attrition Risk Score
  let attritionRiskScore = 0;
  if (q.q4 === 'I have') attritionRiskScore += 3;
  if (q.q5 === 'The pressure became unsustainable') attritionRiskScore += 2;
  if (q.q5 === 'No growth or forward movement')     attritionRiskScore += 2;
  if (q.q2 === 'Pressure and stress')               attritionRiskScore += 1;
  if (q.q11['I felt stretched but not overwhelmed'] === 'Rarely') attritionRiskScore += 2;
  const risk = attritionRiskScore >= 4 ? 'atrisk' : 'safe';

  // Motivation Score
  let motivationScore = 0;
  if (INTRINSIC_Q6.includes(q.q6)) motivationScore += 2; else motivationScore -= 2;
  if (q.q7 === 'Doing work that has real impact') motivationScore += 1;
  if (q.q7 === 'Growing as a person')             motivationScore += 1;
  if (q.q7 === 'Both equally')                    motivationScore += 2;
  if (q.q8 === 'Long-term - I can wait for something bigger') motivationScore += 1;
  if (q.q8 === 'Fast - I want to see results quickly')        motivationScore -= 1;
  const motivation = motivationScore > 0 ? 'intrinsic' : 'extrinsic';

  // Overload Index
  let overloadIndex = 0;
  if (q.q11['I had enough time to do good work']    === 'Rarely') overloadIndex += 1;
  if (q.q11['I felt stretched but not overwhelmed'] === 'Rarely') overloadIndex += 1;
  if (q.q2 === 'Managing workload and time')                       overloadIndex += 1;
  if (q.q5 === 'The pressure became unsustainable')                overloadIndex += 1;

  // Silent Burnout
  const burnoutRisk =
    engagement === 'high' &&
    (HOURS_MAP[q.q3] || 0) >= 2 &&
    q.q10[0] === 'Workload level' &&
    q.q11['I had enough time to do good work'] === 'Rarely';

  // Stability Score
  let stabilityScore = 0;
  const topDriver = q.q10[0];
  if (q.q6.includes('Meaning')    && ['How much autonomy I have', 'Quality of leadership'].includes(topDriver)) stabilityScore += 30;
  if (q.q6.includes('goals')      && topDriver === 'Workload level')       stabilityScore += 30;
  if (q.q6.includes('recognized') && topDriver === 'Quality of leadership') stabilityScore += 30;
  if (q.q6.includes('Learning')   && topDriver === 'Having the right tools') stabilityScore += 30;
  if (q.q11['My output matched my effort'] === 'Often' && !['Workload level', 'Having the right tools'].includes(topDriver)) stabilityScore += 30;
  if ((engagement === 'high' && (HOURS_MAP[q.q3] || 0) >= 2) ||
      (engagement === 'low'  && (HOURS_MAP[q.q3] || 0) < 2))  stabilityScore += 40;

  // Confidence Score
  let confidenceScore = 25; // base
  if ((engagementIndex >= 5 && (HOURS_MAP[q.q3] || 0) >= 2) ||
      (engagementIndex < 5  && (HOURS_MAP[q.q3] || 0) < 2))  confidenceScore += 25;
  if (q.q11['My output matched my effort'] === 'Often'  && !['Workload level', 'Having the right tools'].includes(q.q10[0])) confidenceScore += 25;
  if (q.q11['My output matched my effort'] === 'Rarely' &&  ['Workload level', 'Having the right tools'].includes(q.q10[0])) confidenceScore += 25;
  if (q.q9 === 'Under pressure'   && q.q10[0] === 'Workload level')         confidenceScore += 25;
  if (q.q9 === 'With structure'   && q.q10[0] === 'How much autonomy I have') confidenceScore += 25;

  // Archetype
  const key       = `${engagement}+${risk}+${motivation}`;
  const archetype = ARCHETYPES[key] || ARCHETYPES['high+safe+intrinsic'];
  const topFactor    = q.q10[0];
  const bottomFactor = q.q10[q.q10.length - 1];

  // Subtype
  let subtype = '';
  if      (topFactor === 'Workload level'       && q.q11['I had enough time to do good work'] === 'Rarely' && q.q11['My output matched my effort'] === 'Rarely') subtype = 'Structural Overload';
  else if (topFactor === 'Quality of leadership' && q.q11['I felt stretched but not overwhelmed'] === 'Rarely' && q.q6 === 'Being recognized for my work') subtype = 'Visibility-Friction';
  else if (topFactor === 'Having the right tools' && q.q11['My output matched my effort'] === 'Rarely' && q.q9 === "When I'm curious") subtype = 'System-Friction';
  else if (archetype === 'The Frustrated Visionary') {
    if      (topFactor === 'How much autonomy I have') subtype = 'Control-constrained';
    else if (topFactor === 'Quality of leadership')    subtype = 'Leadership-blocked';
    else                                               subtype = 'System-stalled';
  } else if (archetype === 'The Purposeful Driver') {
    subtype = topFactor === 'Workload level' ? 'High-velocity' : 'Mission-aligned';
  } else if (archetype === 'The Exit Risk') {
    subtype = topFactor === 'Quality of leadership' ? 'Trust-depleted' : 'Incentive-broken';
  } else {
    subtype = topFactor.split(' ').slice(-1)[0] + '-sensitive';
  }

  // Alignment Insight
  let alignmentInsight = '';
  if (topFactor === 'Workload level') {
    if (q.q11['I had enough time to do good work'] === 'Rarely') alignmentInsight = "You've correctly identified workload as your biggest driver - and it's currently misaligned.";
    else if (q.q11['I had enough time to do good work'] === 'Often') alignmentInsight = 'Your primary driver (workload) is currently well-managed, providing a stable foundation.';
  } else if (topFactor === 'Having the right tools' && q.q11['My output matched my effort'] === 'Rarely') {
    alignmentInsight = 'You feel your tools are your biggest lever, but they are currently creating friction in your output.';
  }

  return {
    archetype, subtype, topFactor, bottomFactor, alignmentInsight,
    engagementIndex, attritionRiskScore, motivationScore,
    confidenceScore, overloadIndex, burnoutRisk, stabilityScore,
  };
}

// ── Entry Generator ──────────────────────────

function generateEntry(archetypeKey) {
  const [engagement, risk, motivation] = archetypeKey.split('+');

  // Q1 — motivation frequency
  const q1 = engagement === 'high'
    ? pickWeighted([{ v: 'Almost always', w: 38 }, { v: 'Often', w: 47 }, { v: 'Sometimes', w: 15 }])
    : pickWeighted([{ v: 'Sometimes', w: 48 }, { v: 'Rarely', w: 40 }, { v: 'Often', w: 12 }]);

  // Q2 — biggest challenge
  const q2 = risk === 'atrisk'
    ? pickWeighted([{ v: 'Pressure and stress', w: 38 }, { v: 'Managing workload and time', w: 32 }, { v: 'Staying focused / avoiding distraction', w: 20 }, { v: 'Low interest in the work itself', w: 10 }])
    : pickWeighted([{ v: 'Managing workload and time', w: 40 }, { v: 'Staying focused / avoiding distraction', w: 35 }, { v: 'Pressure and stress', w: 15 }, { v: 'Low interest in the work itself', w: 10 }]);

  // Q3 — productive hours
  const q3 = engagement === 'high'
    ? pickWeighted([{ v: '6+ hours', w: 33 }, { v: '4–6 hours', w: 47 }, { v: '2–4 hours', w: 20 }])
    : pickWeighted([{ v: '2–4 hours', w: 43 }, { v: 'Less than 2 hours', w: 30 }, { v: '4–6 hours', w: 27 }]);

  // Q4 — quit intent
  const q4 = risk === 'atrisk'
    ? 'I have'
    : pickWeighted([{ v: "I haven't", w: 85 }, { v: 'I have', w: 15 }]);

  // Q5 — only if q4 === 'I have'
  let q5 = '';
  if (q4 === 'I have') {
    q5 = (risk === 'atrisk' && motivation === 'intrinsic')
      ? pickWeighted([{ v: 'No growth or forward movement', w: 38 }, { v: "What I signed up for wasn't what I got", w: 30 }, { v: 'The pressure became unsustainable', w: 22 }, { v: 'I felt unseen or unsupported', w: 10 }])
      : pickWeighted([{ v: 'The pressure became unsustainable', w: 35 }, { v: 'I felt unseen or unsupported', w: 30 }, { v: 'No growth or forward movement', w: 25 }, { v: "What I signed up for wasn't what I got", w: 10 }]);
  }

  // Q6 — what motivates you
  const q6 = motivation === 'intrinsic'
    ? pickWeighted([{ v: 'Meaning - doing work that actually matters', w: 55 }, { v: 'Learning and getting better at something', w: 45 }])
    : pickWeighted([{ v: 'Hitting goals / winning', w: 35 }, { v: 'Being recognized for my work', w: 35 }, { v: 'Financial reward or grades', w: 30 }]);

  // Q7 — only for intrinsic (branch from q6)
  const q7 = motivation === 'intrinsic'
    ? pick(['Growing as a person', 'Doing work that has real impact', 'Both equally'])
    : '';

  // Q8 — only for extrinsic (branch from q6)
  const q8 = motivation === 'extrinsic'
    ? pick(['Fast - I want to see results quickly', 'Long-term - I can wait for something bigger'])
    : '';

  // Q9 — performance trigger
  const q9 = pickWeighted([
    { v: 'Under pressure',      w: 30 },
    { v: 'With structure',      w: 30 },
    { v: "When I'm curious",    w: 25 },
    { v: "When I'm rested",     w: 15 },
  ]);

  // Q10 — ranked factors (random shuffle)
  const q10 = shuffleArray(FACTORS);

  // Q11 — self-assessment sliders
  const q11 = {
    'My output matched my effort':
      engagement === 'high'
        ? pickWeighted([{ v: 'Often', w: 50 }, { v: 'Sometimes', w: 35 }, { v: 'Rarely', w: 15 }])
        : pickWeighted([{ v: 'Rarely', w: 40 }, { v: 'Sometimes', w: 45 }, { v: 'Often', w: 15 }]),
    'I had enough time to do good work':
      risk === 'atrisk'
        ? pickWeighted([{ v: 'Rarely', w: 45 }, { v: 'Sometimes', w: 40 }, { v: 'Often', w: 15 }])
        : pickWeighted([{ v: 'Often', w: 45 }, { v: 'Sometimes', w: 40 }, { v: 'Rarely', w: 15 }]),
    'I felt stretched but not overwhelmed':
      risk === 'atrisk'
        ? pickWeighted([{ v: 'Rarely', w: 50 }, { v: 'Sometimes', w: 35 }, { v: 'Often', w: 15 }])
        : pickWeighted([{ v: 'Often', w: 40 }, { v: 'Sometimes', w: 45 }, { v: 'Rarely', w: 15 }]),
  };

  // Q12 — tracking comfort (1–5)
  const q12 = pickWeighted([
    { v: 1, w: 20 }, { v: 2, w: 20 }, { v: 3, w: 25 }, { v: 4, w: 20 }, { v: 5, w: 15 },
  ]);

  // Q13 — open text
  const q13 = pick(Q13_POOL);

  // Demographics (~85% of respondents include them)
  const demographics = Math.random() > 0.15 ? {
    age: Math.floor(Math.random() * 5) + 19,   // 19–23
    gender: pickWeighted([{ v: 'Male', w: 45 }, { v: 'Female', w: 45 }, { v: 'Non-binary', w: 7 }, { v: 'Prefer not to say', w: 3 }]),
    experience: Math.random() < 0.5 ? 0 : 1,  // 0 or 1 year
  } : null;

  const completionSeconds = Math.floor(Math.random() * 200) + 55; // 55s–4m 15s

  // Build the raw question object to pass to the scorer
  const raw = { q1, q2, q3, q4, q5, q6, q7, q8, q9, q10, q11, q12, q13 };

  // Compute derived fields using the same logic as the React app
  const derived = computeScores(raw);

  const entry = {
    ...raw,
    ...derived,
    timestamp: randomTimestamp(),
    completionSeconds,
    ...(demographics ? { demographics } : {}),
  };

  // Remove empty optional fields so Firestore stays clean
  if (!q5) delete entry.q5;
  if (!q7) delete entry.q7;
  if (!q8) delete entry.q8;

  return entry;
}

// ── Main ─────────────────────────────────────

async function seed() {
  console.log(`\n🌱  Seeding ${NUM_ENTRIES} entries → Firestore collection: "${COLLECTION_NAME}"\n`);

  let success = 0;
  const archetypeCounts = {};

  for (let i = 0; i < NUM_ENTRIES; i++) {
    const key   = weightedRandomKey(ARCHETYPE_WEIGHTS);
    const entry = generateEntry(key);

    try {
      await db.collection(COLLECTION_NAME).add(entry);
      archetypeCounts[entry.archetype] = (archetypeCounts[entry.archetype] || 0) + 1;
      success++;
      process.stdout.write(`\r   Progress: ${success} / ${NUM_ENTRIES}`);
    } catch (err) {
      console.error(`\n   ❌  Entry ${i + 1} failed:`, err.message);
    }
  }

  console.log(`\n\n✅  Done. ${success}/${NUM_ENTRIES} entries written.\n`);
  console.log('Archetype distribution:');
  Object.entries(archetypeCounts)
    .sort(([, a], [, b]) => b - a)
    .forEach(([name, count]) => {
      const pct  = ((count / success) * 100).toFixed(1);
      const bar  = '█'.repeat(Math.round(count / success * 30));
      console.log(`  ${bar.padEnd(30)}  ${String(count).padStart(3)}  (${pct}%)  ${name}`);
    });
  console.log('');
}

seed().catch(err => {
  console.error('\n💥  Fatal error:', err.message);
  process.exit(1);
});
