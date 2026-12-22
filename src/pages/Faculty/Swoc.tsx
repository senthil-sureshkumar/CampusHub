import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore } from "@/store/facultyDataStore";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { LineChart, Save, Eye, Pencil } from "lucide-react";

const QUADRANTS = [
  { key: "strengths",     label: "Strengths",     color: "green",  placeholder: "List the society's key strengths, active core team, resources..." },
  { key: "weaknesses",    label: "Weaknesses",    color: "red",    placeholder: "List areas of improvement, low engagement areas..." },
  { key: "opportunities", label: "Opportunities", color: "blue",   placeholder: "Upcoming events, collaborations, regional opportunities to host..." },
  { key: "challenges",    label: "Challenges",    color: "orange", placeholder: "Scheduling conflicts, exam seasons, resource limitations..." },
] as const;

type SwocKey = "strengths" | "weaknesses" | "opportunities" | "challenges";

// FIX 1: Empty initial state shape — used for both default and reset
const EMPTY_SWOC = { strengths: "", weaknesses: "", opportunities: "", challenges: "" };

const colorMap: Record<string, string> = {
  green:  "border-green-500/30 bg-green-500/5",
  red:    "border-red-500/30 bg-red-500/5",
  blue:   "border-blue-500/30 bg-blue-500/5",
  orange: "border-orange-500/30 bg-orange-500/5",
};
const titleColorMap: Record<string, string> = {
  green:  "text-green-700 dark:text-green-400",
  red:    "text-red-700 dark:text-red-400",
  blue:   "text-blue-700 dark:text-blue-400",
  orange: "text-orange-700 dark:text-orange-400",
};

export default function Swoc() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find(s => s.id === societyId)?.name || societyId;

  const { getSocietyData, saveSwoc } = useFacultyDataStore();
  const stored = getSocietyData(societyId);

  // FIX 2: Merge stored values over empty defaults so any missing key stays ""
  const [swoc, setSwoc] = useState<Record<SwocKey, string>>({
    ...EMPTY_SWOC,
    ...stored.swoc,
  });
  const [mode, setMode] = useState<"edit" | "preview">("preview");
  const [isDirty, setIsDirty] = useState(false);
  const [hasPreviewed, setHasPreviewed] = useState(false);

  // FIX 3: Re-sync local state when societyId changes or store updates externally.
  // IMPORTANT: Use primitive string values as deps, NOT the stored.swoc object itself.
  // If getSocietyData() returns a new object reference on every render (common in Zustand),
  // using stored.swoc directly would cause this effect to fire on every render → infinite loop.
  const syncKey = [
    societyId,
    stored.swoc?.strengths,
    stored.swoc?.weaknesses,
    stored.swoc?.opportunities,
    stored.swoc?.challenges,
  ].join("|");
  const [seenKey, setSeenKey] = useState(syncKey);
  if (seenKey !== syncKey) {
    setSeenKey(syncKey);
    setSwoc({ ...EMPTY_SWOC, ...stored.swoc });
    setIsDirty(false);
    setMode("preview");
  }

  const handleChange = (key: SwocKey, value: string) => {
    setSwoc(prev => ({ ...prev, [key]: value }));
    setIsDirty(true);
    setHasPreviewed(false);
  };

  const handleSave = () => {
    if (Object.values(swoc).some(v => !v.trim())) {
      toast.error("All 4 SWOC quadrants are mandatory. Please fill in all fields.");
      return;
    }
    // FIX 4: Trim all values before saving to avoid whitespace-only entries
    const trimmed = Object.fromEntries(
      Object.entries(swoc).map(([k, v]) => [k, v.trim()])
    ) as Record<SwocKey, string>;
    saveSwoc(societyId, trimmed);
    setSwoc(trimmed);
    setIsDirty(false);
    setMode("preview");
    toast.success("SWOC Analysis saved successfully!");
  };

  // FIX 5: Detect stored content correctly
  const hasStoredContent = Object.values(stored.swoc ?? {}).some(v => v?.trim());

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-1 sm:gap-4 mb-2 sm:mb-0">
        <div className="min-w-0">
          <h1 className="text-base sm:text-2xl font-bold flex items-center gap-1 sm:gap-2 truncate">
            <LineChart className="w-4 h-4 sm:w-6 sm:h-6 text-primary shrink-0" /> <span className="truncate">SWOC Analysis</span>
          </h1>
          <p className="text-[10px] sm:text-sm text-muted-foreground mt-0.5 truncate leading-tight">
            Society: <span className="font-medium text-foreground">{societyName}</span>
          </p>
        </div>
        <div className="flex gap-1 sm:gap-2 shrink-0">
          <Button
            variant={mode === "edit" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setMode("edit");
              setHasPreviewed(false);
            }}
            className="gap-1 h-7 sm:h-9 text-[10px] sm:text-sm px-2 sm:px-4"
          >
            <Pencil className="w-3 h-3 sm:w-4 sm:h-4" /> Edit
          </Button>
          <Button
            variant={mode === "preview" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setMode("preview");
              if (isDirty) setHasPreviewed(true);
            }}
            className="gap-1 h-7 sm:h-9 text-[10px] sm:text-sm px-2 sm:px-4"
          >
            <Eye className="w-3 h-3 sm:w-4 sm:h-4" /> Preview
          </Button>
        </div>
      </div>

      {/* SWOC Grid */}
      <div className="grid grid-cols-2 gap-2 sm:gap-5">
        {QUADRANTS.map(({ key, label, color, placeholder }) => (
          <Card key={key} className={`border ${colorMap[color]} min-w-0 overflow-hidden`}>
            <CardHeader className="pb-1 sm:pb-2 px-2 sm:px-6">
              <CardTitle className={`text-[10px] sm:text-base font-semibold ${titleColorMap[color]} truncate`}>{label}</CardTitle>
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
              {mode === "edit" ? (
                <>
                  <Label className="text-[8px] sm:text-xs text-muted-foreground uppercase font-semibold mb-1 block truncate">
                    {label} Details <span className="text-red-500">*</span>
                  </Label>
                  <Textarea
                    value={swoc[key]}
                    onChange={(e) => handleChange(key, e.target.value)}
                    placeholder={placeholder}
                    className="min-h-[100px] sm:min-h-[150px] resize-none text-[8px] sm:text-sm leading-relaxed bg-background"
                  />
                </>
              ) : (
                swoc[key].trim()
                  ? <p className="text-[8px] sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words min-w-0">{swoc[key]}</p>
                  : <p className="text-[8px] sm:text-sm text-muted-foreground italic truncate">No {label.toLowerCase()} added yet.</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Info Banner */}
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 text-xs text-blue-700 dark:text-blue-300 flex items-center gap-2">
        <Eye className="w-4 h-4 shrink-0" />
        <span>Changes are reflected on the <strong>Society Dashboard</strong>.</span>
      </div>

      {/* Save Button */}
      {hasPreviewed && isDirty && (
        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSave}
            className="gap-2 bg-[#1e3a5f] hover:bg-[#152a46] min-w-[180px]"
          >
            <Save className="w-4 h-4" />
            {hasStoredContent ? "Update SWOC Analysis" : "Save SWOC Analysis"}
          </Button>
        </div>
      )}
    </div>
  );
}
