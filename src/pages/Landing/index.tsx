import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  Users, RefreshCw, BarChart2, PieChart, ArrowRight, CalendarCheck, ClipboardCheck, Trophy,
  Wallet, FileSpreadsheet, ShieldCheck, CheckCircle2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

// ── Content ──────────────────────────────────────────────────────────────────

const FEATURES = [
  { icon: CalendarCheck, title: "Activity tracking", text: "Events, workshops, webinars and symposiums with venue, coordinator and status, plus meetings and minutes." },
  { icon: ClipboardCheck, title: "Quarterly reviews", text: "Coordinators submit Q1–Q4 reports; admins approve or request changes with comments." },
  { icon: Wallet, title: "Grants & funding", text: "Record grants applied for and received, with amounts, dates and supporting proof." },
  { icon: Trophy, title: "Achievements", text: "Capture student and professional achievements and surface them on each club's dashboard." },
  { icon: FileSpreadsheet, title: "Bulk member import", text: "Upload member lists from Excel, CSV, PDF or Word and review them before saving." },
  { icon: ShieldCheck, title: "Secure by design", text: "JWT sign-in, hashed passwords and server-enforced access so a club only sees its own data." },
];

const ROLES = [
  {
    title: "Faculty coordinator",
    subtitle: "Manage one club end to end.",
    points: ["Maintain vision, mission and SWOC", "Log activities, meetings, grants and achievements", "Import member lists and keep records", "Submit quarterly reports for review"],
    cta: "Faculty sign in", to: "/login/faculty", primary: true,
  },
  {
    title: "College administrator",
    subtitle: "Oversee every club at a glance.",
    points: ["Dashboard with live totals across all clubs", "Club performance rankings", "Approve or reject quarterly submissions", "Track grants, achievements and events"],
    cta: "Admin sign in", to: "/login/admin", primary: false,
  },
];

const heroItem = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, type: "spring" as const, stiffness: 60 } },
};

// ── Shared Animation Variants ────────────────────────────────────────────────

const statItem = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5, type: "spring" as const, stiffness: 100 } }
};

const howItWorksItem = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

// ── Animated counter hook — triggers only when visible ────────────────────
function useCountUp(target: number, duration = 1400, startDelay = 0, shouldStart = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!shouldStart) return;
    let timeout: ReturnType<typeof setTimeout>;
    let raf: number;
    timeout = setTimeout(() => {
      const start = performance.now();
      const step = (now: number) => {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.round(eased * target));
        if (progress < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, startDelay);
    return () => { clearTimeout(timeout); cancelAnimationFrame(raf); };
  }, [target, duration, startDelay, shouldStart]);
  return count;
}

function StatCard({ value, label, sub, delay, shouldStart }: {
  value: number; label: string; sub: string; delay: number; shouldStart: boolean;
}) {
  const count = useCountUp(value, 1400, delay, shouldStart);
  return (
    <motion.div variants={statItem} className="flex-1 basis-[140px] sm:basis-[180px] max-w-[280px] p-4 sm:p-6 bg-card rounded-xl border shadow-sm flex flex-col items-center text-center justify-center h-[140px] sm:h-[160px]">
      <div className="text-3xl sm:text-4xl font-bold text-primary mb-1">{count}</div>
      <div className="text-sm sm:text-base text-muted-foreground font-medium mt-1 leading-tight">{label}</div>
      <div className="text-xs text-muted-foreground mt-1">{sub}</div>
    </motion.div>
  );
}

function AnimatedPercentCard({ value, label, sub, delay, shouldStart }: {
  value: number; label: string; sub: string; delay: number; shouldStart: boolean;
}) {
  const count = useCountUp(value, 1400, delay, shouldStart);
  return (
    <motion.div variants={statItem} className="flex-1 basis-[140px] sm:basis-[180px] max-w-[280px] p-4 sm:p-6 bg-card rounded-xl border shadow-sm flex flex-col items-center text-center justify-center h-[140px] sm:h-[160px]">
      <div className="text-3xl sm:text-4xl font-bold text-primary mb-1">{count}%</div>
      <div className="text-sm sm:text-base text-muted-foreground font-medium mt-1 leading-tight">{label}</div>
      <div className="text-xs text-muted-foreground mt-1">{sub}</div>
    </motion.div>
  );
}

