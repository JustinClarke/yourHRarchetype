import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import { 
  ChevronRight, 
  GripVertical, 
  Zap, 
  ClipboardList, 
  Search, 
  Battery,
  Share2,
  Check
} from 'lucide-react';
import { db, auth } from './firebase';
import { collection, addDoc, serverTimestamp, onSnapshot, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged } from 'firebase/auth';
import { Archetype, QuizState } from './types';
import Markdown from 'react-markdown';

// --- Constants & Data ---

const ARCHETYPES: { [key: string]: { name: Archetype; tag: string; body: string } } = {
  "high+safe+intrinsic": {
    name: "The Purposeful Driver",
    tag: "Low risk · High value · Monitor for silent overload",
    body: "High engagement. No exit intent. Intrinsically motivated.\n\nYou're the profile every organization builds its culture around — and the one most likely to be quietly overloaded because of it.\n\nYou don't need external pressure to perform. You generate your own. That's rare. It's also the exact condition that leads to burnout without visible warning signs.\n\nHR systems don't flag you as at-risk. That's precisely when you need to flag yourself.\n\nThe question isn't whether you're performing. It's whether the work still means something — or whether you're running on momentum alone."
  },
  "high+safe+extrinsic": {
    name: "The Competitive Anchor",
    tag: "Stable · Incentive-dependent · High visibility needed",
    body: "High engagement. Stable. Extrinsically motivated.\n\nYou perform consistently and you know what you're working toward. HR systems love this profile — predictable output, clear incentive levers, low flight risk.\n\nThe vulnerability is that your engagement is tied to visible progress. When recognition slows, when the goal moves, when the reward feels misaligned — the drop can be fast.\n\nCompanies that manage this profile well give you clear milestones and public acknowledgment. Companies that don't, lose you to whoever does."
  },
  "high+atrisk+intrinsic": {
    name: "The Frustrated Visionary",
    tag: "High value · High risk · Needs autonomy or alignment fix",
    body: "High engagement. Attrition risk. Intrinsically motivated.\n\nThis is the most misunderstood profile in any organization.\n\nYou care deeply about the work. That's exactly why the friction hurts. People who don't care don't consider quitting — they just coast. You considered leaving because something matters enough to walk away from.\n\nIt's one of three things: no autonomy, no growth, or a values mismatch with leadership.\n\nYou already know which one it is."
  },
  "high+atrisk+extrinsic": {
    name: "The Undervalued Achiever",
    tag: "High output · Reward gap · Retention window closing",
    body: "High engagement. Attrition risk. Extrinsically motivated.\n\nYou're performing. You know it. And you don't feel it's being matched — in recognition, in reward, or in trajectory.\n\nThis profile has the clearest fix of any archetype on this list. The gap between what you're delivering and what you're receiving is legible. It can be closed.\n\nThe problem is most companies wait until the exit interview to understand it. By then the decision is made."
  },
  "low+safe+intrinsic": {
    name: "The Dormant Potential",
    tag: "Hidden capacity · Environment mismatch · High upside",
    body: "Lower engagement. Stable. Intrinsically motivated.\n\nYou care about doing meaningful work. You haven't considered leaving. But you're not performing at the level you know you're capable of.\n\nHR systems often miss this profile because the data looks fine — no attrition flag, no performance alert.\n\nBut intrinsically motivated people who are underperforming are almost always being blocked by something external, not internal.\n\nWrong role. Wrong manager. Wrong conditions for the way you work. The potential is there. The conditions aren't."
  },
  "low+safe+extrinsic": {
    name: "The Quiet Coaster",
    tag: "Presenteeism risk · Incentive gap · Recoverable",
    body: "Lower engagement. Stable. Extrinsically motivated.\n\nHR analytics calls this active disengagement without attrition.\n\nYou're not planning to leave. You're also not fully in it. The external motivators — recognition, reward, results — aren't landing with enough force to shift your output.\n\nThe fix is usually environmental, not motivational. Better incentive structure, clearer targets, a manager who notices the work. Small changes here create disproportionate output gains."
  },
  "low+atrisk+intrinsic": {
    name: "The Burning Idealist",
    tag: "Burnout trajectory · High urgency · Values-first intervention",
    body: "Lower engagement. Attrition risk. Intrinsically motivated.\n\nYou entered this — the job, the program, the role — because it meant something. The meaning is still there, somewhere. But something has been grinding against it long enough that you've considered walking away.\n\nHR analytics treats this as a crisis signal because people with intrinsic motivation who reach attrition intent are the hardest to re-engage.\n\nThe damage isn't motivational — it's erosive. Something has been taking from you longer than it should have."
  },
  "low+atrisk+extrinsic": {
    name: "The Exit Risk",
    tag: "Priority intervention · Short retention window · Needs immediate action",
    body: "Low engagement. Attrition intent. Extrinsically motivated.\n\nEvery HR system that sees this combination marks it as priority one.\n\nThe external motivators that kept you here have stopped working. And you've already started imagining the alternative.\n\nThis doesn't mean the decision is made. It means the window for intervention is narrow.\n\nThe organizations that retain this profile don't do it with grand gestures. They fix one specific, concrete thing fast — before the internal calculation tips the other way."
  }
};

