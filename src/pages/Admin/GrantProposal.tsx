import { FileText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import GrantApplied from "./GrantApplied";
import GrantReceived from "./GrantReceived";

export default function GrantProposal() {
  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto pb-10 w-full">
      <div>
        <h1 className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-3">
          <FileText className="w-8 h-8 text-primary" />
          Grant / Proposal
        </h1>
        <p className="text-muted-foreground mt-1">Manage all grants and proposals applied and received by societies.</p>
      </div>
      
      <Tabs defaultValue="applied" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
          <TabsTrigger value="applied">Applied</TabsTrigger>
          <TabsTrigger value="received">Received</TabsTrigger>
        </TabsList>
        <TabsContent value="applied" className="mt-6 border rounded-lg p-1">
          <GrantApplied hideHeader />
        </TabsContent>
        <TabsContent value="received" className="mt-6 border rounded-lg p-1">
          <GrantReceived hideHeader />
        </TabsContent>
      </Tabs>
    </div>
  );
}
