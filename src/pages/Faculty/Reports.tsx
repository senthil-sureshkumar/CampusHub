import { useState } from "react";
import { FileBarChart2 } from "lucide-react";
import { enforceWordLimit } from "@/lib/utils";
import jsPDF from "jspdf";
import { useAuthStore } from "@/store/authStore";
import { mockSocieties } from "@/mock/societies";

// ─── Club / society options (derived from the society list) ───
const SOCIETY_OPTIONS = mockSocieties.map((s) => ({ label: `${s.name} (${s.acronym})`, value: s.name }));

// ─── Reusable Society dropdown ────────────────────────────────────────────────
const SocietySelect = ({
  value, style, className
}: {
  value: string;
  onChange: (v: string) => void;
  style?: React.CSSProperties;
  required?: boolean;
  className?: string;
}) => {
  const label = SOCIETY_OPTIONS.find((s) => s.value === value)?.label || value || "— Select Club / Society —";
  return (
    <div
      className={`${className} flex items-center`}
      style={{
        minHeight: style?.height || 34,
        height: "auto",
        border: "1px solid #D1D5DB", 
        borderRadius: 6,
        padding: "4px 10px", 
        fontSize: 13, 
        color: value ? "#111827" : "#9CA3AF",
        background: "#f3f4f6",
        width: "100%",
        boxSizing: "border-box" as const,
        wordBreak: "break-word",
        lineHeight: "1.2",
        opacity: 0.8,
        ...style,
      }}
    >
      {label}
    </div>
  );
};

const QUARTERS = [
  { value: "Q1", label: "First Quarter (January – March)", short: "JAN–MAR", renewMonth: "Feb" },
  { value: "Q2", label: "Second Quarter (April – June)", short: "APR–JUN", renewMonth: "May" },
  { value: "Q3", label: "Third Quarter (July – September)", short: "JUL–SEP", renewMonth: "Aug" },
  { value: "Q4", label: "Fourth Quarter (October – December)", short: "OCT–DEC", renewMonth: "Nov" },
];

const TABS = [
  { id: "activity", label: "Activity Report" },
  { id: "summary", label: "Event Summary Details" },
  { id: "checkpoint", label: "Quarter Checkpoints" },
];

/* ── tiny helpers ── */
const Field = ({
  label, required, children, half, span2
}: {
  label?: string; required?: boolean; children: React.ReactNode;
  half?: boolean; span2?: boolean;
}) => (
  <div className={`flex flex-col gap-1 sm:gap-1.5 ${span2 ? "col-span-2" : half ? "col-span-1" : "col-span-2"}`}>
    {label && (
      <label className="text-[10px] sm:text-xs font-semibold text-gray-700 tracking-wide leading-tight">
        {label}{required && <span className="text-red-600 ml-0.5">*</span>}
      </label>
    )}
    {children}
  </div>
);

const Inp = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input {...props} onChange={(e) => enforceWordLimit(e, 1000, props.onChange)} className="h-7 sm:h-[34px] border border-gray-300 rounded px-1.5 sm:px-2.5 text-[10px] sm:text-[13px] text-gray-900 bg-white outline-none w-full box-border" style={props.style} />
);

const Tarea = (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea {...props} onChange={(e) => enforceWordLimit(e, 1000, props.onChange)} rows={props.rows || 3} className="border border-gray-300 rounded p-1.5 sm:px-2.5 sm:py-2 text-[10px] sm:text-[13px] text-gray-900 bg-white outline-none w-full box-border resize-y font-inherit leading-tight" style={props.style} />
);

const SectionTitle = ({ number, title }: { number?: string; title: string }) => (
  <div className="col-span-2 mt-3 sm:mt-4 mb-1 sm:mb-1">
    <div className="flex items-center gap-1.5 sm:gap-2.5 border-b-[1px] sm:border-b-2 border-blue-700 pb-1 sm:pb-1.5">
      {number && <span className="bg-blue-700 text-white font-bold text-[9px] sm:text-xs rounded px-1.5 sm:px-2 py-0.5">{number}</span>}
      <span className="font-bold text-[10px] sm:text-sm text-blue-700 uppercase tracking-widest">{title}</span>
    </div>
  </div>
);

const RadioGroup = ({ name, options, value, onChange }: { name: string; options: string[]; value: string; onChange: (v: string) => void }) => (
  <div className="flex gap-2 sm:gap-5 flex-wrap items-center h-5 sm:h-[34px]">
    {options.map((opt) => (
      <label key={opt} className="flex items-center gap-1 sm:gap-1.5 text-[8px] sm:text-[13px] cursor-pointer text-gray-700">
        <input type="radio" name={name} value={opt} checked={value === opt} onChange={() => onChange(opt)} className="accent-blue-700 w-2.5 h-2.5 sm:w-4 sm:h-4 cursor-pointer" />
        {opt}
      </label>
    ))}
  </div>
);

const CheckboxGroup = ({ options, values, onChange }: { options: string[]; values: string[]; onChange: (v: string[]) => void }) => (
  <div className="flex gap-2 sm:gap-5 flex-wrap items-center">
    {options.map((opt) => (
      <label key={opt} className="flex items-center gap-1 sm:gap-1.5 text-[8px] sm:text-[13px] cursor-pointer text-gray-700">
        <input type="checkbox" checked={values.includes(opt)} onChange={() => onChange(values.includes(opt) ? values.filter((v) => v !== opt) : [...values, opt])} className="accent-blue-700 w-2.5 h-2.5 sm:w-4 sm:h-4 cursor-pointer" />
        {opt}
      </label>
    ))}
  </div>
);

