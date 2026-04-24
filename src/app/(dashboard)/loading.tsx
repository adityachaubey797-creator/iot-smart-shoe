export default function DashboardLoading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 animate-in fade-in duration-500">
      <div className="relative">
        <div className="h-16 w-16 rounded-full border-4 border-slate-200" />
        <div className="absolute inset-0 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
      <div className="space-y-2 text-center">
        <h3 className="text-lg font-semibold text-foreground">
          Syncing with Smart Shoe...
        </h3>
        <p className="text-sm text-muted-foreground">
          Fetching the latest comfort and safety telemetry.
        </p>
      </div>

      <div className="mt-8 grid w-full max-w-3xl grid-cols-1 gap-4 opacity-60 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-[2rem] bg-slate-100" />
        <div className="h-28 animate-pulse rounded-[2rem] bg-slate-100" />
        <div className="h-28 animate-pulse rounded-[2rem] bg-slate-100" />
        <div className="h-28 animate-pulse rounded-[2rem] bg-slate-100" />
      </div>
    </div>
  );
}
