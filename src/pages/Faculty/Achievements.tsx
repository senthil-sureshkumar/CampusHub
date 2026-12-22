import { useState, useRef } from "react";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore, type Achievement } from "@/store/facultyDataStore";
import { mockSocieties } from "@/mock/societies";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Trophy, Upload, Edit2, Trash2, Check, X, XCircle } from "lucide-react";
import { openBase64Pdf } from "@/utils/pdfViewer";

export default function Achievements() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find((s) => s.id === societyId)?.name || societyId;

  const { getSocietyData, addAchievement, updateAchievement, deleteAchievement } = useFacultyDataStore();
  const stored = getSocietyData(societyId);
  const achievements = stored.achievements || [];

  // Form states
  const [name, setName] = useState("");
  const sysDate = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(sysDate);
  const [type, setType] = useState<"Professional Achievement" | "Student Achievement" | "">("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"$ USD" | "₹ INR">("$ USD");
  const [proof, setProof] = useState("");
  const [fileName, setFileName] = useState("");

  const convertedAmount = amount && !isNaN(parseFloat(amount)) 
    ? (currency === "$ USD" ? (parseFloat(amount) * 95) : parseFloat(amount))
    : "";
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only PDF files are supported for upload.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      setProof(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!name.trim() || !type || !date.trim() || !amount.trim() || !currency || !proof) {
      toast.error("All fields including proof are mandatory.");
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) {
      toast.error("Please enter a valid amount.");
      return;
    }

    const amountINR = currency === "$ USD" ? numAmount * 95 : numAmount;

    const [y, m, d] = date.split('-');
    const formattedDate = `${d}-${m}-${y}`;

    addAchievement(societyId, {
      name: name.trim(),
      type,
      date: formattedDate,
      amountINR,
      proof
    });
    
    toast.success("Achievement saved successfully!");
    
    // Reset form
    setName("");
    setDate(new Date().toISOString().split('T')[0]);
    setType("");
    setAmount("");
    setCurrency("$ USD");
    setProof("");
    setFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<Achievement>>({});

  const startEditing = (a: Achievement) => {
    setEditingId(a.id);
    setEditValues(a);
  };

  const saveEdit = () => {
    if (editingId && editValues.name?.trim() && editValues.type && editValues.date?.trim() && editValues.amountINR !== undefined) {
      let finalDate = editValues.date;
      if (editValues.date.includes('-') && editValues.date.split('-')[0].length === 4) {
        const [y, m, d] = editValues.date.split('-');
        finalDate = `${d}-${m}-${y}`;
      }
      updateAchievement(societyId, editingId, { ...editValues, date: finalDate } as Achievement);
      setEditingId(null);
      toast.success("Achievement updated!");
    } else {
      toast.error("All fields are mandatory.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Trophy className="w-6 h-6 text-primary" /> Society Achievements
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage achievements for <span className="font-medium text-foreground">{societyName}</span>
        </p>
      </div>

      {/* Form */}
      <div className="rounded-xl border border-primary/20 bg-card shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold mb-4">Add New Achievement</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Achievement Name <span className="text-red-500">*</span></label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter achievement name" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Achievement Date <span className="text-red-500">*</span></label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Achievement Type <span className="text-red-500">*</span></label>
            <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="w-full h-10 px-3 py-2 border rounded-md text-sm bg-background outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
              <option value="" disabled hidden>Select achievement type</option>
              <option value="Professional Achievement">Professional Achievement</option>
              <option value="Student Achievement">Student Achievement</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Currency <span className="text-red-500">*</span></label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value as typeof currency)} className="w-full h-10 px-3 py-2 border rounded-md text-sm bg-background outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
              <option value="$ USD">$ USD</option>
              <option value="₹ INR">₹ INR</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Amount {currency === "$ USD" ? "($)" : "(₹)"} <span className="text-red-500">*</span></label>
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`Enter amount in ${currency}`} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Amount Converter (₹)</label>
            <Input type="text" value={convertedAmount ? `₹ ${convertedAmount}` : ""} disabled className="bg-muted cursor-not-allowed text-foreground disabled:opacity-100" placeholder="Converted amount in ₹ INR" />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Achievement Proof (PDF) <span className="text-red-500">*</span></label>
            <div className="flex items-center gap-4">
              <input type="file" accept=".pdf" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
              <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-2">
                <Upload size={16} /> Choose File
              </Button>
              {fileName ? (
                <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-md border text-sm">
                  <span className="truncate max-w-[200px]">{fileName}</span>
                  <button onClick={() => { setFileName(""); setProof(""); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="text-muted-foreground hover:text-destructive transition-colors">
                    <XCircle size={15} />
                  </button>
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">No file chosen</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <Button onClick={handleSave} className="bg-[#1e3a5f] hover:bg-[#152a46] text-white px-8">
            Save Achievement
          </Button>
        </div>
      </div>

      {/* Saved list */}
      {achievements.length > 0 && (
        <div className="rounded-xl border border-primary/20 bg-card shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-semibold mb-4">Saved Achievements</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium rounded-tl-lg">Name</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Amount (₹ INR)</th>
                  <th className="px-4 py-3 font-medium">Proof</th>
                  <th className="px-4 py-3 font-medium rounded-tr-lg w-24">Actions</th>
                </tr>
              </thead>
              <tbody>
                {achievements.map((a, i) => (
                  <tr key={a.id} className={`border-t ${i % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                    <td className="px-4 py-3">
                      {editingId === a.id ? (
                        <Input value={editValues.name || ""} onChange={(e) => setEditValues({ ...editValues, name: e.target.value })} className="h-8 text-xs" />
                      ) : a.name}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {editingId === a.id ? (
                        <Input type="date" value={editValues.date ? (editValues.date.split('-')[0].length === 2 ? editValues.date.split('-').reverse().join('-') : editValues.date) : ""} onChange={(e) => setEditValues({ ...editValues, date: e.target.value })} className="h-8 text-xs w-32" />
                      ) : a.date}
                    </td>
                    <td className="px-4 py-3">
                      {editingId === a.id ? (
                        <select value={editValues.type} onChange={(e) => setEditValues({ ...editValues, type: e.target.value as Achievement["type"] })} className="w-full h-8 px-2 border rounded text-xs bg-background outline-none">
                          <option value="Professional Achievement">Professional Achievement</option>
                          <option value="Student Achievement">Student Achievement</option>
                        </select>
                      ) : a.type}
                    </td>
                    <td className="px-4 py-3">
                      {editingId === a.id ? (
                        <Input type="number" value={editValues.amountINR || ""} onChange={(e) => setEditValues({ ...editValues, amountINR: parseFloat(e.target.value) })} className="h-8 text-xs" />
                      ) : `₹ ${a.amountINR}`}
                    </td>
                    <td className="px-4 py-3">
                      {a.proof ? <button onClick={() => openBase64Pdf(a.proof)} className="text-primary hover:underline text-xs font-medium cursor-pointer">View PDF</button> : "None"}
                    </td>
                    <td className="px-4 py-3 flex items-center gap-2">
                      {editingId === a.id ? (
                        <>
                          <button onClick={saveEdit} className="text-green-600 hover:text-green-700"><Check size={16} /></button>
                          <button onClick={() => setEditingId(null)} className="text-muted-foreground hover:text-foreground"><X size={16} /></button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEditing(a)} className="text-muted-foreground hover:text-primary"><Edit2 size={16} /></button>
                          <button onClick={() => { if (confirm('Are you sure you want to delete?')) deleteAchievement(societyId, a.id); }} className="text-muted-foreground hover:text-destructive"><Trash2 size={16} /></button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
