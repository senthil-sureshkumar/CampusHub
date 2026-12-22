import { Trophy } from "lucide-react";
import { SocietyLogo } from "@/components/SocietyLogo";
import { useFacultyDataStore } from "@/store/facultyDataStore";
import { getCurrentAcademicYear } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard } from "lucide-react";
import { mockSocieties } from "@/mock/societies";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { adminApi, type SocietySummary } from "@/lib/api";
import { toast } from "sonner";

// ── Animated count-up hook ─────────────────────────────────────────────────
function useCountUp(target: number, duration = 1200, shouldStart = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!shouldStart) return;
    let raf: number;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, shouldStart]);
  return count;
}

// ── Radial/Donut KPI Card ──────────────────────────────────────────────────
interface DonutCardProps {
  label: string;
  value: number;
  max: number;
  color: string;
  trackColor: string;
  shouldStart: boolean;
  prefix?: string;
  /** Abbreviate large numbers (1.6L, 2.4Cr) so they fit inside the ring. */
  compact?: boolean;
}

/** Indian-style abbreviation: 1,60,000 -> 1.6L, 2,40,00,000 -> 2.4Cr. */
const compactNumber = (n: number) => {
  const fmt = (v: number, s: string) => `${Number(v.toFixed(1))}${s}`;
  if (n >= 1e7) return fmt(n / 1e7, "Cr");
  if (n >= 1e5) return fmt(n / 1e5, "L");
  if (n >= 1e4) return fmt(n / 1e3, "K");
  return n.toLocaleString("en-IN");
};

const DonutCard = ({ label, value, max, color, trackColor, shouldStart, prefix = "", compact = false }: DonutCardProps) => {
  const count = useCountUp(value, 1200, shouldStart);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const progress = shouldStart ? Math.min(1, count / max) : 0;
  const strokeDashoffset = circumference - progress * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-1 sm:p-4 w-full">
      <div className="relative w-16 h-16 sm:w-36 sm:h-36">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60" cy="60" r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth="10"
          />
          <motion.circle
            cx="60" cy="60" r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: shouldStart ? strokeDashoffset : circumference }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[10px] sm:text-3xl font-bold text-foreground truncate px-1">
            {prefix}{compact ? compactNumber(count) : count.toLocaleString('en-IN')}
          </span>
        </div>
      </div>
      <span className="text-[6px] sm:text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1 sm:mt-3 text-center w-full truncate px-1">{label}</span>
    </div>
  );
};

