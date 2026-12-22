import { useState, useRef } from "react";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore, type Activity } from "@/store/facultyDataStore";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Activity as ActivityIcon, Plus, Pencil, Trash2, CalendarClock, Filter, Upload, XCircle, Eye, Download } from "lucide-react";
import { openBase64Image } from "@/utils/pdfViewer";
import { jsPDF } from "jspdf";

type Category = Activity["category"] | "All";
const CATEGORIES: Activity["category"][] = ["Event", "Workshop", "Webinar", "Symposium"];
const STATUS_OPTIONS: Activity["status"][] = ["Upcoming", "Completed", "Cancelled"];

const getEmptyForm = (): Omit<Activity, "id"> => {
  const d = new Date();
  return {
    category: "Event",
    title: "",
    description: "",
    venue: "",
    date: d.toISOString().split('T')[0],
    time: `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`,
    coordinator: "",
    status: "Upcoming",
    proofImgUrl: "",
    proofFileName: "",
  };
};

const categoryColors: Record<string, string> = {
  Event:     "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  Workshop:  "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  Webinar:   "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  Symposium: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
};
const statusColors: Record<string, string> = {
  Upcoming:  "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  Completed: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  Cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

export default function Activities() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find(s => s.id === societyId)?.name || societyId;
  const { getSocietyData, addActivity, updateActivity, deleteActivity } = useFacultyDataStore();

  const [filterCategory, setFilterCategory] = useState<Category>("All");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Activity, "id">>(getEmptyForm());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activities = getSocietyData(societyId).activities;
  const filtered = filterCategory === "All" ? activities : activities.filter(a => a.category === filterCategory);

  const openAdd = () => { setForm(getEmptyForm()); setEditingId(null); setDialogOpen(true); };
  const openEdit = (a: Activity) => { setForm({ category: a.category, title: a.title, description: a.description, venue: a.venue, date: a.date, time: a.time, coordinator: a.coordinator, status: a.status, proofImgUrl: a.proofImgUrl }); setEditingId(a.id); setDialogOpen(true); };
  const openDelete = (id: string) => { 
    if (confirm("Are you sure want to delete?")) {
      deleteActivity(societyId, id);
      toast.success("Activity deleted.");
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
    return dateStr;
  };

  const formatTime12Hour = (timeStr: string) => {
    if (!timeStr) return "—";
    const [h, m] = timeStr.split(':');
    if (!h || !m) return timeStr;
    let hour = parseInt(h, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;
    return `${hour.toString().padStart(2, '0')}:${m} ${ampm}`;
  };

  const handleDownloadActivityPdf = async (a: Activity) => {
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    const reportTitle = `${a.category.toUpperCase()} REPORT`;
    doc.text(reportTitle, 105, 20, { align: "center" });

    doc.setFontSize(14);
    doc.text(`Society: ${societyName}`, 105, 30, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    
    doc.text(`Title: ${a.title}`, 20, 50);
    doc.text(`Category: ${a.category}`, 140, 50);
    doc.text(`Date: ${formatDate(a.date)}`, 20, 60);
    doc.text(`Time: ${formatTime12Hour(a.time)}`, 140, 60);
    doc.text(`Venue: ${a.venue}`, 20, 70);
    doc.text(`Status: ${a.status}`, 140, 70);
    doc.text(`Coordinator: ${a.coordinator}`, 20, 80);

    doc.setFont("helvetica", "bold");
    doc.text("Description:", 20, 95);
    doc.setFont("helvetica", "normal");
    const splitDesc = doc.splitTextToSize(a.description || "—", 170);
    doc.text(splitDesc, 20, 102);
    
    let currentY = 102 + (splitDesc.length * 5) + 10;

    if (a.proofImgUrl) {
      if (currentY > 150) {
        doc.addPage();
        currentY = 20;
      }
      doc.setFont("helvetica", "bold");
      doc.text("Attached Proof:", 20, currentY);
      try {
        const formatMatch = (a.proofImgUrl as string).match(/^data:image\/(\w+);base64,/);
        let format = formatMatch ? formatMatch[1].toUpperCase() : 'JPEG';
        if (format === 'SVG+XML') format = 'JPEG';

        const img = new Image();
        img.src = a.proofImgUrl as string;
        await new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; });
        
        let printW = 170;
        let printH = 100;
        if (img.width && img.height) {
          const ratio = img.height / img.width;
          printW = 170;
          printH = 170 * ratio;
          if (printH > 240) {
            printH = 240;
            printW = 240 / ratio;
          }
        }
        
        // ensure it fits on page, if not, new page
        if (currentY + 10 + printH > 280) {
          doc.addPage();
          currentY = 20;
          doc.setFont("helvetica", "bold");
          doc.text("Attached Proof:", 20, currentY);
        }

        doc.addImage(a.proofImgUrl as string, format, 20 + (170 - printW)/2, currentY + 10, printW, printH);
      } catch (e) {
        console.error("Failed to add image to PDF", e);
      }
    }

    doc.save(`${a.category}_Report_${a.title.replace(/[^a-z0-9]/gi, '_').substring(0, 15)}.pdf`);
  };

  const handleSave = () => {
    if (!form.title.trim() || !form.date || !form.description.trim() || !form.time.trim() || !form.venue.trim() || !form.coordinator.trim()) {
      toast.error("All fields are mandatory. Please fill in all fields.");
      return;
    }
    if (form.status === "Completed" && !form.proofImgUrl) {
      toast.error("Proof Upload is mandatory when Status is Completed.");
      return;
    }
    if (editingId) {
      updateActivity(societyId, editingId, form);
      toast.success("Activity updated!");
    } else {
      addActivity(societyId, form);
      toast.success("Activity added!");
    }
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (deleteId) { deleteActivity(societyId, deleteId); toast.success("Activity deleted."); }
    setDeleteDialogOpen(false);
    setDeleteId(null);
  };

  const f = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ActivityIcon className="w-6 h-6 text-primary" /> Society Activities
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Society: <span className="font-medium text-foreground">{societyName}</span></p>
        </div>
        <Button onClick={openAdd} className="gap-2 bg-[#1e3a5f] hover:bg-[#152a46]">
          <Plus className="w-4 h-4" /> Add Activity
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        {(["All", ...CATEGORIES] as Category[]).map(cat => (
          <Button key={cat} size="sm" variant={filterCategory === cat ? "default" : "outline"} onClick={() => setFilterCategory(cat)}>{cat}</Button>
        ))}
      </div>

      {/* Info Banner */}
      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
        <CalendarClock className="w-4 h-4 shrink-0" />
        <span><strong>Upcoming Events</strong> are reflected on the <strong>Society Dashboard</strong>.</span>
      </div>

      {/* Activities Table */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base">
            {filterCategory === "All" ? "All Activities" : `${filterCategory}s`}
            <span className="ml-2 text-sm font-normal text-muted-foreground">({filtered.length} record{filtered.length !== 1 ? "s" : ""})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground text-sm">
              <ActivityIcon className="w-10 h-10 mx-auto mb-3 opacity-20" />
              No activities found. Click <strong>Add Activity</strong> to get started.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="text-left px-4 py-3 font-semibold text-xs uppercase text-muted-foreground">Category</th>
                    <th className="text-left px-4 py-3 font-semibold text-xs uppercase text-muted-foreground">Title</th>
                    <th className="text-left px-4 py-3 font-semibold text-xs uppercase text-muted-foreground">Date</th>
                    <th className="text-left px-4 py-3 font-semibold text-xs uppercase text-muted-foreground">Time</th>
                    <th className="text-left px-4 py-3 font-semibold text-xs uppercase text-muted-foreground">Venue</th>
                    <th className="text-left px-4 py-3 font-semibold text-xs uppercase text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-semibold text-xs uppercase text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filtered.map(a => (
                    <tr key={a.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${categoryColors[a.category]}`}>{a.category}</span>
                      </td>
                      <td className="px-4 py-3 font-medium">{a.title}</td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{formatDate(a.date)}</td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{formatTime12Hour(a.time)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{a.venue || "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${statusColors[a.status]}`}>{a.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          {a.proofImgUrl && (
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50" onClick={() => openBase64Image(a.proofImgUrl as string)} title="View Proof">
                              <Eye className="w-4 h-4" />
                            </Button>
                          )}
                          {a.status === "Completed" && (
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50" onClick={() => handleDownloadActivityPdf(a)} title="Download Report PDF">
                              <Download className="w-4 h-4" />
                            </Button>
                          )}
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(a)}><Pencil className="w-3.5 h-3.5" /></Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => openDelete(a.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Activity" : "Add Activity"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            <div className="col-span-1 sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category <span className="text-red-500">*</span></Label>
                <Select value={form.category} onValueChange={(v) => setForm(p => ({ ...p, category: v as Activity["category"] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status <span className="text-red-500">*</span></Label>
                <Select value={form.status} onValueChange={(v) => setForm(p => ({ ...p, status: v as Activity["status"] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUS_OPTIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Title <span className="text-red-500">*</span></Label>
              <Input value={form.title} onChange={f("title")} placeholder="e.g. AI/ML Workshop 2026" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Description <span className="text-red-500">*</span></Label>
              <Textarea value={form.description} onChange={f("description")} placeholder="Brief description of the activity..." className="resize-none min-h-[80px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Date <span className="text-red-500">*</span></Label>
              <Input type="date" value={form.date} onChange={f("date")} />
            </div>
            <div className="space-y-1.5">
              <Label>Time <span className="text-red-500">*</span></Label>
              <div className="flex items-center gap-2">
                <select 
                  value={form.time ? (parseInt(form.time.split(':')[0]) % 12 || 12).toString().padStart(2, '0') : "12"} 
                  onChange={(e) => {
                    const h = parseInt(e.target.value);
                    const isPM = form.time && parseInt(form.time.split(':')[0]) >= 12;
                    const newH = isPM ? (h === 12 ? 12 : h + 12) : (h === 12 ? 0 : h);
                    setForm({...form, time: `${newH.toString().padStart(2, '0')}:${form.time ? (form.time.split(':')[1] || '00') : '00'}`});
                  }}
                  className="flex h-9 w-[70px] rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm"
                >
                  {Array.from({length: 12}).map((_, i) => <option key={i+1} value={(i+1).toString().padStart(2, '0')}>{(i+1).toString().padStart(2, '0')}</option>)}
                </select>
                <span>:</span>
                <select 
                  value={form.time ? (form.time.split(':')[1] || "00") : "00"} 
                  onChange={(e) => {
                    setForm({...form, time: `${form.time ? (form.time.split(':')[0] || '12') : '12'}:${e.target.value}`});
                  }}
                  className="flex h-9 w-[70px] rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm"
                >
                  {Array.from({length: 60}).map((_, i) => <option key={i} value={i.toString().padStart(2, '0')}>{i.toString().padStart(2, '0')}</option>)}
                </select>
                <select 
                  value={form.time && parseInt(form.time.split(':')[0]) >= 12 ? "PM" : "AM"} 
                  onChange={(e) => {
                    const isPM = e.target.value === "PM";
                    const hStr = form.time ? form.time.split(':')[0] : "12";
                    const h = parseInt(hStr || "12");
                    let newH = h;
                    if (isPM && h < 12) newH = h + 12;
                    if (!isPM && h >= 12) newH = h - 12;
                    setForm({...form, time: `${newH.toString().padStart(2, '0')}:${form.time ? (form.time.split(':')[1] || '00') : '00'}`});
                  }}
                  className="flex h-9 w-[70px] rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm"
                >
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Venue <span className="text-red-500">*</span></Label>
              <Input value={form.venue} onChange={f("venue")} placeholder="e.g. Seminar Hall A" />
            </div>
            <div className="space-y-1.5">
              <Label>Coordinator <span className="text-red-500">*</span></Label>
              <Input value={form.coordinator} onChange={f("coordinator")} placeholder="Coordinator name" />
            </div>
            {form.status === "Completed" && (
              <div className="col-span-2 space-y-1.5 border p-3 rounded-md bg-muted/20">
                <Label>Proof Upload (IMG) <span className="text-red-500">*</span></Label>
                <div className="flex items-center gap-4">
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    ref={fileInputRef} 
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (!file.type.startsWith("image/")) {
                          toast.error("Only IMG files are supported for upload.");
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          if (ev.target?.result) {
                            setForm(p => ({ ...p, proofImgUrl: ev.target!.result as string, proofFileName: file.name }));
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }} 
                  />
                  <Button variant="outline" type="button" onClick={() => fileInputRef.current?.click()} className="gap-2">
                    <Upload size={16} /> Choose File
                  </Button>
                  {form.proofFileName ? (
                    <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-md border text-sm">
                      <span className="truncate max-w-[200px]">{form.proofFileName}</span>
                      <button type="button" onClick={() => { setForm(p => ({ ...p, proofImgUrl: "", proofFileName: "" })); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="text-muted-foreground hover:text-destructive transition-colors">
                        <XCircle size={15} />
                      </button>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">No file chosen</span>
                  )}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} className="bg-[#1e3a5f] hover:bg-[#152a46]">{editingId ? "Update" : "Add Activity"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete Activity</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground py-2">Are you sure you want to delete this activity? This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>No, Keep It</Button>
            <Button variant="destructive" onClick={handleDelete}>Yes, Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
