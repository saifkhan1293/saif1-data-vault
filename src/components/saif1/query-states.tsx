import { AlertTriangle, Loader2 } from "lucide-react";
import { ApiError } from "@/lib/api";

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="query-state" role="status" aria-live="polite">
      <Loader2 className="animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ error, label }: { error: unknown; label: string }) {
  const message =
    error instanceof ApiError
      ? typeof error.detail === "string"
        ? error.detail
        : "The API rejected this request."
      : error instanceof Error
        ? error.message
        : "Something went wrong.";
  return (
    <div className="query-state query-state-error" role="alert">
      <AlertTriangle aria-hidden="true" />
      <div>
        <p className="query-state-title">{label}</p>
        <p className="query-state-detail">{message}</p>
      </div>
    </div>
  );
}

export function NotFoundState({ label }: { label: string }) {
  return (
    <div className="query-state" role="status">
      <AlertTriangle aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
