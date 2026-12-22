import { useState, useRef } from "react";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore, type Grant } from "@/store/facultyDataStore";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { FileText, Plus, Trash2, Upload, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { openBase64Pdf } from "@/utils/pdfViewer";

export default function GrantProposal() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find(s => s.id === societyId)?.name || societyId;
  const { getSocietyData, addGrant, deleteGrant } = useFacultyDataStore();

  const [activeMainTab, setActiveMainTab] = useState<"Received" | "Applied">("Received");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"Received" | "Applied">("Received");

  // Form states
  const [name, setName] = useState("");
  const sysDate = new Date().toISOString().split('T')[0];
  const [appliedDate, setAppliedDate] = useState(sysDate);
  const [receivedDate, setReceivedDate] = useState("");
  const [amountUSD, setAmountUSD] = useState("");
  const [proof, setProof] = useState("");
  const [proofName, setProofName] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const grants = getSocietyData(societyId).grants || [];
  const filteredGrants = grants.filter(g => g.type === activeMainTab);

  const openAdd = () => {
    setModalTab("Received");
    resetForm();
    setDialogOpen(true);
  };

  const resetForm = () => {
    setName("");
    const d = new Date().toISOString().split('T')[0];
    setAppliedDate(d);
    setReceivedDate("");
    setAmountUSD("");
    setProof("");
    setProofName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only PDF files are supported for upload.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setProofName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      setProof(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (modalTab === "Received") {
      if (!name.trim() || !appliedDate.trim() || !receivedDate.trim() || !amountUSD.trim() || !proof) {
        toast.error("All fields are mandatory. Please complete the form.");
        return;
      }
      if (appliedDate === receivedDate) {
        toast.error("Applied Date and Received Date cannot be the same.");
        return;
      }
      const numUSD = parseFloat(amountUSD);
      if (isNaN(numUSD)) {
        toast.error("Invalid amount in USD.");
        return;
      }
      const amountINR = numUSD * 95;

      const formatToDDMMYYYY = (dStr: string) => {
        if (!dStr) return "";
        const parts = dStr.split('-');
        if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
        return dStr;
      };

      addGrant(societyId, {
        type: "Received",
        name: name.trim(),
        appliedDate: formatToDDMMYYYY(appliedDate.trim()),
        receivedDate: formatToDDMMYYYY(receivedDate.trim()),
        amountINR,
        proof,
        proofName
      } as Grant);
    } else {
      if (!name.trim() || !appliedDate.trim() || !proof) {
        toast.error("All fields are mandatory. Please complete the form.");
        return;
      }

      const formatToDDMMYYYY = (dStr: string) => {
        if (!dStr) return "";
        const parts = dStr.split('-');
        if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
        return dStr;
      };

      addGrant(societyId, {
        type: "Applied",
        name: name.trim(),
        appliedDate: formatToDDMMYYYY(appliedDate.trim()),
        proof,
        proofName
      } as Grant);
    }
    
    toast.success(`Grant / Proposal ${modalTab} saved!`);
    setDialogOpen(false);
  };

  const convertedINR = amountUSD && !isNaN(parseFloat(amountUSD)) ? (parseFloat(amountUSD) * 95).toFixed(2) : "";

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" /> Grants / Proposal
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage records for <span className="font-medium text-foreground">{societyName}</span></p>
        </div>
        <Button onClick={openAdd} className="gap-2 bg-[#1e3a5f] hover:bg-[#152a46]">
          <Plus className="w-4 h-4" /> Add Grant / Proposal
        </Button>
      </div>

      {/* Main Tabs */}
      <div className="flex border-b">
        {(["Received", "Applied"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveMainTab(tab)}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeMainTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Grant / Proposal {tab}
          </button>
        ))}
      </div>

      {/* Table Card */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base flex items-center gap-2">
            {activeMainTab} Records
            <span className="text-sm font-normal text-muted-foreground">({filteredGrants.length} record{filteredGrants.length !== 1 ? "s" : ""})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredGrants.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground text-sm flex flex-col items-center">
              <FileText className="w-10 h-10 mb-3 opacity-20" />
              <p>No <strong>{activeMainTab}</strong> records found.</p>
              <p className="mt-1">Click <strong>Add Grant / Proposal</strong> to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/40 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-xs uppercase">S.No</th>
                    <th className="px-4 py-3 font-semibold text-xs uppercase">Name of Grant / Proposal</th>
                    <th className="px-4 py-3 font-semibold text-xs uppercase">Applied Date</th>
                    {activeMainTab === "Received" && <th className="px-4 py-3 font-semibold text-xs uppercase">Received Date</th>}
                    {activeMainTab === "Received" && <th className="px-4 py-3 font-semibold text-xs uppercase">Amount (₹)</th>}
                    <th className="px-4 py-3 font-semibold text-xs uppercase">Proof</th>
                    <th className="px-4 py-3 font-semibold text-xs uppercase">Status</th>
                    <th className="px-4 py-3 font-semibold text-xs uppercase w-20">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredGrants.map((g, i) => (
                    <tr key={g.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-center w-12">{i + 1}</td>
                      <td className="px-4 py-3 font-medium">{g.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{g.appliedDate}</td>
                      {activeMainTab === "Received" && <td className="px-4 py-3 text-muted-foreground">{g.receivedDate}</td>}
                      {activeMainTab === "Received" && <td className="px-4 py-3 font-medium text-green-700">₹{g.amountINR}</td>}
                      <td className="px-4 py-3">
                        <button onClick={() => openBase64Pdf(g.proof)} className="truncate max-w-[150px] block text-xs text-primary hover:underline font-medium text-left cursor-pointer" title={g.proofName}>
                          {g.proofName || "View PDF"}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={g.type === "Received" ? "bg-green-100 text-green-800 hover:bg-green-200" : "bg-blue-100 text-blue-800 hover:bg-blue-200"} variant="outline">
                          {g.type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => { if (confirm('Are you sure you want to delete?')) deleteGrant(societyId, g.id); }}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) setDialogOpen(false); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add Grant / Proposal</DialogTitle>
          </DialogHeader>
          
          <div className="flex border-b mt-2">
            {(["Received", "Applied"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => { setModalTab(tab); resetForm(); }}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex-1 ${
                  modalTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label>Name of the Grant / Proposal <span className="text-red-500">*</span></Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Innovation Grant 2026" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Applied Date <span className="text-red-500">*</span></Label>
                <Input type="date" value={appliedDate} onChange={e => setAppliedDate(e.target.value)} />
              </div>
              {modalTab === "Received" && (
                <div className="space-y-1.5">
                  <Label>Received Date <span className="text-red-500">*</span></Label>
                  <Input type="date" value={receivedDate} onChange={e => setReceivedDate(e.target.value)} />
                </div>
              )}
            </div>

            {modalTab === "Received" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Amount ($ USD) <span className="text-red-500">*</span></Label>
                  <Input type="number" value={amountUSD} onChange={e => setAmountUSD(e.target.value)} placeholder="Enter amount in USD" />
                </div>
                <div className="space-y-1.5">
                  <Label>Amount Converter (₹ INR)</Label>
                  <Input type="text" value={convertedINR ? `₹ ${convertedINR}` : ""} disabled className="bg-muted cursor-not-allowed text-foreground disabled:opacity-100" placeholder="Auto-converted at ₹95/USD" />
                </div>
              </div>
            )}

            <div className="space-y-1.5 pt-2">
              <Label>Proof Upload (PDF) <span className="text-red-500">*</span></Label>
              <div className="flex items-center gap-4 mt-1">
                <input type="file" accept=".pdf" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-2">
                  <Upload size={16} /> Choose File
                </Button>
                {proofName ? (
                  <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-md border text-sm max-w-[250px]">
                    <span className="truncate">{proofName}</span>
                    <button onClick={() => { setProofName(""); setProof(""); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="text-muted-foreground hover:text-destructive transition-colors flex-shrink-0">
                      <XCircle size={15} />
                    </button>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">No file chosen</span>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} className="bg-[#1e3a5f] hover:bg-[#152a46]">Save Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
