/** Placeholder shown while an admin page loads: header, then a block of rows. */
export function PageLoading({ rows = 5 }: { rows?: number }) {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Chargement">
      <div className="mb-8 space-y-2">
        <div className="h-7 w-48 rounded-md bg-stone-200/70" />
        <div className="h-4 w-80 max-w-full rounded-md bg-stone-200/50" />
      </div>
      <div className="rounded-xl border bg-card">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b px-5 py-4 last:border-0">
            <div className="h-10 w-10 rounded-md bg-stone-200/60" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/3 rounded bg-stone-200/70" />
              <div className="h-3 w-1/2 rounded bg-stone-200/50" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
