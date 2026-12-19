export default function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="skeleton aspect-[16/10] w-full rounded-none" />
      <div className="space-y-3 p-4">
        <div className="flex justify-between">
          <div className="skeleton h-5 w-24" />
          <div className="skeleton h-5 w-14" />
        </div>
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-3 w-1/2" />
        <div className="flex gap-2 pt-2">
          <div className="skeleton h-5 w-14" />
          <div className="skeleton h-5 w-14" />
        </div>
      </div>
    </div>
  );
}
