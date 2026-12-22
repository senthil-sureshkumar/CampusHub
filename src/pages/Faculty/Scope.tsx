import { useState, useRef, type ChangeEvent } from "react";
import { useAuthStore } from "@/store/authStore";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Camera, X, AlertCircle, Users } from "lucide-react";
import { toast } from "sonner";
import { mockSocieties } from "@/mock/societies";

import { useFacultyDataStore, type ScopeRoleKey as RoleKey, type ScopeMember } from "@/store/facultyDataStore";

const INITIAL_STATE: Record<RoleKey, ScopeMember> = {
  S: { role: 'S', title: 'STRATEGIST', name: '', facultyId: '', photoUrl: null },
  C: { role: 'C', title: 'CAPTAIN',    name: '', facultyId: '', photoUrl: null },
  O: { role: 'O', title: 'ORGANIZER',  name: '', facultyId: '', photoUrl: null },
  P: { role: 'P', title: 'PROPAGATOR', name: '', facultyId: '', photoUrl: null },
  E: { role: 'E', title: 'EXECUTOR',   name: '', facultyId: '', photoUrl: null },
};

// Sub-component for the individual member card moved OUTSIDE to prevent focus loss
const MemberCard = ({
  member, onUpdate, fieldErrors
}: {
  member: ScopeMember;
  onUpdate: (role: RoleKey, field: keyof ScopeMember, value: string | null) => void;
  fieldErrors?: { name?: string; facultyId?: string };
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdate(member.role, 'photoUrl', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Role Badge */}
      <div className="bg-[#00629B] text-white text-[9px] sm:text-xs font-bold tracking-widest px-3 sm:px-4 py-1 sm:py-1.5 rounded-t-md w-28 sm:w-40 text-center flex items-center justify-center gap-1 sm:gap-2">
        <span className="bg-white/20 px-1 sm:px-1.5 py-0.5 rounded text-[8px] sm:text-[10px]">{member.role}</span>
        {member.title}
      </div>

      {/* Photo Upload Area */}
      <div
        className="w-28 h-32 sm:w-40 sm:h-48 border-2 border-dashed border-muted-foreground/30 rounded-b-md bg-card/50 flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer transition-colors hover:bg-muted/50"
        onClick={() => !member.photoUrl && fileInputRef.current?.click()}
      >
        {member.photoUrl ? (
          <>
            <img src={member.photoUrl} alt={member.title} className="w-full h-full object-cover" />
            <button
              onClick={(e) => {
                e.stopPropagation();
                onUpdate(member.role, 'photoUrl', null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="absolute top-1 right-1 sm:top-2 sm:right-2 bg-black/50 text-white rounded-full p-0.5 sm:p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive"
            >
              <X size={12} className="sm:hidden" />
              <X size={14} className="hidden sm:block" />
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center text-muted-foreground">
            <Camera size={18} className="sm:hidden mb-1 opacity-50" />
            <Camera size={24} className="hidden sm:block mb-2 opacity-50" />
            <span className="text-[8px] sm:text-[10px] uppercase font-medium text-center px-2 sm:px-4 opacity-70">
              Click to upload photo <span className="text-red-500">*</span>
            </span>
          </div>
        )}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageUpload}
          accept="image/*"
          className="hidden"
        />
      </div>

      {/* Inputs */}
      <div className="w-28 sm:w-40 mt-2 sm:mt-3 space-y-1.5 sm:space-y-2">
        <div>
          <Label className="text-[8px] sm:text-[10px] uppercase text-muted-foreground font-semibold">
            Name <span className="text-red-500">*</span>
          </Label>
          <Input
            value={member.name}
            onChange={(e) => onUpdate(member.role, 'name', e.target.value)}
            className={`h-6 sm:h-7 text-[10px] sm:text-xs border-x-0 border-t-0 rounded-none border-b focus-visible:ring-0 px-0 shadow-none bg-transparent ${
              fieldErrors?.name ? 'border-destructive text-destructive' : 'border-muted focus-visible:border-primary'
            }`}
            placeholder="Full Name"
          />
          {fieldErrors?.name && (
            <p className="text-[8px] sm:text-[10px] text-destructive mt-0.5 flex items-center gap-1">
              <AlertCircle size={8} className="sm:hidden" />
              <AlertCircle size={10} className="hidden sm:block" />
              {fieldErrors.name}
            </p>
          )}
        </div>
        <div>
          <Label className="text-[8px] sm:text-[10px] uppercase text-muted-foreground font-semibold">
            Faculty ID <span className="text-red-500">*</span>
          </Label>
          <Input
            value={member.facultyId}
            onChange={(e) => onUpdate(member.role, 'facultyId', e.target.value)}
            className={`h-6 sm:h-7 text-[10px] sm:text-xs border-x-0 border-t-0 rounded-none border-b focus-visible:ring-0 px-0 shadow-none bg-transparent ${
              fieldErrors?.facultyId ? 'border-destructive text-destructive' : 'border-muted focus-visible:border-primary'
            }`}
            placeholder="ID Number"
          />
          {fieldErrors?.facultyId && (
            <p className="text-[8px] sm:text-[10px] text-destructive mt-0.5 flex items-center gap-1">
              <AlertCircle size={8} className="sm:hidden" />
              <AlertCircle size={10} className="hidden sm:block" />
              {fieldErrors.facultyId}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default function Scope() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find(s => s.id === societyId)?.name || societyId;

  const { getSocietyData, saveScope } = useFacultyDataStore();

  // Load from store if available, otherwise use initial state
  const existingScope = getSocietyData(societyId)?.scope;
  const [members, setMembers] = useState<Record<RoleKey, ScopeMember>>(existingScope || INITIAL_STATE);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RoleKey, { name?: string; facultyId?: string }>>>({});

  const filledCount = Object.values(members).filter(
    (m) => m.name.trim() !== '' && m.facultyId.trim() !== '' && m.photoUrl !== null
  ).length;

  const progressPercentage = (filledCount / 5) * 100;
  const allFilled = filledCount === 5;

  // Validate uniqueness live on every update
  const computeErrors = (updated: Record<RoleKey, ScopeMember>) => {
    const roles = Object.values(updated) as ScopeMember[];
    const newErrors: Partial<Record<RoleKey, { name?: string; facultyId?: string }>> = {};

    // Check duplicate Faculty IDs (must be strictly unique)
    const idMap: Record<string, RoleKey[]> = {};
    roles.forEach((m) => {
      const id = m.facultyId.trim();
      if (!id) return;
      if (!idMap[id]) idMap[id] = [];
      idMap[id].push(m.role);
    });
    Object.entries(idMap).forEach(([, rolesWithId]) => {
      if (rolesWithId.length > 1) {
        rolesWithId.forEach((r) => {
          newErrors[r] = { ...newErrors[r], facultyId: "Faculty ID must be unique" };
        });
      }
    });

    return newErrors;
  };

  const handleUpdate = (role: RoleKey, field: keyof ScopeMember, value: string | null) => {
    setMembers((prev) => {
      const updated = { ...prev, [role]: { ...prev[role], [field]: value } };
      setFieldErrors(computeErrors(updated));
      return updated;
    });
  };

  const handleClearAll = () => {
    if (confirm("Are you sure you want to clear all SCOPE members?")) {
      setMembers(INITIAL_STATE);
      setFieldErrors({});
      toast.success("All SCOPE members cleared.");
    }
  };

  const handleSave = () => {
    // Rule 1: All 5 must be fully filled
    if (!allFilled) {
      toast.error("Please complete all 5 SCOPE members before saving.");
      return;
    }

    // Rule 2: Faculty IDs must all be unique
    const roles = Object.values(members) as ScopeMember[];
    const ids = roles.map((m) => m.facultyId.trim());
    const uniqueIds = new Set(ids);
    if (uniqueIds.size !== ids.length) {
      toast.error("Each member must have a unique Faculty ID. Please fix duplicate IDs.");
      return;
    }

    // All validations passed
    setFieldErrors({});
    saveScope(societyId, members);
    toast.success("SCOPE Members successfully saved!");
  };

  return (
    <div className="max-w-5xl mx-auto py-3 sm:py-8 px-2 sm:px-4">
      {/* Header */}
      <div className="mb-4 sm:mb-8">
        <h1 className="text-base sm:text-2xl font-bold flex items-center gap-1 sm:gap-2">
          <Users className="w-4 h-4 sm:w-6 sm:h-6 text-primary" /> SCOPE Members
        </h1>
        <p className="text-[10px] sm:text-sm text-muted-foreground mt-0.5 leading-tight">
          Upload photo and Faculty ID for each of the 5 SCOPE roles
        </p>
      </div>

      <Card className="shadow-sm border-muted/60 bg-muted/10 pt-4 pb-6 px-3 sm:pt-8 sm:pb-12 sm:px-6">
        <CardContent className="space-y-6 sm:space-y-12 p-0">

          {/* Top Info row */}
          <div className="max-w-xl mx-auto space-y-3 sm:space-y-6">
            <div className="flex items-start sm:items-center border-b pb-2">
              <Label className="text-[10px] sm:text-sm text-muted-foreground w-24 sm:w-32 shrink-0 pt-1 sm:pt-0">Society Name</Label>
              <div className="text-foreground font-medium text-[10px] sm:text-sm py-1 sm:py-2 leading-tight break-words">
                {societyName}
              </div>
            </div>

            <div className="space-y-1.5 sm:space-y-2">
              <div className="flex justify-between items-center text-[10px] sm:text-sm text-muted-foreground">
                <span>Completion Progress</span>
                <span className="font-medium">{filledCount} of 5 members filled</span>
              </div>
              <Progress value={progressPercentage} className="h-1.5 sm:h-2" />
            </div>
          </div>

          {/* Member Grid Layout */}
          <div className="space-y-5 sm:space-y-10">
            {/* Row 1: Strategist */}
            <div className="flex justify-center">
              <MemberCard member={members.S} onUpdate={handleUpdate} fieldErrors={fieldErrors.S} />
            </div>

            {/* Row 2: Captain & Organizer */}
            <div className="flex justify-center gap-6 sm:gap-16 md:gap-32">
              <MemberCard member={members.C} onUpdate={handleUpdate} fieldErrors={fieldErrors.C} />
              <MemberCard member={members.O} onUpdate={handleUpdate} fieldErrors={fieldErrors.O} />
            </div>

            {/* Row 3: Propagator & Executor */}
            <div className="flex justify-center gap-6 sm:gap-16 md:gap-32">
              <MemberCard member={members.P} onUpdate={handleUpdate} fieldErrors={fieldErrors.P} />
              <MemberCard member={members.E} onUpdate={handleUpdate} fieldErrors={fieldErrors.E} />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-center gap-3 sm:gap-4 pt-4 sm:pt-10">
            <Button
              variant="outline"
              className="w-24 sm:w-32 h-8 sm:h-10 text-xs sm:text-sm"
              onClick={handleClearAll}
            >
              Clear All
            </Button>
            <Button
              className={`w-36 sm:w-48 h-8 sm:h-10 text-xs sm:text-sm transition-all ${
                allFilled && Object.keys(fieldErrors).length === 0
                  ? 'bg-[#1e3a5f] hover:bg-[#152a46] cursor-pointer'
                  : 'bg-muted text-muted-foreground cursor-not-allowed opacity-60'
              }`}
              onClick={handleSave}
              disabled={!allFilled || Object.keys(fieldErrors).length > 0}
            >
              Save SCOPE Members
            </Button>
          </div>

        </CardContent>
      </Card>
    </div>
  );
}
