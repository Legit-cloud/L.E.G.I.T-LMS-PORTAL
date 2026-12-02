/** Shown instantly while an admin page loads, so clicks always get an immediate reaction. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading</span>
      <div className="skeleton h-3 w-24" />
      <div className="skeleton mt-3 h-9 w-64" />
      <div className="skeleton mt-3 h-4 w-80 max-w-full" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-[74px]" />)}
      </div>
      <div className="mt-6 space-y-3">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-24" />)}
      </div>
    </div>
  );
}