export default function Dashboard() {
  const { data } = useFacultyDataStore(); // member lists are still browser-local
  const [summaries, setSummaries] = useState<SocietySummary[]>([]);
  useEffect(() => {
    adminApi.societies().then(setSummaries).catch(() => toast.error("Could not load dashboard data from the server."));
  }, []);
  const summaryById = new Map(summaries.map((s) => [String(s.id), s]));

  const academicYear = getCurrentAcademicYear();

  let totalFaculty = 0;
  let totalStudents = 0;
  let eventPlanCount = 0;
  let eventConductedCount = 0;
  let achievementCount = 0;
  let grantReceived = 0;
  let grantApplied = 0;
  let grantReceivedAmount = 0;

  Object.values(data).forEach(soc => {
    totalFaculty += soc.facultyMembers?.length || 0;
    totalStudents += soc.studentMembers?.length || 0;
  });
  summaries.forEach(s => {
    eventPlanCount += s.upcomingActivities;
    eventConductedCount += s.completedActivities;
    achievementCount += s.achievements;
    grantReceived += s.grantsReceived;
    grantApplied += s.grantsApplied;
    grantReceivedAmount += Number(s.grantReceivedAmount) || 0;
  });

  const rankings = mockSocieties.map(soc => {
    const s = summaryById.get(soc.id);
    const eventsConducted = s?.completedActivities ?? 0;
    const achievementsCount = s?.achievements ?? 0;
    const grantAmount = Number(s?.grantReceivedAmount) || 0;
    
    // Score logic: Events = 10 pts, Achievements = 50 pts, Grants = 1 pt per ₹1,000
    const score = (eventsConducted * 10) + (achievementsCount * 50) + (grantAmount / 1000);
    
    return {
      id: soc.id,
      name: soc.name,
      acronym: soc.acronym,
      logo: soc.logo,
      eventsConducted,
      achievements: achievementsCount,
      grantAmount,
      score
    };
  }).sort((a, b) => b.score - a.score);

  const [started, setStarted] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-col gap-3 sm:gap-6" ref={cardRef}>
      <div>
        <h1 className="text-lg sm:text-2xl font-semibold leading-none tracking-tight flex items-center gap-1.5 sm:gap-3">
          <LayoutDashboard className="w-5 h-5 sm:w-8 sm:h-8 text-primary shrink-0" />
          <span className="truncate">Admin Dashboard</span>
        </h1>
        <p className="text-[9px] sm:text-sm text-muted-foreground mt-1 line-clamp-2">Analytical reports across all {mockSocieties.length} societies for the {academicYear} academic year.</p>
      </div>

      <Tabs defaultValue="performance" className="w-full">
        <TabsList className="mb-2 sm:mb-4 grid w-full max-w-md grid-cols-2 h-7 sm:h-11 p-0.5 sm:p-1">
          <TabsTrigger value="performance" className="text-[9px] sm:text-base px-1 sm:px-3 h-full">Society Performance</TabsTrigger>
          <TabsTrigger value="rankings" className="text-[9px] sm:text-base px-1 sm:px-3 h-full">Society Rankings</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="mt-0">
          <Card>
        <CardContent className="p-3 sm:p-6">
          <div className="grid grid-cols-3 gap-2 sm:gap-8 justify-items-center">
            <DonutCard
              label="Total Societies"
              value={mockSocieties.length}
              max={44}
              color="#3b82f6"
              trackColor="#dbeafe"
              shouldStart={started}
            />
            <DonutCard
              label="Faculty Members"
              value={totalFaculty}
              max={1000}
              color="#a855f7"
              trackColor="#f3e8ff"
              shouldStart={started}
            />
            <DonutCard
              label="Student Members"
              value={totalStudents}
              max={5000}
              color="#ec4899"
              trackColor="#fce7f3"
              shouldStart={started}
            />
            <DonutCard
              label="Achievements"
              value={achievementCount}
              max={500}
              color="#f59e0b"
              trackColor="#fef3c7"
              shouldStart={started}
            />
            
            <DonutCard
              label="Events Planned"
              value={eventPlanCount}
              max={1000}
              color="#6366f1"
              trackColor="#e0e7ff"
              shouldStart={started}
            />
            <DonutCard
              label="Events Conducted"
              value={eventConductedCount}
              max={1000}
              color="#22c55e"
              trackColor="#dcfce7"
              shouldStart={started}
            />
            <DonutCard
              label="Grants Applied"
              value={grantApplied}
              max={200}
              color="#06b6d4"
              trackColor="#cffafe"
              shouldStart={started}
            />
            <DonutCard
              label="Grants Received"
              value={grantReceived}
              max={200}
              color="#14b8a6"
              trackColor="#ccfbf1"
              shouldStart={started}
            />
            <DonutCard
              label="Received Amount"
              value={grantReceivedAmount}
              max={1000000}
              color="#f43f5e"
              trackColor="#ffe4e6"
              shouldStart={started}
              prefix="₹"
              compact
            />
          </div>
        </CardContent>
      </Card>
      </TabsContent>

      <TabsContent value="rankings" className="mt-0">
      <Card>
        <CardHeader className="px-2 sm:px-6 py-3 sm:py-6">
          <CardTitle className="text-sm sm:text-xl flex items-center gap-1.5 sm:gap-3">
            <Trophy className="w-5 h-5 sm:w-9 sm:h-9 text-primary" /> 
            <span className="mt-0.5 sm:mt-1 truncate">Society Performance Ranking</span>
          </CardTitle>
          <p className="text-[8px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 line-clamp-2 leading-tight">Ranked dynamically based on events conducted, achievements, and grant amounts received.</p>
        </CardHeader>
        <CardContent className="px-0 sm:px-6 pb-2 sm:pb-6">
          <div className="border-0 sm:border rounded-none sm:rounded-xl overflow-hidden shadow-none sm:shadow-sm">
            <div className="max-h-[500px] overflow-y-auto relative">
              <Table>
                <TableHeader className="bg-muted/60 sticky top-0 z-10 backdrop-blur-sm">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[20px] sm:w-[80px] text-center font-bold px-0.5 sm:px-4 text-[7px] sm:text-sm h-6 sm:h-12">Rank</TableHead>
                    <TableHead className="font-bold px-1 sm:px-4 text-[7px] sm:text-sm h-6 sm:h-12">Society Name</TableHead>
                    <TableHead className="text-center font-bold px-0.5 sm:px-4 text-[7px] sm:text-sm h-6 sm:h-12 leading-[1.1] w-[35px] sm:w-auto">Events{" "}<br className="sm:hidden"/>Conducted</TableHead>
                    <TableHead className="text-center font-bold px-0.5 sm:px-4 text-[7px] sm:text-sm h-6 sm:h-12 w-[40px] sm:w-auto">Achievements</TableHead>
                    <TableHead className="text-right font-bold px-1 sm:px-4 text-[7px] sm:text-sm h-6 sm:h-12 leading-[1.1] w-[45px] sm:w-auto">Received{" "}<br className="sm:hidden"/>Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rankings.map((soc, index) => (
                    <TableRow key={soc.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="font-bold text-center px-0.5 sm:px-4 py-1.5 sm:py-4">
                        {index === 0 ? <span className="text-base sm:text-2xl drop-shadow-md">🥇</span> : 
                         index === 1 ? <span className="text-base sm:text-2xl drop-shadow-md">🥈</span> : 
                         index === 2 ? <span className="text-base sm:text-2xl drop-shadow-md">🥉</span> : 
                         <span className="text-muted-foreground font-semibold text-[8px] sm:text-sm">#{index + 1}</span>}
                      </TableCell>
                      <TableCell className="px-1 sm:px-4 py-1.5 sm:py-4">
                        <div className="flex items-center gap-1 sm:gap-3">
                          {soc && (
                            <div className="p-0.5 sm:p-1.5 bg-white rounded-sm sm:rounded-md shadow-sm border flex-shrink-0">
                              <SocietyLogo society={soc} className="w-6 h-6 sm:w-20 sm:h-20 object-contain" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-primary text-[7px] sm:text-sm leading-[1.2] line-clamp-2">{soc.name}</div>
                            <div className="text-[5.5px] sm:text-xs text-muted-foreground mt-0 sm:mt-0.5">{soc.acronym}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-medium px-0.5 sm:px-4 py-1.5 sm:py-4">
                        {soc.eventsConducted > 0 ? (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-800 text-[6px] sm:text-xs px-0.5 sm:px-2.5 py-0 sm:py-0.5 h-3 sm:h-5 min-w-0 font-semibold rounded-sm sm:rounded-full">
                            {soc.eventsConducted}
                          </Badge>
                        ) : <span className="text-[8px] sm:text-sm text-muted-foreground">-</span>}
                      </TableCell>
                      <TableCell className="text-center font-medium px-0.5 sm:px-4 py-1.5 sm:py-4">
                        {soc.achievements > 0 ? (
                          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800 text-[6px] sm:text-xs px-0.5 sm:px-2.5 py-0 sm:py-0.5 h-3 sm:h-5 min-w-0 font-semibold rounded-sm sm:rounded-full">
                            {soc.achievements}
                          </Badge>
                        ) : <span className="text-[8px] sm:text-sm text-muted-foreground">-</span>}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400 px-1 sm:px-4 py-1.5 sm:py-4 text-[6.5px] sm:text-sm whitespace-nowrap">
                        {soc.grantAmount > 0 ? `₹${soc.grantAmount.toLocaleString('en-IN')}` : <span className="text-muted-foreground/50">-</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
      </TabsContent>
      </Tabs>
    </div>
  );
}
