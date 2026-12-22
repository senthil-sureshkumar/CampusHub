import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { Users, RefreshCw, BarChart2, PieChart } from "lucide-react";
import { useEffect, useRef, useState } from "react";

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
          <Button variant="outline" size="sm" asChild className="h-8 px-2 sm:px-3 text-[10px] sm:text-sm border-[#00629B] text-[#00629B] hover:bg-[#00629B]/10 hover:text-[#00629B] whitespace-nowrap">
            <Link to="/login/admin">Admin Login</Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="h-8 px-2 sm:px-3 text-[10px] sm:text-sm border-[#002D62] text-[#002D62] hover:bg-[#002D62]/10 hover:text-[#002D62] whitespace-nowrap">
            <Link to="/login/faculty">Faculty Login</Link>
          </Button>
        </div>
      </motion.header>
 
      <main role="main" className="flex-1 flex flex-col items-center justify-start text-center bg-background">
        
        {/* Hero Section */}
        <div className="w-full pt-16 pb-0 px-4 bg-muted/30 border-b flex flex-col items-center overflow-hidden">
        <motion.div
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
          }}
          initial="hidden"
          animate="visible"
          className="max-w-3xl relative z-10"
        >
          <motion.h1 
            variants={{
              hidden: { opacity: 0, y: 24 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.5, type: "spring" as const, stiffness: 60 } }
            }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-wide mb-5 leading-tight"
          >
            Digital Activity Management<br className="hidden sm:block" /> System for Clubs & Societies
          </motion.h1>
          <motion.p 
            variants={{
              hidden: { opacity: 0, y: 24 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.5, type: "spring" as const, stiffness: 60 } }
            }}
            className="text-base sm:text-lg md:text-xl text-muted-foreground mb-8 text-balance"
          >
            Streamline quarterly reviews, track achievements, and generate comprehensive annual reports across 12 clubs and societies.
          </motion.p>
        </motion.div>
        </div>

        {/* Vision & Mission */}
        <div id="about" className="w-full py-12 px-4 bg-slate-50 dark:bg-slate-900/40 border-b">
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
              <div className="inline-block border-b-[3px] border-[#00629b] pb-1 mb-6">
                <h3 className="text-xl font-bold uppercase tracking-widest text-[#00629b]">
                  Our Vision
                </h3>
              </div>
              <p className="text-base text-muted-foreground leading-relaxed max-w-sm mx-auto font-medium text-center">
                To create a structured ecosystem that empowers clubs and societies to achieve technical excellence, leadership development, innovation, community engagement, and measurable impact while contributing to the advancement of technology for humanity.
              </p>
            </motion.div>
            
            <motion.div 
              variants={{
                hidden: { opacity: 0, x: 30 },
                visible: { opacity: 1, x: 0, transition: { duration: 0.5, type: "spring" as const, damping: 20 } }
              }}
              className="px-6 flex flex-col items-center text-center"
            >
              <div className="inline-block border-b-[3px] border-[#00629b] pb-1 mb-6">
                <h3 className="text-xl font-bold uppercase tracking-widest text-[#00629b]">
                  Our Mission
                </h3>
              </div>
              <p className="text-base text-muted-foreground leading-relaxed max-w-sm mx-auto font-medium text-center">
                To provide a unified digital platform that enables clubs and societies to effectively manage members, document activities, monitor progress, and generate comprehensive reports for continuous improvement and institutional excellence.
              </p>
            </motion.div>
          </motion.div>
        </div>
 
        {/* Stats Row */}
        <div id="features" className="w-full py-12 px-4 bg-muted/30 flex flex-col items-center">
          <h2 className="text-3xl font-bold tracking-tight mb-12 text-foreground">Platform Overview</h2>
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
            <StatCard value={12}  label="Clubs & Societies"    sub="2025–26"           delay={0}   shouldStart={statsVisible} />
            <StatCard value={195} label="SCOPE Members"     sub="Active this year"  delay={100} shouldStart={statsVisible} />
            <StatCard value={4}   label="Quarterly Reviews" sub="Per academic year" delay={200} shouldStart={statsVisible} />
            <AnimatedPercentCard value={100} label="Automated Reports" sub="Annually" delay={300} shouldStart={statsVisible} />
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
              <HowItWorksCard
                icon={Users}
                title="Manage Societies"
                description="Admin assigns SCOPE members and manages society details for each academic year."
              />
              <HowItWorksCard
                icon={RefreshCw}
                title="Track Activities"
                description="Faculty logs quarterly activities, events, and achievements for their respective societies."
              />
              <HowItWorksCard
                icon={BarChart2}
                title="Generate Reports"
                description="Automatically compile quarterly and annual report files for review and submission."
              />
              <HowItWorksCard
                icon={PieChart}
                title="Analysis Report"
                description="Gain comprehensive insights and analytics to evaluate the performance of the societies."
              />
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
