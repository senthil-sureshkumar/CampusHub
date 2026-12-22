import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore, type DevelopmentActivity } from "@/store/facultyDataStore";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { TrendingUp, Plus, Pencil, Trash2 } from "lucide-react";

const QUARTERS = ["1", "2", "3", "4"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export default function DevelopmentActivities() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find((s) => s.id === societyId)?.name || societyId;

  const { getSocietyData, addDevActivity, updateDevActivity, deleteDevActivity } = useFacultyDataStore();
  const stored = getSocietyData(societyId);

  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [quarter, setQuarter] = useState("");
  const [durationFrom, setDurationFrom] = useState("");
  const [durationTo, setDurationTo] = useState("");
  const [date, setDate] = useState("");
  const [eventName, setEventName] = useState("");
  const [objective, setObjective] = useState("");
  const [description, setDescription] = useState("");
  const [outcome, setOutcome] = useState("");

  const resetForm = () => {
    setQuarter("");
    setDurationFrom("");
    setDurationTo("");
    setDate("");
    setEventName("");
    setObjective("");
    setDescription("");
    setOutcome("");
    setEditingId(null);
    setIsEditing(false);
  };

  const handleSave = () => {
    if (!quarter || !durationFrom || !durationTo || !date || !eventName || !objective || !description || !outcome) {
      toast.error("All fields are mandatory. Please fill in all fields.");
      return;
    }

    const activityData = {
      quarter: quarter as "1" | "2" | "3" | "4",
      durationFrom,
      durationTo,
      date,
      eventName,
      objective,
      description,
      outcome,
    };

    if (editingId) {
      updateDevActivity(societyId, editingId, activityData);
      toast.success("Development Activity updated successfully!");
    } else {
      addDevActivity(societyId, activityData);
      toast.success("Development Activity added successfully!");
    }

    resetForm();
  };

  const handleEdit = (activity: DevelopmentActivity) => {
    setQuarter(activity.quarter);
    setDurationFrom(activity.durationFrom);
    setDurationTo(activity.durationTo);
    setDate(activity.date);
    setEventName(activity.eventName);
    setObjective(activity.objective);
    setDescription(activity.description);
    setOutcome(activity.outcome);
    setEditingId(activity.id);
    setIsEditing(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete?')) {
      deleteDevActivity(societyId, id);
      toast.success("Activity deleted.");
    }
  };

  const renderQuarterSection = (q: string) => {
    const activities = stored.devActivities.filter((a) => a.quarter === q);
    
    return (
      <Card key={q} className="border-primary/20">
        <CardHeader className="bg-primary/5 pb-3">
          <CardTitle className="text-lg text-primary flex items-center justify-between">
            <span>Quarter {q}</span>
            <span className="text-sm font-normal text-muted-foreground bg-background px-2 py-1 rounded-md border">
              {activities.length} Events
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          {activities.length === 0 ? (
            <p className="text-sm text-muted-foreground italic text-center py-4">No events added for Quarter {q}.</p>
          ) : (
            activities.map((act) => (
              <div key={act.id} className="border rounded-lg p-4 bg-background shadow-sm space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-base">{act.eventName}</h3>
                    <p className="text-xs text-muted-foreground flex gap-2 mt-1">
                      <span>Date: {act.date ? act.date.split('-').reverse().join('-') : ''}</span>
                      <span>|</span>
                      <span>Duration: {act.durationFrom} - {act.durationTo}</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(act)} className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(act.id)} className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="font-semibold text-xs text-muted-foreground uppercase">Objective</span>
                    <p className="mt-1 whitespace-pre-wrap break-words text-foreground">{act.objective}</p>
                  </div>
                  <div>
                    <span className="font-semibold text-xs text-muted-foreground uppercase">Description</span>
                    <p className="mt-1 whitespace-pre-wrap break-words text-foreground">{act.description}</p>
                  </div>
                  <div>
                    <span className="font-semibold text-xs text-muted-foreground uppercase">Outcome</span>
                    <p className="mt-1 whitespace-pre-wrap break-words text-foreground">{act.outcome}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-primary" /> Development Activities
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage development activities for <span className="font-medium text-foreground">{societyName}</span>
          </p>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)} className="gap-2 bg-primary">
            <Plus className="w-4 h-4" /> Add Plan
          </Button>
        )}
      </div>

      {isEditing && (
        <Card className="border-primary/20 shadow-md">
          <CardHeader className="bg-primary/5 pb-4 border-b">
            <CardTitle className="text-lg">{editingId ? "Edit Plan" : "Add New Plan"}</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Quarter <span className="text-red-500">*</span></Label>
                <Select value={quarter} onValueChange={setQuarter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Quarter" />
                  </SelectTrigger>
                  <SelectContent>
                    {QUARTERS.map(q => <SelectItem key={q} value={q}>Quarter {q}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Duration From <span className="text-red-500">*</span></Label>
                <Select value={durationFrom} onValueChange={setDurationFrom}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Month" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Duration To <span className="text-red-500">*</span></Label>
                <Select value={durationTo} onValueChange={setDurationTo}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Month" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Date <span className="text-red-500">*</span></Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Event Name <span className="text-red-500">*</span></Label>
              <Input placeholder="Enter event name" value={eventName} onChange={(e) => setEventName(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Objective <span className="text-red-500">*</span></Label>
              <Textarea 
                placeholder="Enter event objective" 
                value={objective} 
                onChange={(e) => setObjective(e.target.value)} 
                className="resize-none"
              />
            </div>

            <div className="space-y-2">
              <Label>Event Description <span className="text-red-500">*</span></Label>
              <Textarea 
                placeholder="Enter detailed description" 
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                className="resize-none min-h-[100px]"
              />
            </div>

            <div className="space-y-2">
              <Label>Event Outcome <span className="text-red-500">*</span></Label>
              <Textarea 
                placeholder="Enter event outcome" 
                value={outcome} 
                onChange={(e) => setOutcome(e.target.value)} 
                className="resize-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={resetForm}>Cancel</Button>
              <Button onClick={handleSave} className="bg-[#1e3a5f] hover:bg-[#152a46]">
                {editingId ? "Update Plan" : "Save Plan"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Categorized Displays */}
      <div className="space-y-6">
        {QUARTERS.map(q => renderQuarterSection(q))}
      </div>
    </div>
  );
}
