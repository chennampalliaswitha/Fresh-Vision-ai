import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { PythonArtifact } from '../types';
import { downloadTextFile } from '../utils/reports';

interface CodeArtifactCardProps {
  artifact: PythonArtifact;
  defaultOpen?: boolean;
}

export function CodeArtifactCard({ artifact, defaultOpen = true }: CodeArtifactCardProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(defaultOpen);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div className="border border-[#E2E8F0] bg-white rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded"
        >
          <FileCode2 className="w-4 h-4 text-[#0F766E] shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
              <span className="font-mono">{artifact.fileName}</span>
              <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
              <span className="font-normal text-[#475569] truncate">{artifact.title}</span>
            </div>
            <p className="text-xs text-[#64748B] truncate">{artifact.description}</p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(artifact.fileName, artifact.code)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        </div>
      </div>

      {expanded && (
        <pre className="p-4 overflow-x-auto text-[12.5px] leading-relaxed bg-[#0F172A] text-[#E2E8F0] font-mono">
          <code>{artifact.code}</code>
        </pre>
      )}
    </div>
  );
}
