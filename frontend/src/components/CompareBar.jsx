import { Link, useLocation } from 'react-router-dom';
import { GitCompareArrows, X } from 'lucide-react';
import { useCompare } from '../context/CompareContext';

export default function CompareBar() {
  const { compareIds, clearCompare } = useCompare();
  const location = useLocation();

  if (compareIds.length === 0 || location.pathname === '/compare') {
    return null;
  }

  return (
    <div className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 px-4">
      <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-slate-900 px-5 py-2.5 text-white shadow-xl">
        <GitCompareArrows className="h-4 w-4 text-brand-500" />
        <span className="text-sm font-medium">
          {compareIds.length} {compareIds.length === 1 ? 'property' : 'properties'} selected
        </span>
        <Link
          to="/compare"
          className="rounded-full bg-brand-600 px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-brand-500"
        >
          Compare now
        </Link>
        <button
          type="button"
          onClick={clearCompare}
          aria-label="Clear comparison selection"
          className="rounded-full p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
