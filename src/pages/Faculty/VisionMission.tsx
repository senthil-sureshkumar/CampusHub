import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore } from "@/store/facultyDataStore";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Target, Save, Eye, Pencil } from "lucide-react";

export default function VisionMission() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find(s => s.id === societyId)?.name || societyId;

  const { getSocietyData, saveVisionMission } = useFacultyDataStore();
  const stored = getSocietyData(societyId);

  const [vision, setVision] = useState(stored.vision ?? "");
  const [mission, setMission] = useState(stored.mission ?? "");
  const [mode, setMode] = useState<"edit" | "preview">("preview");
  const [isDirty, setIsDirty] = useState(false);
  const [hasPreviewed, setHasPreviewed] = useState(false);

  // Re-sync the form when the society changes or the stored text changes elsewhere
  // (adjusting state while rendering, as React recommends, instead of in an effect).
  const syncKey = `${societyId}|${stored.vision}|${stored.mission}`;
  const [seenKey, setSeenKey] = useState(syncKey);
  if (seenKey !== syncKey) {
    setSeenKey(syncKey);
    setVision(stored.vision ?? "");
    setMission(stored.mission ?? "");
    setIsDirty(false);
    setMode("preview");
  }

  const handleSave = () => {
    if (!vision.trim() || !mission.trim()) {
      toast.error("Both Vision and Mission statements are mandatory.");
      return;
    }
    saveVisionMission(societyId, vision.trim(), mission.trim());
    setIsDirty(false);
    setMode("preview");
    toast.success("Vision & Mission saved successfully!");
  };

  const update = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setter(e.target.value);
    setIsDirty(true);
    setHasPreviewed(false);
  };

  const hasStoredContent = !!(stored.vision?.trim() || stored.mission?.trim());

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-1 sm:gap-4 mb-2 sm:mb-0">
        <div className="min-w-0">
          <h1 className="text-base sm:text-2xl font-bold flex items-center gap-1 sm:gap-2 truncate">
            <Target className="w-4 h-4 sm:w-6 sm:h-6 text-primary shrink-0" /> <span className="truncate">Vision & Mission</span>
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

      {mode === "edit" ? (
        <div className="grid grid-cols-2 gap-2 sm:gap-6">
          {/* Vision Card — Edit */}
          <Card className="border-primary/20 min-w-0 overflow-hidden">
            <CardHeader className="pb-1 sm:pb-3 border-b bg-primary/5 px-2 sm:px-6">
              <CardTitle className="text-[10px] sm:text-base text-primary truncate">Our Vision</CardTitle>
            </CardHeader>
            <CardContent className="pt-2 sm:pt-4 px-2 sm:px-6">
              <Label className="text-[8px] sm:text-xs text-muted-foreground uppercase font-semibold mb-1 sm:mb-2 block truncate">
                Vision Statement <span className="text-red-500">*</span>
              </Label>
              <Textarea
                placeholder="Enter society vision statement here..."
                className="min-h-[100px] sm:min-h-[150px] resize-none text-[8px] sm:text-sm"
                value={vision}
                onChange={update(setVision)}
              />
            </CardContent>
          </Card>

          {/* Mission Card — Edit */}
          <Card className="border-primary/20 min-w-0 overflow-hidden">
            <CardHeader className="pb-1 sm:pb-3 border-b bg-primary/5 px-2 sm:px-6">
              <CardTitle className="text-[10px] sm:text-base text-primary truncate">Our Mission</CardTitle>
            </CardHeader>
            <CardContent className="pt-2 sm:pt-4 px-2 sm:px-6">
              <Label className="text-[8px] sm:text-xs text-muted-foreground uppercase font-semibold mb-1 sm:mb-2 block truncate">
                Mission Statement <span className="text-red-500">*</span>
              </Label>
              <Textarea
                placeholder="Enter society mission statement here..."
                className="min-h-[100px] sm:min-h-[150px] resize-none text-[8px] sm:text-sm"
                value={mission}
                onChange={update(setMission)}
              />
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:gap-6">
          {/* Vision Card — Preview */}
          <Card className="border-primary/20 min-w-0 overflow-hidden h-full flex flex-col">
            <CardHeader className="pb-1 sm:pb-3 border-b bg-primary/5 px-2 sm:px-6">
              <CardTitle className="text-[10px] sm:text-base text-primary truncate">Our Vision</CardTitle>
            </CardHeader>
            <CardContent className="pt-2 sm:pt-4 px-2 sm:px-6 flex-1 bg-muted/10">
              {vision ? (
                <p className="text-[8px] sm:text-sm whitespace-pre-wrap leading-relaxed text-foreground min-w-0 break-words">{vision}</p>
              ) : (
                <p className="text-[8px] sm:text-sm text-muted-foreground italic truncate">No vision statement added yet.</p>
              )}
            </CardContent>
          </Card>

          {/* Mission Card — Preview */}
          <Card className="border-primary/20 min-w-0 overflow-hidden h-full flex flex-col">
            <CardHeader className="pb-1 sm:pb-3 border-b bg-primary/5 px-2 sm:px-6">
              <CardTitle className="text-[10px] sm:text-base text-primary truncate">Our Mission</CardTitle>
            </CardHeader>
            <CardContent className="pt-2 sm:pt-4 px-2 sm:px-6 flex-1 bg-muted/10">
              {mission ? (
                <p className="text-[8px] sm:text-sm whitespace-pre-wrap leading-relaxed text-foreground min-w-0 break-words">{mission}</p>
              ) : (
                <p className="text-[8px] sm:text-sm text-muted-foreground italic truncate">No mission statement added yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Info banner */}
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
            {hasStoredContent ? "Update Vision & Mission" : "Save Vision & Mission"}
          </Button>
        </div>
      )}
    </div>
  );
}