// ── How-It-Works card with hover icon animation ────────────────────────────
function HowItWorksCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <motion.div
      variants={howItWorksItem}
      whileHover={{ scale: 1.03, boxShadow: "0px 10px 30px rgba(0, 98, 155, 0.15)" }}
      className="p-6 bg-card rounded-xl border shadow-sm flex flex-col items-center gap-3 cursor-default bg-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="p-3 bg-primary/10 rounded-full">
        <motion.div animate={{ y: hovered ? -4 : 0 }} transition={{ type: "spring" as const, stiffness: 300, damping: 20 }}>
          <Icon className="text-primary" size={24} />
        </motion.div>
      </div>
      <h3 className="font-semibold text-lg">{title}</h3>
      <p className="text-sm text-muted-foreground text-center text-balance">{description}</p>
    </motion.div>
  );
}

// ── Main Landing page ──────────────────────────────────────────────────────
export default function Landing() {
  // Fix #3 — force scroll to top on reload, overriding browser scroll restoration
  useEffect(() => {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);
    return () => {
      if ("scrollRestoration" in history) {
        history.scrollRestoration = "auto";
      }
    };
  }, []);

  // Intersection Observer — fires counter only when stats row scrolls into view (20% threshold)
  const statsRef = useRef<HTMLDivElement>(null);
  const statsVisible = useInView(statsRef, { once: true, amount: 0.2 });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col scroll-smooth">
      <motion.header 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, type: "spring" as const, stiffness: 80 }}
        className="py-2 sm:py-3 px-2 sm:px-4 md:px-10 flex items-center justify-between gap-2 sm:gap-4 border-b bg-card/80 backdrop-blur-sm shadow-sm sticky top-0 z-50 overflow-hidden w-full"
      >
        <div className="flex items-center gap-1 sm:gap-4 shrink-0">
          <a href="/" className="cursor-pointer block shrink-0" aria-label="CampusHub Home">
            <BrandMark className="h-10 w-10" />
          </a>
          <span className="text-sm sm:text-lg font-bold tracking-tight text-primary whitespace-nowrap">CampusHub</span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Button variant="outline" size="sm" asChild className="h-8 px-2 sm:px-3 text-[10px] sm:text-sm border-primary text-primary hover:bg-primary/10 hover:text-primary whitespace-nowrap">
            <Link to="/login/admin">Admin Login</Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="h-8 px-2 sm:px-3 text-[10px] sm:text-sm border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground whitespace-nowrap">
            <Link to="/login/faculty">Faculty Login</Link>
          </Button>
        </div>
      </motion.header>
 
      <main role="main" className="flex-1 flex flex-col items-center justify-start text-center bg-background">
        
        {/* Hero Section */}
        <div className="w-full pt-14 sm:pt-20 px-4 bg-gradient-to-b from-primary/10 via-muted/30 to-background border-b flex flex-col items-center overflow-hidden">
          <motion.div
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.12 } }
            }}
            initial="hidden"
            animate="visible"
            className="max-w-3xl relative z-10 flex flex-col items-center"
          >
            <motion.span
              variants={heroItem}
              className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs sm:text-sm font-medium text-primary mb-6"
            >
              <ShieldCheck size={14} /> College club &amp; society management
            </motion.span>
            <motion.h1 variants={heroItem} className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-5 leading-[1.1]">
              Run every club on campus from <span className="text-primary">one place</span>
            </motion.h1>
            <motion.p variants={heroItem} className="text-base sm:text-lg md:text-xl text-muted-foreground mb-8 text-balance">
              Log activities, meetings, grants and achievements, submit quarterly reviews, and give administrators a live view of how every club is doing.
            </motion.p>
            <motion.div variants={heroItem} className="flex flex-col sm:flex-row gap-3 mb-12">
              <Button size="lg" asChild className="h-12 px-7 text-base">
                <Link to="/login/faculty">Faculty sign in <ArrowRight className="ml-2" size={18} /></Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-12 px-7 text-base">
                <Link to="/login/admin">Admin sign in</Link>
              </Button>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.7, type: "spring" as const, stiffness: 50 }}
            className="w-full max-w-5xl rounded-t-2xl border border-b-0 bg-card shadow-2xl shadow-primary/10 overflow-hidden"
          >
            <div className="flex items-center gap-1.5 px-4 py-3 border-b bg-muted/50">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-400/70" />
            </div>
            <img
              src="/screenshots/admin-rankings.png"
              alt="Admin dashboard ranking clubs by activity"
              className="w-full block"
              loading="eager"
            />
          </motion.div>
        </div>

        {/* Features */}
        <div id="features" className="w-full py-16 px-4 bg-background flex flex-col items-center">
          <div className="w-full max-w-6xl">
            <h2 className="text-3xl font-bold tracking-tight mb-3 text-center">Everything a club needs to stay on record</h2>
            <p className="text-muted-foreground text-center mb-12 max-w-2xl mx-auto text-balance">
              Replace spreadsheets and email threads with one structured system.
            </p>
            <motion.div
              variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } }}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-left"
            >
              {FEATURES.map((f) => (
                <motion.div
                  key={f.title}
                  variants={howItWorksItem}
                  whileHover={{ y: -4 }}
                  className="p-6 bg-card rounded-xl border shadow-sm"
                >
                  <div className="inline-flex p-3 bg-primary/10 rounded-lg mb-4">
                    <f.icon className="text-primary" size={22} />
                  </div>
                  <h3 className="font-semibold text-lg mb-1.5">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.text}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Two roles */}
        <div id="roles" className="w-full py-16 px-4 bg-muted/30 border-y flex flex-col items-center">
          <div className="w-full max-w-5xl">
            <h2 className="text-3xl font-bold tracking-tight mb-12 text-center">Built for two kinds of users</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
              {ROLES.map((r) => (
                <div key={r.title} className="p-7 bg-card rounded-2xl border shadow-sm flex flex-col">
                  <h3 className="text-xl font-semibold mb-1">{r.title}</h3>
                  <p className="text-sm text-muted-foreground mb-5">{r.subtitle}</p>
                  <ul className="space-y-2.5 mb-7 flex-1">
                    {r.points.map((p) => (
                      <li key={p} className="flex gap-2.5 text-sm">
                        <CheckCircle2 size={18} className="text-primary shrink-0 mt-0.5" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                  <Button asChild variant={r.primary ? "default" : "outline"} className="w-full">
                    <Link to={r.to}>{r.cta} <ArrowRight className="ml-2" size={16} /></Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Vision & Mission */}
        <div id="about" className="w-full py-14 px-4 bg-background border-b">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-12 w-full max-w-5xl mx-auto relative"
          >
            <motion.div 
              variants={{
                hidden: { opacity: 0, x: -30 },
                visible: { opacity: 1, x: 0, transition: { duration: 0.5, type: "spring" as const, damping: 20 } }
              }}
              className="px-6 flex flex-col items-center text-center"
            >
              <div className="inline-block border-b-[3px] border-primary pb-1 mb-6">
                <h3 className="text-xl font-bold uppercase tracking-widest text-primary">Our Vision</h3>
              </div>
              <p className="text-base text-muted-foreground leading-relaxed max-w-sm mx-auto font-medium">
                A structured ecosystem where every club can achieve technical excellence, grow leaders, and show measurable impact.
              </p>
            </motion.div>
            <motion.div 
              variants={{
                hidden: { opacity: 0, x: 30 },
                visible: { opacity: 1, x: 0, transition: { duration: 0.5, type: "spring" as const, damping: 20 } }
              }}
              className="px-6 flex flex-col items-center text-center"
            >
              <div className="inline-block border-b-[3px] border-primary pb-1 mb-6">
                <h3 className="text-xl font-bold uppercase tracking-widest text-primary">Our Mission</h3>
              </div>
              <p className="text-base text-muted-foreground leading-relaxed max-w-sm mx-auto font-medium">
                One platform to manage members, document activities, monitor progress and generate reports for continuous improvement.
              </p>
            </motion.div>
          </motion.div>
        </div>

        {/* Stats Row */}
        <div className="w-full py-14 px-4 bg-muted/30 flex flex-col items-center">
          <h2 className="text-3xl font-bold tracking-tight mb-10 text-foreground">Platform Overview</h2>
          <motion.div
            ref={statsRef}
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
            }}
            initial="hidden"
            animate={statsVisible ? "visible" : "hidden"}
            className="flex flex-wrap justify-center gap-4 sm:gap-6 w-full max-w-6xl"
          >
            <StatCard value={12}  label="Clubs & Societies" sub="Demo data"         delay={0}   shouldStart={statsVisible} />
            <StatCard value={2}   label="User Roles"        sub="Admin & Faculty"   delay={100} shouldStart={statsVisible} />
            <StatCard value={4}   label="Quarterly Reviews" sub="Per academic year" delay={200} shouldStart={statsVisible} />
            <AnimatedPercentCard value={100} label="Role-based Access" sub="Per-club data isolation" delay={300} shouldStart={statsVisible} />
          </motion.div>
        </div>
 
        {/* How It Works */}
        <div id="how-it-works" className="w-full py-16 px-4 bg-background flex flex-col items-center">
          <div className="w-full max-w-6xl">
            <h2 className="text-3xl font-bold tracking-tight mb-12 text-foreground text-center">How It Works</h2>
            <motion.div 
              variants={{
                hidden: { opacity: 0 },
                visible: { opacity: 1, transition: { staggerChildren: 0.12 } }
              }}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
            >
              <HowItWorksCard icon={Users} title="Manage Clubs" description="Admin sets up clubs and faculty coordinators for each academic year." />
              <HowItWorksCard icon={RefreshCw} title="Track Activities" description="Coordinators log events, meetings, grants and achievements as they happen." />
              <HowItWorksCard icon={BarChart2} title="Submit & Review" description="Quarterly reports are submitted, then approved or sent back with comments." />
              <HowItWorksCard icon={PieChart} title="Analyse" description="Dashboards and rankings show how every club is performing." />
            </motion.div>
          </div>
        </div>

      </main>
 
      <motion.footer 
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: true, amount: 0.2 }}
        className="w-full py-12 px-6 md:px-10 border-t bg-muted text-muted-foreground text-sm"
      >
        <div className="w-full flex flex-col md:flex-row justify-between items-start gap-8 mb-8">
          <div className="max-w-sm">
            <div className="flex items-center gap-2 mb-4">
              <BrandMark className="h-10 w-10" />
              <span className="font-bold text-foreground text-lg">CampusHub</span>
            </div>
            <p className="mb-4">
              Empowering clubs and societies to achieve technical excellence, leadership development, and measurable impact through streamlined activity management.
            </p>
          </div>

          <div className="text-left">
            <h4 className="font-semibold text-foreground mb-4">Contact</h4>
            <ul className="space-y-2">
              <li>CampusHub</li>
              <li>123 College Road</li>
              <li>Your City, State 000000</li>
              <li><a href="mailto:contact@example.com" className="hover:text-primary transition-colors mt-2 block">contact@example.com</a></li>
            </ul>
          </div>
        </div>
        <div className="w-full border-t border-border pt-8 text-center">
          <p className="inline-block">© 2026 CampusHub. All rights reserved.</p>
        </div>
      </motion.footer>
    </div>
  );
}