// --- Components ---

const ProgressBar = ({ progress }: { progress: number }) => (
  <div className="fixed top-0 left-0 w-full h-[3px] bg-white/10 z-50">
    <motion.div 
      className="h-full bg-white"
      initial={{ width: 0 }}
      animate={{ width: `${progress}%` }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
    />
  </div>
);

const ScreenWrapper = ({ children, id }: { children: React.ReactNode, id: string }) => (
  <motion.div
    key={id}
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.2 }}
    className="flex flex-col items-center justify-center min-h-screen p-6 max-w-[600px] mx-auto text-center"
  >
    {children}
  </motion.div>
);

const QuestionHeader = ({ current, total }: { current: number, total: number }) => (
  <div className="absolute top-12 left-6 text-[#999999] text-xs font-mono">
    {String(current).padStart(2, '0')} / {String(total).padStart(2, '0')}
  </div>
);

const AnswerTile = ({ text, onClick, selected = false, icon }: { text: string, onClick: () => void, selected?: boolean, icon?: React.ReactNode }) => (
  <button
    onClick={onClick}
    className={`w-full p-6 mb-4 border border-white text-left transition-all duration-200 uppercase tracking-[0.1em] flex items-center gap-4 ${
      selected 
        ? 'bg-white text-black' 
        : 'hover:bg-white hover:text-black bg-transparent text-white'
    }`}
  >
    {icon && <div className="flex-shrink-0">{icon}</div>}
    <span className="flex-grow">{text}</span>
  </button>
);

