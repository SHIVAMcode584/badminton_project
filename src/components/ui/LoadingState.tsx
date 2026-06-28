export default function LoadingState({ label = 'Loading', fullScreen = false }: { label?: string; fullScreen?: boolean }) {
  return (
    <div className={`grid place-items-center ${fullScreen ? 'min-h-screen' : 'min-h-48'}`}>
      <div className="flex items-center gap-3 rounded-lg border border-emerald-100 bg-white px-4 py-3 text-sm font-semibold text-emerald-800 shadow-sm">
        <span className="h-3 w-3 animate-pulse rounded-full bg-emerald-500" />
        {label}
      </div>
    </div>
  );
}