const ResetBtn = ({ onClick }: { onClick?: () => void }) => (
  <button type="reset" onClick={onClick} className="px-2 sm:px-6 py-1 sm:py-2 rounded border border-gray-300 bg-white text-[8px] sm:text-[13px] cursor-pointer text-gray-700 whitespace-nowrap">Reset</button>
);
const SaveBtn = ({ submitted, label }: { submitted: boolean; label: string }) => (
  <button type="submit" className="px-2 sm:px-7 py-1 sm:py-2 rounded border-none bg-blue-700 text-white text-[8px] sm:text-[13px] font-semibold cursor-pointer whitespace-nowrap">{submitted ? "✓ Saved!" : label}</button>
);

/* ═══════════════════════════════════════════round: "#1D4ED8", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>{submitted ? "✓ Saved!" : label}</button>
);


/* ═══════════════════════════════════════════
   TYPES AND PDF LOGIC
═══════════════════════════════════════════ */

type Activity = {
  societyName: string; primaryHostUnit: string; primaryHostEmail: string;
  additionalHostUnit: string; additionalHostEmail: string; cosponsorName: string; extraContact: string;
  title: string; categories: string[]; subCategory: string; eventId: string;
  startTime: string; endTime: string; timeZone: string; description: string;
  agenda: string; tags: string; pictureUrl: string; integrated: string;
  subjectCode: string; subjectName: string; department: string; year: string;
  mode: string; virtualInfo: string; roomNumber: string; building: string;
  addressLine1: string; addressLine2: string; city: string; mapUrl: string;
  country: string; latLng: string; postalCode: string; registration: string; maxRegistrations: string;
  speaker1Topic: string; speaker1Desc: string; speaker1Name: string; speaker1Org: string;
  speaker1Address: string; speaker1City: string; speaker1Country: string; speaker1Postal: string; speaker1Email: string; speaker1BioUrl: string;
  speaker2Topic: string; speaker2Desc: string; speaker2Name: string; speaker2Org: string;
  speaker2Address: string; speaker2City: string; speaker2Country: string; speaker2Postal: string; speaker2Email: string; speaker2BioUrl: string;
  reportInfo: string; clubMembers: string; nonClubMembers: string;
};

type EventEntry = { date: string; name: string; objective: string; description: string; outcome: string };

function GenerateReportDialog({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div style={{ background: "#fff", borderRadius: 12, padding: "2rem 2.5rem", width: 420, boxShadow: "0 8px 32px rgba(0,0,0,0.18)", textAlign: "center" }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#DBEAFE", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.2rem" }}>
          <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="#1D4ED8" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-3-3v6M4 6h16M4 18h16M7 6V4a1 1 0 011-1h8a1 1 0 011 1v2" />
          </svg>
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 600, color: "#111827", margin: "0 0 .5rem" }}>Generate Report?</h2>
        <p style={{ fontSize: 14, color: "#4B5563", margin: "0 0 1.75rem", lineHeight: 1.6 }}>
          All three sections have been saved. Would you like to generate and download a <strong>PDF report</strong> for this quarter?
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <button onClick={onCancel} style={{ flex: 1, padding: "10px 0", borderRadius: 8, border: "1px solid #D1D5DB", background: "#F9FAFB", color: "#374151", fontSize: 14, fontWeight: 500, cursor: "pointer" }}>
            No, Return to Report
          </button>
          <button onClick={onConfirm} style={{ flex: 1, padding: "10px 0", borderRadius: 8, border: "none", background: "#1D4ED8", color: "#fff", fontSize: 14, fontWeight: 500, cursor: "pointer" }}>
            Yes, Generate PDF
          </button>
        </div>
      </div>
    </div>
  );
}

