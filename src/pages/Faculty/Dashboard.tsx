import { SocietyLogo } from "@/components/SocietyLogo";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore } from "@/store/facultyDataStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Trophy, CalendarClock, ScrollText, Target } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { mockSocieties } from "@/mock/societies";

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
}

const DonutCard = ({ label, value, max, color, trackColor, shouldStart }: DonutCardProps) => {
  const count = useCountUp(value, 1200, shouldStart);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const progress = shouldStart ? Math.min(1, count / max) : 0;
  const strokeDashoffset = circumference - progress * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-1 sm:p-4 shrink-0 w-[32%] sm:w-auto min-w-0">
      <div className="relative w-16 h-16 sm:w-36 sm:h-36 shrink-0">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          {/* Track */}
          <circle
            cx="60" cy="60" r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth="10"
          />
          {/* Progress arc */}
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
        {/* Center value */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-base sm:text-3xl font-bold text-foreground">{count}</span>
        </div>
      </div>
      <span className="text-[8px] sm:text-xs font-bold text-muted-foreground uppercase tracking-widest mt-2 sm:mt-3 text-center leading-tight min-w-0 break-words max-w-[80px] sm:max-w-none">{label}</span>
    </div>
  );
};

export default function Dashboard() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const society = mockSocieties.find(s => s.id === societyId);
  const societyName = society?.name || societyId || "Your Society";
  const societyAcronym = society?.acronym;

  const { getSocietyData } = useFacultyDataStore();
  const societyData = getSocietyData(societyId);

  const stats = {
    students: societyData.studentMembers.length,
    faculty: societyData.facultyMembers.length,
    events: societyData.activities.length,
  };

  // Upcoming events: pull from activities store, filter status === Upcoming, sort by date, take top 4
  const upcomingEvents = societyData.activities
    .filter(a => a.status === "Upcoming" && a.date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4)
    .map(a => {
      let formattedTime = a.time;
      if (a.time) {
        const [hoursStr, minutesStr] = a.time.split(":");
        if (hoursStr && minutesStr) {
          const hours = parseInt(hoursStr, 10);
          const ampm = hours >= 12 ? "PM" : "AM";
          const hrs12 = hours % 12 || 12;
          formattedTime = `${hrs12}:${minutesStr} ${ampm}`;
        }
      }

      return {
        id: a.id,
        title: a.title,
        category: a.category || "Event",
        venue: a.venue || "TBD",
        date: new Date(a.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
        time: formattedTime,
      };
    });

  const recentAchievementObj =
    societyData.achievements && societyData.achievements.length > 0
      ? societyData.achievements[societyData.achievements.length - 1]
      : null;

  const recentAchievement = recentAchievementObj
    ? `${recentAchievementObj.name} (${recentAchievementObj.type}) - ₹${recentAchievementObj.amountINR}`
    : "No Achievements for now";

  // FIX 1: Guard against empty/falsy vision & mission from store
  const vision = societyData.vision?.trim() || "Not added yet.";
  const mission = societyData.mission?.trim() || "Not added yet.";

  // FIX 2: Guard against missing swoc keys from store
  const swoc = {
    strengths:     societyData.swoc?.strengths?.trim()     || "Not added yet.",
    weaknesses:    societyData.swoc?.weaknesses?.trim()    || "Not added yet.",
    opportunities: societyData.swoc?.opportunities?.trim() || "Not added yet.",
    challenges:    societyData.swoc?.challenges?.trim()    || "Not added yet.",
  };

  // Trigger animations on mount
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
      { threshold: 0.2 }
    );
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-start">
        <div className="flex items-center gap-5">
          <SocietyLogo society={{ name: societyName, acronym: societyAcronym }} className="h-16 w-16 sm:h-24 sm:w-24 text-xl sm:text-3xl shadow-sm" />
          <div>
            <h1 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-tight">{societyName}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Society Dashboard Overview</p>
          </div>
        </div>
        {societyData.establishment?.establishmentYear && (
          <div className="sm:text-right sm:-mt-6">
            <p className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-1">Establishment Year</p>
            <div className="inline-flex items-center justify-center px-4 py-1.5 bg-primary/10 text-primary font-bold rounded-full border border-primary/20">
              {societyData.establishment.establishmentYear}
            </div>
          </div>
        )}
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        {/* Left/Main Content Column */}
        <div className="sm:col-span-2 space-y-4 sm:space-y-6">

          {/* Top Row: Animated Donut KPI Cards */}
          <Card>
            <CardContent className="p-2 sm:p-6" ref={cardRef}>
              <div className="flex flex-nowrap justify-between sm:justify-around items-start sm:items-center gap-1 sm:gap-4 overflow-hidden">
                <DonutCard
                  label="Student Members"
                  value={stats.students}
                  max={2000}
                  color="#3b82f6"
                  trackColor="#dbeafe"
                  shouldStart={started}
                />
                <DonutCard
                  label="Faculty Members"
                  value={stats.faculty}
                  max={2000}
                  color="#a855f7"
                  trackColor="#f3e8ff"
                  shouldStart={started}
                />
                <DonutCard
                  label="Event Count"
                  value={stats.events}
                  max={2000}
                  color="#22c55e"
                  trackColor="#dcfce7"
                  shouldStart={started}
                />
              </div>
            </CardContent>
          </Card>

          {/* Recent Achievement Banner */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-primary/10 border border-primary/20 rounded-xl p-4 flex items-center gap-4 shadow-sm"
          >
            <div className="p-3 bg-primary/20 rounded-full text-primary">
              <Trophy size={24} />
            </div>
            <div>
              <h3 className="font-semibold text-primary">Recent Achievement</h3>
              <p className="text-sm text-muted-foreground">{recentAchievement}</p>
            </div>
          </motion.div>

          {/* V&M and SWOC Section */}
          <div className="grid grid-cols-2 gap-2 sm:gap-6">
            {/* Vision & Mission */}
            <Card className="flex flex-col h-full overflow-hidden">
              <CardHeader className="pb-1 sm:pb-2 border-b px-2 sm:px-6">
                <CardTitle className="text-[9px] sm:text-lg flex items-center gap-1 sm:gap-2 min-w-0 break-words leading-tight">
                  <Target className="w-3 h-3 sm:w-5 sm:h-5 text-primary shrink-0" /> <span className="whitespace-nowrap sm:whitespace-normal">Vision & Mission</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-2 sm:p-4 flex-1 overflow-y-auto max-h-[250px] space-y-2 sm:space-y-4">
                <div className="min-w-0 break-words">
                  <h4 className="font-semibold text-[8px] sm:text-sm mb-0.5 sm:mb-1 leading-tight">Vision</h4>
                  <p className="text-[7px] sm:text-sm text-muted-foreground whitespace-pre-wrap leading-tight">{vision}</p>
                </div>
                <div className="min-w-0 break-words">
                  <h4 className="font-semibold text-[8px] sm:text-sm mb-0.5 sm:mb-1 leading-tight">Mission</h4>
                  <p className="text-[7px] sm:text-sm text-muted-foreground whitespace-pre-wrap leading-tight">{mission}</p>
                </div>
              </CardContent>
            </Card>

            {/* SWOC Analysis */}
            <Card className="flex flex-col h-full overflow-hidden">
              <CardHeader className="pb-1 sm:pb-2 border-b px-2 sm:px-6">
                <CardTitle className="text-[9px] sm:text-lg flex items-center gap-1 sm:gap-2 min-w-0 break-words leading-tight">
                  <ScrollText className="w-3 h-3 sm:w-5 sm:h-5 text-primary shrink-0" /> <span className="whitespace-nowrap sm:whitespace-normal">SWOC Analysis</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-1 sm:p-4 flex-1 overflow-y-auto max-h-[250px] space-y-4">
                <div className="grid grid-cols-2 gap-1 sm:gap-4">
                  <div className="p-1 sm:p-3 bg-green-500/10 rounded border border-green-500/20 min-w-0 break-words">
                    <h4 className="font-semibold text-[7px] sm:text-sm text-green-700 dark:text-green-400 leading-tight">Strengths</h4>
                    <p className="text-[6px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 whitespace-pre-wrap leading-tight">{swoc.strengths}</p>
                  </div>
                  <div className="p-1 sm:p-3 bg-red-500/10 rounded border border-red-500/20 min-w-0 break-words">
                    <h4 className="font-semibold text-[7px] sm:text-sm text-red-700 dark:text-red-400 leading-tight">Weaknesses</h4>
                    <p className="text-[6px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 whitespace-pre-wrap leading-tight">{swoc.weaknesses}</p>
                  </div>
                  <div className="p-1 sm:p-3 bg-blue-500/10 rounded border border-blue-500/20 min-w-0 break-words">
                    <h4 className="font-semibold text-[7px] sm:text-sm text-blue-700 dark:text-blue-400 leading-tight">Opportunities</h4>
                    <p className="text-[6px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 whitespace-pre-wrap leading-tight">{swoc.opportunities}</p>
                  </div>
                  <div className="p-1 sm:p-3 bg-orange-500/10 rounded border border-orange-500/20 min-w-0 break-words">
                    <h4 className="font-semibold text-[7px] sm:text-sm text-orange-700 dark:text-orange-400 leading-tight">Challenges</h4>
                    <p className="text-[6px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 whitespace-pre-wrap leading-tight">{swoc.challenges}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

        </div>

        {/* Right Column: Upcoming Events */}
        <div className="space-y-6">
          <Card className="h-full flex flex-col min-w-0 overflow-hidden">
            <CardHeader className="pb-2 sm:pb-4 border-b px-2 sm:px-6">
              <CardTitle className="text-xs sm:text-lg flex items-center gap-1 sm:gap-2">
                <CalendarClock className="w-3 h-3 sm:w-5 sm:h-5 text-primary shrink-0" /> <span className="truncate">Upcoming Events</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-y-auto">
              {upcomingEvents.length > 0 ? (
                <ul className="divide-y">
                  {upcomingEvents.map((event) => (
                    <li key={event.id} className="p-2 sm:p-4 hover:bg-muted/50 transition-colors min-w-0 break-words">
                      <h4 className="font-medium text-[9px] sm:text-base text-foreground mb-0.5 sm:mb-1 truncate sm:whitespace-normal">{event.title}</h4>
                      <div className="flex items-center text-[7px] sm:text-xs text-muted-foreground gap-1 sm:gap-3 flex-wrap">
                        <span className="flex items-center gap-0.5 sm:gap-1"><CalendarClock size={10} className="sm:w-3 sm:h-3" /> <span className="truncate max-w-[60px] sm:max-w-none">{event.date}</span></span>
                        <span className="flex items-center gap-0.5 sm:gap-1">@ {event.time}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-3 sm:p-6 text-center text-muted-foreground text-[8px] sm:text-sm">
                  No upcoming events scheduled.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
