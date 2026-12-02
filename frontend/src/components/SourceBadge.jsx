import React, { useState } from 'react';
import { FileText, ChevronDown, ChevronUp, BookOpen } from 'lucide-react';

export default function SourceBadge({ sources }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-slate-800">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 transition-all bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 rounded-xl cursor-pointer"
      >
        <BookOpen size={13} className="text-amber-400" />
        <span>{sources.length} Referensi Dokumen Resmi</span>
        {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>

      {isOpen && (
        <div className="mt-2.5 space-y-2 animate-fade-up">
          {sources.map((src, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-xs text-slate-300"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5 pb-1.5 border-b border-slate-800/80">
                <span className="font-semibold text-slate-100 flex items-center gap-1.5 truncate">
                  <FileText size={13} className="text-amber-400 flex-shrink-0" />
                  <span className="truncate">{src.doc || 'Dokumen SOP'}</span>
                </span>
                {src.page && (
                  <span className="bg-slate-800 text-amber-300 px-2 py-0.5 rounded-md text-[10px] font-mono flex-shrink-0">
                    Hal. {src.page}
                  </span>
                )}
              </div>
              {src.snippet && (
                <p className="text-slate-400 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800/80 leading-relaxed text-[11px]">
                  "{src.snippet}"
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
