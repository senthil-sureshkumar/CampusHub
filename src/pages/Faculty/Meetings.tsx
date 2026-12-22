import { useState, useRef } from "react";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore, type Meeting, type MOM } from "@/store/facultyDataStore";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Calendar, Plus, Pencil, FileText, Trash2, Download, Eye, Upload, XCircle } from "lucide-react";
import { buildGoogleCalendarUrl } from "@/utils/googleCalendar";
import { jsPDF } from "jspdf";
import { openBase64Image } from "@/utils/pdfViewer";

// ── Meeting Form ───────────────────────────────────────────────────────────
const getEmptyMeeting = (): Omit<Meeting, "id"> => {
  const d = new Date();
  return {
    meetingNo: "", description: "", venue: "", agenda: "",
    date: d.toISOString().split('T')[0],
    day: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()],
    time: `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
  };
};

const getEmptyMOM = (): Omit<MOM, "id"> => {
  const d = new Date();
  const dStr = d.toISOString().split('T')[0];
  const tStr = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  return {
    meetingNo: "", venueMode: "", host: "", agenda: "",
    attendees: "", followUp: "", topicOfDiscussion: "", actionItems: "",
    responsibility: "", completionStatus: "Pending",
    date: dStr, time: tStr, proposedDate: dStr, proofImgUrl: "", proofFileName: ""
  };
};

export default function Meetings() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find(s => s.id === societyId)?.name || societyId;
  const { getSocietyData, addMeeting, updateMeeting, addMOM, updateMOM, deleteMeeting, deleteMOM } = useFacultyDataStore();

  // Meeting state
  const [meetDialogOpen, setMeetDialogOpen] = useState(false);
  const [editMeetId, setEditMeetId] = useState<string | null>(null);
  const [meetForm, setMeetForm] = useState<Omit<Meeting, "id">>(getEmptyMeeting());

  // MOM state
  const [momDialogOpen, setMomDialogOpen] = useState(false);
  const [editMomId, setEditMomId] = useState<string | null>(null);
  const [momForm, setMomForm] = useState<Omit<MOM, "id">>(getEmptyMOM());
  const momFileInputRef = useRef<HTMLInputElement>(null);

  const { meetings, mom } = getSocietyData(societyId);

  // Helpers
  const mf = (field: keyof ReturnType<typeof getEmptyMeeting>) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setMeetForm(p => ({ ...p, [field]: e.target.value }));
  const mof = (field: keyof ReturnType<typeof getEmptyMOM>) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setMomForm(p => ({ ...p, [field]: e.target.value }));

  const formatTime12Hour = (timeStr: string) => {
    if (!timeStr) return "—";
    const [h, m] = timeStr.split(':');
    if (!h || !m) return timeStr;
    let hour = parseInt(h, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;
    return `${hour.toString().padStart(2, '0')}:${m} ${ampm}`;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
    return dateStr;
  };

  const handleDownloadMeetingCircular = (m: Meeting) => {
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("CIRCULAR", 105, 20, { align: "center" });

    doc.setFontSize(14);
    doc.text(`Society: ${societyName}`, 105, 30, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.text(`Meeting No: ${m.meetingNo}`, 20, 50);
    doc.text(`Date: ${formatDate(m.date)}`, 140, 50);
    
    doc.text(`Day: ${m.day}`, 20, 60);
    doc.text(`Time: ${m.time}`, 140, 60);
    
    doc.text(`Venue: ${m.venue}`, 20, 70);

    doc.setFont("helvetica", "bold");
    doc.text("Description:", 20, 90);
    doc.setFont("helvetica", "normal");
    const splitDesc = doc.splitTextToSize(m.description || "N/A", 170);
    doc.text(splitDesc, 20, 100);

    const agendaY = 100 + (splitDesc.length * 7) + 10;
    doc.setFont("helvetica", "bold");
    doc.text("Agenda:", 20, agendaY);
    doc.setFont("helvetica", "normal");
    const splitAgenda = doc.splitTextToSize(m.agenda || "N/A", 170);
    doc.text(splitAgenda, 20, agendaY + 10);

    doc.save(`Circular_Meeting_${m.meetingNo}.pdf`);
  };

  const handleDownloadMOMCircular = async (m: MOM) => {
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("MINUTES OF MEETING", 105, 20, { align: "center" });

    doc.setFontSize(14);
    doc.text(`Society: ${societyName}`, 105, 30, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    
    doc.text(`Meeting No: ${m.meetingNo}`, 20, 50);
    doc.text(`Date: ${formatDate(m.date)}`, 140, 50);
    doc.text(`Time: ${formatTime12Hour(m.time)}`, 20, 60);
    doc.text(`Venue/Mode: ${m.venueMode}`, 140, 60);
    doc.text(`Host: ${m.host}`, 20, 70);
    doc.text(`Proposed Date: ${formatDate(m.proposedDate)}`, 140, 70);
    doc.text(`Status: ${m.completionStatus}`, 20, 80);
    
    let currentY = 95;
    
    const addSection = (title: string, content: string) => {
      if (currentY > 270) {
        doc.addPage();
        currentY = 20;
      }
      doc.setFont("helvetica", "bold");
      doc.text(`${title}:`, 20, currentY);
      doc.setFont("helvetica", "normal");
      const splitContent = doc.splitTextToSize(content || "—", 170);
      doc.text(splitContent, 20, currentY + 7);
      currentY += (splitContent.length * 5) + 12;
    };

    addSection("Attendees", m.attendees);
    addSection("Meeting Agenda", m.agenda);
    addSection("Topic of Discussion", m.topicOfDiscussion);
    addSection("Action Items", m.actionItems);
    addSection("Responsibility", m.responsibility);
    addSection("Follow Up", m.followUp);

    if (m.proofImgUrl) {
      if (currentY > 150) {
        doc.addPage();
        currentY = 20;
      }
      doc.setFont("helvetica", "bold");
      doc.text("Attached Proof:", 20, currentY);
      try {
        const formatMatch = (m.proofImgUrl as string).match(/^data:image\/(\w+);base64,/);
        let format = formatMatch ? formatMatch[1].toUpperCase() : 'JPEG';
        if (format === 'SVG+XML') format = 'JPEG';

        const img = new Image();
        img.src = m.proofImgUrl as string;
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

        doc.addImage(m.proofImgUrl as string, format, 20 + (170 - printW)/2, currentY + 10, printW, printH);
      } catch (e) {
        console.error("Failed to add image to PDF", e);
      }
    }

    doc.save(`Circular_MOM_${m.meetingNo}.pdf`);
  };


  const openAddMeeting = () => { setMeetForm(getEmptyMeeting()); setEditMeetId(null); setMeetDialogOpen(true); };
  const openEditMeeting = (m: Meeting) => {
    setMeetForm({ meetingNo: m.meetingNo, description: m.description, venue: m.venue, date: m.date, day: m.day, time: m.time, agenda: m.agenda });
    setEditMeetId(m.id); setMeetDialogOpen(true);
  };
  const saveMeeting = () => {
    if (!meetForm.meetingNo.trim() || !meetForm.date || !meetForm.day || !meetForm.time || !meetForm.venue.trim() || !meetForm.description.trim() || !meetForm.agenda.trim()) { toast.error("All fields are mandatory."); return; }
    if (editMeetId) { 
      updateMeeting(societyId, editMeetId, meetForm); 
      toast.success("Meeting updated!"); 
    } else { 
      addMeeting(societyId, meetForm); 
      toast.success("Meeting added!"); 
      
      // Offer to add to Google Calendar
      const url = buildGoogleCalendarUrl({
        title: meetForm.description || meetForm.meetingNo,
        date: meetForm.date,
        startTime: meetForm.time,
        location: meetForm.venue,
        description: meetForm.agenda,
      });
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    setMeetDialogOpen(false);
  };

  const handleAddToGoogleCalendar = (m: Partial<Meeting>) => {
    const url = buildGoogleCalendarUrl({
      title: m.description || m.meetingNo,
      date: m.date,
      startTime: m.time,
      location: m.venue,
      description: m.agenda,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDeleteMeeting = (id: string) => {
    if (confirm("Are you sure want to delete?")) {
      deleteMeeting(societyId, id);
      toast.success("Meeting deleted successfully!");
    }
  };

  const handleDeleteMOM = (id: string) => {
    if (confirm("Are you sure want to delete?")) {
      deleteMOM(societyId, id);
      toast.success("MOM record deleted successfully!");
    }
  };

  const openAddMOM = () => { setMomForm(getEmptyMOM()); setEditMomId(null); setMomDialogOpen(true); };
  const openEditMOM = (m: MOM) => {
    setMomForm({ meetingNo: m.meetingNo, date: m.date, time: m.time, venueMode: m.venueMode, host: m.host, agenda: m.agenda, attendees: m.attendees, followUp: m.followUp, topicOfDiscussion: m.topicOfDiscussion, actionItems: m.actionItems, responsibility: m.responsibility, proposedDate: m.proposedDate, completionStatus: m.completionStatus, proofImgUrl: m.proofImgUrl });
    setEditMomId(m.id); setMomDialogOpen(true);
  };
  const saveMOM = () => {
    if (!momForm.meetingNo.trim() || !momForm.date.trim() || !momForm.time.trim() || !momForm.venueMode.trim() || !momForm.host.trim() || !momForm.proposedDate.trim() || !momForm.completionStatus.trim() || !momForm.agenda.trim() || !momForm.attendees.trim() || !momForm.followUp.trim() || !momForm.topicOfDiscussion.trim() || !momForm.actionItems.trim() || !momForm.responsibility.trim()) { toast.error("All fields are mandatory."); return; }
    if (!momForm.proofImgUrl) { toast.error("Proof Upload (IMG) is mandatory."); return; }
    if (editMomId) { updateMOM(societyId, editMomId, momForm); toast.success("MOM updated!"); }
    else { addMOM(societyId, momForm); toast.success("MOM added!"); }
    setMomDialogOpen(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Calendar className="w-6 h-6 text-primary" /> Meeting
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">Society: <span className="font-medium text-foreground">{societyName}</span></p>
      </div>

      <Tabs defaultValue="meetings">
        <TabsList className="mb-4">
          <TabsTrigger value="meetings" className="gap-2"><Calendar className="w-4 h-4" />Meeting Details</TabsTrigger>
          <TabsTrigger value="mom" className="gap-2"><FileText className="w-4 h-4" />Minutes of Meeting (MOM)</TabsTrigger>
        </TabsList>

        {/* ── Meeting Details Tab ────────────────────────────────────────── */}
        <TabsContent value="meetings" className="space-y-4">
          <div className="flex justify-end gap-3">

            <Button onClick={openAddMeeting} className="gap-2 bg-[#1e3a5f] hover:bg-[#152a46]">
              <Plus className="w-4 h-4" /> Add Meeting
            </Button>
          </div>
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base">Meeting Records
                <span className="ml-2 text-sm font-normal text-muted-foreground">({meetings.length} record{meetings.length !== 1 ? "s" : ""})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {meetings.length === 0 ? (
                <div className="py-14 text-center text-muted-foreground text-sm">
                  <Calendar className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  No meetings added yet. Click <strong>Add Meeting</strong> to get started.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40">
                        {["Meeting No","Description","Venue","Date","Day","Time","Agenda","Actions"].map(h => (
                          <th key={h} className="text-left px-4 py-3 font-semibold text-xs uppercase text-muted-foreground whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {meetings.map(m => (
                        <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-medium">{m.meetingNo}</td>
                          <td className="px-4 py-3 text-muted-foreground">{m.description || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{m.venue || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{formatDate(m.date)}</td>
                          <td className="px-4 py-3 text-muted-foreground">{m.day || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{formatTime12Hour(m.time)}</td>
                          <td className="px-4 py-3 text-muted-foreground">{m.agenda || "—"}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEditMeeting(m)} title="Edit"><Pencil className="w-3.5 h-3.5" /></Button>
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-[#185FA5]" onClick={() => handleAddToGoogleCalendar(m)} title="Add to Google Calendar">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                                  <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                                  <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.5"/>
                                  <text x="8" y="20" fontSize="8" fill="currentColor" fontWeight="bold">G</text>
                                </svg>
                              </Button>
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50" onClick={() => handleDownloadMeetingCircular(m)} title="Download Circular PDF"><Download className="w-4 h-4" /></Button>
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleDeleteMeeting(m.id)} title="Delete"><Trash2 className="w-3.5 h-3.5" /></Button>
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
        </TabsContent>

        {/* ── MOM Tab ────────────────────────────────────────────────────── */}
        <TabsContent value="mom" className="space-y-4">
          <div className="flex justify-end gap-3">

            <Button onClick={openAddMOM} className="gap-2 bg-[#1e3a5f] hover:bg-[#152a46]">
              <Plus className="w-4 h-4" /> Add MOM
            </Button>
          </div>
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base">Minutes of Meeting Records
                <span className="ml-2 text-sm font-normal text-muted-foreground">({mom.length} record{mom.length !== 1 ? "s" : ""})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {mom.length === 0 ? (
                <div className="py-14 text-center text-muted-foreground text-sm">
                  <FileText className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  No MOM records added yet.
                </div>
              ) : (
                <div className="space-y-4 p-4">
                  {mom.map((m, idx) => (
                    <Card key={m.id} className="bg-muted/20 border-muted">
                      <CardHeader className="pb-2 flex flex-row items-center justify-between">
                        <CardTitle className="text-sm font-semibold">MOM #{idx + 1} — Meeting No: {m.meetingNo}</CardTitle>
                        <div className="flex gap-1">
                          {m.proofImgUrl && (
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50" onClick={() => openBase64Image(m.proofImgUrl as string)} title="View Proof">
                              <Eye className="w-4 h-4" />
                            </Button>
                          )}
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEditMOM(m)}><Pencil className="w-3.5 h-3.5" /></Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50" onClick={() => handleDownloadMOMCircular(m)} title="Download Circular PDF"><Download className="w-4 h-4" /></Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleDeleteMOM(m.id)} title="Delete MOM"><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </CardHeader>
                      <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                        {[
                          ["Date", formatDate(m.date)],
                          ["Time", formatTime12Hour(m.time)],
                          ["Venue/Mode", m.venueMode],
                          ["Host", m.host],
                          ["Attendees", m.attendees],
                          ["Proposed Date", formatDate(m.proposedDate)],
                          ["Completion Status", m.completionStatus],
                        ].map(([k, v]) => (
                          <div key={k}><p className="text-muted-foreground font-medium">{k}</p><p className="text-foreground mt-0.5">{v || "—"}</p></div>
                        ))}
                        {[
                          ["Meeting Agenda", m.agenda],
                          ["Follow Up", m.followUp],
                          ["Topic of Discussion", m.topicOfDiscussion],
                          ["Action Items", m.actionItems],
                          ["Responsibility", m.responsibility],
                        ].map(([k, v]) => (
                          <div key={k} className="col-span-2 md:col-span-3"><p className="text-muted-foreground font-medium">{k}</p><p className="text-foreground mt-0.5 whitespace-pre-wrap">{v || "—"}</p></div>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Add/Edit Meeting Dialog ───────────────────────────────────────── */}
      <Dialog open={meetDialogOpen} onOpenChange={setMeetDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="text-[12px] sm:text-lg">{editMeetId ? "Edit Meeting" : "Add Meeting"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-2 sm:gap-4 py-1 sm:py-2">
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Meeting No <span className="text-red-500">*</span></Label>
              <Input value={meetForm.meetingNo} onChange={mf("meetingNo")} placeholder="e.g. 01" className="h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3" />
            </div>
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Date <span className="text-red-500">*</span></Label>
              <Input type="date" value={meetForm.date} onChange={(e) => {
                const d = new Date(e.target.value);
                const day = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()];
                setMeetForm({...meetForm, date: e.target.value, day: day || ""});
              }} className="h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3" />
            </div>
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Day <span className="text-red-500">*</span></Label>
              <Input value={meetForm.day} disabled className="bg-muted h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3" />
            </div>
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Time <span className="text-red-500">*</span></Label>
              <div className="flex items-center gap-1 sm:gap-2">
                <select 
                  value={meetForm.time ? (parseInt(meetForm.time.split(':')[0]) % 12 || 12).toString().padStart(2, '0') : "12"} 
                  onChange={(e) => {
                    const h = parseInt(e.target.value);
                    const isPM = meetForm.time && parseInt(meetForm.time.split(':')[0]) >= 12;
                    const newH = isPM ? (h === 12 ? 12 : h + 12) : (h === 12 ? 0 : h);
                    setMeetForm({...meetForm, time: `${newH.toString().padStart(2, '0')}:${meetForm.time ? (meetForm.time.split(':')[1] || '00') : '00'}`});
                  }}
                  className="flex h-6 sm:h-9 w-[35px] sm:w-[70px] rounded sm:rounded-md border border-input bg-background px-0.5 sm:px-2 py-0.5 sm:py-1 text-[8px] sm:text-sm shadow-sm outline-none"
                >
                  {Array.from({length: 12}).map((_, i) => <option key={i+1} value={(i+1).toString().padStart(2, '0')}>{(i+1).toString().padStart(2, '0')}</option>)}
                </select>
                <span className="text-[9px] sm:text-sm">:</span>
                <select 
                  value={meetForm.time ? (meetForm.time.split(':')[1] || "00") : "00"} 
                  onChange={(e) => {
                    setMeetForm({...meetForm, time: `${meetForm.time ? (meetForm.time.split(':')[0] || '12') : '12'}:${e.target.value}`});
                  }}
                  className="flex h-6 sm:h-9 w-[35px] sm:w-[70px] rounded sm:rounded-md border border-input bg-background px-0.5 sm:px-2 py-0.5 sm:py-1 text-[8px] sm:text-sm shadow-sm outline-none"
                >
                  {Array.from({length: 60}).map((_, i) => <option key={i} value={i.toString().padStart(2, '0')}>{i.toString().padStart(2, '0')}</option>)}
                </select>
                <select 
                  value={meetForm.time && parseInt(meetForm.time.split(':')[0]) >= 12 ? "PM" : "AM"} 
                  onChange={(e) => {
                    const isPM = e.target.value === "PM";
                    const hStr = meetForm.time ? meetForm.time.split(':')[0] : "12";
                    const h = parseInt(hStr || "12");
                    let newH = h;
                    if (isPM && h < 12) newH = h + 12;
                    if (!isPM && h >= 12) newH = h - 12;
                    setMeetForm({...meetForm, time: `${newH.toString().padStart(2, '0')}:${meetForm.time ? (meetForm.time.split(':')[1] || '00') : '00'}`});
                  }}
                  className="flex h-6 sm:h-9 w-[40px] sm:w-[70px] rounded sm:rounded-md border border-input bg-background px-0.5 sm:px-2 py-0.5 sm:py-1 text-[8px] sm:text-sm shadow-sm outline-none"
                >
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
            </div>
            <div className="col-span-2 space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Venue <span className="text-red-500">*</span></Label>
              <Input value={meetForm.venue} onChange={mf("venue")} placeholder="e.g. Conference Room B" className="h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3" />
            </div>
            <div className="col-span-2 space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Meeting Description <span className="text-red-500">*</span></Label>
              <Textarea value={meetForm.description} onChange={mf("description")} placeholder="Brief description..." className="resize-none min-h-[40px] sm:min-h-[70px] text-[9px] sm:text-sm px-1.5 sm:px-3 py-1 sm:py-2" />
            </div>
            <div className="col-span-2 space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Agenda <span className="text-red-500">*</span></Label>
              <Textarea value={meetForm.agenda} onChange={mf("agenda")} placeholder="Meeting agenda points..." className="resize-none min-h-[40px] sm:min-h-[70px] text-[9px] sm:text-sm px-1.5 sm:px-3 py-1 sm:py-2" />
            </div>
          </div>
          <DialogFooter className="flex-row justify-end space-x-2 space-y-0 mt-2 sm:mt-0">
            <Button variant="outline" onClick={() => setMeetDialogOpen(false)} className="h-7 sm:h-10 text-[9px] sm:text-sm px-3 sm:px-4">Cancel</Button>
            <Button onClick={saveMeeting} className="bg-[#1e3a5f] hover:bg-[#152a46] h-7 sm:h-10 text-[9px] sm:text-sm px-3 sm:px-4">{editMeetId ? "Update" : "Add Meeting"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Add/Edit MOM Dialog ───────────────────────────────────────────── */}
      <Dialog open={momDialogOpen} onOpenChange={setMomDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="text-[12px] sm:text-lg">{editMomId ? "Edit Minutes of Meeting" : "Add Minutes of Meeting"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-2 sm:gap-4 py-1 sm:py-2">
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Meeting No <span className="text-red-500">*</span></Label>
              <Input value={momForm.meetingNo} onChange={mof("meetingNo")} placeholder="e.g. 01" className="h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3" />
            </div>
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Date <span className="text-red-500">*</span></Label>
              <Input type="date" value={momForm.date} onChange={mof("date")} className="h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3" />
            </div>
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Time <span className="text-red-500">*</span></Label>
              <div className="flex items-center gap-1 sm:gap-2">
                <select 
                  value={momForm.time ? (parseInt(momForm.time.split(':')[0]) % 12 || 12).toString().padStart(2, '0') : "12"} 
                  onChange={(e) => {
                    const h = parseInt(e.target.value);
                    const isPM = momForm.time && parseInt(momForm.time.split(':')[0]) >= 12;
                    const newH = isPM ? (h === 12 ? 12 : h + 12) : (h === 12 ? 0 : h);
                    setMomForm({...momForm, time: `${newH.toString().padStart(2, '0')}:${momForm.time ? (momForm.time.split(':')[1] || '00') : '00'}`});
                  }}
                  className="flex h-6 sm:h-9 w-[35px] sm:w-[70px] rounded sm:rounded-md border border-input bg-background px-0.5 sm:px-2 py-0.5 sm:py-1 text-[8px] sm:text-sm shadow-sm outline-none"
                >
                  {Array.from({length: 12}).map((_, i) => <option key={i+1} value={(i+1).toString().padStart(2, '0')}>{(i+1).toString().padStart(2, '0')}</option>)}
                </select>
                <span className="text-[9px] sm:text-sm">:</span>
                <select 
                  value={momForm.time ? (momForm.time.split(':')[1] || "00") : "00"} 
                  onChange={(e) => {
                    setMomForm({...momForm, time: `${momForm.time ? (momForm.time.split(':')[0] || '12') : '12'}:${e.target.value}`});
                  }}
                  className="flex h-6 sm:h-9 w-[35px] sm:w-[70px] rounded sm:rounded-md border border-input bg-background px-0.5 sm:px-2 py-0.5 sm:py-1 text-[8px] sm:text-sm shadow-sm outline-none"
                >
                  {Array.from({length: 60}).map((_, i) => <option key={i} value={i.toString().padStart(2, '0')}>{i.toString().padStart(2, '0')}</option>)}
                </select>
                <select 
                  value={momForm.time && parseInt(momForm.time.split(':')[0]) >= 12 ? "PM" : "AM"} 
                  onChange={(e) => {
                    const isPM = e.target.value === "PM";
                    const hStr = momForm.time ? momForm.time.split(':')[0] : "12";
                    const h = parseInt(hStr || "12");
                    let newH = h;
                    if (isPM && h < 12) newH = h + 12;
                    if (!isPM && h >= 12) newH = h - 12;
                    setMomForm({...momForm, time: `${newH.toString().padStart(2, '0')}:${momForm.time ? (momForm.time.split(':')[1] || '00') : '00'}`});
                  }}
                  className="flex h-6 sm:h-9 w-[40px] sm:w-[70px] rounded sm:rounded-md border border-input bg-background px-0.5 sm:px-2 py-0.5 sm:py-1 text-[8px] sm:text-sm shadow-sm outline-none"
                >
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
            </div>
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Venue / Mode <span className="text-red-500">*</span></Label>
              <Input value={momForm.venueMode} onChange={mof("venueMode")} placeholder="e.g. Seminar Hall / Online (Teams)" className="h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3" />
            </div>
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Host <span className="text-red-500">*</span></Label>
              <Input value={momForm.host} onChange={mof("host")} placeholder="Host name / designation" className="h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3" />
            </div>
            <div className="space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Proposed Date of Completion <span className="text-red-500">*</span></Label>
              <Input type="date" value={momForm.proposedDate} onChange={mof("proposedDate")} className="h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3" />
            </div>
            <div className="col-span-2 sm:col-span-1 space-y-1 sm:space-y-1.5">
              <Label className="text-[9px] sm:text-sm leading-none">Status of Completion <span className="text-red-500">*</span></Label>
              <select 
                value={momForm.completionStatus} 
                onChange={(e) => setMomForm(p => ({ ...p, completionStatus: e.target.value }))}
                className="flex h-6 sm:h-9 w-full rounded sm:rounded-md border border-input bg-background px-1.5 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-sm shadow-sm outline-none"
              >
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            {momForm.completionStatus === "Completed" && (
              <div className="col-span-2 sm:col-span-1 space-y-1 sm:space-y-1.5 border p-1 sm:p-2 rounded sm:rounded-md bg-muted/10 h-full flex flex-col justify-center">
                <Label className="text-[9px] sm:text-sm leading-none">Proof Upload (IMG) <span className="text-red-500">*</span></Label>
                <div className="flex items-center gap-1.5 sm:gap-4 mt-0.5 sm:mt-1">
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    ref={momFileInputRef} 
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
                            setMomForm(p => ({ ...p, proofImgUrl: ev.target!.result as string, proofFileName: file.name }));
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }} 
                  />
                  <Button variant="outline" type="button" onClick={() => momFileInputRef.current?.click()} className="gap-1 sm:gap-2 shrink-0 h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-4">
                    <Upload size={14} className="sm:w-4 sm:h-4 w-3 h-3" /> Choose File
                  </Button>
                  {momForm.proofFileName ? (
                    <div className="flex items-center gap-1.5 sm:gap-2 bg-muted/50 px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-md border text-[8px] sm:text-sm overflow-hidden">
                      <span className="truncate max-w-[100px] sm:max-w-[200px]">{momForm.proofFileName}</span>
                      <button type="button" onClick={() => { setMomForm(p => ({ ...p, proofImgUrl: "", proofFileName: "" })); if (momFileInputRef.current) momFileInputRef.current.value = ""; }} className="text-muted-foreground hover:text-destructive transition-colors shrink-0">
                        <XCircle size={14} className="sm:w-[15px] sm:h-[15px] w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[8px] sm:text-sm text-muted-foreground whitespace-nowrap">No file chosen</span>
                  )}
                </div>
              </div>
            )}
            {[
              { label: "Meeting Agenda", field: "agenda" as const, placeholder: "List agenda points..." },
              { label: "Attendees", field: "attendees" as const, placeholder: "Names / Roll numbers of attendees..." },
              { label: "Follow Up of Previous Meeting", field: "followUp" as const, placeholder: "Follow up notes from last meeting..." },
              { label: "Topic of Discussion", field: "topicOfDiscussion" as const, placeholder: "Main topics discussed..." },
              { label: "Action Items", field: "actionItems" as const, placeholder: "List of action items assigned..." },
              { label: "Responsibility", field: "responsibility" as const, placeholder: "Person responsible for each action..." },
            ].map(({ label, field, placeholder }) => (
              <div key={field} className="col-span-2 space-y-1 sm:space-y-1.5">
                <Label className="text-[9px] sm:text-sm leading-none">{label} <span className="text-red-500">*</span></Label>
                <Textarea value={momForm[field]} onChange={mof(field)} placeholder={placeholder} className="resize-none min-h-[40px] sm:min-h-[70px] text-[9px] sm:text-sm px-1.5 sm:px-3 py-1 sm:py-2" />
              </div>
            ))}
          </div>
          <DialogFooter className="flex-row justify-end space-x-2 space-y-0 mt-2 sm:mt-0">
            <Button variant="outline" onClick={() => setMomDialogOpen(false)} className="h-7 sm:h-10 text-[9px] sm:text-sm px-3 sm:px-4">Cancel</Button>
            <Button onClick={saveMOM} className="bg-[#1e3a5f] hover:bg-[#152a46] h-7 sm:h-10 text-[9px] sm:text-sm px-3 sm:px-4">{editMomId ? "Update MOM" : "Add MOM"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
