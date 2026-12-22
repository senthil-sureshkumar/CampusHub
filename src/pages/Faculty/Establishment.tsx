import { useState, useRef } from "react";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore } from "@/store/facultyDataStore";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Building, UploadCloud, File, Trash2 } from "lucide-react";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

export default function Establishment() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const defaultSocietyName = mockSocieties.find(s => s.id === societyId)?.name || societyId;

  const { getSocietyData, saveEstablishment } = useFacultyDataStore();
  const stored = getSocietyData(societyId).establishment;

  const [societyName, setSocietyName] = useState(stored?.societyName || defaultSocietyName);
  const [establishmentYear, setEstablishmentYear] = useState(stored?.establishmentYear || "");
  const [proofName, setProofName] = useState(stored?.proofName || "");
  const [proof, setProof] = useState(stored?.proof || "");

  const [dateMessage, setDateMessage] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Until something is saved, follow the society's own name.
  const syncKey = `${stored ? "saved" : "new"}|${defaultSocietyName}`;
  const [seenKey, setSeenKey] = useState(syncKey);
  if (seenKey !== syncKey) {
    setSeenKey(syncKey);
    if (!stored) setSocietyName(defaultSocietyName);
  }

  const handleSave = () => {
    if (!societyName.trim()) {
      toast.error("Society Name is a mandatory field.");
      return;
    }
    if (!establishmentYear.trim()) {
      toast.error("Establishment Year is a mandatory field.");
      return;
    }
    if (!proof) {
      toast.error("Proof Upload (PDF) is a mandatory field.");
      return;
    }

    saveEstablishment(societyId, {
      societyName,
      establishmentYear,
      proof,
      proofName
    });
    toast.success("Establishment data saved successfully!");
  };

  const parseDateFromText = (text: string) => {
    // Extract 4-digit years between 1900 and 2099
    const yearRegex = /\b(19|20)\d{2}\b/g;
    
    const matches = text.match(yearRegex);
    if (!matches || matches.length === 0) {
      return { status: "none", date: "" };
    }

    const uniqueMatches = Array.from(new Set(matches.map(m => m.trim())));
    if (uniqueMatches.length > 1) {
      return { status: "multiple", date: "" };
    }

    return { status: "success", date: uniqueMatches[0] };
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast.error("Please upload a valid PDF file.");
      return;
    }

    setIsParsing(true);
    setDateMessage("");
    setEstablishmentYear("");
    
    try {
      const arrayBuffer = await file.arrayBuffer();
      
      const base64 = btoa(
        new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
      );
      const dataUrl = `data:application/pdf;base64,${base64}`;
      setProof(dataUrl);
      setProofName(file.name);

      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      let fullText = "";
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        fullText += textContent.items.map((item) => ("str" in item ? item.str : "")).join(" ") + " ";
      }

      const parsed = parseDateFromText(fullText);
      
      if (parsed.status === "none") {
        setEstablishmentYear("No Date Found !");
        setDateMessage("No Date Found !");
        toast.info("No Date Found !");
      } else if (parsed.status === "multiple") {
        setEstablishmentYear("Uploaded file contains multiple dates !");
        setDateMessage("Uploaded file contains multiple dates !");
        toast.warning("Uploaded file contains multiple dates !");
      } else if (parsed.status === "success") {
        setEstablishmentYear(parsed.date);
        toast.success(`Date extracted: ${parsed.date}`);
      }

    } catch (err) {
      console.error(err);
      toast.error("Failed to parse PDF file.");
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeProof = () => {
    setProof("");
    setProofName("");
    setEstablishmentYear("");
    setDateMessage("");
  };

  return (
    <div className="max-w-3xl mx-auto space-y-3 sm:space-y-6 py-2 sm:py-4">
      <div className="mb-2 sm:mb-0">
        <h1 className="text-base sm:text-2xl font-bold flex items-center gap-1 sm:gap-2">
          <Building className="w-4 h-4 sm:w-6 sm:h-6 text-primary" /> Society Establishment
        </h1>
        <p className="text-[10px] sm:text-sm text-muted-foreground mt-0.5 leading-tight">
          Manage and verify the establishment details of <span className="font-medium text-foreground">{societyName}</span>
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3 sm:pb-6 px-4 sm:px-6 pt-4 sm:pt-6">
          <CardTitle className="text-base sm:text-xl">Establishment Details</CardTitle>
          <CardDescription className="text-[11px] sm:text-sm">All fields are mandatory.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6 pb-4 sm:pb-6">
          
          <div className="space-y-1.5 sm:space-y-3">
            <Label className="text-xs sm:text-sm font-medium">Society Name <span className="text-destructive">*</span></Label>
            <div className="flex w-full rounded-md border border-input bg-muted/50 px-3 py-2 text-sm sm:text-sm shadow-sm opacity-50 cursor-not-allowed break-words min-h-9 sm:min-h-10 items-center">
              {societyName || "Enter society name"}
            </div>
          </div>

          <div className="space-y-1.5 sm:space-y-3">
            <Label className="text-xs sm:text-sm font-medium">Establishment Year <span className="text-destructive">*</span></Label>
            <div className="relative">
              <Input 
                value={establishmentYear}
                onChange={(e) => setEstablishmentYear(e.target.value)}
                placeholder="YYYY"
                maxLength={4}
                disabled
                className="text-sm h-9 sm:h-10"
              />
            </div>
            {dateMessage && (
              <p className={`text-[11px] sm:text-xs ${dateMessage.includes("multiple") ? "text-amber-500" : "text-destructive"}`}>
                {dateMessage}
              </p>
            )}
          </div>

          <div className="space-y-1.5 sm:space-y-3">
            <Label className="text-xs sm:text-sm font-medium">Proof Upload (PDF) <span className="text-destructive">*</span></Label>
            
            {!proof ? (
              <div 
                className="border-2 border-dashed rounded-xl p-4 sm:p-8 text-center hover:bg-muted/40 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  accept="application/pdf"
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <UploadCloud className="mx-auto h-7 w-7 sm:h-10 sm:w-10 text-muted-foreground mb-2 sm:mb-3" />
                <p className="font-semibold text-xs sm:text-sm mb-0.5 sm:mb-1">{isParsing ? "Extracting Date..." : "Click to upload establishment proof"}</p>
                <p className="text-[11px] sm:text-xs text-muted-foreground">PDF files only</p>
              </div>
            ) : (
              <div className="flex items-center justify-between p-3 sm:p-4 border rounded-xl bg-muted/20">
                <div className="flex items-center gap-2 sm:gap-3 overflow-hidden">
                  <div className="p-1.5 sm:p-2 bg-primary/10 text-primary rounded-lg shrink-0">
                    <File size={16} className="sm:hidden" />
                    <File size={20} className="hidden sm:block" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold truncate">{proofName}</p>
                    <p className="text-[11px] sm:text-xs text-muted-foreground">PDF Document</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={removeProof} className="text-destructive shrink-0 h-7 w-7 sm:h-9 sm:w-9">
                  <Trash2 size={14} className="sm:hidden" />
                  <Trash2 size={16} className="hidden sm:block" />
                </Button>
              </div>
            )}
          </div>

          <div className="pt-3 sm:pt-4 border-t flex justify-end">
            <Button onClick={handleSave} className="bg-[#0d2137] hover:bg-[#1a3a5c] text-white text-xs sm:text-sm h-8 sm:h-10 px-3 sm:px-4">
              Save Details
            </Button>
          </div>

        </CardContent>
      </Card>
    </div>
  );
}
