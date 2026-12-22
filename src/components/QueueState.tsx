import { Button } from "@/components/ui/button";

/** Loading and failure notice for a list that comes from the API. Renders nothing once loaded. */
export function QueueState({ loading, error, onRetry }: { loading: boolean; error: string | null; onRetry: () => void }) {
  if (error) {
    return (
      <div role="alert" className="flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        <span>{error}</span>
        <Button size="sm" variant="outline" className="border-red-300 bg-white" onClick={onRetry}>Retry</Button>
      </div>
    );
  }
  if (loading) return <p role="status" className="text-sm text-muted-foreground">Loading…</p>;
  return null;
}
