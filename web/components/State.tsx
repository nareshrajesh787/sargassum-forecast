export function Loading({ what }: { what: string }) {
  return <div className="state" role="status" aria-live="polite">Loading {what}…</div>;
}
export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="state err" role="alert">
      Could not load data ({message}). The daily forecast file may not be published yet. Try again in a few minutes.
    </div>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="state">{children}</div>;
}
