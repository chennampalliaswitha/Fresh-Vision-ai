import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
  Trash2,
  X,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { InspectionResult } from '../types';
import { downloadBatchPdfReport, downloadCsvReport } from '../utils/reports';

interface InspectionLogDrawerProps {
  open: boolean;
  onClose: () => void;
  history: InspectionResult[];
  onSelectRecord: (record: InspectionResult) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
}

export function InspectionLogDrawer({
  open,
  onClose,
  history,
  onSelectRecord,
  onDeleteRecord,
  onClearAll,
}: InspectionLogDrawerProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'Fresh' | 'Rotten'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((item) => {
      if (filter !== 'all' && item.freshness !== filter) return false;
      if (!q) return true;
      return (
        item.predictedClass.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [history, query, filter]);

  const freshCount = history.filter((r) => r.freshness === 'Fresh').length;
  const rottenCount = history.length - freshCount;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Inspection Log">
      <div
        className="fixed inset-0 bg-[#0F172A]/40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-xl bg-white h-full border-l border-[#E2E8F0] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A]">Inspection Log</h2>
            <p className="text-xs text-[#64748B] tabular-nums">
              {history.length} total recorded · {freshCount} fresh · {rottenCount} rotten
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspection log"
            className="p-2 text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {history.length > 0 && (
          <div className="px-6 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadBatchPdfReport(filtered.length > 0 ? filtered : history)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Export Batch PDF
                </button>
                <button
                  type="button"
                  onClick={() => downloadCsvReport(filtered.length > 0 ? filtered : history)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Export Batch CSV
                </button>
              </div>
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Log
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search class, file, or ID..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>
              <div className="flex items-center gap-1 p-0.5 bg-[#E2E8F0] rounded-md shrink-0">
                {(['all', 'Fresh', 'Rotten'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      filter === tab
                        ? 'bg-white text-[#0F172A]'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {tab === 'all' ? 'All' : tab}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {history.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <Download className="w-8 h-8 text-[#94A3B8] mb-3" />
              <h3 className="text-sm font-semibold text-[#0F172A] mb-1">No inspections recorded yet</h3>
              <p className="text-xs text-[#64748B] max-w-xs">
                Inspect a produce photo or click any built-in sample in the Live Inspector to populate this log and enable batch PDF/CSV reporting.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-xs text-[#64748B]">
              No inspection records match your current search or filter.
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {filtered.map((item) => {
                const isFresh = item.freshness === 'Fresh';
                return (
                  <li key={item.id} className="py-3.5 flex items-start gap-3.5">
                    <img
                      src={item.imageDataUrl}
                      alt={item.predictedClass}
                      referrerPolicy="no-referrer"
                      className="w-16 h-12 object-cover rounded border border-[#E2E8F0] shrink-0 bg-[#F1F5F9]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#0F172A] truncate">
                          {item.predictedClass}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                            isFresh ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {isFresh ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          {item.freshness}
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5 truncate">
                        {item.confidence.toFixed(1)}% conf · Q{item.qualityScore}/100 · {item.id}
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5 truncate">
                        {new Date(item.timestamp).toLocaleString()} · {item.fileName}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRecord(item);
                          onClose();
                        }}
                        title="Open in inspector"
                        aria-label={`Open ${item.predictedClass}`}
                        className="p-1.5 text-[#475569] hover:text-[#0F766E] hover:bg-[#F1F5F9] rounded transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(item.id)}
                        title="Delete record"
                        aria-label={`Delete ${item.id}`}
                        className="p-1.5 text-[#64748B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
