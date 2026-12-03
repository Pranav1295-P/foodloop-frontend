import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, summary, onPage }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span className="tnum">{summary}</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Previous page" onClick={() => onPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="btn btn-secondary btn-icon"><ChevronLeft /></button>
        <button type="button" aria-label="Next page" onClick={() => onPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="btn btn-secondary btn-icon"><ChevronRight /></button>
      </div>
    </div>
  );
}
