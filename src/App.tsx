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
  ArrowDown, 
  Layout, 
  Layers, 
  AlertTriangle, 
  Lock, 
  Users, 
  Activity, 
  Home, 
  BarChart3, 
  ShieldAlert, 
  Gauge, 
  Eye, 
  UserCircle, 
  MessageSquare, 
  Download, 
  ExternalLink, 
  Maximize2, 
  Minimize2, 
  Clock, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle, 
  MoreVertical, 
  Trash2, 
  X,
  FileText,
  Menu,
  CheckCircle2
} from 'lucide-react';
import { db } from './firebase';
import { collection, addDoc, serverTimestamp, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { Archetype, QuizState } from './types';
import Markdown from 'react-markdown';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  PieChart,
  Pie,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  Cell
} from 'recharts';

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
  const [activePanel, setActivePanel] = useState('overview');
  const [presentationMode, setPresentationMode] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "responses"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setResponses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      console.error(`Dashboard Snapshot Error: ${error.message}`);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Presentation Mode Keyboard Navigation
  useEffect(() => {
    if (!presentationMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresentationMode(false);
      const panels = ['overview', 'archetypes', 'risk', 'performance', 'trust', 'demographics', 'live'];
      const currentIndex = panels.indexOf(activePanel);
      if (e.key === 'ArrowRight') {
        setActivePanel(panels[(currentIndex + 1) % panels.length]);
      } else if (e.key === 'ArrowLeft') {
        setActivePanel(panels[(currentIndex - 1 + panels.length) % panels.length]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [presentationMode, activePanel]);

  const exportCSV = () => {
    if (responses.length === 0) return;
    
    const headers = [
      "ID", "Timestamp", "Archetype", "Engagement", "Risk", "Motivation", "Confidence", "Overload", 
      "Age", "Gender", "Experience", "Work Context", "Manager Quality", "Work Mode", "Feedback"
    ];
    
    const rows = responses.map(r => [
      r.id,
      r.timestamp?.toDate ? r.timestamp.toDate().toISOString() : '',
      r.archetype,
      r.engagementIndex,
      r.attritionRiskScore,
      r.motivationScore,
      r.confidenceScore,
      r.overloadIndex,
      r.demographics?.age || '',
      r.demographics?.gender || '',
      r.demographics?.experience || '',
      r.workContext || '',
      r.managerQuality || '',
      r.workMode || '',
      `"${(r.q13 || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `workforce_intelligence_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPresentationNotes = () => {
    if (responses.length === 0) return;

    const total = responses.length;
    const atRisk = responses.filter(r => r.q4 === "I have").length;
    const riskPercent = Math.round((atRisk / total) * 100);

    const archetypes = responses.reduce((acc: any, r) => {
      acc[r.archetype] = (acc[r.archetype] || 0) + 1;
      return acc;
    }, {});
    const topArchetype = Object.entries(archetypes).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'N/A';

    const burnoutSignals = responses.filter(r => 
      r.engagementIndex >= 5 && 
      r.q11["I had enough time to do good work"] === "Rarely" &&
      r.q10[0] === "Workload level"
    );
    const burnoutPercent = Math.round((burnoutSignals.length / total) * 100);

    const q5Counts = responses.filter(r => r.q4 === "I have").reduce((acc: any, r) => {
      if (r.q5) acc[r.q5] = (acc[r.q5] || 0) + 1;
      return acc;
    }, {});
    const topQ5 = Object.entries(q5Counts).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'N/A';

    const content = `
WORKFORCE INTELLIGENCE - PRESENTATION NOTES
Date: ${new Date().toLocaleDateString()}
--------------------------------------------------

KEY METRICS:
- Total Responses: ${total}
- Dominant Archetype: ${topArchetype}
- Attrition Risk: ${riskPercent}% of the cohort has considered quitting in the last 12 months.
- Silent Burnout: ${burnoutPercent}% are highly engaged but structurally overloaded.

CRITICAL FINDINGS:
- The primary driver for those at risk of leaving is: "${topQ5}".
- Focus retention efforts on the ${topArchetype} cohort, as they represent the largest segment of your workforce.

RECOMMENDED TALKING POINTS:
1. "We have collected data from ${total} individuals, giving us a clear picture of our organizational health."
2. "Our most pressing issue is that ${riskPercent}% of our workforce is a flight risk, primarily due to '${topQ5}'."
3. "We must also watch out for our top performers: ${burnoutPercent}% are showing signs of silent burnout—they are engaged but lack the time to do good work."
    `.trim();

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `presentation_notes_${new Date().toISOString().split('T')[0]}.txt`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) return (
    <div className="min-h-screen bg-black flex flex-col p-12">
      <div className="w-64 h-8 bg-white/5 animate-pulse mb-12 rounded-sm" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="h-40 bg-white/5 animate-pulse rounded-sm" />
        <div className="h-40 bg-white/5 animate-pulse rounded-sm" />
        <div className="h-40 bg-white/5 animate-pulse rounded-sm" />
      </div>
      <div className="h-96 bg-white/5 animate-pulse mt-8 rounded-sm" />
    </div>
  );

  const navItems = [
    { id: 'overview', label: 'Overview', icon: <Home size={14} /> },
    { id: 'archetypes', label: 'Archetype Analysis', icon: <Layers size={14} /> },
    { id: 'risk', label: 'Risk Intelligence', icon: <ShieldAlert size={14} /> },
    { id: 'performance', label: 'Performance Drivers', icon: <Gauge size={14} /> },
    { id: 'trust', label: 'Tracking & Trust', icon: <Lock size={14} /> },
    { id: 'demographics', label: 'Demographics', icon: <Users size={14} /> },
    { id: 'live', label: 'Live Feed', icon: <Activity size={14} /> },
  ];

  return (
    <div className={`min-h-screen bg-black text-white font-sans tracking-tight-custom flex ${presentationMode ? 'overflow-hidden' : ''}`}>
      {/* Sidebar */}
      {!presentationMode && (
        <div className="w-[220px] h-screen fixed left-0 top-0 border-r border-white/10 bg-[#050505] flex flex-col z-50">
          <div className="p-6 border-b border-white/10">
            <div className="text-[10px] uppercase tracking-[0.4em] text-white/40 mb-1">Intelligence System</div>
            <div className="text-xs font-bold uppercase tracking-[0.2em]">Workforce Intelligence</div>
          </div>
          
          <nav className="flex-grow py-6 px-3 space-y-1">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => setActivePanel(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left text-[11px] uppercase tracking-widest transition-all rounded-sm ${
                  activePanel === item.id 
                    ? 'bg-white text-black font-bold' 
                    : 'text-white/60 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.icon}
                <span className="leading-tight">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="p-6 border-t border-white/10 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                <span className="text-[9px] uppercase tracking-widest text-white/40">Live</span>
              </div>
              <span className="text-xs font-mono">{responses.length}</span>
            </div>
            
            <div className="space-y-2">
              <button 
                onClick={onManageEntries}
                className="w-full text-left text-[9px] uppercase tracking-widest text-white/40 hover:text-white flex items-center justify-between group"
              >
                Manage Entries <ExternalLink size={10} className="opacity-0 group-hover:opacity-100 transition-all" />
              </button>
              <button 
                onClick={exportCSV}
                className="w-full text-left text-[9px] uppercase tracking-widest text-white/40 hover:text-white flex items-center justify-between group"
              >
                Export CSV <Download size={10} className="opacity-0 group-hover:opacity-100 transition-all" />
              </button>
              <button 
                onClick={exportPresentationNotes}
                className="w-full text-left text-[9px] uppercase tracking-widest text-white/40 hover:text-white flex items-center justify-between group"
              >
                Export Notes <FileText size={10} className="opacity-0 group-hover:opacity-100 transition-all" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className={`flex-grow ${!presentationMode ? 'ml-[220px]' : ''} h-screen overflow-y-auto relative`}>
        {/* Top Bar */}
        {!presentationMode && (
          <div className="sticky top-0 w-full h-16 border-b border-white/10 bg-black/80 backdrop-blur-md z-40 px-8 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h2 className="text-xs uppercase tracking-[0.3em] font-bold text-white/80">
                {navItems.find(n => n.id === activePanel)?.label}
              </h2>
              <div className="h-4 w-[1px] bg-white/10" />
              <span className="text-[10px] uppercase tracking-widest text-white/40">
                N={responses.length} Responses
              </span>
            </div>
            <button 
              onClick={() => setPresentationMode(true)}
              className="flex items-center gap-2 text-[9px] uppercase tracking-widest border border-white/10 px-3 py-1.5 hover:bg-white/5 transition-all"
            >
              <Maximize2 size={12} />
              Presentation Mode
            </button>
          </div>
        )}

        {/* Presentation Indicator */}
        {presentationMode && (
          <div className="fixed top-8 right-8 z-[100] flex items-center gap-4">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 rounded-full flex items-center gap-3">
              <span className="text-[9px] uppercase tracking-widest text-white/60">Presentation Mode</span>
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              <button onClick={() => setPresentationMode(false)} className="hover:text-red-500 transition-colors">
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Panel Content */}
        <div className={`p-8 md:p-12 max-w-7xl mx-auto ${presentationMode ? 'scale-110 origin-top transition-transform duration-700' : ''}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activePanel}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              {activePanel === 'overview' && <OverviewPanel responses={responses} />}
              {activePanel === 'archetypes' && <ArchetypePanel responses={responses} />}
              {activePanel === 'risk' && <RiskPanel responses={responses} />}
              {activePanel === 'performance' && <PerformancePanel responses={responses} />}
              {activePanel === 'trust' && <TrustPanel responses={responses} />}
              {activePanel === 'demographics' && <DemographicsPanel responses={responses} />}
              {activePanel === 'live' && <LiveFeedPanel responses={responses} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

// --- Dashboard Panels ---

const PanelHeader = ({ title, subtitle }: { title: string, subtitle: string }) => (
  <div className="mb-12">
    <div className="flex items-center gap-3 mb-4">
      <div className="h-[1px] w-8 bg-white/20" />
      <span className="text-[10px] uppercase tracking-[0.4em] text-white/40">{subtitle}</span>
    </div>
    <h1 className="text-4xl md:text-5xl font-serif text-white">{title}</h1>
    <div className="mt-4 text-[9px] font-mono text-white/20 uppercase tracking-widest">
      Last Updated: {new Date().toLocaleTimeString()} // System_Live
    </div>
  </div>
);

const StatCard = ({ label, value, icon, color = "text-white" }: { label: string, value: any, icon: React.ReactNode, color?: string }) => (
  <div className="bg-white/5 border border-white/10 p-6 flex flex-col items-center justify-center text-center">
    <div className="text-white/20 mb-3">{icon}</div>
    <div className={`text-4xl font-serif mb-2 ${color}`}>{value}</div>
    <div className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold">{label}</div>
  </div>
);

const SplitBar = ({ label, leftLabel, rightLabel, leftValue, total }: { label: string, leftLabel: string, rightLabel: string, leftValue: number, total: number }) => {
  const leftPercent = total > 0 ? (leftValue / total) * 100 : 50;
  return (
    <div className="space-y-4">
      <div className="text-[9px] uppercase tracking-widest text-white/60 text-center">{label}</div>
      <div className="flex justify-between text-[8px] uppercase tracking-widest text-white/40">
        <span>{leftLabel}</span>
        <span>{rightLabel}</span>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden flex">
        <div className="h-full bg-white transition-all duration-1000" style={{ width: `${leftPercent}%` }} />
        <div className="h-full bg-white/20 transition-all duration-1000" style={{ width: `${100 - leftPercent}%` }} />
      </div>
      <div className="flex justify-between text-[10px] font-mono">
        <span>{Math.round(leftPercent)}%</span>
        <span>{Math.round(100 - leftPercent)}%</span>
      </div>
    </div>
  );
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-black border border-white/20 p-3 backdrop-blur-md">
        <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">{label}</p>
        <p className="text-sm font-serif text-white">{payload[0].value}{typeof payload[0].value === 'number' && payload[0].unit ? payload[0].unit : ''}</p>
      </div>
    );
  }
  return null;
};

const RiskGauge = ({ value }: { value: number }) => {
  const data = [
    { name: 'Risk', value: value, fill: value > 60 ? '#ef4444' : value > 30 ? '#f97316' : '#ffffff' },
    { name: 'Remaining', value: 100 - value, fill: '#ffffff05' },
  ];

  return (
    <div className="h-48 w-full relative flex items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="80%"
            startAngle={180}
            endAngle={0}
            innerRadius={60}
            outerRadius={80}
            paddingAngle={0}
            dataKey="value"
            stroke="none"
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute bottom-[20%] text-center">
        <div className={`text-4xl font-serif ${value > 60 ? 'text-red-500' : value > 30 ? 'text-orange-500' : 'text-white'}`}>{value}%</div>
        <div className="text-[8px] uppercase tracking-widest text-white/40">Risk Level</div>
      </div>
    </div>
  );
};

const OverviewPanel = ({ responses }: { responses: any[] }) => {
  const total = responses.length;
  const avgEngagement = total > 0 ? (responses.reduce((acc, r) => acc + (r.engagementIndex || 0), 0) / total).toFixed(1) : 0;
  const avgRisk = total > 0 ? (responses.reduce((acc, r) => acc + (r.attritionRiskScore || 0), 0) / total).toFixed(1) : 0;
  const avgTime = total > 0 ? (responses.reduce((acc, r) => acc + (r.completionSeconds || 0), 0) / total).toFixed(0) : 0;

  // Critical Finding Logic
  const burnoutRate = total > 0 ? Math.round((responses.filter(r => r.burnoutRisk).length / total) * 100) : 0;
  const highRiskArchetype = Object.values(ARCHETYPES).map(a => {
    const archRes = responses.filter(r => r.archetype === a.name);
    const risk = archRes.length > 0 ? (archRes.filter(r => r.q4 === "I have").length / archRes.length) : 0;
    return { name: a.name, risk };
  }).sort((a, b) => b.risk - a.risk)[0];

  return (
    <div>
      <PanelHeader title="Executive Summary" subtitle="Overview" />
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
        <StatCard label="Total Responses" value={total} icon={<Users size={16} />} />
        <StatCard label="Attrition Risk %" value={`${avgRisk}%`} icon={<ShieldAlert size={16} />} color="text-red-500" />
        <StatCard label="Avg Engagement Index" value={avgEngagement} icon={<Activity size={16} />} color="text-blue-400" />
        <StatCard label="Avg Completion Time" value={`${avgTime}s`} icon={<Clock size={16} />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white/5 border border-white/10 p-8">
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Cohort Snapshot</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <SplitBar label="Motivation Driver" leftLabel="Intrinsic" rightLabel="Extrinsic" 
                leftValue={responses.filter(r => ["Meaning - doing work that actually matters", "Learning and getting better at something"].includes(r.q6)).length} 
                total={total} 
              />
              <SplitBar label="Retention Status" leftLabel="Stable" rightLabel="At Risk" 
                leftValue={responses.filter(r => r.q4 === "I haven't").length} 
                total={total} 
              />
              <SplitBar label="Work Mode" leftLabel="Remote/Hybrid" rightLabel="On-site" 
                leftValue={responses.filter(r => r.workMode !== "Fully on-site").length} 
                total={total} 
              />
              <SplitBar label="Manager Trust" leftLabel="High" rightLabel="Low/Neutral" 
                leftValue={responses.filter(r => r.managerQuality >= 4).length} 
                total={total} 
              />
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 p-8">
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Archetype Distribution</h3>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={Object.values(ARCHETYPES).map(a => {
                  const count = responses.filter(r => r.archetype === a.name).length;
                  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
                  return { name: a.name, value: percent };
                })}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#ffffff40', fontSize: 6, angle: -45, textAnchor: 'end' }}
                    interval={0}
                  />
                  <YAxis hide domain={[0, 100]} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: '#ffffff05' }} />
                  <Bar dataKey="value" fill="#ffffff" radius={[2, 2, 0, 0]} barSize={15} unit="%" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-8 flex flex-col">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Most Critical Finding</h3>
          <div className="flex-grow flex flex-col items-center justify-center text-center">
            {burnoutRate > 20 ? (
              <>
                <AlertCircle size={48} className="text-red-500 mb-6 animate-pulse" />
                <div className="text-2xl font-serif mb-4">Silent Burnout Alert</div>
                <p className="text-xs text-white/60 leading-relaxed uppercase tracking-widest">
                  {burnoutRate}% of high performers show signs of workload misalignment. This is a leading indicator for attrition in the next 90 days.
                </p>
              </>
            ) : highRiskArchetype && highRiskArchetype.risk > 0.4 ? (
              <>
                <ShieldAlert size={48} className="text-orange-500 mb-6" />
                <div className="text-2xl font-serif mb-4">Archetype Risk</div>
                <p className="text-xs text-white/60 leading-relaxed uppercase tracking-widest">
                  {highRiskArchetype.name} cohort shows {Math.round(highRiskArchetype.risk * 100)}% attrition intent. Targeted retention strategies required.
                </p>
              </>
            ) : (
              <>
                <CheckCircle2 size={48} className="text-green-500 mb-6 opacity-50" />
                <div className="text-2xl font-serif mb-4">System Stable</div>
                <p className="text-xs text-white/60 leading-relaxed uppercase tracking-widest">
                  No immediate critical risks detected. Engagement levels are within normal variance.
                </p>
              </>
            )}
          </div>
          <div className="mt-8 pt-8 border-t border-white/5">
            <div className="text-[8px] uppercase tracking-widest text-white/20 mb-2">Recommendation</div>
            <div className="text-[10px] text-white/60 italic leading-relaxed">
              {burnoutRate > 20 ? "Review workload distribution for 'Purposeful Drivers'." : "Monitor 'The Disengaged Passenger' sentiment."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ArchetypePanel = ({ responses }: { responses: any[] }) => {
  const total = responses.length;
  
  const workContextData = Object.values(ARCHETYPES).map(a => {
    const archRes = responses.filter(r => r.archetype === a.name);
    const focusedCount = archRes.filter(r => r.workContext === "Deep focused work").length;
    const percent = archRes.length > 0 ? Math.round((focusedCount / archRes.length) * 100) : 0;
    return { name: a.name, value: percent };
  });

  const confidenceBuckets = [
    { name: '25%', value: responses.filter(r => (r.confidenceScore || 0) <= 25).length },
    { name: '50%', value: responses.filter(r => (r.confidenceScore || 0) > 25 && (r.confidenceScore || 0) <= 50).length },
    { name: '75%', value: responses.filter(r => (r.confidenceScore || 0) > 50 && (r.confidenceScore || 0) <= 75).length },
    { name: '100%', value: responses.filter(r => (r.confidenceScore || 0) > 75).length },
  ];

  const managerData = responses.filter(r => r.managerQuality);
  const managerRatings = ["Largely absent or ineffective", "Inconsistent or unpredictable", "Hands-off but fair", "Highly supportive and present"];
  
  // Simple correlation calculation: manager rating (1-4) vs attrition risk (0/1)
  const calculateCorrelation = () => {
    if (managerData.length < 2) return 0;
    const x = managerData.map(r => managerRatings.indexOf(r.managerQuality) + 1);
    const y = managerData.map(r => r.q4 === "I have" ? 1 : 0);
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((a, b, i) => a + b * y[i], 0);
    const sumX2 = x.reduce((a, b) => a + b * b, 0);
    const sumY2 = y.reduce((a, b) => a + b * b, 0);
    const num = n * sumXY - sumX * sumY;
    const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    return den === 0 ? 0 : (num / den).toFixed(2);
  };

  const correlation = calculateCorrelation();

  return (
    <div className="space-y-12">
      <PanelHeader title="Archetype Analysis" subtitle="Deep Dive" />
      
      <div className="bg-white/5 border border-white/10 p-8">
        <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Archetype × Attrition Matrix</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[9px] uppercase tracking-widest text-white/20 border-b border-white/10">
                <th className="pb-4">Archetype</th>
                <th className="pb-4">Sample Size</th>
                <th className="pb-4">Attrition Intent</th>
                <th className="pb-4">Risk Level</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {Object.values(ARCHETYPES).map(a => {
                const archResponses = responses.filter(r => r.archetype === a.name);
                const atRisk = archResponses.filter(r => r.q4 === "I have").length;
                const riskPercent = archResponses.length > 0 ? Math.round((atRisk / archResponses.length) * 100) : 0;
                return (
                  <tr key={a.name} className="border-b border-white/5 hover:bg-white/[0.02] transition-all">
                    <td className="py-4 font-bold uppercase tracking-tight-custom">{a.name}</td>
                    <td className="py-4 font-mono text-white/40">{archResponses.length}</td>
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-1 w-24 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-white" style={{ width: `${riskPercent}%` }} />
                        </div>
                        <span className="font-mono">{riskPercent}%</span>
                      </div>
                    </td>
                    <td className="py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[8px] uppercase tracking-widest font-bold ${
                        riskPercent > 60 ? 'bg-red-500/20 text-red-500' : 
                        riskPercent > 30 ? 'bg-orange-500/20 text-orange-500' : 
                        'bg-green-500/20 text-green-500'
                      }`}>
                        {riskPercent > 60 ? 'Critical' : riskPercent > 30 ? 'Elevated' : 'Low'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 p-8">
        <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Archetype × Work Context (% Deep Work)</h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={workContextData} layout="vertical" margin={{ left: 40, right: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
              <XAxis type="number" hide domain={[0, 100]} />
              <YAxis 
                dataKey="name" 
                type="category" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#ffffff40', fontSize: 8, textAnchor: 'end' }}
                width={100}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#ffffff05' }} />
              <Bar dataKey="value" fill="#ffffff" radius={[0, 2, 2, 0]} barSize={12} unit="%" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
 const RiskPanel = ({ responses }: { responses: any[] }) => {
  const total = responses.length;
  if (total === 0) return <div className="p-20 text-center text-white/20 uppercase tracking-widest">No data available</div>;

  const atRiskResponses = responses.filter(r => r.q4 === "I have");
  const riskPercent = Math.round((atRiskResponses.length / total) * 100);

  // Q5 breakdown for at-risk
  const q5Counts = atRiskResponses.reduce((acc: any, r) => {
    if (r.q5) acc[r.q5] = (acc[r.q5] || 0) + 1;
    return acc;
  }, {});
  const q5Data = Object.entries(q5Counts)
    .map(([name, count]: any) => ({ name, value: Math.round((count / atRiskResponses.length) * 100) }))
    .sort((a, b) => b.value - a.value);
  const topQ5 = q5Data[0]?.name || "N/A";

  // Matrix Data
  const matrix = {
    urgentFix: responses.filter(r => r.attritionRiskScore >= 4 && r.engagementIndex >= 5),
    exitRisk: responses.filter(r => r.attritionRiskScore >= 4 && r.engagementIndex < 5),
    retain: responses.filter(r => r.attritionRiskScore < 4 && r.engagementIndex >= 5),
    monitor: responses.filter(r => r.attritionRiskScore < 4 && r.engagementIndex < 5),
  };

  const getTopArchetypes = (res: any[]) => {
    const counts = res.reduce((acc: any, r) => {
      acc[r.archetype] = (acc[r.archetype] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).sort(([, a]: any, [, b]: any) => b - a).slice(0, 2).map(([n]) => n).join(", ");
  };

  const confidenceBuckets = [
    { name: '25%', value: responses.filter(r => (r.confidenceScore || 0) <= 25).length },
    { name: '50%', value: responses.filter(r => (r.confidenceScore || 0) > 25 && (r.confidenceScore || 0) <= 50).length },
    { name: '75%', value: responses.filter(r => (r.confidenceScore || 0) > 50 && (r.confidenceScore || 0) <= 75).length },
    { name: '100%', value: responses.filter(r => (r.confidenceScore || 0) > 75).length },
  ];

  const managerData = responses.filter(r => r.managerQuality);
  const managerRatings = ["Largely absent or ineffective", "Inconsistent or unpredictable", "Hands-off but fair", "Highly supportive and present"];
  
  const calculateCorrelation = () => {
    if (managerData.length < 2) return 0;
    const x = managerData.map(r => managerRatings.indexOf(r.managerQuality) + 1);
    const y = managerData.map(r => r.q4 === "I have" ? 1 : 0);
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((a, b, i) => a + b * y[i], 0);
    const sumX2 = x.reduce((a, b) => a + b * b, 0);
    const sumY2 = y.reduce((a, b) => a + b * b, 0);
    const num = n * sumXY - sumX * sumY;
    const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    return den === 0 ? 0 : (num / den).toFixed(2);
  };

  const correlation = calculateCorrelation();

  // Silent Burnout
  const burnoutSignals = responses.filter(r => 
    r.engagementIndex >= 5 && 
    r.q11["I had enough time to do good work"] === "Rarely" &&
    r.q10[0] === "Workload level"
  );
  const burnoutPercent = Math.round((burnoutSignals.length / total) * 100);
  const burnoutArchetypes = getTopArchetypes(burnoutSignals);

  // Early Warning Signals
  const overloadIndexRate = Math.round((responses.filter(r => r.overloadIndex >= 2).length / total) * 100);
  const blockedTalentRate = Math.round((responses.filter(r => r.engagementIndex >= 6 && ["Less than 2 hours", "2–4 hours"].includes(r.q3)).length / total) * 100);
  const misalignmentRate = Math.round((responses.filter(r => {
    const topDriver = r.q10[0];
    const driverMap: any = {
      "Workload level": "I had enough time to do good work",
      "Quality of leadership": "I felt supported by my manager",
      "My physical environment": "My physical environment helped me focus",
      "How much autonomy I have": "I felt I had enough autonomy",
      "Having the right tools": "I had the right tools to do my job"
    };
    const q11Key = driverMap[topDriver];
    return q11Key && (r.q11[q11Key] === "Rarely" || r.q11[q11Key] === "Never");
  }).length / total) * 100);

  // Timeline Simulation
  const orgSize = 200;
  const conversionRate = 0.4;
  const estimatedDepartures = Math.round((riskPercent / 100) * orgSize * conversionRate);
  const replacementCost = estimatedDepartures * 50000;
  const productivityLoss = Math.round((blockedTalentRate / 100) * orgSize * 15000);

  return (
    <div className="space-y-12">
      <PanelHeader title="Risk Intelligence" subtitle="Predictive Analysis" />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-white/5 border border-white/10 p-10 flex flex-col items-center justify-center text-center">
          <div className="text-8xl font-serif mb-4 text-red-500">{riskPercent}%</div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-white/40 font-bold mb-2">At Risk</div>
          <p className="text-[10px] text-white/20 uppercase tracking-widest">Considered quitting in the past 12 months</p>
        </div>
        
        <div className="lg:col-span-2 bg-white/5 border border-white/10 p-8">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Root Cause Analysis (Q5)</h3>
          <div className="space-y-6 mt-8">
            {q5Data.map((item: any) => (
              <div key={item.name} className="flex items-center gap-4">
                <div className="w-32 shrink-0 text-[10px] text-white/40 uppercase tracking-widest text-left leading-tight">
                  {item.name}
                </div>
                <div className="flex-grow h-3 bg-white/5 rounded-r-sm relative group">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.value}%` }}
                    className="h-full bg-red-500 rounded-r-sm"
                  />
                  <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-mono text-white">
                    {item.value}%
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 pt-6 border-t border-white/5">
            <div className="text-[10px] text-white/60 italic">
              Insight: The leading driver of attrition intent in this cohort is: <span className="text-white font-bold">{topQ5}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 p-8">
        <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Risk × Engagement Matrix</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-1 bg-white/10 border border-white/10">
          {/* High Eng / Low Risk */}
          <div className="bg-black/40 p-8">
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] uppercase tracking-widest text-green-500 font-bold">Retain</span>
              <span className="text-2xl font-serif">{Math.round((matrix.retain.length / total) * 100)}%</span>
            </div>
            <div className="text-[8px] uppercase tracking-widest text-white/20 mb-2">High Engagement / Low Risk</div>
            <div className="text-[10px] text-white/60 mb-4 h-8 overflow-hidden">{getTopArchetypes(matrix.retain)}</div>
            <div className="text-[9px] text-white/40 italic border-t border-white/5 pt-3">Action: Protect autonomy and provide growth paths.</div>
          </div>
          {/* High Eng / High Risk */}
          <div className="bg-black/40 p-8 border-l border-white/10">
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] uppercase tracking-widest text-orange-500 font-bold">Urgent Fix</span>
              <span className="text-2xl font-serif text-orange-500">{Math.round((matrix.urgentFix.length / total) * 100)}%</span>
            </div>
            <div className="text-[8px] uppercase tracking-widest text-white/20 mb-2">High Engagement / High Risk</div>
            <div className="text-[10px] text-white/60 mb-4 h-8 overflow-hidden">{getTopArchetypes(matrix.urgentFix)}</div>
            <div className="text-[9px] text-white/40 italic border-t border-white/5 pt-3">Action: Address workload and burnout immediately.</div>
          </div>
          {/* Low Eng / Low Risk */}
          <div className="bg-black/40 p-8 border-t border-white/10">
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Monitor</span>
              <span className="text-2xl font-serif text-white/40">{Math.round((matrix.monitor.length / total) * 100)}%</span>
            </div>
            <div className="text-[8px] uppercase tracking-widest text-white/20 mb-2">Low Engagement / Low Risk</div>
            <div className="text-[10px] text-white/60 mb-4 h-8 overflow-hidden">{getTopArchetypes(matrix.monitor)}</div>
            <div className="text-[9px] text-white/40 italic border-t border-white/5 pt-3">Action: Re-evaluate role alignment and motivation.</div>
          </div>
          {/* Low Eng / High Risk */}
          <div className="bg-black/40 p-8 border-t border-l border-white/10">
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] uppercase tracking-widest text-red-500 font-bold">Exit Risk</span>
              <span className="text-2xl font-serif text-red-500">{Math.round((matrix.exitRisk.length / total) * 100)}%</span>
            </div>
            <div className="text-[8px] uppercase tracking-widest text-white/20 mb-2">Low Engagement / High Risk</div>
            <div className="text-[10px] text-white/60 mb-4 h-8 overflow-hidden">{getTopArchetypes(matrix.exitRisk)}</div>
            <div className="text-[9px] text-white/40 italic border-t border-white/5 pt-3">Action: Offboarding or radical role transformation.</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white/5 border border-white/10 p-8">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Archetype Confidence Distribution</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={confidenceBuckets} margin={{ top: 20, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#ffffff40', fontSize: 10 }}
                />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#ffffff05' }} />
                <Bar dataKey="value" fill="#ffffff" radius={[2, 2, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[8px] uppercase tracking-widest text-white/20 mt-4 text-center">
            Low confidence scores indicate internal answer inconsistency.
          </p>
        </div>

        {managerData.length > 0 && (
          <div className="bg-white/5 border border-white/10 p-8">
            <div className="flex justify-between items-start mb-8">
              <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 font-bold">Archetype × Manager Quality</h3>
              <div className="bg-white/5 px-4 py-2 border border-white/10">
                <div className="text-[8px] uppercase tracking-widest text-white/40 mb-1">Correlation</div>
                <div className="text-xl font-serif text-white">{correlation}</div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {managerRatings.map(rating => {
                const ratingRes = responses.filter(r => r.managerQuality === rating);
                const archetypeCounts = ratingRes.reduce((acc: any, r) => {
                  acc[r.archetype] = (acc[r.archetype] || 0) + 1;
                  return acc;
                }, {});
                const topArchetypes = Object.entries(archetypeCounts)
                  .sort(([, a]: any, [, b]: any) => b - a)
                  .slice(0, 2);

                return (
                  <div key={rating} className={`p-4 border ${rating === "Largely absent or ineffective" ? "border-red-500/30 bg-red-500/5" : "border-white/10 bg-white/[0.02]"}`}>
                    <div className="text-[8px] uppercase tracking-widest text-white/40 mb-3 h-6 overflow-hidden leading-tight">{rating}</div>
                    <div className="space-y-2">
                      {topArchetypes.length > 0 ? topArchetypes.map(([name, count]: any) => (
                        <div key={name} className="flex justify-between items-center">
                          <span className="text-[9px] font-bold uppercase tracking-tight truncate mr-2">{name}</span>
                          <span className="text-[9px] font-mono text-white/40">{count}</span>
                        </div>
                      )) : <div className="text-[9px] text-white/20 italic">No data</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white/5 border border-white/10 p-8">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-2 font-bold">Silent Burnout Detector</h3>
          <p className="text-[8px] uppercase tracking-widest text-white/20 mb-8">High engagement + insufficient time + workload as primary driver</p>
          <div className="flex items-center gap-8">
            <div className="text-6xl font-serif text-orange-500">{burnoutPercent}%</div>
            <div className="flex-grow">
              <div className="text-[8px] uppercase tracking-widest text-white/40 mb-2">Predominant Archetypes</div>
              <div className="text-xs text-white/80 font-bold uppercase tracking-tight">{burnoutArchetypes || "None detected"}</div>
            </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-8">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Early Warning Signals</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-serif mb-1">{overloadIndexRate}%</div>
              <div className="text-[7px] uppercase tracking-widest text-white/40">Overload Index</div>
            </div>
            <div className="text-center border-x border-white/5">
              <div className="text-2xl font-serif mb-1">{blockedTalentRate}%</div>
              <div className="text-[7px] uppercase tracking-widest text-white/40">Blocked Talent</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-serif mb-1">{misalignmentRate}%</div>
              <div className="text-[7px] uppercase tracking-widest text-white/40">Misalignment</div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 p-10">
        <div className="flex justify-between items-start mb-10">
          <div>
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 font-bold mb-2">Risk Timeline Simulation</h3>
            <p className="text-[8px] uppercase tracking-widest text-white/20">Modeled Projection — Illustrative (200-person org / 6 months)</p>
          </div>
          <div className="bg-red-500/10 border border-red-500/20 px-4 py-2 text-red-500 text-[8px] uppercase tracking-widest font-bold">
            High Impact Zone
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="space-y-2">
            <div className="text-4xl font-serif">{estimatedDepartures}</div>
            <div className="text-[9px] uppercase tracking-widest text-white/40">Estimated Departures</div>
            <p className="text-[8px] text-white/20 leading-relaxed">Based on {riskPercent}% signals with 40% conversion rate.</p>
          </div>
          <div className="space-y-2 border-l border-white/5 pl-12">
            <div className="text-4xl font-serif">${(replacementCost / 1000000).toFixed(1)}M</div>
            <div className="text-[9px] uppercase tracking-widest text-white/40">Replacement Cost</div>
            <p className="text-[8px] text-white/20 leading-relaxed">Calculated at $50,000 average cost per hire.</p>
          </div>
          <div className="space-y-2 border-l border-white/5 pl-12">
            <div className="text-4xl font-serif">${(productivityLoss / 1000).toFixed(0)}K</div>
            <div className="text-[9px] uppercase tracking-widest text-white/40">Productivity Loss</div>
            <p className="text-[8px] text-white/20 leading-relaxed">From {blockedTalentRate}% blocked talent ($15k/person).</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const RiskIndicator = ({ label, value }: { label: string, value: number }) => (
  <div className="space-y-2">
    <div className="flex justify-between text-[10px] uppercase tracking-widest">
      <span className="text-white/60">{label}</span>
      <span className={value > 40 ? "text-red-500" : "text-white"}>{value}%</span>
    </div>
    <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 1.5 }}
        className={`h-full ${value > 40 ? "bg-red-500" : "bg-white"}`}
      />
    </div>
  </div>
);

const PerformancePanel = ({ responses }: { responses: any[] }) => {
  const total = responses.length;
  if (total === 0) return <div className="p-20 text-center text-white/20 uppercase tracking-widest">No data available</div>;

  // Q10 Weighted Ranking
  const factorPoints = responses.reduce((acc: any, r) => {
    if (r.q10) {
      r.q10.forEach((f: string, i: number) => {
        const points = 5 - i;
        acc[f] = (acc[f] || 0) + points;
      });
    }
    return acc;
  }, {});

  const sortedFactors = Object.entries(factorPoints)
    .sort(([, a]: any, [, b]: any) => b - a)
    .map(([name, score]: any) => ({ name, value: score }));
  
  const topFactor = sortedFactors[0];
  const secondFactor = sortedFactors[1];
  const delta = topFactor && secondFactor ? topFactor.value - secondFactor.value : 0;

  // Q9 Performance Condition Split
  const q9Options = ["Under pressure", "With structure", "When I'm curious", "When I'm rested"];
  const q9Data = q9Options.map(opt => {
    const res = responses.filter(r => r.q9 === opt);
    const archetypeCounts = res.reduce((acc: any, r) => {
      acc[r.archetype] = (acc[r.archetype] || 0) + 1;
      return acc;
    }, {});
    const topArch = Object.entries(archetypeCounts).sort(([, a]: any, [, b]: any) => b - a)[0]?.[0] || "None";
    return { 
      option: opt, 
      percent: Math.round((res.length / total) * 100),
      topArch
    };
  });
  const mostCommonQ9 = [...q9Data].sort((a, b) => b.percent - a.percent)[0].option;

  // Output vs Effort Analysis
  const hourBrackets = ["Less than 2 hours", "2–4 hours", "4–6 hours", "6–8 hours", "More than 8 hours"];
  const outputEffortData = hourBrackets.map(bracket => {
    const bracketRes = responses.filter(r => r.q3 === bracket);
    const matchedCount = bracketRes.filter(r => r.q11["My output matched my effort"] === "Often" || r.q11["My output matched my effort"] === "Almost always").length;
    return {
      bracket,
      percent: bracketRes.length > 0 ? Math.round((matchedCount / bracketRes.length) * 100) : 0
    };
  });

  // Time Sufficiency Index
  const lackTimeRes = responses.filter(r => r.q11["I had enough time to do good work"] === "Rarely" || r.q11["I had enough time to do good work"] === "Never");
  const workloadCite = lackTimeRes.length > 0 ? Math.round((lackTimeRes.filter(r => r.q2 === "Managing workload and time").length / lackTimeRes.length) * 100) : 0;
  const pressureCite = lackTimeRes.length > 0 ? Math.round((lackTimeRes.filter(r => r.q2 === "Pressure and stress").length / lackTimeRes.length) * 100) : 0;

  return (
    <div className="space-y-12">
      <PanelHeader title="Performance Drivers" subtitle="Optimization" />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white/5 border border-white/10 p-8">
          <div className="flex justify-between items-start mb-8">
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 font-bold">Primary Constraint Ranking</h3>
            <div className="text-[8px] uppercase tracking-widest text-white/20">
              <span className="text-white font-bold">{delta}</span> points ahead of second place
            </div>
          </div>
          <div className="space-y-6 mt-8">
            {sortedFactors.map((item: any) => {
              const maxFactorValue = Math.max(...sortedFactors.map((f: any) => f.value), 1);
              return (
                <div key={item.name} className="flex items-center gap-4">
                  <div className="w-32 shrink-0 text-[10px] text-white/40 uppercase tracking-widest text-left leading-tight">
                    {item.name}
                  </div>
                  <div className="flex-grow h-3 bg-white/5 rounded-r-sm relative group">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(item.value / maxFactorValue) * 100}%` }}
                      className="h-full bg-white rounded-r-sm"
                    />
                    <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-mono text-white">
                      {item.value} pts
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-1 bg-white/5 border border-white/10 p-8 flex flex-col">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Time Sufficiency Index</h3>
          <div className="flex-grow flex flex-col justify-center space-y-8">
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] uppercase tracking-widest mb-1">
                <span className="text-white/60">Workload Citation</span>
                <span className="text-white">{workloadCite}%</span>
              </div>
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-white" style={{ width: `${workloadCite}%` }} />
              </div>
              <p className="text-[7px] text-white/20 uppercase tracking-widest">of those lacking time cite workload</p>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] uppercase tracking-widest mb-1">
                <span className="text-white/60">Pressure Citation</span>
                <span className="text-white">{pressureCite}%</span>
              </div>
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-white" style={{ width: `${pressureCite}%` }} />
              </div>
              <p className="text-[7px] text-white/20 uppercase tracking-widest">of those lacking time cite pressure</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 p-8">
        <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Performance Condition Split (Q9)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-1 bg-white/10">
          {q9Data.map(item => (
            <div key={item.option} className={`p-8 bg-black/40 border border-transparent transition-all ${item.option === mostCommonQ9 ? 'border-white/20 ring-1 ring-white/10' : ''}`}>
              <div className="flex justify-between items-start mb-4">
                <div className="text-[10px] uppercase tracking-widest text-white/60 font-bold h-8">{item.option}</div>
                <div className="text-2xl font-serif">{item.percent}%</div>
              </div>
              <div className="text-[8px] uppercase tracking-widest text-white/20 mb-2">Dominant Archetype</div>
              <div className="text-[10px] text-white font-bold uppercase tracking-tight">{item.topArch}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 p-8">
        <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Output vs Effort Analysis</h3>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={outputEffortData} margin={{ top: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis 
                dataKey="bracket" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#ffffff40', fontSize: 8 }}
              />
              <YAxis hide domain={[0, 100]} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#ffffff05' }} />
              <Bar dataKey="percent" fill="#ffffff" radius={[2, 2, 0, 0]} barSize={30} unit="%" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-[8px] uppercase tracking-widest text-white/20 mt-4 text-center">
          % of respondents who say output matched effort per hour bracket.
        </p>
      </div>
    </div>
  );
};

const TrustPanel = ({ responses }: { responses: any[] }) => {
  const total = responses.length;
  if (total === 0) return <div className="p-20 text-center text-white/20 uppercase tracking-widest">No data available</div>;

  const avgTracking = (responses.reduce((acc, r) => acc + (r.q12 || 0), 0) / total).toFixed(1);
  const uncomfortableCount = responses.filter(r => (r.q12 || 0) <= 2).length;
  const uncomfortablePercent = Math.round((uncomfortableCount / total) * 100);

  const distributionData = [5, 4, 3, 2, 1].map(score => ({
    score: `${score} Stars`,
    count: responses.filter(r => r.q12 === score).length,
    percent: total > 0 ? Math.round((responses.filter(r => r.q12 === score).length / total) * 100) : 0
  }));

  const archetypeComfort = Object.values(ARCHETYPES).map(a => {
    const archRes = responses.filter(r => r.archetype === a.name);
    const avg = archRes.length > 0 ? (archRes.reduce((acc, r) => acc + (r.q12 || 0), 0) / archRes.length).toFixed(1) : 0;
    return { name: a.name, value: Number(avg) };
  });

  const managerData = responses.filter(r => r.managerQuality);
  const poorManagerRes = managerData.filter(r => r.managerQuality === "Absent/ineffective");
  const goodManagerRes = managerData.filter(r => r.managerQuality === "Exceptional/Inspiring");
  
  const poorManagerComfort = poorManagerRes.length > 0 ? (poorManagerRes.reduce((acc, r) => acc + (r.q12 || 0), 0) / poorManagerRes.length).toFixed(1) : "N/A";
  const goodManagerComfort = goodManagerRes.length > 0 ? (goodManagerRes.reduce((acc, r) => acc + (r.q12 || 0), 0) / goodManagerRes.length).toFixed(1) : "N/A";

  const consentGap = Math.round((uncomfortablePercent / 100) * 1000);

  return (
    <div className="space-y-12">
      <PanelHeader title="Tracking & Trust" subtitle="Sentiment" />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-white/5 border border-white/10 p-10 flex flex-col items-center justify-center text-center">
          <div className="text-8xl font-serif mb-4">{avgTracking}</div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-white/40 font-bold mb-2">Average Comfort</div>
          <p className="text-[10px] text-white/20 uppercase tracking-widest">Scale 1-5 (5 = Most Comfortable)</p>
          <div className="mt-8 pt-8 border-t border-white/5 w-full">
            <div className="text-xl font-serif text-red-500 mb-1">{uncomfortablePercent}%</div>
            <div className="text-[8px] uppercase tracking-widest text-white/40">Uncomfortable (Rated 1-2)</div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white/5 border border-white/10 p-8">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Comfort Distribution</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distributionData} layout="vertical" margin={{ left: 60, right: 40 }}>
                <XAxis type="number" hide domain={[0, 100]} />
                <YAxis 
                  dataKey="score" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#ffffff40', fontSize: 10 }}
                  width={60}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#ffffff05' }} />
                <Bar dataKey="percent" fill="#ffffff" radius={[0, 2, 2, 0]} barSize={20} unit="%" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white/5 border border-white/10 p-8">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Comfort × Archetype</h3>
          <div className="space-y-6 mt-8">
            {archetypeComfort.map((item: any) => (
              <div key={item.name} className="flex items-center gap-4">
                <div className="w-32 shrink-0 text-[10px] text-white/40 uppercase tracking-widest text-left leading-tight">
                  {item.name}
                </div>
                <div className="flex-grow h-3 bg-white/5 rounded-r-sm relative group">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(item.value / 5) * 100}%` }}
                    className="h-full bg-white rounded-r-sm"
                  />
                  <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-mono text-white">
                    {item.value}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white/5 border border-white/10 p-8">
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Comfort × Manager Quality</h3>
            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-2">
                <div className="text-[8px] uppercase tracking-widest text-white/20">Poor Managers</div>
                <div className="text-3xl font-serif text-red-500">{poorManagerComfort}</div>
                <p className="text-[7px] text-white/40 uppercase tracking-widest">Avg Comfort Score</p>
              </div>
              <div className="space-y-2 border-l border-white/5 pl-8">
                <div className="text-[8px] uppercase tracking-widest text-white/20">Exceptional Managers</div>
                <div className="text-3xl font-serif text-green-500">{goodManagerComfort}</div>
                <p className="text-[7px] text-white/40 uppercase tracking-widest">Avg Comfort Score</p>
              </div>
            </div>
            <p className="mt-6 text-[9px] text-white/40 italic leading-relaxed">
              Tracking discomfort is often a proxy for distrust of management. The data shows a clear gap based on leadership quality.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Users size={80} />
            </div>
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-6 font-bold">Consent Gap Projection</h3>
            <div className="text-sm leading-relaxed text-white/80 mb-4">
              In a <span className="text-white font-bold">1,000-person organization</span> with this cohort's comfort profile, approximately <span className="text-white font-bold underline decoration-red-500/50 underline-offset-4">{consentGap} people</span> would actively resist productivity monitoring.
            </div>
            <div className="text-[8px] uppercase tracking-widest text-white/20">Illustrative Projection based on current sentiment</div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DemographicsPanel = ({ responses }: { responses: any[] }) => {
  const demoResponses = responses.filter(r => r.demographics);
  const totalDemo = demoResponses.length;
  const avgAge = totalDemo > 0 ? (demoResponses.reduce((acc, r) => acc + (r.demographics.age || 0), 0) / totalDemo).toFixed(1) : "N/A";
  const avgExp = totalDemo > 0 ? (demoResponses.reduce((acc, r) => acc + (r.demographics.experience || 0), 0) / totalDemo).toFixed(1) : "N/A";

  return (
    <div>
      <PanelHeader title="Demographic Insights" subtitle="Composition" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white/5 border border-white/10 p-10 grid grid-cols-2 gap-8">
          <div className="text-center">
            <div className="text-5xl font-serif mb-2">{avgAge}</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-white/40">Average Age</div>
          </div>
          <div className="text-center">
            <div className="text-5xl font-serif mb-2">{avgExp}</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-white/40">Avg Experience</div>
          </div>
        </div>
        <div className="bg-white/5 border border-white/10 p-10">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Gender Distribution</h3>
          <div className="space-y-4">
            {['Male', 'Female', 'Non-binary', 'Prefer not to say'].map(gender => {
              const count = demoResponses.filter(r => r.demographics?.gender === gender).length;
              const percent = totalDemo > 0 ? (count / totalDemo) * 100 : 0;
              return (
                <div key={gender} className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                  <span className="text-white/60">{gender}</span>
                  <div className="flex items-center gap-4 flex-grow ml-8">
                    <div className="h-[1px] bg-white/10 flex-grow">
                      <div className="h-full bg-white" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="w-8 text-right">{Math.round(percent)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const LiveFeedPanel = ({ responses }: { responses: any[] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const archetypes = Object.values(ARCHETYPES).map(a => a.name);
  
  const feed = responses
    .filter(r => r.q13 && r.q13.trim())
    .sort((a, b) => {
      const timeA = a.timestamp?.toDate ? a.timestamp.toDate().getTime() : 0;
      const timeB = b.timestamp?.toDate ? b.timestamp.toDate().getTime() : 0;
      return timeB - timeA;
    })
    .slice(0, 20);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % archetypes.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [archetypes.length]);

  const now = new Date().getTime();
  const last5m = responses.filter(r => r.timestamp?.toDate && (now - r.timestamp.toDate().getTime()) < 5 * 60 * 1000).length;
  const last30m = responses.filter(r => r.timestamp?.toDate && (now - r.timestamp.toDate().getTime()) < 30 * 60 * 1000).length;
  const last1h = responses.filter(r => r.timestamp?.toDate && (now - r.timestamp.toDate().getTime()) < 60 * 60 * 1000).length;

  const getTimeAgo = (timestamp: any) => {
    if (!timestamp?.toDate) return "Just now";
    const seconds = Math.floor((now - timestamp.toDate().getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  const activeArch = archetypes[currentIndex];
  const archCount = responses.filter(r => r.archetype === activeArch).length;
  const archPercent = responses.length > 0 ? Math.round((archCount / responses.length) * 100) : 0;

  return (
    <div className="space-y-12">
      <PanelHeader title="Qualitative Intelligence" subtitle="Live Feed" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-6 font-bold">Live Qualitative Feed</h3>
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {feed.map((r, idx) => (
                <motion.div 
                  key={r.id || idx}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="p-6 border border-white/10 bg-white/[0.02] relative group hover:bg-white/[0.04] transition-all"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="text-[8px] uppercase tracking-[0.2em] text-white/40 font-bold px-2 py-1 border border-white/10 rounded-sm">
                      {r.archetype}
                    </div>
                    <div className="text-[8px] font-mono text-white/20 uppercase tracking-widest">
                      {getTimeAgo(r.timestamp)}
                    </div>
                  </div>
                  <div className="text-sm leading-relaxed font-serif italic text-white/90 pr-8">
                    "{r.q13}"
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {feed.length === 0 && (
              <div className="p-12 border border-dashed border-white/10 text-center text-white/20 uppercase tracking-widest text-[10px]">
                Waiting for qualitative input...
              </div>
            )}
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white/5 border border-white/10 p-8">
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold">Response Velocity</h3>
            <div className="space-y-8">
              <div className="flex justify-between items-end">
                <div className="text-[8px] uppercase tracking-widest text-white/40">Last 5 Minutes</div>
                <div className="text-4xl font-serif text-white">{last5m}</div>
              </div>
              <div className="flex justify-between items-end">
                <div className="text-[8px] uppercase tracking-widest text-white/40">Last 30 Minutes</div>
                <div className="text-4xl font-serif text-white/60">{last30m}</div>
              </div>
              <div className="flex justify-between items-end">
                <div className="text-[8px] uppercase tracking-widest text-white/40">Last 1 Hour</div>
                <div className="text-4xl font-serif text-white/30">{last1h}</div>
              </div>
            </div>
            <div className="mt-8 pt-8 border-t border-white/5 flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-[8px] uppercase tracking-[0.3em] text-white/40 font-bold">Live Stream Active</span>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 p-8 h-[200px] flex flex-col justify-center items-center text-center relative overflow-hidden">
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-8 font-bold absolute top-8">Live Archetype Ticker</h3>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeArch}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                <div className="text-5xl font-serif text-white">{archPercent}%</div>
                <div className="text-[10px] uppercase tracking-[0.4em] text-white/60 font-bold">{activeArch}</div>
              </motion.div>
            </AnimatePresence>
            <div className="absolute bottom-4 w-full px-8">
              <div className="h-[1px] bg-white/10 w-full">
                <motion.div 
                  key={activeArch}
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 5, ease: "linear" }}
                  className="h-full bg-white/40"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const EntryDetailsModal = ({ entry, onClose }: { entry: any, onClose: () => void }) => {
  if (!entry) return null;
  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 overflow-y-auto p-8 flex justify-center items-start">
      <div className="bg-[#050505] border border-white/10 w-full max-w-4xl p-8 relative mt-12 mb-12">
        <button onClick={onClose} className="absolute top-6 right-6 text-white/40 hover:text-white">
          <X size={20} />
        </button>
        
        <div className="mb-12">
          <div className="text-[10px] uppercase tracking-[0.4em] text-white/40 mb-2">Response ID: {entry.id}</div>
          <h2 className="text-3xl font-serif text-white">{entry.archetype}</h2>
          <div className="text-xs text-white/60 mt-2 font-mono">
            {entry.timestamp?.toDate ? entry.timestamp.toDate().toLocaleString() : 'N/A'}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          <StatCard label="Engagement" value={entry.engagementIndex} icon={<Activity size={16} />} />
          <StatCard label="Attrition Risk" value={entry.attritionRiskScore} icon={<ShieldAlert size={16} />} color={entry.attritionRiskScore > 60 ? "text-red-500" : "text-white"} />
          <StatCard label="Overload Index" value={entry.overloadIndex} icon={<Zap size={16} />} />
        </div>

        <div className="space-y-8">
          <div className="bg-white/5 border border-white/10 p-6">
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-6 font-bold">Demographics & Context</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <div className="text-[8px] uppercase tracking-widest text-white/40 mb-1">Age</div>
                <div className="text-sm">{entry.demographics?.age || 'N/A'}</div>
              </div>
              <div>
                <div className="text-[8px] uppercase tracking-widest text-white/40 mb-1">Gender</div>
                <div className="text-sm">{entry.demographics?.gender || 'N/A'}</div>
              </div>
              <div>
                <div className="text-[8px] uppercase tracking-widest text-white/40 mb-1">Experience</div>
                <div className="text-sm">{entry.demographics?.experience ? `${entry.demographics.experience} years` : 'N/A'}</div>
              </div>
              <div>
                <div className="text-[8px] uppercase tracking-widest text-white/40 mb-1">Work Mode</div>
                <div className="text-sm">{entry.workMode || 'N/A'}</div>
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 p-6">
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-6 font-bold">Key Answers</h3>
            <div className="space-y-6">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-white/40 mb-2">Q4: Attrition Intent</div>
                <div className={`text-sm ${entry.q4 === "I have" ? "text-red-500" : "text-white"}`}>{entry.q4 || 'N/A'}</div>
              </div>
              {entry.q5 && (
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-white/40 mb-2">Q5: Primary Driver for Leaving</div>
                  <div className="text-sm">{entry.q5}</div>
                </div>
              )}
              <div>
                <div className="text-[10px] uppercase tracking-widest text-white/40 mb-2">Q6: Motivation</div>
                <div className="text-sm">{entry.q6 || 'N/A'}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-white/40 mb-2">Q9: Best Performance Condition</div>
                <div className="text-sm">{entry.q9 || 'N/A'}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-white/40 mb-2">Q10: Primary Constraints</div>
                <div className="text-sm">
                  {entry.q10 && Array.isArray(entry.q10) ? (
                    <ul className="list-disc list-inside space-y-1">
                      {entry.q10.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                  ) : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-white/40 mb-2">Q12: Tracking Comfort</div>
                <div className="text-sm">{entry.q12 ? `${entry.q12} / 5` : 'N/A'}</div>
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 p-6">
            <h3 className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-6 font-bold">Open Feedback (Q13)</h3>
            <div className="text-sm text-white/80 italic leading-relaxed">
              "{entry.q13 || 'No additional feedback provided.'}"
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ManageEntries = ({ onBack }: { onBack: () => void }) => {
  const [responses, setResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEntry, setSelectedEntry] = useState<any | null>(null);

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

  const viewDetails = (id: string) => {
    const entry = responses.find(r => r.id === id);
    if (entry) setSelectedEntry(entry);
  };

  if (loading) return <div className="min-h-screen bg-black text-white flex items-center justify-center font-sans tracking-tight-custom">Loading...</div>;

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans tracking-tight-custom">
      {selectedEntry && <EntryDetailsModal entry={selectedEntry} onClose={() => setSelectedEntry(null)} />}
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
                <tr key={r.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-all group">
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
                  <td className="p-4 text-right space-x-4">
                    <button 
                      onClick={() => viewDetails(r.id)}
                      className="text-blue-500/50 hover:text-blue-500 uppercase tracking-widest text-[9px] font-bold transition-all opacity-0 group-hover:opacity-100"
                    >
                      View Details
                    </button>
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

const LiveStatsTicker = () => {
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
        <div className="text-[10px] uppercase tracking-[0.4em] text-[#666666] mb-4 font-sans font-bold">Live Distribution</div>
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
    ], q11: {}, q12: 0, q13: '',
    workContext: '',
    managerQuality: '',
    workMode: '',
    demographics: { age: undefined, gender: '', experience: undefined }
  });
  const [startTime, setStartTime] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [lastDocId, setLastDocId] = useState<string | null>(null);

  const handleFirestoreError = (error: unknown, operationType: string, path: string | null) => {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`Firestore Error [${operationType}] on ${path}: ${msg}`);
    setError(`Firestore Error: ${msg}`);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (id) {
      const fetchDoc = async () => {
        try {
          const docRef = doc(db, "responses", id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            setState(data as QuizState);
            setScreen('results');
          }
        } catch (e) {
          console.error("Error fetching deep link result:", e);
        }
      };
      fetchDoc();
    }
  }, []);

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

  const handleAnswerDirect = (key: keyof QuizState, value: any, nextScreen: string) => {
    setState(prev => ({ ...prev, [key]: value }));
    setScreen(nextScreen);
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
      if (state.q5 === "Change in career path/better opportunity") attritionRiskScore += 2;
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
        workContext: state.workContext,
        managerQuality: state.managerQuality,
        workMode: state.workMode,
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
        <ProgressBar current={screen.startsWith('q_') ? (screen === 'q_work' ? 14 : screen === 'q_manager' ? 15 : screen === 'q_workmode' ? 16 : screen === 'q_demographics' ? 17 : parseInt(screen.replace('q', ''))) : parseInt(screen.replace('q', ''))} total={17} />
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
            <QuestionHeader current={1} total={16} />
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
            <QuestionHeader current={2} total={16} />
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
            <QuestionHeader current={3} total={16} />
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
            <QuestionHeader current={4} total={16} />
            <h2 className="text-3xl font-serif mb-12">Have you seriously considered quitting something - a job, course, or program - in the past 12 months?</h2>
            <div className="grid grid-cols-2 gap-4 w-full">
              <AnswerTile text="I have" onClick={() => handleAnswer('q4', 'I have', 'q5')} selected={state.q4 === 'I have'} />
              <AnswerTile text="I haven't" onClick={() => handleAnswer('q4', 'I haven\'t', 'q6')} selected={state.q4 === 'I haven\'t'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q5' && (
          <ScreenWrapper id="q5">
            <QuestionHeader current={5} total={16} />
            <h2 className="text-3xl font-serif mb-12">What was mainly driving it?</h2>
            <div className="w-full">
              <AnswerTile text="The pressure became unsustainable" onClick={() => handleAnswer('q5', 'The pressure became unsustainable', 'q6')} selected={state.q5 === 'The pressure became unsustainable'} />
              <AnswerTile text="I felt unseen or unsupported" onClick={() => handleAnswer('q5', 'I felt unseen or unsupported', 'q6')} selected={state.q5 === 'I felt unseen or unsupported'} />
              <AnswerTile text="No growth or forward movement" onClick={() => handleAnswer('q5', 'No growth or forward movement', 'q6')} selected={state.q5 === 'No growth or forward movement'} />
              <AnswerTile text="Change in career path/better opportunity" onClick={() => handleAnswer('q5', 'Change in career path/better opportunity', 'q6')} selected={state.q5 === 'Change in career path/better opportunity'} />
              <AnswerTile text="What I signed up for wasn't what I got" onClick={() => handleAnswer('q5', "What I signed up for wasn't what I got", 'q6')} selected={state.q5 === "What I signed up for wasn't what I got"} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q6' && (
          <ScreenWrapper id="q6">
            <QuestionHeader current={6} total={16} />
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
            <QuestionHeader current={7} total={16} />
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
            <QuestionHeader current={8} total={16} />
            <h2 className="text-3xl font-serif mb-12">How do you prefer your rewards?</h2>
            <div className="w-full">
              <AnswerTile text="Fast - I want to see results quickly" onClick={() => handleAnswer('q8', 'Fast - I want to see results quickly', 'q9')} selected={state.q8 === 'Fast - I want to see results quickly'} />
              <AnswerTile text="Long-term - I can wait for something bigger" onClick={() => handleAnswer('q8', 'Long-term - I can wait for something bigger', 'q9')} selected={state.q8 === 'Long-term - I can wait for something bigger'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q9' && (
          <ScreenWrapper id="q9">
            <QuestionHeader current={9} total={16} />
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
            <QuestionHeader current={10} total={16} />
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
            <QuestionHeader current={11} total={16} />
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
            <QuestionHeader current={12} total={16} />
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
                setScreen('q_work');
              }} 
              className={`bg-white text-black px-12 py-6 uppercase tracking-[0.2em] font-bold text-sm w-full font-sans tracking-tight-custom ${state.q12 === 0 ? 'opacity-50' : ''}`}
            >
              Continue →
            </button>
          </ScreenWrapper>
        )}

        {screen === 'q_work' && (
          <ScreenWrapper id="q_work">
            <QuestionHeader current={13} total={16} />
            <h2 className="text-3xl font-serif mb-12">What best describes your current situation?</h2>
            <div className="w-full">
              <AnswerTile text="Full-time employed" onClick={() => handleAnswerDirect('workContext', 'Full-time employed', 'q_manager')} selected={state.workContext === 'Full-time employed'} />
              <AnswerTile text="Part-time / freelance" onClick={() => handleAnswerDirect('workContext', 'Part-time / freelance', 'q_manager')} selected={state.workContext === 'Part-time / freelance'} />
              <AnswerTile text="Student only" onClick={() => handleAnswerDirect('workContext', 'Student only', 'q_manager')} selected={state.workContext === 'Student only'} />
              <AnswerTile text="Student + working" onClick={() => handleAnswerDirect('workContext', 'Student + working', 'q_manager')} selected={state.workContext === 'Student + working'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q_manager' && (
          <ScreenWrapper id="q_manager">
            <QuestionHeader current={14} total={16} />
            <h2 className="text-3xl font-serif mb-12">How would you describe the person most responsible for your performance right now?</h2>
            <div className="w-full">
              <AnswerTile text="Highly supportive and present" onClick={() => handleAnswerDirect('managerQuality', 'Highly supportive and present', 'q_workmode')} selected={state.managerQuality === 'Highly supportive and present'} />
              <AnswerTile text="Hands-off but fair" onClick={() => handleAnswerDirect('managerQuality', 'Hands-off but fair', 'q_workmode')} selected={state.managerQuality === 'Hands-off but fair'} />
              <AnswerTile text="Inconsistent or unpredictable" onClick={() => handleAnswerDirect('managerQuality', 'Inconsistent or unpredictable', 'q_workmode')} selected={state.managerQuality === 'Inconsistent or unpredictable'} />
              <AnswerTile text="Largely absent or ineffective" onClick={() => handleAnswerDirect('managerQuality', 'Largely absent or ineffective', 'q_workmode')} selected={state.managerQuality === 'Largely absent or ineffective'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q_workmode' && (
          <ScreenWrapper id="q_workmode">
            <QuestionHeader current={15} total={16} />
            <h2 className="text-3xl font-serif mb-12">How do you primarily work or study?</h2>
            <div className="w-full">
              <AnswerTile text="Fully in-person" onClick={() => handleAnswerDirect('workMode', 'Fully in-person', 'q13')} selected={state.workMode === 'Fully in-person'} />
              <AnswerTile text="Hybrid" onClick={() => handleAnswerDirect('workMode', 'Hybrid', 'q13')} selected={state.workMode === 'Hybrid'} />
              <AnswerTile text="Fully remote" onClick={() => handleAnswerDirect('workMode', 'Fully remote', 'q13')} selected={state.workMode === 'Fully remote'} />
              <AnswerTile text="It varies constantly" onClick={() => handleAnswerDirect('workMode', 'It varies constantly', 'q13')} selected={state.workMode === 'It varies constantly'} />
            </div>
          </ScreenWrapper>
        )}

        {screen === 'q13' && (
          <ScreenWrapper id="q13">
            <QuestionHeader current={16} total={17} />
            <h2 className="text-2xl font-serif mb-8">One thing that would genuinely change your performance or motivation right now:</h2>
            <textarea
              className="w-full h-40 bg-white/5 border border-border-subtle p-6 text-white placeholder:text-[#444444] mb-8 outline-none focus:border-white/30 transition-all font-sans tracking-tight-custom text-sm"
              placeholder="Be honest - this is anonymous and the most interesting answer in the form."
              value={state.q13}
              onChange={(e) => setState(prev => ({ ...prev, q13: e.target.value }))}
            />
            <button 
              onClick={() => setScreen('q_demographics')} 
              className="bg-white text-black px-12 py-6 uppercase tracking-[0.2em] font-bold text-sm w-full mb-6 font-sans tracking-tight-custom"
            >
              Continue →
            </button>
            <button onClick={() => setScreen('q_demographics')} className="text-[#bbbbbb] text-[11px] uppercase tracking-[0.3em] hover:text-white transition-colors font-sans tracking-tight-custom">Skip this →</button>
          </ScreenWrapper>
        )}

        {screen === 'q_demographics' && (
          <ScreenWrapper id="q_demographics">
            <QuestionHeader current={17} total={17} />
            <h2 className="text-3xl font-serif mb-12">Just a few final details for the dataset.</h2>
            <div className="w-full space-y-6 mb-12 text-left">
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-white/40 mb-2">Age</label>
                <input 
                  type="number" 
                  value={state.demographics?.age === undefined ? '' : state.demographics.age}
                  onChange={e => setState(prev => ({ ...prev, demographics: { ...prev.demographics!, age: e.target.value === '' ? undefined : parseInt(e.target.value) } }))}
                  className="w-full bg-white/5 border border-border-subtle p-4 text-white outline-none focus:border-white/30 transition-all font-sans tracking-tight-custom"
                  placeholder="e.g. 28"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-white/40 mb-2">Gender</label>
                <select 
                  value={state.demographics?.gender || ''}
                  onChange={e => setState(prev => ({ ...prev, demographics: { ...prev.demographics!, gender: e.target.value } }))}
                  className="w-full bg-white/5 border border-border-subtle p-4 text-white outline-none focus:border-white/30 transition-all appearance-none font-sans tracking-tight-custom"
                >
                  <option value="" disabled>Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-white/40 mb-2">Years of Experience</label>
                <input 
                  type="number" 
                  value={state.demographics?.experience === undefined ? '' : state.demographics.experience}
                  onChange={e => setState(prev => ({ ...prev, demographics: { ...prev.demographics!, experience: e.target.value === '' ? undefined : parseInt(e.target.value) } }))}
                  className="w-full bg-white/5 border border-border-subtle p-4 text-white outline-none focus:border-white/30 transition-all font-sans tracking-tight-custom"
                  placeholder="e.g. 5"
                />
              </div>
            </div>
            <button 
              onClick={() => {
                const { age, gender, experience } = state.demographics || {};
                if (!age || !gender || experience === undefined || experience === null || experience.toString() === '') {
                  alert("Please fill in all demographic fields to continue.");
                  return;
                }
                calculateArchetype();
              }} 
              className="bg-white text-black px-12 py-6 uppercase tracking-[0.2em] font-bold text-sm w-full mb-6 font-sans tracking-tight-custom"
            >
              Submit →
            </button>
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
            
            <LiveStatsTicker />
          </ScreenWrapper>
        )}
      </AnimatePresence>
    </div>
  );
}
