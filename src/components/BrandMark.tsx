import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

/** Neutral app mark used in place of any organisation logo. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm",
        className,
      )}
    >
      <GraduationCap className="h-3/5 w-3/5" />
    </div>
  );
}
