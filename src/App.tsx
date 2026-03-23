import React, { useState, useEffect } from 'react';
import { 
  ChevronRight, 
  Zap, 
  ClipboardList, 
  Search, 
  Battery,
  Share2,
  Check,
  Loader2,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { db } from './firebase';
import { collection, addDoc, serverTimestamp, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { Archetype, QuizState } from './types';
import Markdown from 'react-markdown';
import { motion, AnimatePresence, Reorder } from 'motion/react';

// --- Constants & Data ---

const ARCHETYPES: { [key: string]: { name: Archetype; tag: string; body: string } } = {
  "high+safe+intrinsic": {
    name: "The Purposeful Driver",
    tag: "Low risk · High value · Monitor for silent overload",
    body: "High engagement. No exit intent. Intrinsically motivated.\n\nYou're the profile every organization builds its culture around - and the one most likely to be quietly overloaded because of it.\n\nYou don't need external pressure to perform. You generate your own. That's rare. It's also the exact condition that leads to burnout without visible warning signs.\n\nHR systems don't flag you as at-risk. That's precisely when you need to flag yourself.\n\nThe question isn't whether you're performing. It's whether the work still means something - or whether you're running on momentum alone."
  },
  "high+safe+extrinsic": {
    name: "The Competitive Anchor",
    tag: "Stable · Incentive-dependent · High visibility needed",
    body: "High engagement. Stable. Extrinsically motivated.\n\nYou perform consistently and you know what you're working toward. HR systems love this profile - predictable output, clear incentive levers, low flight risk.\n\nThe vulnerability is that your engagement is tied to visible progress. When recognition slows, when the goal moves, when the reward feels misaligned - the drop can be fast.\n\nCompanies that manage this profile well give you clear milestones and public acknowledgment. Companies that don't, lose you to whoever does."
  },
  "high+atrisk+intrinsic": {
    name: "The Frustrated Visionary",
    tag: "High value · High risk · Needs autonomy or alignment fix",
    body: "High engagement. Attrition risk. Intrinsically motivated.\n\nThis is the most misunderstood profile in any organization.\n\nYou care deeply about the work. That's exactly why the friction hurts. People who don't care don't consider quitting - they just coast. You considered leaving because something matters enough to walk away from.\n\nIt's one of three things: no autonomy, no growth, or a values mismatch with leadership.\n\nYou already know which one it is."
  },
  "high+atrisk+extrinsic": {
    name: "The Undervalued Achiever",
    tag: "High output · Reward gap · Retention window closing",
    body: "High engagement. Attrition risk. Extrinsically motivated.\n\nYou're performing. You know it. And you don't feel it's being matched - in recognition, in reward, or in trajectory.\n\nThis profile has the clearest fix of any archetype on this list. The gap between what you're delivering and what you're receiving is legible. It can be closed.\n\nThe problem is most companies wait until the exit interview to understand it. By then the decision is made."
  },
  "low+safe+intrinsic": {
    name: "The Dormant Potential",
    tag: "Hidden capacity · Environment mismatch · High upside",
    body: "Lower engagement. Stable. Intrinsically motivated.\n\nYou care about doing meaningful work. You haven't considered leaving. But you're not performing at the level you know you're capable of.\n\nHR systems often miss this profile because the data looks fine - no attrition flag, no performance alert.\n\nBut intrinsically motivated people who are underperforming are almost always being blocked by something external, not internal.\n\nWrong role. Wrong manager. Wrong conditions for the way you work. The potential is there. The conditions aren't."
  },
  "low+safe+extrinsic": {
    name: "The Quiet Coaster",
    tag: "Presenteeism risk · Incentive gap · Recoverable",
    body: "Lower engagement. Stable. Extrinsically motivated.\n\nHR analytics calls this active disengagement without attrition.\n\nYou're not planning to leave. You're also not fully in it. The external motivators - recognition, reward, results - aren't landing with enough force to shift your output.\n\nThe fix is usually environmental, not motivational. Better incentive structure, clearer targets, a manager who notices the work. Small changes here create disproportionate output gains."
  },
  "low+atrisk+intrinsic": {
    name: "The Burning Idealist",
    tag: "Burnout trajectory · High urgency · Values-first intervention",
    body: "Lower engagement. Attrition risk. Intrinsically motivated.\n\nYou entered this - the job, the program, the role - because it meant something. The meaning is still there, somewhere. But something has been grinding against it long enough that you've considered walking away.\n\nHR analytics treats this as a crisis signal because people with intrinsic motivation who reach attrition intent are the hardest to re-engage.\n\nThe damage isn't motivational - it's erosive. Something has been taking from you longer than it should have."
  },
  "low+atrisk+extrinsic": {
    name: "The Exit Risk",
    tag: "Priority intervention · Short retention window · Needs immediate action",
    body: "Low engagement. Attrition intent. Extrinsically motivated.\n\nEvery HR system that sees this combination marks it as priority one.\n\nThe external motivators that kept you here have stopped working. And you've already started imagining the alternative.\n\nThis doesn't mean the decision is made. It means the window for intervention is narrow.\n\nThe organizations that retain this profile don't do it with grand gestures. They fix one specific, concrete thing fast - before the internal calculation tips the other way."
  }
};

// --- Components ---

const ScreenWrapper = ({ children, id }: { children: React.ReactNode, id?: string }) => {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2
      }
    },
    exit: {
      opacity: 0,
      y: -20,
      filter: 'blur(10px)',
      transition: { duration: 0.4 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20, filter: 'blur(10px)' },
    show: { 
      opacity: 1, 
      y: 0, 
      filter: 'blur(0px)',
      transition: { 
        duration: 0.8, 
        ease: [0.16, 1, 0.3, 1] as any
      }
    }
  };

  return (
    <motion.div
      key={id}
      variants={container}
      initial="hidden"
      animate="show"
      exit="exit"
      className="flex flex-col items-center justify-center min-h-screen p-6 w-full max-w-[500px] mx-auto text-center"
    >
      {React.Children.map(children, (child) => (
        <motion.div variants={item} className="w-full flex flex-col items-center">
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
};

const ProgressBar = ({ current, total }: { current: number, total: number }) => (
  <div className="fixed top-0 left-0 w-full h-1 bg-white/5 z-50">
    <motion.div 
      className="h-full bg-white"
      initial={{ width: 0 }}
      animate={{ width: `${(current / total) * 100}%` }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as any }}
    />
  </div>
);

const QuestionHeader = ({ current, total }: { current: number, total: number }) => (
  <div className="absolute top-12 left-6 text-[#444444] text-[10px] font-mono uppercase tracking-[0.3em]">
    {String(current).padStart(2, '0')} / {String(total).padStart(2, '0')}
  </div>
);

const AnswerTile = ({ text, onClick, selected = false, icon }: { 
  text: string, 
  onClick: () => void, 
  selected?: boolean, 
  icon?: React.ReactNode
}) => (
  <motion.button
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className={`w-full p-6 mb-4 border border-border-subtle text-left transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] uppercase tracking-tight-custom font-sans flex items-center gap-4 relative overflow-hidden ${
      selected 
        ? 'bg-white text-black' 
        : 'hover:bg-white hover:text-black bg-transparent text-white'
    }`}
  >
    {icon && <div className="flex-shrink-0 z-20">{icon}</div>}
    <span className="flex-grow text-sm font-medium z-20">{text}</span>
  </motion.button>
);

const Dashboard = ({ onManageEntries }: { onManageEntries: () => void }) => {
  const [responses, setResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "responses"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      console.log(`Dashboard received ${snapshot.docs.length} documents.`);
      setResponses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      console.error(`Dashboard Snapshot Error: ${error.message}`);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) return <div className="min-h-screen bg-black text-white flex items-center justify-center font-sans tracking-tight-custom">Loading...</div>;

  if (responses.length === 0) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 text-center font-sans tracking-tight-custom">
        <h1 className="text-3xl font-serif mb-4">Dashboard Ready</h1>
        <p className="text-[#999999] text-sm mb-8">No responses recorded in your Firestore database yet.</p>
        <div className="flex gap-4">
          <button onClick={() => window.location.reload()} className="border border-border-subtle px-8 py-4 uppercase tracking-widest text-[10px] hover:bg-white/10 transition-colors">Refresh Data</button>
          <button 
            onClick={async () => {
              try {
                await addDoc(collection(db, "responses"), {
                  q1: "Often", q2: "Workload", q3: "4-6h", q4: "I haven't", q6: "Meaning", q9: "Pressure", 
                  q10: ["Workload"], q11: {}, q12: 4, q13: "Test response", archetype: "The Purposeful Driver", 
                  timestamp: serverTimestamp(), completionSeconds: 45
                });
              } catch (e) {
                console.error(e);
              }
            }} 
            className="border border-border-subtle px-8 py-4 uppercase tracking-widest text-[10px] hover:bg-white/10 transition-colors"
          >
            Submit Test Entry
          </button>
        </div>
      </div>
    );
  }

  const totalResponses = responses.length;
  const avgTime = totalResponses > 0 
    ? (responses.reduce((acc, r) => acc + (r.completionSeconds || 0), 0) / totalResponses).toFixed(1)
    : 0;

  const avgEngagement = totalResponses > 0
    ? (responses.reduce((acc, r) => acc + (r.engagementIndex || 0), 0) / totalResponses).toFixed(1)
    : 0;

  const avgRisk = totalResponses > 0
    ? (responses.reduce((acc, r) => acc + (r.attritionRiskScore || 0), 0) / totalResponses).toFixed(1)
    : 0;

  const overloadCount = responses.filter(r => (r.overloadIndex || 0) >= 2).length;
  const overloadPercent = totalResponses > 0 ? ((overloadCount / totalResponses) * 100).toFixed(0) : 0;

  const burnoutCount = responses.filter(r => r.burnoutRisk).length;
  const burnoutPercent = totalResponses > 0 ? ((burnoutCount / totalResponses) * 100).toFixed(0) : 0;

  const archetypeCounts = responses.reduce((acc: any, r) => {
    acc[r.archetype] = (acc[r.archetype] || 0) + 1;
    return acc;
  }, {});

  const archetypeAttrition = responses.reduce((acc: any, r) => {
    if (!acc[r.archetype]) acc[r.archetype] = { total: 0, atRisk: 0 };
    acc[r.archetype].total += 1;
    if (r.q4 === "I have") acc[r.archetype].atRisk += 1;
    return acc;
  }, {});

  const mismatchCount = responses.filter(r => {
    const motivationHigh = ["Almost always", "Often"].includes(r.q1);
    const outputLow = ["Less than 2 hours", "2–4 hours"].includes(r.q3);
    return motivationHigh && outputLow;
  }).length;
  const mismatchPercent = totalResponses > 0 ? ((mismatchCount / totalResponses) * 100).toFixed(0) : 0;

  const q1Counts = responses.reduce((acc: any, r) => {
    acc[r.q1] = (acc[r.q1] || 0) + 1;
    return acc;
  }, {});

  const attritionCount = responses.filter(r => r.q4 === "I have").length;
  const attritionPercent = totalResponses > 0 ? ((attritionCount / totalResponses) * 100).toFixed(0) : 0;

  const motivationCounts = responses.reduce((acc: any, r) => {
    acc[r.q6] = (acc[r.q6] || 0) + 1;
    return acc;
  }, {});

  const avgTracking = totalResponses > 0
    ? (responses.reduce((acc, r) => acc + (r.q12 || 0), 0) / totalResponses).toFixed(1)
    : 0;

  const avgStability = totalResponses > 0
    ? (responses.reduce((acc, r) => acc + (r.stabilityScore || 0), 0) / totalResponses).toFixed(0)
    : 0;

  const topFactorCounts = responses.reduce((acc: any, r) => {
    if (r.q10 && r.q10[0]) {
      acc[r.q10[0]] = (acc[r.q10[0]] || 0) + 1;
    }
    return acc;
  }, {});

  const bottomFactorCounts = responses.reduce((acc: any, r) => {
    if (r.q10 && r.q10[r.q10.length - 1]) {
      const bottom = r.q10[r.q10.length - 1];
      acc[bottom] = (acc[bottom] || 0) + 1;
    }
    return acc;
  }, {});

  const mostCommonTopFactor = Object.keys(topFactorCounts).sort((a,b) => topFactorCounts[b] - topFactorCounts[a])[0] || "None";
  const mostCommonBottomFactor = Object.keys(bottomFactorCounts).sort((a,b) => bottomFactorCounts[b] - bottomFactorCounts[a])[0] || "None";

  const archetypeTopFactors = responses.reduce((acc: any, r) => {
    if (!acc[r.archetype]) acc[r.archetype] = {};
    if (r.q10 && r.q10[0]) {
      acc[r.archetype][r.q10[0]] = (acc[r.archetype][r.q10[0]] || 0) + 1;
    }
    return acc;
  }, {});

  // Demographic Calculations
  const demoResponses = responses.filter(r => r.demographics);
  const totalDemo = demoResponses.length;
  
  const avgAge = totalDemo > 0 
    ? (demoResponses.reduce((acc, r) => acc + (r.demographics.age || 0), 0) / totalDemo).toFixed(1)
    : "N/A";
    
  const avgExp = totalDemo > 0
    ? (demoResponses.reduce((acc, r) => acc + (r.demographics.experience || 0), 0) / totalDemo).toFixed(1)
    : "N/A";

  const genderCounts = demoResponses.reduce((acc: any, r) => {
    const g = r.demographics.gender || "Unknown";
    acc[g] = (acc[g] || 0) + 1;
    return acc;
  }, {});

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1 }}
      className="min-h-screen bg-black text-white p-8 font-sans tracking-tight-custom relative overflow-hidden"
    >
      {/* Background Glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-white/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-white/5 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="flex justify-between items-start mb-16"
        >
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
              <span className="text-[10px] uppercase tracking-[0.3em] text-white">Advanced Workforce Intelligence</span>
            </div>
            <h1 className="text-5xl font-serif">HR Analytics Dashboard</h1>
          </div>
          <div className="flex flex-col items-end gap-4">
            <div className="text-right text-[#444444] text-[10px] font-mono uppercase tracking-widest">
              SYSTEM_STATUS: OPERATIONAL // {new Date().toLocaleTimeString()}
            </div>
            <button 
              onClick={onManageEntries}
              className="text-[10px] uppercase tracking-[0.2em] border border-white/10 px-4 py-2 hover:bg-white/5 transition-all"
            >
              Manage Entries →
            </button>
          </div>
        </motion.div>

        {/* Primary KPIs */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12"
        >
          <div className="bg-white/5 p-8 border border-border-subtle flex flex-col items-center justify-center">
            <div className="text-5xl font-serif mb-2">{totalResponses}</div>
            <div className="text-[#999999] uppercase tracking-[0.2em] text-[10px]">Total Sample</div>
          </div>
          <div className="bg-white/5 p-8 border border-border-subtle flex flex-col items-center justify-center">
            <div className="text-5xl font-serif mb-2">{avgEngagement}</div>
            <div className="text-[#999999] uppercase tracking-[0.2em] text-[10px]">Avg Engagement Index</div>
          </div>
          <div className="bg-white/5 p-8 border border-border-subtle flex flex-col items-center justify-center">
            <div className="text-5xl font-serif mb-2 text-red-500">{overloadPercent}%</div>
            <div className="text-[#999999] uppercase tracking-[0.2em] text-[10px]">Overload Index</div>
          </div>
          <div className="bg-white/5 p-8 border border-border-subtle flex flex-col items-center justify-center">
            <div className="text-5xl font-serif mb-2 text-orange-500">{avgStability}%</div>
            <div className="text-[#999999] uppercase tracking-[0.2em] text-[10px]">Archetype Stability</div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-12">
          {/* Archetype vs Attrition Matrix */}
          <motion.div 
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white/5 p-10 border border-border-subtle"
          >
            <h2 className="text-[10px] uppercase tracking-[0.3em] text-[#999999] mb-10 font-sans font-bold">Archetype vs Attrition Matrix</h2>
            <div className="space-y-6">
              {Object.values(ARCHETYPES).map(a => {
                const data = archetypeAttrition[a.name] || { total: 0, atRisk: 0 };
                const percent = data.total > 0 ? (data.atRisk / data.total) * 100 : 0;
                return (
                  <div key={a.name} className="space-y-2">
                    <div className="flex justify-between text-[10px] uppercase tracking-widest">
                      <span>{a.name}</span>
                      <span className={percent > 50 ? "text-red-500" : "text-[#999999]"}>{percent.toFixed(0)}% Attrition Intent</span>
                    </div>
                    <div className="h-2 bg-white/5 border border-border-subtle overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${percent}%` }}
                        transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                        className={`h-full ${percent > 50 ? "bg-red-500" : "bg-white"}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Blocked Talent Detector */}
          <motion.div 
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white/5 p-10 border border-border-subtle flex flex-col items-center justify-center text-center"
          >
            <h2 className="text-[10px] uppercase tracking-[0.3em] text-[#999999] mb-10 font-sans font-bold">Blocked Talent Detector</h2>
            <div className="text-9xl font-serif mb-6">{mismatchPercent}%</div>
            <p className="text-[#999999] max-w-[350px] uppercase tracking-[0.2em] text-xs leading-relaxed font-sans">
              High Motivation + Low Output Hours<br/>
              <span className="text-white font-bold mt-2 block">Potential workforce underutilization</span>
            </p>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
          {/* Driver Sensitivity Heatmap */}
          <div className="bg-white/5 p-10 border border-border-subtle col-span-2">
            <h2 className="text-[10px] uppercase tracking-[0.3em] text-[#999999] mb-10 font-sans font-bold">Driver Sensitivity Heatmap</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.values(ARCHETYPES).map(a => {
                const topFactorsForThisArchetype = archetypeTopFactors[a.name] || {};
                const topFactor = Object.keys(topFactorsForThisArchetype).sort((x,y) => topFactorsForThisArchetype[y] - topFactorsForThisArchetype[x])[0] || "N/A";
                return (
                  <div key={a.name} className="p-4 border border-border-subtle bg-white/[0.02] flex flex-col justify-between min-h-[120px]">
                    <div className="text-[9px] uppercase tracking-widest text-[#666666] mb-4">{a.name}</div>
                    <div className="text-xs font-bold uppercase tracking-tight-custom text-white">{topFactor}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tracking Acceptance Segmentation */}
          <div className="bg-white/5 p-10 border border-border-subtle">
            <h2 className="text-[10px] uppercase tracking-[0.3em] text-[#999999] mb-10 font-sans font-bold">Tracking Comfort Segmentation</h2>
            <div className="space-y-6">
              {/* By Motivation */}
              <div className="grid grid-cols-2 gap-4 border-b border-white/5 pb-6">
                {["Intrinsic", "Extrinsic"].map(type => {
                  const filtered = responses.filter(r => {
                    const isIntrinsic = ["Meaning - doing work that actually matters", "Learning and getting better at something"].includes(r.q6);
                    return type === "Intrinsic" ? isIntrinsic : !isIntrinsic;
                  });
                  const avg = filtered.length > 0 
                    ? (filtered.reduce((acc, r) => acc + (r.q12 || 0), 0) / filtered.length).toFixed(1)
                    : 0;
                  return (
                    <div key={type} className="flex flex-col items-center">
                      <div className="text-2xl font-serif mb-1">{avg}</div>
                      <div className="text-[8px] uppercase tracking-widest text-[#666666]">{type}</div>
                    </div>
                  );
                })}
              </div>
              {/* By Risk */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                {["At Risk", "Stable"].map(type => {
                  const filtered = responses.filter(r => {
                    const isAtRisk = r.q4 === "I have";
                    return type === "At Risk" ? isAtRisk : !isAtRisk;
                  });
                  const avg = filtered.length > 0 
                    ? (filtered.reduce((acc, r) => acc + (r.q12 || 0), 0) / filtered.length).toFixed(1)
                    : 0;
                  return (
                    <div key={type} className="flex flex-col items-center">
                      <div className="text-2xl font-serif mb-1">{avg}</div>
                      <div className="text-[8px] uppercase tracking-widest text-[#666666]">{type}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Demographic Statistics Section */}
        <div className="bg-white/5 p-10 border border-border-subtle mb-16">
          <h2 className="text-[10px] uppercase tracking-[0.3em] text-[#999999] mb-10 font-sans font-bold">Demographic Insights</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="text-5xl font-serif mb-2">{avgAge}</div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#999999]">Average Age</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-serif mb-2">{avgExp}</div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#999999]">Avg Experience (Years)</div>
            </div>
            <div className="space-y-4">
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#999999] mb-4 text-center">Gender Distribution</div>
              {Object.entries(genderCounts).map(([gender, count]: [string, any]) => {
                const percent = totalDemo > 0 ? ((count / totalDemo) * 100).toFixed(0) : 0;
                return (
                  <div key={gender} className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                    <span>{gender}</span>
                    <div className="flex items-center gap-4 flex-grow ml-4">
                      <div className="h-[1px] bg-white/10 flex-grow">
                        <div className="h-full bg-white" style={{ width: `${percent}%` }} />
                      </div>
                      <span className="w-8 text-right">{percent}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Performance Constraint Map */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          <div className="bg-white/5 p-10 border border-border-subtle">
            <h2 className="text-[10px] uppercase tracking-[0.3em] text-[#999999] mb-10 font-sans font-bold">Performance Constraint Map</h2>
            <div className="grid grid-cols-2 gap-12">
              <div className="text-center">
                <div className="text-[10px] uppercase tracking-[0.2em] text-red-500 mb-4">Primary Constraint</div>
                <div className="text-2xl font-serif mb-2">{mostCommonTopFactor}</div>
                <div className="text-[9px] text-[#666666] uppercase tracking-widest">Highest performance sensitivity</div>
              </div>
              <div className="text-center">
                <div className="text-[10px] uppercase tracking-[0.2em] text-green-500 mb-4">Lowest Sensitivity</div>
                <div className="text-2xl font-serif mb-2">{mostCommonBottomFactor}</div>
                <div className="text-[9px] text-[#666666] uppercase tracking-widest">Potential over-investment area</div>
              </div>
            </div>
          </div>

          {/* Silent Burnout Detector */}
          <div className="bg-white/5 p-10 border border-border-subtle flex flex-col items-center justify-center text-center">
            <h2 className="text-[10px] uppercase tracking-[0.3em] text-[#999999] mb-10 font-sans font-bold">Silent Burnout Risk</h2>
            <div className="text-9xl font-serif mb-6 text-orange-500">{burnoutPercent}%</div>
            <p className="text-[#999999] max-w-[350px] uppercase tracking-[0.2em] text-xs leading-relaxed font-sans">
              High Engagement + Low Time Sufficiency + Workload Driver<br/>
              <span className="text-white font-bold mt-2 block">High performers at immediate risk</span>
            </p>
          </div>
        </div>

        {/* Original Distribution for context */}
        <div className="bg-white/5 p-10 border border-border-subtle mb-16">
          <h2 className="text-[10px] uppercase tracking-[0.3em] text-[#999999] mb-10 font-sans font-bold">Global Archetype Distribution</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
            {Object.values(ARCHETYPES).map(a => {
              const count = archetypeCounts[a.name] || 0;
              const percent = totalResponses > 0 ? (count / totalResponses) * 100 : 0;
              return (
                <div key={a.name} className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-widest font-sans w-48 truncate">{a.name}</span>
                  <div className="flex items-center gap-6 flex-grow ml-6">
                    <div className="h-[1px] bg-white/10 flex-grow">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${percent}%` }}
                        className="h-full bg-white" 
                      />
                    </div>
                    <span className="text-[10px] font-mono w-8 text-right">{percent.toFixed(0)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Open Text Feed */}
        <div className="bg-white/5 p-10 border border-border-subtle">
          <h2 className="text-[10px] uppercase tracking-[0.3em] text-[#999999] mb-10 font-sans font-bold">Live Qualitative Insights</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {responses.filter(r => r.q13 && r.q13.trim()).slice(0, 10).map(r => (
              <div 
                key={r.id}
                className="p-8 border border-border-subtle bg-white/[0.02] text-sm leading-relaxed font-serif italic"
              >
                "{r.q13}"
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const ManageEntries = ({ onBack }: { onBack: () => void }) => {
  const [responses, setResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "responses"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setResponses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this entry?")) return;
    try {
      await deleteDoc(doc(db, "responses", id));
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div className="min-h-screen bg-black text-white flex items-center justify-center font-sans tracking-tight-custom">Loading...</div>;

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans tracking-tight-custom">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-12">
          <h1 className="text-3xl font-serif">Manage Entries</h1>
          <button 
            onClick={onBack}
            className="text-[10px] uppercase tracking-[0.2em] border border-white/10 px-6 py-3 hover:bg-white/5 transition-all"
          >
            ← Back to Dashboard
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-[10px] uppercase tracking-[0.3em] text-[#666666] border-b border-white/10">
                <th className="text-left p-4">Date</th>
                <th className="text-left p-4">Archetype</th>
                <th className="text-left p-4">Demographics</th>
                <th className="text-left p-4">Feedback</th>
                <th className="text-right p-4">Actions</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {responses.map(r => (
                <tr key={r.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-all">
                  <td className="p-4 text-[#999999] font-mono">
                    {r.timestamp?.toDate ? r.timestamp.toDate().toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="p-4 font-bold uppercase tracking-tight-custom">
                    {r.archetype}
                  </td>
                  <td className="p-4 text-[#999999]">
                    {r.demographics ? (
                      <span>{r.demographics.age}y / {r.demographics.gender} / {r.demographics.experience}y exp</span>
                    ) : (
                      <span className="italic opacity-30">None</span>
                    )}
                  </td>
                  <td className="p-4 max-w-xs truncate italic text-[#666666]">
                    {r.q13 || 'N/A'}
                  </td>
                  <td className="p-4 text-right">
                    <button 
                      onClick={() => handleDelete(r.id)}
                      className="text-red-500/50 hover:text-red-500 uppercase tracking-widest text-[9px] font-bold transition-all"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// --- Logic ---

const LiveStatsTicker = ({ onOpenDemographics }: { onOpenDemographics: () => void }) => {
  const [stats, setStats] = useState<{ name: string; percent: number }[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const q = query(collection(db, "responses"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const counts: { [key: string]: number } = {};
      snapshot.docs.forEach(doc => {
        const arch = doc.data().archetype;
        if (arch) counts[arch] = (counts[arch] || 0) + 1;
      });
      const total = snapshot.docs.length;
      const calculatedStats = Object.values(ARCHETYPES).map(a => ({
        name: a.name,
        percent: total > 0 ? Math.round(((counts[a.name] || 0) / total) * 100) : 0
      }));
      setStats(calculatedStats);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (stats.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % stats.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [stats]);

  if (stats.length === 0) return null;

  return (
    <div className="w-full mt-16 pt-12 border-t border-border-subtle flex flex-col items-center justify-center">
      <div className="bg-white/5 border border-white/10 px-8 py-6 rounded-sm mb-8 w-full max-w-[400px] text-center">
        <div className="text-[10px] uppercase tracking-[0.4em] text-[#666666] mb-4 font-sans font-bold">Live Global Distribution</div>
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.5 }}
            className="text-sm italic text-[#999999] tracking-tight font-serif"
          >
            {stats[currentIndex].percent}% of others are <span className="text-white font-sans font-bold not-italic tracking-tight-custom">{stats[currentIndex].name}s</span>
          </motion.div>
        </AnimatePresence>
      </div>
      
      <button 
        onClick={onOpenDemographics}
        className="text-[10px] uppercase tracking-[0.3em] text-white/40 hover:text-white transition-all border border-white/10 px-6 py-3 hover:bg-white/5"
      >
        + Add Demographic Data
      </button>
    </div>
  );
};

const DemographicModal = ({ isOpen, onClose, onSubmit }: { isOpen: boolean, onClose: () => void, onSubmit: (data: any) => void }) => {
  const [data, setData] = useState({ age: '', gender: '', experience: '' });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-black/90 backdrop-blur-md"
        onClick={onClose}
      />
      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative bg-[#0f0f0f] border border-border-subtle p-10 w-full max-w-[450px] z-10"
      >
        <h2 className="text-2xl font-serif mb-8 text-center">Demographic Data</h2>
        <div className="space-y-8">
          <div>
            <label className="text-[10px] uppercase tracking-[0.2em] text-[#999999] mb-3 block font-sans">Q1. Age</label>
            <input 
              type="number" 
              placeholder="Enter age"
              className="w-full bg-white/5 border border-border-subtle p-4 text-white outline-none focus:border-white/30 transition-all font-sans text-sm"
              value={data.age}
              onChange={(e) => setData({ ...data, age: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-[0.2em] text-[#999999] mb-3 block font-sans">Q2. Gender</label>
            <select 
              className="w-full bg-white/5 border border-border-subtle p-4 text-white outline-none focus:border-white/30 transition-all font-sans text-sm appearance-none"
              value={data.gender}
              onChange={(e) => setData({ ...data, gender: e.target.value })}
            >
              <option value="" disabled className="bg-black">Select gender</option>
              <option value="Male" className="bg-black">Male</option>
              <option value="Female" className="bg-black">Female</option>
              <option value="Non-binary" className="bg-black">Non-binary</option>
              <option value="Prefer not to say" className="bg-black">Prefer not to say</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-[0.2em] text-[#999999] mb-3 block font-sans">Q3. Experience (in years)</label>
            <input 
              type="number" 
              placeholder="Years of experience"
              className="w-full bg-white/5 border border-border-subtle p-4 text-white outline-none focus:border-white/30 transition-all font-sans text-sm"
              value={data.experience}
              onChange={(e) => setData({ ...data, experience: e.target.value })}
            />
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-4">
          <button 
            onClick={() => onSubmit(data)}
            className="bg-white text-black py-4 uppercase tracking-[0.2em] font-bold text-xs hover:bg-off-white transition-colors font-sans"
          >
            Submit Data
          </button>
          <button 
            onClick={onClose}
            className="text-[10px] uppercase tracking-[0.2em] text-[#444444] hover:text-white transition-colors font-sans"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const CalculatingState = () => {
  return (
    <ScreenWrapper id="loading">
      <div className="flex flex-col items-center gap-8">
        <motion.div
          animate={{ 
            rotate: 360,
            scale: [1, 1.1, 1],
          }}
          transition={{ 
            rotate: { duration: 2, repeat: Infinity, ease: "linear" },
            scale: { duration: 2, repeat: Infinity, ease: "easeInOut" }
          }}
          className="w-12 h-12 border-2 border-white/20 border-t-white rounded-full"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, repeat: Infinity, repeatType: "reverse" }}
          className="text-[10px] uppercase tracking-[0.4em] text-white/40"
        >
          Analyzing Neural Profile
        </motion.div>
      </div>
    </ScreenWrapper>
  );
};

export default function App() {
  const [view, setView] = useState<'quiz' | 'dashboard' | 'manage'>(window.location.pathname === '/dashboard' ? 'dashboard' : 'quiz');
  const [screen, setScreen] = useState<string>('welcome');
  const [state, setState] = useState<QuizState>({
    q1: '', q2: '', q3: '', q4: '', q6: '', q9: '', q10: [
      "Workload level",
      "Quality of leadership",
      "My physical environment",
      "How much autonomy I have",
      "Having the right tools"
    ], q11: {}, q12: 0, q13: ''
  });
  const [startTime, setStartTime] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [lastDocId, setLastDocId] = useState<string | null>(null);
  const [showDemoModal, setShowDemoModal] = useState(false);

  const handleFirestoreError = (error: unknown, operationType: string, path: string | null) => {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`Firestore Error [${operationType}] on ${path}: ${msg}`);
    setError(`Firestore Error: ${msg}`);
  };

  useEffect(() => {
    // Analytics or startup logic could go here
  }, []);

  const handleStart = () => {
    setStartTime(Date.now());
    setScreen('q1');
  };

  const handleAnswer = (key: keyof QuizState, value: any, nextScreen: string) => {
    setState(prev => ({ ...prev, [key]: value }));
    
    // Branching logic
    let target = nextScreen;
    if (key === 'q3') {
      target = 'q4';
    } else if (key === 'q4') {
      target = value === "I have" ? 'q5' : 'q6';
    } else if (key === 'q5') {
      target = 'q6';
    } else if (key === 'q6') {
      target = ["Meaning - doing work that actually matters", "Learning and getting better at something"].includes(value) ? 'q7' : 'q8';
    } else if (key === 'q7' || key === 'q8') {
      target = 'q9';
    }

    // Smooth transition
    setScreen(target);
  };

  const submitDemographics = async (demoData: any) => {
    if (!lastDocId) {
      console.error("No lastDocId found to update demographics.");
      return;
    }
    try {
      const docRef = doc(db, "responses", lastDocId);
      await updateDoc(docRef, {
        demographics: {
          age: parseInt(demoData.age) || 0,
          gender: demoData.gender || "Unknown",
          experience: parseInt(demoData.experience) || 0
        }
      });
      setShowDemoModal(false);
      alert("Demographic data added successfully.");
    } catch (e) {
      handleFirestoreError(e, "update", "responses");
    }
  };

  const calculateArchetype = async () => {
    setScreen('loading');
    // Artificial delay for "Apple" feel
    await new Promise(resolve => setTimeout(resolve, 2500));
    try {
      // 1. Engagement Index (0-8)
      const motivationMap: { [key: string]: number } = { "Almost always": 3, "Often": 2, "Sometimes": 1, "Rarely": 0 };
      const hoursMap: { [key: string]: number } = { "6+ hours": 3, "4–6 hours": 2, "2–4 hours": 1, "Less than 2 hours": 0 };
      const triggerMap: { [key: string]: number } = { "Under pressure": 2, "With structure": 2, "When I'm curious": 2, "When I'm rested": 1 };
      
      const engagementIndex = (motivationMap[state.q1] || 0) + (hoursMap[state.q3] || 0) + (triggerMap[state.q9] || 0);
      const engagement = engagementIndex >= 5 ? "high" : "low";

      // 2. Attrition Risk Score (Weighted)
      let attritionRiskScore = 0;
      if (state.q4 === "I have") attritionRiskScore += 3;
      if (state.q5 === "The pressure became unsustainable") attritionRiskScore += 2;
      if (state.q5 === "No growth or forward movement") attritionRiskScore += 2;
      if (state.q2 === "Pressure and stress") attritionRiskScore += 1;
      if (state.q11["I felt stretched but not overwhelmed"] === "Rarely") attritionRiskScore += 2;
      
      const risk = attritionRiskScore >= 4 ? "atrisk" : "safe";

      // 3. Motivation Score (Intrinsic vs Extrinsic)
      let motivationScore = 0;
      const intrinsicQ6 = ["Meaning - doing work that actually matters", "Learning and getting better at something"];
      if (intrinsicQ6.includes(state.q6)) motivationScore += 2;
      else motivationScore -= 2;

      if (state.q7 === "Doing work that has real impact") motivationScore += 1;
      if (state.q7 === "Growing as a person") motivationScore += 1;
      if (state.q7 === "Both equally") motivationScore += 2;

      if (state.q8 === "Long-term - I can wait for something bigger") motivationScore += 1;
      if (state.q8 === "Fast - I want to see results quickly") motivationScore -= 1;

      const motivation = motivationScore > 0 ? "intrinsic" : "extrinsic";
      
      // 4. Overload Index
      let overloadIndex = 0;
      if (state.q11["I had enough time to do good work"] === "Rarely") overloadIndex += 1;
      if (state.q11["I felt stretched but not overwhelmed"] === "Rarely") overloadIndex += 1;
      if (state.q2 === "Managing workload and time") overloadIndex += 1;
      if (state.q5 === "The pressure became unsustainable") overloadIndex += 1;

      // 5. Confidence Score
      let confidenceScore = 0;
      // Q1 vs Q3 alignment
      if ((engagementIndex >= 5 && (hoursMap[state.q3] || 0) >= 2) || (engagementIndex < 5 && (hoursMap[state.q3] || 0) < 2)) confidenceScore += 25;
      // Q11 output match effort vs Q10 ranking consistency
      if (state.q11["My output matched my effort"] === "Often" && !["Workload level", "Having the right tools"].includes(state.q10[0])) confidenceScore += 25;
      if (state.q11["My output matched my effort"] === "Rarely" && ["Workload level", "Having the right tools"].includes(state.q10[0])) confidenceScore += 25;
      // Q9 vs Q10
      if (state.q9 === "Under pressure" && state.q10[0] === "Workload level") confidenceScore += 25;
      if (state.q9 === "With structure" && state.q10[0] === "How much autonomy I have") confidenceScore += 25;
      // Base confidence
      confidenceScore += 25;

      // 6. Silent Burnout Detector
      const burnoutRisk = engagement === "high" && (hoursMap[state.q3] || 0) >= 2 && state.q10[0] === "Workload level" && state.q11["I had enough time to do good work"] === "Rarely";

      // 7. Archetype Stability Score (0-100)
      let stabilityScore = 0;
      // Motivator vs Top Driver alignment
      const motivator = state.q6;
      const topDriver = state.q10[0];
      if (motivator.includes("Meaning") && (topDriver === "How much autonomy I have" || topDriver === "Quality of leadership")) stabilityScore += 30;
      if (motivator.includes("goals") && topDriver === "Workload level") stabilityScore += 30;
      if (motivator.includes("recognized") && topDriver === "Quality of leadership") stabilityScore += 30;
      if (motivator.includes("Learning") && topDriver === "Having the right tools") stabilityScore += 30;
      
      // Output Match Effort vs Top Driver
      if (state.q11["My output matched my effort"] === "Often" && !["Workload level", "Having the right tools"].includes(topDriver)) stabilityScore += 30;
      
      // Engagement vs Output Hours
      if ((engagement === "high" && (hoursMap[state.q3] || 0) >= 2) || (engagement === "low" && (hoursMap[state.q3] || 0) < 2)) stabilityScore += 40;

      const key = `${engagement}+${risk}+${motivation}`;
      const archetypeData = ARCHETYPES[key];
      
      if (!archetypeData) {
        throw new Error(`No archetype found for key: ${key}`);
      }
      
      const archetype = archetypeData.name;
      const topFactor = state.q10[0];
      const bottomFactor = state.q10[state.q10.length - 1];

      // 7. Latent Subtype Detection
      let subtype = "";
      if (topFactor === "Workload level" && state.q11["I had enough time to do good work"] === "Rarely" && state.q11["My output matched my effort"] === "Rarely") {
        subtype = "Structural Overload";
      } else if (topFactor === "Quality of leadership" && state.q11["I felt stretched but not overwhelmed"] === "Rarely" && state.q6 === "Being recognized for my work") {
        subtype = "Visibility-Friction";
      } else if (topFactor === "Having the right tools" && state.q11["My output matched my effort"] === "Rarely" && state.q9 === "When I'm curious") {
        subtype = "System-Friction";
      } else if (archetype === "The Frustrated Visionary") {
        if (topFactor === "How much autonomy I have") subtype = "Control-constrained";
        else if (topFactor === "Quality of leadership") subtype = "Leadership-blocked";
        else subtype = "System-stalled";
      } else if (archetype === "The Purposeful Driver") {
        if (topFactor === "Workload level") subtype = "High-velocity";
        else subtype = "Mission-aligned";
      } else if (archetype === "The Exit Risk") {
        if (topFactor === "Quality of leadership") subtype = "Trust-depleted";
        else subtype = "Incentive-broken";
      } else {
        subtype = topFactor.split(' ').slice(-1)[0] + "-sensitive";
      }

      // Insights logic
      let alignmentInsight = "";
      if (topFactor === "Workload level") {
        const timeRating = state.q11["I had enough time to do good work"];
        if (timeRating === "Rarely") {
          alignmentInsight = "You've correctly identified workload as your biggest driver - and it's currently misaligned.";
        } else if (timeRating === "Often") {
          alignmentInsight = "Your primary driver (workload) is currently well-managed, providing a stable foundation.";
        }
      } else if (topFactor === "Having the right tools") {
        const outputRating = state.q11["My output matched my effort"];
        if (outputRating === "Rarely") {
          alignmentInsight = "You feel your tools are your biggest lever, but they are currently creating friction in your output.";
        }
      }

      const finalState = {
        ...state,
        archetype,
        subtype,
        topFactor,
        bottomFactor,
        alignmentInsight,
        engagementIndex,
        attritionRiskScore,
        motivationScore,
        confidenceScore,
        overloadIndex,
        burnoutRisk,
        stabilityScore,
        timestamp: serverTimestamp(),
        completionSeconds: Math.floor((Date.now() - startTime) / 1000)
      };

      try {
        const docRef = await addDoc(collection(db, "responses"), finalState);
        setLastDocId(docRef.id);
      } catch (e) {
        handleFirestoreError(e, "create", "responses");
      }

      setState(prev => ({ 
        ...prev, 
        archetype, 
        subtype, 
        topFactor, 
        bottomFactor, 
        alignmentInsight,
        engagementIndex,
        attritionRiskScore,
        motivationScore,
        confidenceScore,
        overloadIndex,
        burnoutRisk,
        stabilityScore
      }));

      setScreen('results');
    } catch (e) {
      console.error(`Error in calculateArchetype: ${e instanceof Error ? e.message : String(e)}`);
      // Fallback
      setScreen('results');
    }
  };

  if (view === 'dashboard') return (
    <>
      {error && (
        <div className="fixed top-4 right-4 z-[100] bg-red-900/90 border border-red-500 p-4 max-w-[300px] text-xs text-white">
          <div className="font-bold mb-1">Error Detected</div>
          <div>{error}</div>
          <button onClick={() => setError(null)} className="mt-2 text-[10px] underline">Dismiss</button>
        </div>
      )}
      <Dashboard onManageEntries={() => setView('manage')} />
    </>
  );

  if (view === 'manage') return (
    <>
      {error && (
        <div className="fixed top-4 right-4 z-[100] bg-red-900/90 border border-red-500 p-4 max-w-[300px] text-xs text-white">
          <div className="font-bold mb-1">Error Detected</div>
          <div>{error}</div>
          <button onClick={() => setError(null)} className="mt-2 text-[10px] underline">Dismiss</button>
        </div>
      )}
      <ManageEntries onBack={() => setView('dashboard')} />
    </>
  );

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white font-sans selection:bg-white selection:text-black relative overflow-hidden">
      {/* Background Glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-white/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-white/5 rounded-full blur-[120px]" />
      </div>

      {error && (
        <div className="fixed top-4 right-4 z-[100] bg-red-900/90 border border-red-500 p-4 max-w-[300px] text-xs text-white">
          <div className="font-bold mb-1">Error Detected</div>
          <div>{error}</div>
          <button onClick={() => setError(null)} className="mt-2 text-[10px] underline">Dismiss</button>
        </div>
      )}

      {screen !== 'welcome' && screen !== 'results' && screen !== 'loading' && screen !== 'dashboard' && (
        <ProgressBar current={parseInt(screen.replace('q', ''))} total={13} />
      )}
      
      <AnimatePresence mode="wait">
        {screen === 'welcome' && (
          <ScreenWrapper id="welcome">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="text-[#999999] text-[10px] uppercase tracking-[0.3em] mb-8 font-sans tracking-tight-custom">MBA HR Analytics - Live Data Collection</div>
              <h1 className="text-4xl md:text-5xl font-serif mb-6 leading-tight">Most companies are already profiling their employees.</h1>
              <p className="text-lg text-[#999999] mb-8 font-sans tracking-tight-custom">8 questions. Find out which HR archetype you are - and what that means for how you work.</p>
              <p className="text-xs text-[#999999] mb-12 font-sans tracking-tight-custom">Anonymous. Takes 2 minutes. Your answers feed a live presentation.</p>
              <button 
                onClick={handleStart}
                className="bg-white text-black px-12 py-6 uppercase tracking-[0.2em] font-bold text-sm hover:bg-off-white transition-colors font-sans tracking-tight-custom"
              >
                Find out →
              </button>
            </motion.div>
          </ScreenWrapper>
        )}

        {screen === 'loading' && <CalculatingState />}

        {screen === 'q1' && (
          <ScreenWrapper id="q1">
            <QuestionHeader current={1} total={13} />
            <h2 className="text-3xl font-serif mb-12">How often do you feel genuinely motivated in your work or studies?</h2>
            <div className="w-full">
              <AnswerTile text="Almost always" onClick={() => handleAnswer('q1', 'Almost always', 'q2')} selected={state.q1 === 'Almost always'} />
              <AnswerTile text="Often" onClick={() => handleAnswer('q1', 'Often', 'q2')} selected={state.q1 === 'Often'} />
              <AnswerTile text="Sometimes" onClick={() => handleAnswer('q1', 'Sometimes', 'q2')} selected={state.q1 === 'Sometimes'} />
              <AnswerTile text="Rarely" onClick={() => handleAnswer('q1', 'Rarely', 'q2')} selected={state.q1 === 'Rarely'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q2' && (
          <ScreenWrapper id="q2">
            <QuestionHeader current={2} total={13} />
            <h2 className="text-3xl font-serif mb-12">What's your biggest day-to-day challenge?</h2>
            <div className="w-full">
              <AnswerTile text="Staying focused / avoiding distraction" onClick={() => handleAnswer('q2', 'Staying focused / avoiding distraction', 'q3')} selected={state.q2 === 'Staying focused / avoiding distraction'} />
              <AnswerTile text="Managing workload and time" onClick={() => handleAnswer('q2', 'Managing workload and time', 'q3')} selected={state.q2 === 'Managing workload and time'} />
              <AnswerTile text="Pressure and stress" onClick={() => handleAnswer('q2', 'Pressure and stress', 'q3')} selected={state.q2 === 'Pressure and stress'} />
              <AnswerTile text="Low interest in the work itself" onClick={() => handleAnswer('q2', 'Low interest in the work itself', 'q3')} selected={state.q2 === 'Low interest in the work itself'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q3' && (
          <ScreenWrapper id="q3">
            <QuestionHeader current={3} total={13} />
            <h2 className="text-3xl font-serif mb-12">On a typical day, how many hours of genuinely productive work do you get in?</h2>
            <div className="w-full">
              <AnswerTile text="Less than 2 hours" onClick={() => handleAnswer('q3', 'Less than 2 hours', 'q4')} selected={state.q3 === 'Less than 2 hours'} />
              <AnswerTile text="2–4 hours" onClick={() => handleAnswer('q3', '2–4 hours', 'q4')} selected={state.q3 === '2–4 hours'} />
              <AnswerTile text="4–6 hours" onClick={() => handleAnswer('q3', '4–6 hours', 'q4')} selected={state.q3 === '4–6 hours'} />
              <AnswerTile text="6+ hours" onClick={() => handleAnswer('q3', '6+ hours', 'q4')} selected={state.q3 === '6+ hours'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q4' && (
          <ScreenWrapper id="q4">
            <QuestionHeader current={4} total={13} />
            <h2 className="text-3xl font-serif mb-12">Have you seriously considered quitting something - a job, course, or program - in the past 12 months?</h2>
            <div className="grid grid-cols-2 gap-4 w-full">
              <AnswerTile text="I have" onClick={() => handleAnswer('q4', 'I have', 'q5')} selected={state.q4 === 'I have'} />
              <AnswerTile text="I haven't" onClick={() => handleAnswer('q4', 'I haven\'t', 'q6')} selected={state.q4 === 'I haven\'t'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q5' && (
          <ScreenWrapper id="q5">
            <QuestionHeader current={5} total={13} />
            <h2 className="text-3xl font-serif mb-12">What was mainly driving it?</h2>
            <div className="w-full">
              <AnswerTile text="The pressure became unsustainable" onClick={() => handleAnswer('q5', 'The pressure became unsustainable', 'q6')} selected={state.q5 === 'The pressure became unsustainable'} />
              <AnswerTile text="I felt unseen or unsupported" onClick={() => handleAnswer('q5', 'I felt unseen or unsupported', 'q6')} selected={state.q5 === 'I felt unseen or unsupported'} />
              <AnswerTile text="No growth or forward movement" onClick={() => handleAnswer('q5', 'No growth or forward movement', 'q6')} selected={state.q5 === 'No growth or forward movement'} />
              <AnswerTile text="What I signed up for wasn't what I got" onClick={() => handleAnswer('q5', "What I signed up for wasn't what I got", 'q6')} selected={state.q5 === "What I signed up for wasn't what I got"} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q6' && (
          <ScreenWrapper id="q6">
            <QuestionHeader current={6} total={13} />
            <h2 className="text-3xl font-serif mb-12">What motivates you most right now?</h2>
            <div className="w-full">
              <AnswerTile text="Hitting goals / winning" onClick={() => handleAnswer('q6', 'Hitting goals / winning', 'q8')} selected={state.q6 === 'Hitting goals / winning'} />
              <AnswerTile text="Being recognized for my work" onClick={() => handleAnswer('q6', 'Being recognized for my work', 'q8')} selected={state.q6 === 'Being recognized for my work'} />
              <AnswerTile text="Financial reward or grades" onClick={() => handleAnswer('q6', 'Financial reward or grades', 'q8')} selected={state.q6 === 'Financial reward for grades'} />
              <AnswerTile text="Meaning - doing work that actually matters" onClick={() => handleAnswer('q6', 'Meaning - doing work that actually matters', 'q7')} selected={state.q6 === 'Meaning - doing work that actually matters'} />
              <AnswerTile text="Learning and getting better at something" onClick={() => handleAnswer('q6', 'Learning and getting better at something', 'q7')} selected={state.q6 === 'Learning and getting better at something'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q7' && (
          <ScreenWrapper id="q7">
            <QuestionHeader current={7} total={13} />
            <h2 className="text-3xl font-serif mb-12">Right now do you care more about growing as a person, or doing work that has real impact?</h2>
            <div className="w-full">
              <AnswerTile text="Growing as a person" onClick={() => handleAnswer('q7', 'Growing as a person', 'q9')} selected={state.q7 === 'Growing as a person'} />
              <AnswerTile text="Doing work that has real impact" onClick={() => handleAnswer('q7', 'Doing work that has real impact', 'q9')} selected={state.q7 === 'Doing work that has real impact'} />
              <AnswerTile text="Both equally" onClick={() => handleAnswer('q7', 'Both equally', 'q9')} selected={state.q7 === 'Both equally'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q8' && (
          <ScreenWrapper id="q8">
            <QuestionHeader current={8} total={13} />
            <h2 className="text-3xl font-serif mb-12">How do you prefer your rewards?</h2>
            <div className="w-full">
              <AnswerTile text="Fast - I want to see results quickly" onClick={() => handleAnswer('q8', 'Fast - I want to see results quickly', 'q9')} selected={state.q8 === 'Fast - I want to see results quickly'} />
              <AnswerTile text="Long-term - I can wait for something bigger" onClick={() => handleAnswer('q8', 'Long-term - I can wait for something bigger', 'q9')} selected={state.q8 === 'Long-term - I can wait for something bigger'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q9' && (
          <ScreenWrapper id="q9">
            <QuestionHeader current={9} total={13} />
            <h2 className="text-3xl font-serif mb-12">When do you actually perform at your best?</h2>
            <div className="grid grid-cols-2 gap-4 w-full">
              {[
                { label: 'Under pressure', sub: 'deadlines activate me', icon: <Zap size={24} />, val: 'Under pressure' },
                { label: 'With structure', sub: 'I need a clear system', icon: <ClipboardList size={24} />, val: 'With structure' },
                { label: 'When I\'m curious', sub: 'interest drives output', icon: <Search size={24} />, val: 'When I\'m curious' },
                { label: 'When I\'m rested', sub: 'recovery is my fuel', icon: <Battery size={24} />, val: 'When I\'m rested' }
              ].map(opt => (
                <button 
                  key={opt.val}
                  onClick={() => handleAnswer('q9', opt.val, 'q10')} 
                  className={`border p-8 flex flex-col items-center gap-4 transition-all duration-300 uppercase tracking-tight-custom text-[10px] font-sans relative overflow-hidden ${
                    state.q9 === opt.val ? 'bg-white text-black border-white' : 'border-border-subtle hover:border-white/40 bg-black text-white'
                  }`}
                >
                  <div className="relative z-30">{opt.icon}</div>
                  <span className="relative z-30">{opt.label}<br/><span className={`opacity-50 lowercase ${state.q9 === opt.val ? 'text-black/60' : ''}`}>{opt.sub}</span></span>
                </button>
              ))}
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q10' && (
          <ScreenWrapper id="q10">
            <QuestionHeader current={10} total={13} />
            <h2 className="text-2xl font-serif mb-2">Rank what impacts your performance most.</h2>
            <p className="text-[10px] text-[#999999] mb-8 uppercase tracking-[0.2em] font-sans tracking-tight-custom">↑ Most important at top</p>
            
            <Reorder.Group 
              axis="y" 
              values={state.q10} 
              onReorder={(newOrder) => setState(prev => ({ ...prev, q10: newOrder }))}
              className="w-full space-y-2 mb-8"
            >
              {state.q10.map((item) => (
                <Reorder.Item 
                  key={item} 
                  value={item}
                  className="p-6 border border-border-subtle bg-black flex items-center justify-between gap-4 cursor-grab active:cursor-grabbing font-sans tracking-tight-custom"
                >
                  <span className="uppercase tracking-widest text-xs font-medium">{item}</span>
                  <div className="text-[#444444]">
                    <ArrowUp size={14} className="mb-1" />
                    <ArrowDown size={14} />
                  </div>
                </Reorder.Item>
              ))}
            </Reorder.Group>
            
            <div className="text-[10px] text-[#999999] mb-8 uppercase tracking-[0.2em] font-sans tracking-tight-custom">↓ Least important at bottom</div>

            <button 
              onClick={() => {
                setScreen('q11');
              }} 
              className="bg-white text-black px-12 py-6 uppercase tracking-[0.2em] font-bold text-sm w-full font-sans tracking-tight-custom"
            >
              Lock in ranking →
            </button>
          </ScreenWrapper>
        )}

        {screen === 'q11' && (
          <ScreenWrapper id="q11">
            <QuestionHeader current={11} total={13} />
            <h2 className="text-2xl font-serif mb-8">How true was each of these in the last month?</h2>
            <div className="w-full space-y-10 mb-12">
              {[
                "My output matched my effort",
                "I had enough time to do good work",
                "I felt stretched but not overwhelmed"
              ].map(row => (
                <div key={row} className="text-left">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#999999] mb-4 font-sans tracking-tight-custom">{row}</div>
                  <div className="flex bg-white/5 rounded-full p-1 border border-border-subtle">
                    {["Rarely", "Sometimes", "Often"].map(col => (
                      <button
                        key={col}
                        onClick={() => setState(prev => ({ ...prev, q11: { ...prev.q11, [row]: col } }))}
                        className={`flex-1 py-3 rounded-full text-[10px] uppercase tracking-widest transition-all duration-300 font-sans tracking-tight-custom ${
                          state.q11[row] === col ? 'bg-white text-black shadow-lg' : 'text-[#999999] hover:text-white'
                        }`}
                      >
                        {col}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button 
              disabled={Object.keys(state.q11).length < 3}
              onClick={() => {
                setScreen('q12');
              }} 
              className={`bg-white text-black px-12 py-6 uppercase tracking-[0.2em] font-bold text-sm w-full font-sans tracking-tight-custom ${Object.keys(state.q11).length < 3 ? 'opacity-50' : ''}`}
            >
              Continue →
            </button>
          </ScreenWrapper>
        )}

        {screen === 'q12' && (
          <ScreenWrapper id="q12">
            <QuestionHeader current={12} total={13} />
            <h2 className="text-2xl font-serif mb-2">How comfortable are you with employers tracking your productivity?</h2>
            <p className="text-xs text-[#999999] mb-12 font-sans tracking-tight-custom">(keystrokes, time on tasks, output data)</p>
            <div className="flex justify-between w-full mb-8">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  onClick={() => setState(prev => ({ ...prev, q12: n }))}
                  className={`w-14 h-14 border border-border-subtle flex items-center justify-center text-lg font-serif transition-all duration-300 ${
                    state.q12 === n ? 'bg-white text-black' : 'hover:bg-white/10'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex justify-between w-full text-[10px] uppercase tracking-[0.2em] text-[#999999] mb-12 font-sans tracking-tight-custom">
              <span>Hard no</span>
              <span>Completely fine</span>
            </div>
            <button 
              disabled={state.q12 === 0}
              onClick={() => {
                setScreen('q13');
              }} 
              className={`bg-white text-black px-12 py-6 uppercase tracking-[0.2em] font-bold text-sm w-full font-sans tracking-tight-custom ${state.q12 === 0 ? 'opacity-50' : ''}`}
            >
              Continue →
            </button>
          </ScreenWrapper>
        )}

        {screen === 'q13' && (
          <ScreenWrapper id="q13">
            <QuestionHeader current={13} total={13} />
            <h2 className="text-2xl font-serif mb-8">One thing that would genuinely change your performance or motivation right now:</h2>
            <textarea
              className="w-full h-40 bg-white/5 border border-border-subtle p-6 text-white placeholder:text-[#444444] mb-8 outline-none focus:border-white/30 transition-all font-sans tracking-tight-custom text-sm"
              placeholder="Be honest - this is anonymous and the most interesting answer in the form."
              value={state.q13}
              onChange={(e) => setState(prev => ({ ...prev, q13: e.target.value }))}
            />
            <button 
              onClick={calculateArchetype} 
              className="bg-white text-black px-12 py-6 uppercase tracking-[0.2em] font-bold text-sm w-full mb-6 font-sans tracking-tight-custom"
            >
              Submit →
            </button>
            <button onClick={calculateArchetype} className="text-[#999999] text-[10px] uppercase tracking-[0.3em] hover:text-white transition-colors font-sans tracking-tight-custom">Skip this →</button>
          </ScreenWrapper>
        )}

        {screen === 'results' && state.archetype && (
          <ScreenWrapper id="results">
            <div className="text-[#999999] text-[10px] uppercase tracking-[0.3em] mb-6 font-sans tracking-tight-custom">YOUR HR ARCHETYPE</div>
            <div className="border border-white p-8 mb-8 w-full">
              <h1 className="text-4xl font-serif mb-2">{state.archetype}</h1>
              <div className="flex justify-between items-center">
                {state.subtype && (
                  <div className="text-white text-[10px] uppercase tracking-[0.4em] font-sans font-bold">Subtype: {state.subtype}</div>
                )}
                {state.confidenceScore && (
                  <div className="text-[#999999] text-[10px] uppercase tracking-[0.2em] font-mono">Confidence: {state.confidenceScore}%</div>
                )}
              </div>
            </div>
            <div className="text-[#999999] text-xs uppercase tracking-[0.2em] mb-10 font-sans tracking-tight-custom">{ARCHETYPES[Object.keys(ARCHETYPES).find(k => ARCHETYPES[k].name === state.archetype)!].tag}</div>
            
            <div className="w-full space-y-4 mb-12">
              <div className="bg-off-white/5 p-8 border border-border-subtle text-left">
                <div className="text-[10px] uppercase tracking-[0.2em] text-[#999999] mb-3 font-sans tracking-tight-custom">Constraint Diagnosis</div>
                <div className="text-sm font-sans tracking-tight-custom leading-relaxed">Your performance is primarily shaped by <span className="text-white font-bold">{state.q10[0].toLowerCase()}</span>. You are highly sensitive to fluctuations in this area.</div>
              </div>

              {state.alignmentInsight && (
                <div className="bg-off-white/5 p-8 border border-border-subtle text-left border-l-white border-l-2">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#999999] mb-3 font-sans tracking-tight-custom">Alignment Insight</div>
                  <div className="text-sm italic font-serif leading-relaxed">"{state.alignmentInsight}"</div>
                </div>
              )}

              <div className="bg-off-white/5 p-8 border border-border-subtle text-left">
                <div className="text-[10px] uppercase tracking-[0.2em] text-[#999999] mb-3 font-sans tracking-tight-custom">Sensitivity Profile</div>
                <div className="text-sm font-sans tracking-tight-custom leading-relaxed"><span className="text-white font-bold">{state.q10[state.q10.length - 1]}</span> barely affects your output - you are resilient to friction in this domain.</div>
              </div>
            </div>

            <div className="w-full h-[1px] bg-white/10 mb-10" />
            <div className="text-sm leading-[1.8] text-left mb-12 font-sans tracking-tight-custom text-[#cccccc] bg-white/5 p-8 border border-white/5">
              <Markdown>{ARCHETYPES[Object.keys(ARCHETYPES).find(k => ARCHETYPES[k].name === state.archetype)!].body}</Markdown>
            </div>
            <div className="text-[#999999] text-[10px] uppercase tracking-[0.2em] mb-12 font-sans tracking-tight-custom">Your response has been recorded anonymously for the class presentation.</div>
            
            <LiveStatsTicker onOpenDemographics={() => setShowDemoModal(true)} />
          </ScreenWrapper>
        )}
      </AnimatePresence>

      <DemographicModal 
        isOpen={showDemoModal} 
        onClose={() => setShowDemoModal(false)} 
        onSubmit={submitDemographics} 
      />
    </div>
  );
}
