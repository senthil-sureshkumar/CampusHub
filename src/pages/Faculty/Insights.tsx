import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Establishment from "./Establishment";
import VisionMission from "./VisionMission";
import Swoc from "./Swoc";
import { Lightbulb } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { mockSocieties } from "@/mock/societies";

export default function Insights() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find(s => s.id === societyId)?.name || societyId;
  return (
    <div className="max-w-5xl mx-auto py-3 sm:py-8 px-2 sm:px-4">
      <div className="mb-4 sm:mb-8">
        <h1 className="text-base sm:text-2xl font-bold flex items-center gap-1 sm:gap-2">
          <Lightbulb className="w-4 h-4 sm:w-6 sm:h-6 text-primary" /> Society Insights
        </h1>
        <p className="text-[10px] sm:text-sm text-muted-foreground mt-0.5 leading-tight">
          Manage and review <span className="font-medium text-foreground">{societyName}'s</span> Establishment details, Vision & Mission, and SWOC Analysis
        </p>
      </div>

      <Tabs defaultValue="establishment" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-4 h-auto p-1 gap-1">
          <TabsTrigger value="establishment" className="py-2.5 text-[8px] sm:text-sm whitespace-normal sm:whitespace-nowrap leading-tight text-center">Establishment</TabsTrigger>
          <TabsTrigger value="vision" className="py-2.5 text-[8px] sm:text-sm whitespace-normal sm:whitespace-nowrap leading-tight text-center">Vision & Mission</TabsTrigger>
          <TabsTrigger value="swoc" className="py-2.5 text-[8px] sm:text-sm whitespace-normal sm:whitespace-nowrap leading-tight text-center">SWOC Analysis</TabsTrigger>
        </TabsList>
        <TabsContent value="establishment" className="mt-0">
          <div className="w-full">
            <Establishment />
          </div>
        </TabsContent>
        <TabsContent value="vision" className="mt-0">
          <div className="w-full">
            <VisionMission />
          </div>
        </TabsContent>
        <TabsContent value="swoc" className="mt-0">
          <div className="w-full">
            <Swoc />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