const Dashboard = ({ addLog }: { addLog: (msg: string) => void }) => {
  const [responses, setResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    let unsubResponses: (() => void) | undefined;
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u && u.email === "justinclarke241@gmail.com") {
        const q = query(collection(db, "responses"), orderBy("timestamp", "desc"));
        unsubResponses = onSnapshot(q, (snapshot) => {
          setResponses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
          setLoading(false);
        }, (error) => {
          addLog(`Dashboard Snapshot Error: ${error.message}`);
          setLoading(false);
        });
      } else {
        setLoading(false);
        if (unsubResponses) {
          unsubResponses();
          unsubResponses = undefined;
        }
      }
    });
    return () => {
      unsubscribe();
      if (unsubResponses) unsubResponses();
    };
  }, [addLog]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  if (loading) return <div className="min-h-screen bg-[#0f0f0f] text-white flex items-center justify-center">Loading...</div>;

  if (responses.length === 0) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl mb-4 uppercase tracking-widest">Dashboard Ready</h1>
        <p className="text-[#999999] text-sm mb-8">No responses recorded in your Firestore database yet.</p>
        <button onClick={() => window.location.reload()} className="border border-white/20 px-6 py-3 uppercase tracking-widest text-xs hover:bg-white/10">Refresh Data</button>
      </div>
    );
  }

  const totalResponses = responses.length;
  const avgTime = totalResponses > 0 
    ? (responses.reduce((acc, r) => acc + (r.completionSeconds || 0), 0) / totalResponses).toFixed(1)
    : 0;

  const archetypeCounts = responses.reduce((acc: any, r) => {
    acc[r.archetype] = (acc[r.archetype] || 0) + 1;
    return acc;
  }, {});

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

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-start mb-12">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs uppercase tracking-widest text-green-500">Live</span>
            </div>
            <h1 className="text-3xl uppercase tracking-widest font-bold">HR Archetype — Live Results</h1>
          </div>
          <div className="text-right text-[#999999] text-xs font-mono">
            LAST UPDATED: {new Array().length === 0 ? new Date().toLocaleTimeString() : ""}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <div className="bg-white/5 p-8 border border-white/10 flex flex-col items-center justify-center">
            <div className="text-6xl font-bold mb-2">{totalResponses}</div>
            <div className="text-[#999999] uppercase tracking-widest text-sm">Total Responses</div>
          </div>
          <div className="bg-white/5 p-8 border border-white/10 flex flex-col items-center justify-center">
            <div className="text-6xl font-bold mb-2">{avgTime}s</div>
            <div className="text-[#999999] uppercase tracking-widest text-sm">Avg. Completion Time</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-12">
          {/* Archetype Distribution */}
          <div className="bg-white/5 p-8 border border-white/10">
            <h2 className="text-sm uppercase tracking-widest text-[#999999] mb-8">Archetype Distribution</h2>
            <div className="space-y-4">
              {Object.values(ARCHETYPES).map(a => {
                const count = archetypeCounts[a.name] || 0;
                const percent = totalResponses > 0 ? (count / totalResponses) * 100 : 0;
                return (
                  <div key={a.name} className="relative h-10 bg-white/5 border border-white/10">
                    <div 
                      className="absolute top-0 left-0 h-full bg-white transition-all duration-1000"
                      style={{ width: `${percent}%` }}
                    />
                    <div className="absolute inset-0 flex justify-between items-center px-4 mix-blend-difference text-white text-xs font-bold uppercase tracking-wider">
                      <span>{a.name}</span>
                      <span>{count} ({percent.toFixed(0)}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Attrition Intent */}
          <div className="bg-white/5 p-8 border border-white/10 flex flex-col items-center justify-center text-center">
            <h2 className="text-sm uppercase tracking-widest text-[#999999] mb-8">Attrition Intent</h2>
            <div className="text-8xl font-black mb-4">{attritionPercent}%</div>
            <p className="text-[#999999] max-w-[300px] uppercase tracking-widest text-sm leading-relaxed">
              Have considered quitting in the past 12 months
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          {/* Motivation Breakdown */}
          <div className="bg-white/5 p-8 border border-white/10">
            <h2 className="text-sm uppercase tracking-widest text-[#999999] mb-8">Q1 Motivation</h2>
            <div className="space-y-4">
              {["Almost always", "Often", "Sometimes", "Rarely"].map(label => {
                const count = q1Counts[label] || 0;
                const percent = totalResponses > 0 ? (count / totalResponses) * 100 : 0;
                return (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider">{label}</span>
                    <div className="flex items-center gap-4 flex-grow ml-4">
                      <div className="h-1 bg-white/10 flex-grow">
                        <div className="h-full bg-white" style={{ width: `${percent}%` }} />
                      </div>
                      <span className="text-xs font-mono w-8 text-right">{percent.toFixed(0)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Motivation Type */}
          <div className="bg-white/5 p-8 border border-white/10">
            <h2 className="text-sm uppercase tracking-widest text-[#999999] mb-8">Q6 Motivator</h2>
            <div className="space-y-4">
              {Object.keys(motivationCounts).sort((a,b) => motivationCounts[b] - motivationCounts[a]).map(label => {
                const count = motivationCounts[label];
                const percent = totalResponses > 0 ? (count / totalResponses) * 100 : 0;
                return (
                  <div key={label} className="flex flex-col gap-1">
                    <div className="flex justify-between text-[10px] uppercase tracking-widest text-[#999999]">
                      <span className="truncate max-w-[200px]">{label}</span>
                      <span>{count}</span>
                    </div>
                    <div className="h-1 bg-white/10 w-full">
                      <div className="h-full bg-white" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tracking Comfort */}
          <div className="bg-white/5 p-8 border border-white/10 flex flex-col items-center justify-center">
            <h2 className="text-sm uppercase tracking-widest text-[#999999] mb-8">Tracking Comfort</h2>
            <div className="text-6xl font-bold mb-4">{avgTracking}</div>
            <div className="flex gap-1 w-full max-w-[200px]">
              {[1,2,3,4,5].map(n => {
                const count = responses.filter(r => r.q12 === n).length;
                const percent = totalResponses > 0 ? (count / totalResponses) * 100 : 0;
                return (
                  <div key={n} className="flex-grow flex flex-col items-center gap-2">
                    <div className="w-full bg-white/10 h-20 relative">
                      <div className="absolute bottom-0 left-0 w-full bg-white" style={{ height: `${percent}%` }} />
                    </div>
                    <span className="text-[10px] text-[#999999]">{n}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Open Text Feed */}
        <div className="bg-white/5 p-8 border border-white/10">
          <h2 className="text-sm uppercase tracking-widest text-[#999999] mb-8">Live Feedback Feed</h2>
          <div className="space-y-4">
            {responses.filter(r => r.q13 && r.q13.trim()).slice(0, 10).map(r => (
              <motion.div 
                key={r.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="p-6 border border-white/10 bg-white/[0.02] text-sm leading-relaxed"
              >
                "{r.q13}"
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [view, setView] = useState<'quiz' | 'dashboard'>(window.location.pathname === '/dashboard' ? 'dashboard' : 'quiz');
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
  const [loadingResult, setLoadingResult] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorLog, setErrorLog] = useState<string[]>([]);

  const addLog = (msg: string) => {
    console.log(msg);
    setErrorLog(prev => [...prev.slice(-9), `${new Date().toLocaleTimeString()}: ${msg}`]);
  };

  const handleFirestoreError = (error: unknown, operationType: string, path: string | null) => {
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
      },
      operationType,
      path
    };
    const msg = `Firestore Error [${operationType}] on ${path}: ${errInfo.error}`;
    addLog(msg);
    throw new Error(JSON.stringify(errInfo));
  };

  // --- Logic ---

  const totalExpectedQuestions = useMemo(() => {
    // Branching logic:
    // Q4=Yes -> +1 (Q5)
    // Q6=D/E -> +1 (Q7)
    // Q6=A/B/C -> +1 (Q8)
    // Base: Q1, Q2, Q3, Q4, Q6, Q9, Q10, Q11, Q12, Q13 = 10
    // Total will be 12 for everyone (since Q6 always leads to either Q7 or Q8)
    // Plus Q5 if Q4 is Yes.
    return state.q4 === "I have" ? 13 : 12;
  }, [state.q4]);

  const currentQuestionIndex = useMemo(() => {
    const screens = ['q1', 'q2', 'q3', 'q4', 'q5', 's2', 'q6', 'q7', 'q8', 's3', 'q9', 'q10', 'q11', 'q12', 'q13'];
    const qScreens = screens.filter(s => s.startsWith('q'));
    // Filter out screens that are skipped
    const activeQScreens = qScreens.filter(s => {
      if (s === 'q5' && state.q4 !== "I have") return false;
      if (s === 'q7' && !["Meaning — doing work that actually matters", "Learning and getting better at something"].includes(state.q6)) return false;
      if (s === 'q8' && ["Meaning — doing work that actually matters", "Learning and getting better at something"].includes(state.q6)) return false;
      return true;
    });
    return activeQScreens.indexOf(screen) + 1;
  }, [screen, state.q4, state.q6]);

  const progress = (currentQuestionIndex / totalExpectedQuestions) * 100;

  useEffect(() => {
    const testConnection = async () => {
      try {
        const { getDocFromServer, doc } = await import('firebase/firestore');
        await getDocFromServer(doc(db, 'test', 'connection'));
        addLog("Firestore connection verified.");
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          addLog("CRITICAL: Firestore is offline. Check your Firebase project setup and ensure the database is created.");
        } else if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
          // This is expected if the test/connection doc doesn't exist or rules block it
          addLog("Firestore reachable (permissions restricted as expected).");
        } else {
          addLog(`Firestore connection test: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    };
    testConnection();
  }, []);

  const handleStart = () => {
    setStartTime(Date.now());
    setScreen('q1');
  };

  const handleAnswer = (key: keyof QuizState, value: any, nextScreen: string) => {
    setState(prev => ({ ...prev, [key]: value }));
    
    // Branching logic
    if (key === 'q4') {
      if (value === "I have") setScreen('q5');
      else setScreen('s2');
      return;
    }
    if (key === 'q6') {
      if (["Meaning — doing work that actually matters", "Learning and getting better at something"].includes(value)) setScreen('q7');
      else setScreen('q8');
      return;
    }

    setScreen(nextScreen);
  };

  const calculateArchetype = async () => {
    addLog("Calculating archetype...");
    setLoadingResult(true);
    
    try {
      const engagement = ["Almost always", "Often"].includes(state.q1) ? "high" : "low";
      const risk = state.q4 === "I have" ? "atrisk" : "safe";
      const motivation = ["Meaning — doing work that actually matters", "Learning and getting better at something"].includes(state.q6) ? "intrinsic" : "extrinsic";
      
      const key = `${engagement}+${risk}+${motivation}`;
      const archetypeData = ARCHETYPES[key];
      
      if (!archetypeData) {
        throw new Error(`No archetype found for key: ${key}`);
      }
      
      const archetype = archetypeData.name;
      
      const finalState = {
        ...state,
        archetype,
        timestamp: serverTimestamp(),
        completionSeconds: Math.floor((Date.now() - startTime) / 1000)
      };

      addLog("Saving to Firestore...");
      try {
        await addDoc(collection(db, "responses"), finalState);
        addLog("Saved successfully.");
      } catch (e) {
        handleFirestoreError(e, "create", "responses");
      }

      setState(prev => ({ ...prev, archetype }));
      setLoadingResult(false);
      setScreen('results');
    } catch (e) {
      addLog(`Error in calculateArchetype: ${e instanceof Error ? e.message : String(e)}`);
      // Even if saving fails, show results to the user
      const engagement = ["Almost always", "Often"].includes(state.q1) ? "high" : "low";
      const risk = state.q4 === "I have" ? "atrisk" : "safe";
      const motivation = ["Meaning — doing work that actually matters", "Learning and getting better at something"].includes(state.q6) ? "intrinsic" : "extrinsic";
      const key = `${engagement}+${risk}+${motivation}`;
      const archetype = ARCHETYPES[key]?.name || "The Purposeful Driver";
      
      setState(prev => ({ ...prev, archetype }));
      setLoadingResult(false);
      setScreen('results');
    }
  };

  const shareResult = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (view === 'dashboard') return (
    <>
      {errorLog.length > 0 && (
        <div className="fixed bottom-4 right-4 z-[100] bg-black/90 border border-white/20 p-4 max-w-[300px] text-[10px] font-mono text-red-400 pointer-events-none">
          <div className="uppercase tracking-widest text-[#999999] mb-2 border-bottom border-white/10 pb-1">System Logs</div>
          {errorLog.map((log, i) => (
            <div key={i} className="mb-1 break-words">{log}</div>
          ))}
        </div>
      )}
      <Dashboard addLog={addLog} />
    </>
  );

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white font-sans selection:bg-white selection:text-black">
      {screen !== 'welcome' && screen !== 'results' && !loadingResult && <ProgressBar progress={progress} />}
      
      <AnimatePresence mode="wait">
        {/* Debug Log Overlay (only visible if there are errors or in dev) */}
        {errorLog.length > 0 && (
          <div className="fixed bottom-4 right-4 z-[100] bg-black/90 border border-white/20 p-4 max-w-[300px] text-[10px] font-mono text-red-400 pointer-events-none">
            <div className="uppercase tracking-widest text-[#999999] mb-2 border-bottom border-white/10 pb-1">System Logs</div>
            {errorLog.map((log, i) => (
              <div key={i} className="mb-1 break-words">{log}</div>
            ))}
          </div>
        )}

        {screen === 'welcome' && (
          <ScreenWrapper id="welcome">
            <div className="text-[#999999] text-xs uppercase tracking-[0.2em] mb-8">MBA HR Analytics — Live Data Collection</div>
            <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">Most companies are already profiling their employees.</h1>
            <p className="text-xl text-[#999999] mb-8">8 questions. Find out which HR archetype you are — and what that means for how you work.</p>
            <p className="text-sm text-[#999999] mb-12">Anonymous. Takes 2 minutes. Your answers feed a live presentation.</p>
            <button 
              onClick={handleStart}
              className="bg-white text-black px-10 py-5 uppercase tracking-[0.2em] font-bold text-lg hover:scale-105 transition-transform"
            >
              Find out →
            </button>
          </ScreenWrapper>
        )}

        {screen === 'q1' && (
          <ScreenWrapper id="q1">
            <QuestionHeader current={1} total={totalExpectedQuestions} />
            <h2 className="text-3xl font-bold mb-12">How often do you feel genuinely motivated in your work or studies?</h2>
            <div className="w-full">
              <AnswerTile text="Almost always" onClick={() => handleAnswer('q1', 'Almost always', 'q2')} />
              <AnswerTile text="Often" onClick={() => handleAnswer('q1', 'Often', 'q2')} />
              <AnswerTile text="Sometimes" onClick={() => handleAnswer('q1', 'Sometimes', 'q2')} />
              <AnswerTile text="Rarely" onClick={() => handleAnswer('q1', 'Rarely', 'q2')} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q2' && (
          <ScreenWrapper id="q2">
            <QuestionHeader current={2} total={totalExpectedQuestions} />
            <h2 className="text-3xl font-bold mb-12">What's your biggest day-to-day challenge?</h2>
            <div className="w-full">
              <AnswerTile text="Staying focused / avoiding distraction" onClick={() => handleAnswer('q2', 'Staying focused / avoiding distraction', 'q3')} />
              <AnswerTile text="Managing workload and time" onClick={() => handleAnswer('q2', 'Managing workload and time', 'q3')} />
              <AnswerTile text="Pressure and stress" onClick={() => handleAnswer('q2', 'Pressure and stress', 'q3')} />
              <AnswerTile text="Low interest in the work itself" onClick={() => handleAnswer('q2', 'Low interest in the work itself', 'q3')} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q3' && (
          <ScreenWrapper id="q3">
            <QuestionHeader current={3} total={totalExpectedQuestions} />
            <h2 className="text-3xl font-bold mb-12">On a typical day, how many hours of genuinely productive work do you get in?</h2>
            <div className="w-full">
              <AnswerTile text="Less than 2 hours" onClick={() => handleAnswer('q3', 'Less than 2 hours', 's1')} />
              <AnswerTile text="2–4 hours" onClick={() => handleAnswer('q3', '2–4 hours', 's1')} />
              <AnswerTile text="4–6 hours" onClick={() => handleAnswer('q3', '4–6 hours', 's1')} />
              <AnswerTile text="6+ hours" onClick={() => handleAnswer('q3', '6+ hours', 's1')} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 's1' && (
          <ScreenWrapper id="s1">
            <div className="text-[#999999] text-xs uppercase tracking-[0.2em] mb-8">DATA POINT</div>
            <p className="text-2xl italic leading-relaxed max-w-[400px] mb-12">
              "Three questions in. A real HR system has already assigned you a risk score based on exactly what you just answered. Motivation frequency. Challenge type. Output hours. The next questions determine which archetype you land on."
            </p>
            <button onClick={() => setScreen('q4')} className="bg-white text-black px-10 py-5 uppercase tracking-[0.2em] font-bold">Continue →</button>
          </ScreenWrapper>
        )}

        {screen === 'q4' && (
          <ScreenWrapper id="q4">
            <QuestionHeader current={4} total={totalExpectedQuestions} />
            <h2 className="text-3xl font-bold mb-12">Have you seriously considered quitting something — a job, course, or program — in the past 12 months?</h2>
            <div className="grid grid-cols-2 gap-4 w-full">
              <AnswerTile text="I have" onClick={() => handleAnswer('q4', 'I have', 'q5')} />
              <AnswerTile text="I haven't" onClick={() => handleAnswer('q4', 'I haven\'t', 's2')} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q5' && (
          <ScreenWrapper id="q5">
            <QuestionHeader current={5} total={totalExpectedQuestions} />
            <h2 className="text-3xl font-bold mb-12">What was mainly driving it?</h2>
            <div className="w-full">
              <AnswerTile text="The pressure became unsustainable" onClick={() => handleAnswer('q5', 'The pressure became unsustainable', 's2')} />
              <AnswerTile text="I felt unseen or unsupported" onClick={() => handleAnswer('q5', 'I felt unseen or unsupported', 's2')} />
              <AnswerTile text="No growth or forward movement" onClick={() => handleAnswer('q5', 'No growth or forward movement', 's2')} />
              <AnswerTile text="What I signed up for wasn't what I got" onClick={() => handleAnswer('q5', 'What I signed up for wasn\'t what I got', 's2')} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 's2' && (
          <ScreenWrapper id="s2">
            <div className="text-[#999999] text-xs uppercase tracking-[0.2em] mb-8">DATA POINT</div>
            <p className="text-2xl italic leading-relaxed max-w-[400px] mb-12">
              "Attrition intent is the most expensive metric in HR analytics. Replacing one employee costs between 50% and 200% of their annual salary. Most companies don't see it coming until the resignation letter arrives. Predictive models catch it an average of 6 months earlier."
            </p>
            <button onClick={() => setScreen('q6')} className="bg-white text-black px-10 py-5 uppercase tracking-[0.2em] font-bold">Continue →</button>
          </ScreenWrapper>
        )}

        {screen === 'q6' && (
          <ScreenWrapper id="q6">
            <QuestionHeader current={state.q4 === "I have" ? 6 : 5} total={totalExpectedQuestions} />
            <h2 className="text-3xl font-bold mb-12">What motivates you most right now?</h2>
            <div className="w-full">
              <AnswerTile text="Hitting goals / winning" onClick={() => handleAnswer('q6', 'Hitting goals / winning', 'q8')} />
              <AnswerTile text="Being recognized for my work" onClick={() => handleAnswer('q6', 'Being recognized for my work', 'q8')} />
              <AnswerTile text="Financial reward or grades" onClick={() => handleAnswer('q6', 'Financial reward or grades', 'q8')} />
              <AnswerTile text="Meaning — doing work that actually matters" onClick={() => handleAnswer('q6', 'Meaning — doing work that actually matters', 'q7')} />
              <AnswerTile text="Learning and getting better at something" onClick={() => handleAnswer('q6', 'Learning and getting better at something', 'q7')} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q7' && (
          <ScreenWrapper id="q7">
            <QuestionHeader current={state.q4 === "I have" ? 7 : 6} total={totalExpectedQuestions} />
            <h2 className="text-3xl font-bold mb-12">Right now do you care more about growing as a person, or doing work that has real impact?</h2>
            <div className="w-full">
              <AnswerTile text="Growing as a person" onClick={() => handleAnswer('q7', 'Growing as a person', 's3')} />
              <AnswerTile text="Doing work that has real impact" onClick={() => handleAnswer('q7', 'Doing work that has real impact', 's3')} />
              <AnswerTile text="Both equally" onClick={() => handleAnswer('q7', 'Both equally', 's3')} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q8' && (
          <ScreenWrapper id="q8">
            <QuestionHeader current={state.q4 === "I have" ? 7 : 6} total={totalExpectedQuestions} />
            <h2 className="text-3xl font-bold mb-12">How do you prefer your rewards?</h2>
            <div className="w-full">
              <AnswerTile text="Fast — I want to see results quickly" onClick={() => handleAnswer('q8', 'Fast — I want to see results quickly', 's3')} />
              <AnswerTile text="Long-term — I can wait for something bigger" onClick={() => handleAnswer('q8', 'Long-term — I can wait for something bigger', 's3')} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 's3' && (
          <ScreenWrapper id="s3">
            <div className="text-[#999999] text-xs uppercase tracking-[0.2em] mb-8">DATA POINT</div>
            <p className="text-2xl italic leading-relaxed max-w-[400px] mb-12">
              "Motivation type predicts how someone responds to pressure, feedback, and change more accurately than any performance score. It also determines how a company should manage, reward, and retain you. Last question before your archetype is revealed."
            </p>
            <button onClick={() => setScreen('q9')} className="bg-white text-black px-10 py-5 uppercase tracking-[0.2em] font-bold">Continue →</button>
          </ScreenWrapper>
        )}

        {screen === 'q9' && (
          <ScreenWrapper id="q9">
            <QuestionHeader current={state.q4 === "I have" ? 9 : 8} total={totalExpectedQuestions} />
            <h2 className="text-3xl font-bold mb-12">When do you actually perform at your best?</h2>
            <div className="grid grid-cols-2 gap-4 w-full">
              <button onClick={() => handleAnswer('q9', 'Under pressure', 'q10')} className="border border-white p-8 flex flex-col items-center gap-4 hover:bg-white hover:text-black transition-colors uppercase tracking-widest text-xs">
                <Zap size={32} />
                <span>Under pressure<br/><span className="opacity-50 lowercase">deadlines activate me</span></span>
              </button>
              <button onClick={() => handleAnswer('q9', 'With structure', 'q10')} className="border border-white p-8 flex flex-col items-center gap-4 hover:bg-white hover:text-black transition-colors uppercase tracking-widest text-xs">
                <ClipboardList size={32} />
                <span>With structure<br/><span className="opacity-50 lowercase">I need a clear system</span></span>
              </button>
              <button onClick={() => handleAnswer('q9', 'When I\'m curious', 'q10')} className="border border-white p-8 flex flex-col items-center gap-4 hover:bg-white hover:text-black transition-colors uppercase tracking-widest text-xs">
                <Search size={32} />
                <span>When I'm curious<br/><span className="opacity-50 lowercase">interest drives output</span></span>
              </button>
              <button onClick={() => handleAnswer('q9', 'When I\'m rested', 'q10')} className="border border-white p-8 flex flex-col items-center gap-4 hover:bg-white hover:text-black transition-colors uppercase tracking-widest text-xs">
                <Battery size={32} />
                <span>When I'm rested<br/><span className="opacity-50 lowercase">recovery is my fuel</span></span>
              </button>
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q10' && (
          <ScreenWrapper id="q10">
            <QuestionHeader current={state.q4 === "I have" ? 10 : 9} total={totalExpectedQuestions} />
            <h2 className="text-2xl font-bold mb-8">Drag to rank what impacts your performance most. Most important at top.</h2>
            <Reorder.Group axis="y" values={state.q10} onReorder={(newOrder) => setState(prev => ({ ...prev, q10: newOrder }))} className="w-full space-y-2 mb-8">
              {state.q10.map(item => (
                <Reorder.Item key={item} value={item} className="p-4 border border-white bg-[#0f0f0f] flex items-center gap-4 cursor-grab active:cursor-grabbing">
                  <GripVertical size={20} className="text-[#999999]" />
                  <span className="uppercase tracking-widest text-sm">{item}</span>
                </Reorder.Item>
              ))}
            </Reorder.Group>
            <button onClick={() => setScreen('q11')} className="bg-white text-black px-10 py-5 uppercase tracking-[0.2em] font-bold w-full">Lock in ranking →</button>
          </ScreenWrapper>
        )}

        {screen === 'q11' && (
          <ScreenWrapper id="q11">
            <QuestionHeader current={state.q4 === "I have" ? 11 : 10} total={totalExpectedQuestions} />
            <h2 className="text-2xl font-bold mb-8">How true was each of these in the last month?</h2>
            <div className="w-full space-y-8 mb-12">
              {[
                "My output matched my effort",
                "I had enough time to do good work",
                "I felt stretched but not overwhelmed"
              ].map(row => (
                <div key={row} className="text-left">
                  <div className="text-xs uppercase tracking-widest text-[#999999] mb-4">{row}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {["Rarely", "Sometimes", "Often"].map(col => (
                      <button
                        key={col}
                        onClick={() => setState(prev => ({ ...prev, q11: { ...prev.q11, [row]: col } }))}
                        className={`p-3 border border-white text-[10px] uppercase tracking-widest transition-colors ${
                          state.q11[row] === col ? 'bg-white text-black' : 'hover:bg-white/10'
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
              onClick={() => setScreen('q12')} 
              className={`bg-white text-black px-10 py-5 uppercase tracking-[0.2em] font-bold w-full ${Object.keys(state.q11).length < 3 ? 'opacity-50' : ''}`}
            >
              Continue →
            </button>
          </ScreenWrapper>
        )}

        {screen === 'q12' && (
          <ScreenWrapper id="q12">
            <QuestionHeader current={state.q4 === "I have" ? 12 : 11} total={totalExpectedQuestions} />
            <h2 className="text-2xl font-bold mb-2">How comfortable are you with employers tracking your productivity?</h2>
            <p className="text-xs text-[#999999] mb-12">(keystrokes, time on tasks, output data)</p>
            <div className="flex justify-between w-full mb-8">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  onClick={() => setState(prev => ({ ...prev, q12: n }))}
                  className={`w-16 h-16 border border-white flex items-center justify-center text-xl font-bold transition-colors ${
                    state.q12 === n ? 'bg-white text-black' : 'hover:bg-white/10'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex justify-between w-full text-[10px] uppercase tracking-widest text-[#999999] mb-12">
              <span>Hard no</span>
              <span>Completely fine</span>
            </div>
            <button 
              disabled={state.q12 === 0}
              onClick={() => setScreen('q13')} 
              className={`bg-white text-black px-10 py-5 uppercase tracking-[0.2em] font-bold w-full ${state.q12 === 0 ? 'opacity-50' : ''}`}
            >
              Continue →
            </button>
          </ScreenWrapper>
        )}

        {screen === 'q13' && (
          <ScreenWrapper id="q13">
            <QuestionHeader current={state.q4 === "I have" ? 13 : 12} total={totalExpectedQuestions} />
            <h2 className="text-2xl font-bold mb-8">One thing that would genuinely change your performance or motivation right now:</h2>
            <textarea
              className="w-full h-40 bg-transparent border border-white p-4 text-white placeholder:text-[#444444] mb-8 outline-none focus:border-white/50"
              placeholder="Be honest — this is anonymous and the most interesting answer in the form."
              value={state.q13}
              onChange={(e) => setState(prev => ({ ...prev, q13: e.target.value }))}
            />
            <button onClick={calculateArchetype} className="bg-white text-black px-10 py-5 uppercase tracking-[0.2em] font-bold w-full mb-4">Submit →</button>
            <button onClick={calculateArchetype} className="text-[#999999] text-xs uppercase tracking-widest hover:text-white transition-colors">Skip this →</button>
          </ScreenWrapper>
        )}

        {loadingResult && (
          <ScreenWrapper id="loading">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 border-2 border-white border-t-transparent rounded-full mb-8"
            />
            <h2 className="text-2xl font-bold uppercase tracking-widest">Calculating your archetype...</h2>
          </ScreenWrapper>
        )}

        {screen === 'results' && state.archetype && (
          <ScreenWrapper id="results">
            <div className="text-[#999999] text-xs uppercase tracking-[0.2em] mb-4">YOUR HR ARCHETYPE</div>
            <h1 className="text-4xl font-bold mb-2">{state.archetype}</h1>
            <div className="text-[#999999] text-sm uppercase tracking-widest mb-8">{ARCHETYPES[Object.keys(ARCHETYPES).find(k => ARCHETYPES[k].name === state.archetype)!].tag}</div>
            <div className="w-full h-[1px] bg-white/20 mb-8" />
            <div className="text-lg leading-[1.8] text-left mb-12">
              <Markdown>{ARCHETYPES[Object.keys(ARCHETYPES).find(k => ARCHETYPES[k].name === state.archetype)!].body}</Markdown>
            </div>
            <div className="text-[#999999] text-xs mb-12">Your response has been recorded anonymously for the class presentation.</div>
            
            <div className="flex flex-col items-center gap-4">
              <div className="text-xs uppercase tracking-widest text-[#999999]">Share your result:</div>
              <button 
                onClick={shareResult}
                className="flex items-center gap-2 border border-white px-6 py-3 uppercase tracking-widest text-xs hover:bg-white hover:text-black transition-all"
              >
                {copied ? <Check size={16} /> : <Share2 size={16} />}
                <span>{copied ? 'Link copied ✓' : 'Copy Link'}</span>
              </button>
            </div>
          </ScreenWrapper>
        )}
      </AnimatePresence>
    </div>
  );
}