function generatePDF({
  quarterLabel,
  activities,
  eventData,
  checkpointData
}: {
  quarterLabel: string;
  activities: Activity[];
  eventData: { societyName: string; events: EventEntry[] };
  checkpointData: { societyName: string; answers: Record<string, string> };
}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 18;
  let y = 20;

  const addLine = () => {
    doc.setDrawColor(200, 210, 230);
    doc.line(margin, y, pageW - margin, y);
    y += 5;
  };

  const addSection = (title: string) => {
    if (y > 260) { doc.addPage(); y = 20; }
    doc.setFillColor(29, 78, 216);
    doc.rect(margin, y, pageW - margin * 2, 8, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(title, margin + 4, y + 5.5);
    y += 13;
    doc.setTextColor(30, 41, 59);
  };

  const addField = (label: string, value: string) => {
    if (!value) return;
    if (y > 270) { doc.addPage(); y = 20; }
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), margin, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    const wrapped = doc.splitTextToSize(value, pageW - margin * 2);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 5 + 5;
  };

  // Header
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, pageW, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("CampusHub Faculty Portal — Quarterly Report", margin, 13);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Quarter: ${quarterLabel}    Society: ${activities[0]?.societyName || checkpointData.societyName || "—"}`, margin, 22);
  doc.setTextColor(30, 41, 59);
  y = 38;

  // Section 1
  addSection("SECTION 1 — ACTIVITY REPORT");
  activities.forEach((act, i) => {
    if (y > 260) { doc.addPage(); y = 20; }
    doc.setFontSize(11); doc.setFont("helvetica", "bold"); doc.setTextColor(29, 78, 216);
    doc.text(`Activity ${i + 1}`, margin, y); y += 6; doc.setTextColor(30, 41, 59);
    
    addField("Society Name", act.societyName);
    addField("Title", act.title);
    addField("Host", `${act.primaryHostUnit} (${act.primaryHostEmail})`);
    addField("Category", act.categories.join(", "));
    addField("Date", `${act.startTime} to ${act.endTime}`);
    addField("Mode", act.mode);
    addField("Description", act.description);
    if (act.speaker1Name) addField("Speaker 1", `${act.speaker1Name} - ${act.speaker1Org}`);
    if (act.speaker2Name) addField("Speaker 2", `${act.speaker2Name} - ${act.speaker2Org}`);
    addLine();
  });

  // Section 2
  addSection("SECTION 2 — EVENT SUMMARY DETAILS");
  addField("Society Name", eventData.societyName);
  eventData.events.forEach((ev, i) => {
    if (y > 265) { doc.addPage(); y = 20; }
    doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(29, 78, 216);
    doc.text(`Event ${i + 1}`, margin, y); y += 6; doc.setTextColor(30, 41, 59);
    
    addField("Event Name", ev.name);
    addField("Date", ev.date);
    addField("Objective", ev.objective);
    addField("Description", ev.description);
    addField("Outcome", ev.outcome);
  });
  addLine();

  // Section 3
  addSection("SECTION 3 — QUARTER CHECKPOINTS");
  addField("Society Name", checkpointData.societyName);
  Object.entries(checkpointData.answers).forEach(([key, val]) => {
    const formattedKey = key.replace(/([A-Z])/g, ' $1').toUpperCase();
    addField(formattedKey, val);
  });

  // Footer on every page
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pages = (doc.internal as any).pages.length - 1;
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`CampusHub Faculty Portal — Confidential   |   Page ${p} of ${pages}   |   Generated: ${new Date().toLocaleDateString()}`, margin, doc.internal.pageSize.getHeight() - 8);
  }

  doc.save(`Report_${quarterLabel.split(" ")[0]}_Quarter.pdf`);
}

/* ═══════════════════════════════════════════
   FORM 1 — Activity Report
═══════════════════════════════════════════ */

const emptyActivity = (defaultSocietyName: string): Activity => ({
  societyName: defaultSocietyName, primaryHostUnit: "", primaryHostEmail: "", additionalHostUnit: "", additionalHostEmail: "",
  cosponsorName: "", extraContact: "", title: "", categories: [], subCategory: "", eventId: "",
  startTime: "", endTime: "", timeZone: "", description: "", agenda: "", tags: "", pictureUrl: "",
  integrated: "", subjectCode: "", subjectName: "", department: "", year: "",
  mode: "", virtualInfo: "", roomNumber: "", building: "", addressLine1: "", addressLine2: "",
  city: "", mapUrl: "", country: "", latLng: "", postalCode: "", registration: "", maxRegistrations: "",
  speaker1Topic: "", speaker1Desc: "", speaker1Name: "", speaker1Org: "", speaker1Address: "",
  speaker1City: "", speaker1Country: "", speaker1Postal: "", speaker1Email: "", speaker1BioUrl: "",
  speaker2Topic: "", speaker2Desc: "", speaker2Name: "", speaker2Org: "", speaker2Address: "",
  speaker2City: "", speaker2Country: "", speaker2Postal: "", speaker2Email: "", speaker2BioUrl: "",
  reportInfo: "", clubMembers: "", nonClubMembers: "",
});

function ActivityCard({ index, activity, onChange, onRemove, showRemove }: {
  index: number; activity: Activity;
  onChange: (i: number, field: keyof Activity, val: string | string[]) => void;
  onRemove: (i: number) => void; showRemove: boolean;
}) {
  const upd = (field: keyof Activity, val: string | string[]) => onChange(index, field, val);

  return (
    <div className="mb-4 sm:mb-7 border border-gray-200 rounded sm:rounded-[10px] overflow-hidden min-w-0">
      <div className="bg-blue-700 px-3 sm:px-4 py-2 sm:py-2.5 flex justify-between items-center gap-2 sm:gap-4 min-w-0">
        <span className="text-white font-bold text-[12px] sm:text-[13px] whitespace-nowrap">Activity {index + 1}</span>
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 justify-end">
          <label className="text-blue-200 text-[10px] sm:text-[12px] font-semibold whitespace-nowrap">Society Name<span className="text-red-300">*</span></label>
          <div className="w-28 sm:w-[280px] shrink-1 sm:shrink-0">
            <SocietySelect required value={activity.societyName} onChange={(v) => upd("societyName", v)} style={{ height: "100%", width: "100%" }} className="h-6 sm:h-7 rounded px-1 sm:px-2 text-[9px] sm:text-[12px]" />
          </div>
          {showRemove && (
            <button type="button" onClick={() => onRemove(index)} className="bg-white/15 border-none text-white rounded px-2 sm:px-2.5 py-1 text-[9px] sm:text-[12px] cursor-pointer whitespace-nowrap shrink-0">Remove</button>
          )}
        </div>
      </div>

      <div className="p-2 sm:p-6 grid grid-cols-2 gap-2 sm:gap-5">
        <SectionTitle number="I" title="Host" />
        <Field label="1. Primary Host Organizational Unit" required span2><Inp required value={activity.primaryHostUnit} onChange={(e) => upd("primaryHostUnit", e.target.value)} placeholder="Enter primary host unit" /></Field>
        <Field label="2. Primary Host Contact Email" required span2><Inp required type="email" value={activity.primaryHostEmail} onChange={(e) => upd("primaryHostEmail", e.target.value)} placeholder="email@example.com" /></Field>
        <Field label="i. Additional Host Organizational Unit" span2><Inp value={activity.additionalHostUnit} onChange={(e) => upd("additionalHostUnit", e.target.value)} placeholder="Optional" /></Field>
        <Field label="ii. Additional Host Contact Email" span2><Inp type="email" value={activity.additionalHostEmail} onChange={(e) => upd("additionalHostEmail", e.target.value)} placeholder="Optional" /></Field>
        <Field label="3. Cosponsor Name" span2><Inp value={activity.cosponsorName} onChange={(e) => upd("cosponsorName", e.target.value)} placeholder="Optional" /></Field>
        <Field label="4. Extra Contact Information" span2><Inp value={activity.extraContact} onChange={(e) => upd("extraContact", e.target.value)} placeholder="Optional" /></Field>

        <SectionTitle number="II" title="Details" />
        <Field label="1. Title" required span2><Inp required value={activity.title} onChange={(e) => upd("title", e.target.value)} placeholder="Enter event title" /></Field>
        <div style={{ gridColumn: "span 2" }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>2. Category<span style={{ color: "#DC2626" }}>*</span></label>
          <CheckboxGroup options={["Professional", "Technical", "Non Technical", "Administrative", "Humanitarian"]} values={activity.categories} onChange={(v) => upd("categories", v)} />
        </div>
        <Field label="3. Sub-category" required half><Inp required value={activity.subCategory} onChange={(e) => upd("subCategory", e.target.value)} placeholder="Sub-category" /></Field>
        <Field label="Event ID" required half><Inp required value={activity.eventId} onChange={(e) => upd("eventId", e.target.value)} placeholder="Event ID" /></Field>
        <Field label="4. Start time" required half><Inp required type="datetime-local" value={activity.startTime} onChange={(e) => upd("startTime", e.target.value)} /></Field>
        <Field label="End time" required half><Inp required type="datetime-local" value={activity.endTime} onChange={(e) => upd("endTime", e.target.value)} /></Field>
        <Field label="Time Zone" required span2><Inp required value={activity.timeZone} onChange={(e) => upd("timeZone", e.target.value)} placeholder="e.g. Asia/Kolkata (IST)" /></Field>
        <Field label="5. Description" required span2><Tarea required rows={4} value={activity.description} onChange={(e) => upd("description", e.target.value)} placeholder="Describe the event..." /></Field>
        <Field label="6. Agenda" required span2><Tarea required rows={3} value={activity.agenda} onChange={(e) => upd("agenda", e.target.value)} placeholder="List the agenda items..." /></Field>
        <Field label="7. Tags / Keywords" required span2><Inp required value={activity.tags} onChange={(e) => upd("tags", e.target.value)} placeholder="e.g. AI, Workshop" /></Field>
        <Field label="8. Event Picture URL Link" span2><Inp type="url" value={activity.pictureUrl} onChange={(e) => upd("pictureUrl", e.target.value)} placeholder="https://..." /></Field>
        <div style={{ gridColumn: "span 2" }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>9. Event Integrated with Academics<span style={{ color: "#DC2626" }}>*</span></label>
          <RadioGroup name={`integrated-${index}`} options={["Yes", "No"]} value={activity.integrated} onChange={(v) => upd("integrated", v)} />
        </div>
        {activity.integrated === "Yes" && (
          <>
            <Field label="9a. Subject Code" required half><Inp required value={activity.subjectCode} onChange={(e) => upd("subjectCode", e.target.value)} placeholder="Subject Code" /></Field>
            <Field label="Subject Name" required half><Inp required value={activity.subjectName} onChange={(e) => upd("subjectName", e.target.value)} placeholder="Subject Name" /></Field>
            <Field label="Department" required half><Inp required value={activity.department} onChange={(e) => upd("department", e.target.value)} placeholder="Department" /></Field>
            <Field label="Year" required half><Inp required value={activity.year} onChange={(e) => upd("year", e.target.value)} placeholder="Year" /></Field>
          </>
        )}

        <SectionTitle number="III" title="Location" />
        <div style={{ gridColumn: "span 2" }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>1. Mode<span style={{ color: "#DC2626" }}>*</span></label>
          <RadioGroup name={`mode-${index}`} options={["Virtual", "Hybrid", "In-Person"]} value={activity.mode} onChange={(v) => upd("mode", v)} />
        </div>
        {(activity.mode === "Virtual" || activity.mode === "Hybrid") && (
          <Field label="Virtual & Registration Info" required span2><Inp required value={activity.virtualInfo} onChange={(e) => upd("virtualInfo", e.target.value)} placeholder="Virtual meeting link / registration URL" /></Field>
        )}
        {(activity.mode === "In-Person" || activity.mode === "Hybrid") && (
          <>
            <Field label="Room Number" half><Inp value={activity.roomNumber} onChange={(e) => upd("roomNumber", e.target.value)} placeholder="Room Number" /></Field>
            <Field label="Building" half><Inp value={activity.building} onChange={(e) => upd("building", e.target.value)} placeholder="Building" /></Field>
            <Field label="Address Line 1" required span2><Inp required value={activity.addressLine1} onChange={(e) => upd("addressLine1", e.target.value)} placeholder="Address Line 1" /></Field>
            <Field label="Address Line 2" span2><Inp value={activity.addressLine2} onChange={(e) => upd("addressLine2", e.target.value)} placeholder="Address Line 2" /></Field>
            <Field label="City" required half><Inp required value={activity.city} onChange={(e) => upd("city", e.target.value)} placeholder="City" /></Field>
            <Field label="Map URL" half><Inp type="url" value={activity.mapUrl} onChange={(e) => upd("mapUrl", e.target.value)} placeholder="https://maps.google.com/..." /></Field>
            <Field label="Country / Region, State / Province" required span2><Inp required value={activity.country} onChange={(e) => upd("country", e.target.value)} placeholder="Country / Region, State / Province" /></Field>
            <Field label="Postal Code" required half><Inp required value={activity.postalCode} onChange={(e) => upd("postalCode", e.target.value)} placeholder="Postal Code" /></Field>
          </>
        )}

        <SectionTitle number="IV" title="Registration" />
        <div style={{ gridColumn: "span 2" }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>1. Registration Type<span style={{ color: "#DC2626" }}>*</span></label>
          <RadioGroup name={`registration-${index}`} options={["Standard", "External", "None"]} value={activity.registration} onChange={(v) => upd("registration", v)} />
        </div>
        <Field label="2. Maximum In-Person Registrations" required half>
          <Inp required type="number" min={0} value={activity.maxRegistrations} onChange={(e) => upd("maxRegistrations", e.target.value)} placeholder="0" />
        </Field>

        <SectionTitle number="V" title="Speakers" />
        {([1, 2] as const).map((n) => {
          const p = n === 1 ? "speaker1" : "speaker2";
          const isRequired = n === 1;
          return (
            <div key={n} style={{ gridColumn: "span 2", background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8, padding: "14px 16px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 20px" }}>
              <div style={{ gridColumn: "span 2", fontWeight: 700, fontSize: 13, color: "#1D4ED8", marginBottom: 2, display: "flex", alignItems: "center", gap: 8 }}>
                {n === 1 ? "1st" : "2nd"} Speaker Information
                {n === 2 && <span style={{ fontSize: 11, fontWeight: 500, color: "#6B7280", background: "#F3F4F6", border: "1px solid #E5E7EB", borderRadius: 4, padding: "1px 7px" }}>Optional</span>}
              </div>
              <Field label="Topic" required={isRequired} span2><Inp required={isRequired} value={(activity as unknown as Record<string, string>)[`${p}Topic`]} onChange={(e) => upd(`${p}Topic` as keyof Activity, e.target.value)} placeholder="Talk topic" /></Field>
              <Field label="Description" required={isRequired} span2><Tarea required={isRequired} rows={2} value={(activity as unknown as Record<string, string>)[`${p}Desc`]} onChange={(e) => upd(`${p}Desc` as keyof Activity, e.target.value)} placeholder="Brief description" /></Field>
              <Field label="Preferred Name" required={isRequired} half><Inp required={isRequired} value={(activity as unknown as Record<string, string>)[`${p}Name`]} onChange={(e) => upd(`${p}Name` as keyof Activity, e.target.value)} placeholder="Full name" /></Field>
              <Field label="Organization" required={isRequired} half><Inp required={isRequired} value={(activity as unknown as Record<string, string>)[`${p}Org`]} onChange={(e) => upd(`${p}Org` as keyof Activity, e.target.value)} placeholder="Organization" /></Field>
              <Field label="Address" required={isRequired} span2><Tarea required={isRequired} rows={2} value={(activity as unknown as Record<string, string>)[`${p}Address`]} onChange={(e) => upd(`${p}Address` as keyof Activity, e.target.value)} placeholder="Address" /></Field>
              <Field label="City" required={isRequired} half><Inp required={isRequired} value={(activity as unknown as Record<string, string>)[`${p}City`]} onChange={(e) => upd(`${p}City` as keyof Activity, e.target.value)} placeholder="City" /></Field>
              <Field label="Country / Region, State / Province" required={isRequired} half><Inp required={isRequired} value={(activity as unknown as Record<string, string>)[`${p}Country`]} onChange={(e) => upd(`${p}Country` as keyof Activity, e.target.value)} placeholder="Country / State" /></Field>
              <Field label="Postal Code" required={isRequired} half><Inp required={isRequired} value={(activity as unknown as Record<string, string>)[`${p}Postal`]} onChange={(e) => upd(`${p}Postal` as keyof Activity, e.target.value)} placeholder="Postal Code" /></Field>
              <Field label="Email Address" required={isRequired} half><Inp required={isRequired} type="email" value={(activity as unknown as Record<string, string>)[`${p}Email`]} onChange={(e) => upd(`${p}Email` as keyof Activity, e.target.value)} placeholder="email@example.com" /></Field>
              <Field label="Biography URL" required={isRequired} span2><Inp required={isRequired} type="url" value={(activity as unknown as Record<string, string>)[`${p}BioUrl`]} onChange={(e) => upd(`${p}BioUrl` as keyof Activity, e.target.value)} placeholder="https://..." /></Field>
            </div>
          );
        })}

        <SectionTitle number="VI" title="Report and Attendance" />
        <Field label="Report Info" required span2><Tarea required rows={3} value={activity.reportInfo} onChange={(e) => upd("reportInfo", e.target.value)} placeholder="Summary of the event report..." /></Field>
        <Field label="Club Members Attended" required half><Inp required type="number" min={0} value={activity.clubMembers} onChange={(e) => upd("clubMembers", e.target.value)} placeholder="0" /></Field>
        <Field label="Non-Club Members Attended" required half><Inp required type="number" min={0} value={activity.nonClubMembers} onChange={(e) => upd("nonClubMembers", e.target.value)} placeholder="0" /></Field>
      </div>
    </div>
  );
}

function ActivityReportForm({ onSave }: { onSave: (data: Activity[]) => void }) {
  const { user } = useAuthStore();
  const defaultSocietyName = mockSocieties.find((s) => s.id === user?.societyId)?.name || user?.societyId || "";

  const [activities, setActivities] = useState<Activity[]>([emptyActivity(defaultSocietyName)]);
  const [submitted, setSubmitted] = useState(false);

  const addActivity = () => setActivities([...activities, emptyActivity(defaultSocietyName)]);
  const removeActivity = (i: number) => setActivities(activities.filter((_, idx) => idx !== i));
  const updateActivity = (i: number, field: keyof Activity, val: string | string[]) =>
    setActivities(activities.map((a, idx) => idx === i ? { ...a, [field]: val } : a));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    for (let i = 0; i < activities.length; i++) {
      const a = activities[i];
      if (a.categories.length === 0) { alert(`Activity ${i + 1}: Please select at least one Category.`); return; }
      if (!a.mode) { alert(`Activity ${i + 1}: Please select an event Mode.`); return; }
      if (!a.registration) { alert(`Activity ${i + 1}: Please select a Registration type.`); return; }
      if (!a.integrated) { alert(`Activity ${i + 1}: Please answer the Academics integration question.`); return; }
    }
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
    onSave(activities);
  };

  return (
    <form onSubmit={handleSubmit}>
      {activities.map((activity, i) => (
        <ActivityCard key={i} index={i} activity={activity} onChange={updateActivity} onRemove={removeActivity} showRemove={activities.length > 1} />
      ))}
      <div style={{ display: "flex", gap: 12, justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
        <button type="button" onClick={addActivity} style={{ padding: "8px 20px", borderRadius: 6, border: "1px dashed #1D4ED8", background: "#EFF6FF", color: "#1D4ED8", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
          + Add Another Activity
        </button>
        <div style={{ display: "flex", gap: 12 }}>
          <ResetBtn onClick={() => setActivities([emptyActivity(defaultSocietyName)])} />
          <SaveBtn submitted={submitted} label="Save Activity Report" />
        </div>
      </div>
    </form>
  );
}

/* ═══════════════════════════════════════════
   FORM 2 — Event Summary Details
═══════════════════════════════════════════ */
function EventSummaryForm({ onSave }: { onSave: (data: { societyName: string; events: EventEntry[] }) => void }) {
  const { user } = useAuthStore();
  const defaultSocietyName = mockSocieties.find((s) => s.id === user?.societyId)?.name || user?.societyId || "";

  const [societyName, setSocietyName] = useState(defaultSocietyName);
  const [events, setEvents] = useState<EventEntry[]>([{ date: "", name: "", objective: "", description: "", outcome: "" }]);
  const [submitted, setSubmitted] = useState(false);

  const addEvent = () => setEvents([...events, { date: "", name: "", objective: "", description: "", outcome: "" }]);
  const removeEvent = (i: number) => setEvents(events.filter((_, idx) => idx !== i));
  const update = (i: number, field: keyof EventEntry, val: string) =>
    setEvents(events.map((e, idx) => (idx === i ? { ...e, [field]: val } : e)));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
    onSave({ societyName, events });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="mb-2 sm:mb-4 flex items-center gap-1 sm:gap-3">
        <span className="text-[10px] sm:text-[13px] font-semibold text-gray-700 whitespace-nowrap">Society Name<span className="text-red-600">*</span>:</span>
        <div className="flex-1 max-w-[480px]">
          <SocietySelect required value={societyName} onChange={(v) => setSocietyName(v)} style={{ height: "100%", width: "100%" }} className="h-6 sm:h-9 rounded px-1 sm:px-3 text-[8px] sm:text-[13px]" />
        </div>
      </div>
      {events.map((ev, i) => (
        <div key={i} className="mb-4 sm:mb-6 border border-gray-200 rounded sm:rounded-[10px] overflow-hidden min-w-0">
          <div className="bg-blue-700 px-3 sm:px-4 py-2 sm:py-2.5 flex justify-between items-center gap-2 sm:gap-4 min-w-0">
            <span className="text-white font-bold text-[12px] sm:text-[13px] whitespace-nowrap">Event {i + 1}</span>
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 justify-end">
              <label className="text-blue-200 text-[10px] sm:text-[12px] font-semibold whitespace-nowrap">Date<span className="text-red-300">*</span></label>
              <input type="date" required value={ev.date} onChange={(e) => update(i, "date", e.target.value)} className="h-6 sm:h-7 rounded border-none px-1.5 sm:px-2 text-[9px] sm:text-[13px] w-24 sm:w-auto shrink-0" />
              {events.length > 1 && (
                <button type="button" onClick={() => removeEvent(i)} className="bg-white/15 border-none text-white rounded px-2 sm:px-2.5 py-1 text-[9px] sm:text-[12px] cursor-pointer whitespace-nowrap shrink-0">Remove</button>
              )}
            </div>
          </div>
          <table className="w-full border-collapse table-fixed">
            <tbody className="w-full">
            {([ ["Event Name", "name", "text"], ["Objective", "objective", "textarea"], ["Event Description", "description", "textarea"], ["Event Outcome", "outcome", "textarea"] ] as [string, keyof EventEntry, string][]).map(([label, field, type]) => (
              <tr key={field} className="border-b border-gray-200">
                <td className="bg-gray-50 px-1 sm:px-4 py-1 sm:py-3 font-bold text-[8px] sm:text-[13px] text-gray-700 w-[60px] sm:w-[180px] align-top border-r border-gray-200 leading-tight">
                  {label}<span className="text-red-600">*</span>
                </td>
                <td className="px-1 sm:px-3.5 py-1 sm:py-2.5">
                  {type === "textarea"
                    ? <Tarea required rows={2} value={ev[field]} onChange={(e) => update(i, field, e.target.value)} placeholder={`Enter ${label.toLowerCase()}...`} />
                    : <Inp required value={ev[field]} onChange={(e) => update(i, field, e.target.value)} placeholder={`Enter ${label.toLowerCase()}`} />}
                </td>
              </tr>
            ))}
            </tbody>
          </table>
        </div>
      ))}
      <div className="flex gap-2 sm:gap-3 justify-between items-center mt-2">
        <button type="button" onClick={addEvent} className="px-2 sm:px-5 py-1 sm:py-2 rounded sm:rounded-md border border-dashed border-blue-700 bg-blue-50 text-blue-700 text-[8px] sm:text-[13px] font-semibold cursor-pointer">
          + Add Another Event
        </button>
        <div className="flex gap-1 sm:gap-3">
          <ResetBtn onClick={() => { setSocietyName(defaultSocietyName); setEvents([{ date: "", name: "", objective: "", description: "", outcome: "" }]); }} />
          <SaveBtn submitted={submitted} label="Save Event Summary" />
        </div>
      </div>
    </form>
  );
}

/* ═══════════════════════════════════════════
   FORM 3 — Quarter Checkpoints
═══════════════════════════════════════════ */
function CheckpointForm({ quarter, onSave }: { quarter: string; onSave: (data: { societyName: string; answers: Record<string, string> }) => void }) {
  const { user } = useAuthStore();
  const defaultSocietyName = mockSocieties.find((s) => s.id === user?.societyId)?.name || user?.societyId || "";

  const [societyName, setSocietyName] = useState(defaultSocietyName);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const set = (key: string, val: string) => setAnswers((a) => ({ ...a, [key]: val }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    for (const k of ["reported", "updated", "social", "renewal", "procedure"]) {
      if (!answers[k]) { alert("Please answer all Yes/No questions."); return; }
    }
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
    onSave({ societyName, answers });
  };

  const YesNo = ({ field }: { field: string }) => (
    <RadioGroup name={field} options={["Yes", "No"]} value={answers[field] || ""} onChange={(v) => set(field, v)} />
  );

  const qShort = QUARTERS.find(q => q.value === quarter)?.short || "";
  const renewMonth = QUARTERS.find(q => q.value === quarter)?.renewMonth || "";
  const yr = new Date().getFullYear();

  return (
    <form onSubmit={handleSubmit}>
      <div className="mb-2 sm:mb-5 flex items-center gap-1 sm:gap-3">
        <span className="text-[10px] sm:text-[13px] font-semibold text-gray-700 whitespace-nowrap">Society Name<span className="text-red-600">*</span>:</span>
        <div className="flex-1 max-w-[480px]">
          <SocietySelect required value={societyName} onChange={(v) => setSocietyName(v)} style={{ height: "100%", width: "100%" }} className="h-6 sm:h-9 rounded px-1 sm:px-3 text-[8px] sm:text-[13px]" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-6">
        {([
          ["reported", "Reported all Society / Communities / Councils Officers in V-Tools?"],
          ["updated", `Whether ${qShort} (${yr}) events updated in both Website & V-Tools of Society / Communities / Councils?`],
          ["social", "Does your Society / Communities / Councils has Social Media Presence?"],
        ] as [string, string][]).map(([key, text]) => (
          <div key={key} className="col-span-2 flex items-start justify-between gap-1 sm:gap-4 py-1 sm:py-2.5 border-b border-gray-100">
            <span className="text-[8px] sm:text-[13px] text-gray-700 flex-1 leading-tight">{text}<span className="text-red-600">*</span></span>
            <div className="shrink-0 scale-[0.7] sm:scale-100 origin-top-right">
              <YesNo field={key} />
            </div>
          </div>
        ))}
        {answers.social === "Yes" && (
          <>
            <Field label="Facebook URL" required half><Inp required value={answers.facebook || ""} onChange={(e) => set("facebook", e.target.value)} type="url" placeholder="https://facebook.com/..." /></Field>
            <Field label="Instagram URL" required half><Inp required value={answers.instagram || ""} onChange={(e) => set("instagram", e.target.value)} type="url" placeholder="https://instagram.com/..." /></Field>
            <Field label="LinkedIn URL" required half><Inp required value={answers.linkedin || ""} onChange={(e) => set("linkedin", e.target.value)} type="url" placeholder="https://linkedin.com/..." /></Field>
            <Field label="Twitter / X URL" required half><Inp required value={answers.twitter || ""} onChange={(e) => set("twitter", e.target.value)} type="url" placeholder="https://twitter.com/..." /></Field>
          </>
        )}
        {([
          ["renewal", `Verified existing members renewal before deactivation date (to be done by end of ${renewMonth})?`],
          ["procedure", "Review / Update local operating procedure?"],
        ] as [string, string][]).map(([key, text]) => (
          <div key={key} className="col-span-2 flex items-start justify-between gap-1 sm:gap-4 py-1 sm:py-2.5 border-b border-gray-100">
            <span className="text-[8px] sm:text-[13px] text-gray-700 flex-1 leading-tight">{text}<span className="text-red-600">*</span></span>
            <div className="shrink-0 scale-[0.7] sm:scale-100 origin-top-right">
              <YesNo field={key} />
            </div>
          </div>
        ))}
        <Field label={`Total Number of Events Planned for ${qShort} (${yr})`} required half><Inp required value={answers.eventsPlanned || ""} onChange={(e) => set("eventsPlanned", e.target.value)} type="number" min={0} placeholder="0" /></Field>
        <Field label={`Total Number of Events Executed for ${qShort} (${yr})`} required half><Inp required value={answers.eventsExecuted || ""} onChange={(e) => set("eventsExecuted", e.target.value)} type="number" min={0} placeholder="0" /></Field>
        <div className="col-span-2 flex gap-1 sm:gap-3 justify-end mt-1 sm:mt-2">
          <ResetBtn onClick={() => { setSocietyName(defaultSocietyName); setAnswers({}); }} />
          <SaveBtn submitted={submitted} label="Save Checkpoints" />
        </div>
      </div>
    </form>
  );
}

/* ═══════════════════════════════════════════
   MAIN REPORTS PAGE
═══════════════════════════════════════════ */
export default function Reports() {
  const [quarter, setQuarter] = useState("Q1");
  const [activeTab, setActiveTab] = useState("activity");
  const qLabel = QUARTERS.find((q) => q.value === quarter)?.label || "";
  
  // Progress & PDF generation state
  const [saved, setSaved] = useState({ activity: false, summary: false, checkpoint: false });
  const [showDialog, setShowDialog] = useState(false);
  
  const [reportData, setReportData] = useState<{
    activity: Activity[] | null;
    summary: { societyName: string; events: EventEntry[] } | null;
    checkpoint: { societyName: string; answers: Record<string, string> } | null;
  }>({ activity: null, summary: null, checkpoint: null });

  const handleSave = (section: keyof typeof saved, data: (typeof reportData)[keyof typeof reportData]) => {
    setReportData(prev => ({ ...prev, [section]: data }));
    const newSaved = { ...saved, [section]: true };
    setSaved(newSaved);
    if (newSaved.activity && newSaved.summary && newSaved.checkpoint) {
      setShowDialog(true);
    }
  };

  const handleGeneratePDF = () => {
    setShowDialog(false);
    if (!reportData.activity || !reportData.summary || !reportData.checkpoint) return;
    generatePDF({
      quarterLabel: `${quarter} — ${qLabel}`,
      activities: reportData.activity,
      eventData: reportData.summary,
      checkpointData: reportData.checkpoint,
    });
  };

  return (
    <div style={{ minHeight: "100vh", background: "#F3F4F6", fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
      {showDialog && (
        <GenerateReportDialog onConfirm={handleGeneratePDF} onCancel={() => setShowDialog(false)} />
      )}
      
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto py-3 px-3 sm:py-4 sm:px-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0 w-full">
            <h1 className="text-sm sm:text-2xl font-bold flex items-center gap-1 sm:gap-2 mb-0 text-foreground truncate">
              <FileBarChart2 className="w-4 h-4 sm:w-6 sm:h-6 text-primary shrink-0" /> <span className="truncate">Reports</span>
            </h1>
            <p className="text-[8px] sm:text-sm text-muted-foreground mt-0.5 mb-0 truncate leading-tight">
              CampusHub Faculty Portal — Institutional Documentation
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-2 w-full sm:w-auto shrink-0">
            <label className="text-[10px] sm:text-xs font-semibold text-gray-700 whitespace-nowrap">Quarter<span className="text-red-600">*</span></label>
            <select
              value={quarter}
              onChange={(e) => { setQuarter(e.target.value); setSaved({ activity: false, summary: false, checkpoint: false }); }}
              className="h-8 sm:h-9 border-[1.5px] border-blue-700 rounded pl-2 pr-6 sm:px-3 text-[10px] sm:text-[13px] font-semibold text-blue-700 bg-blue-50 cursor-pointer outline-none w-full sm:w-auto"
            >
              {QUARTERS.map((q) => <option key={q.value} value={q.value}>{q.value} — {q.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="max-w-[900px] mx-auto px-2 sm:px-6 py-4 sm:py-7">
        <div className="bg-blue-900 rounded sm:rounded-lg px-2 sm:px-5 py-2 sm:py-2.5 mb-3 sm:mb-5 flex items-center gap-2 sm:gap-3">
          <span className="text-[8px] sm:text-[11px] font-bold bg-blue-200 text-blue-900 rounded sm:rounded px-1 sm:px-2 py-0.5 sm:py-[2px] tracking-widest">{quarter}</span>
          <span className="text-white font-semibold text-[10px] sm:text-sm truncate">{qLabel}</span>
        </div>
        
        <div className="flex bg-white border border-gray-200 rounded-t sm:rounded-t-[10px] overflow-hidden">
          {TABS.map((tab, i) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 px-1 sm:px-4 py-3 border-none ${i < TABS.length - 1 ? 'border-r border-gray-200' : ''} ${activeTab === tab.id ? 'bg-blue-700 text-white font-bold' : 'bg-white text-gray-500 font-medium'} text-[9px] sm:text-[13px] cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 whitespace-normal leading-tight text-center`}
            >
              <span className="line-clamp-2">{tab.label}</span> {saved[tab.id as keyof typeof saved] && <span className="bg-green-100 text-green-700 text-[8px] sm:text-[11px] px-1.5 py-0.5 rounded-full whitespace-nowrap mt-0.5 sm:mt-0">✓ Saved</span>}
            </button>
          ))}
        </div>
        
        <div className="bg-white border border-t-0 border-gray-200 rounded-b sm:rounded-b-[10px] p-2 sm:p-8">
          {activeTab === "activity" && <ActivityReportForm onSave={(data) => handleSave("activity", data)} />}
          {activeTab === "summary" && <EventSummaryForm onSave={(data) => handleSave("summary", data)} />}
          {activeTab === "checkpoint" && <CheckpointForm quarter={quarter} onSave={(data) => handleSave("checkpoint", data)} />}
        </div>

        {/* Progress Tracker Footer */}
        <div className="flex gap-1 sm:gap-2 mt-4 sm:mt-6">
          {([["activity", "Activity Report"], ["summary", "Event Summary"], ["checkpoint", "Checkpoints"]] as [keyof typeof saved, string][]).map(([k, lbl]) => (
            <div key={k} className={`flex-1 px-1 sm:px-3 py-2 sm:py-2.5 rounded sm:rounded-md text-[9px] sm:text-[13px] border ${saved[k] ? 'border-green-300 bg-green-50 text-green-700' : 'border-slate-200 bg-slate-50 text-slate-400'} flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-0.5 sm:gap-2 font-medium whitespace-normal sm:whitespace-normal text-center sm:text-left`}>
              <span className="text-[12px] sm:text-base">{saved[k] ? "✓" : "○"}</span> <span className="line-clamp-2 leading-tight">{lbl}</span>
            </div>
          ))}
        </div>

        {/* Hint when all saved */}
        {saved.activity && saved.summary && saved.checkpoint && (
          <div style={{ marginTop: 12, padding: "12px 16px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 7, fontSize: 13, color: "#1d4ed8", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 18 }}>📄</span>
            All sections saved! Click <strong style={{ cursor: "pointer", textDecoration: "underline" }} onClick={() => setShowDialog(true)}>Generate PDF</strong> to download the report.
          </div>
        )}
      </div>
    </div>
  );
}
