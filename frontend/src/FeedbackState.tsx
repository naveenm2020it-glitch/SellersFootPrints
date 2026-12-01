export type FeedbackKind =
  | "loading"
  | "empty"
  | "validation-error"
  | "unsupported"
  | "offline";

const FEEDBACK_COPY: Record<FeedbackKind, { title: string; description: string }> = {
  loading: {
    title: "Preparing your workspace",
    description: "This status is shown while a local workspace task is starting.",
  },
  empty: {
    title: "No analysis yet",
    description:
      "No market data has been imported. Your workspace is ready for the setup and report-import steps.",
  },
  "validation-error": {
    title: "This item needs attention",
    description:
      "The selected item did not pass validation. Review the validation details, correct the issue and try again.",
  },
  unsupported: {
    title: "Browser feature unavailable",
    description:
      "This browser does not support service workers. Offline app-shell caching is unavailable in this browser. Open the workspace in an up-to-date browser with service-worker support.",
  },
  offline: {
    title: "You're offline",
    description:
      "Cached application screens may still open, but actions that require a network connection may be unavailable.",
  },
};

export function FeedbackState({
  kind,
  message,
  id,
}: {
  kind: FeedbackKind;
  message?: string;
  id?: string;
}) {
  const copy = FEEDBACK_COPY[kind];
  const isAlert = kind === "validation-error" || kind === "unsupported";

  return (
    <div
      className={`feedback-state feedback-state--${kind}`}
      role={isAlert ? "alert" : "status"}
      aria-live={isAlert ? "assertive" : "polite"}
    >
      <h2 id={id}>{copy.title}</h2>
      <p>{message ?? copy.description}</p>
    </div>
  );
}
