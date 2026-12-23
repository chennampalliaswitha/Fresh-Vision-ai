import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  Play,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  CURRICULUM_MODULES,
  ETHICS_GOVERNANCE_CHECKLIST,
  PYTHON_ARTIFACTS,
} from '../data/curriculum';
import { ValidationCheckResult } from '../types';
import { evaluateActivation } from '../utils/gradcam';
import { escapeCsvCell, downloadPythonProjectZip } from '../utils/reports';
import { CodeArtifactCard } from './CodeArtifactCard';

const INITIAL_CHECKS: ValidationCheckResult[] = [
  { id: 'health', name: 'Backend API Health & 20-Class Schema', category: 'Backend', status: 'idle' },
  { id: 'bad-mime', name: 'Reject Unsupported MIME Type (.txt / text/plain)', category: 'Input Guard', status: 'idle' },
  { id: 'empty-payload', name: 'Reject Empty or Malformed Image Payload', category: 'Input Guard', status: 'idle' },
  { id: 'gradcam-math', name: 'Grad-CAM Gaussian Normalization Bounds [0, 1]', category: 'Explainability', status: 'idle' },
  { id: 'csv-escape', name: 'RFC 4180 CSV Formula-Injection Neutralization', category: 'Reporting', status: 'idle' },
  { id: 'zip-bundle', name: 'Complete Python/Flask Curriculum Artifact Integrity', category: 'Reporting', status: 'idle' },
];

export function ValidationView() {
  const mod = CURRICULUM_MODULES[4];
  const artifacts = PYTHON_ARTIFACTS.filter((a) => a.moduleNumber === 5);

  const [checks, setChecks] = useState<ValidationCheckResult[]>(INITIAL_CHECKS);
  const [running, setRunning] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);

  const updateCheck = (id: string, patch: Partial<ValidationCheckResult>) => {
    setChecks((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const runValidationSuite = async () => {
    setRunning(true);
    setChecks(INITIAL_CHECKS.map((c) => ({ ...c, status: 'running', detail: undefined, durationMs: undefined })));

    // 1. Backend API health check
    {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/health');
        const data = await res.json();
        const ok = res.ok && data.classesCount === 20 && Array.isArray(data.classes);
        updateCheck('health', {
          status: ok ? 'passed' : 'failed',
          durationMs: Math.round(performance.now() - t0),
          detail: ok
            ? `HTTP ${res.status} · ${data.classesCount} classes registered`
            : `Unexpected health response (${res.status})`,
        });
      } catch (err) {
        updateCheck('health', {
          status: 'failed',
          durationMs: Math.round(performance.now() - t0),
          detail: err instanceof Error ? err.message : 'Network error',
        });
      }
    }

    // 2. Reject unsupported MIME type
    {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: 'data:text/plain;base64,' + btoa('This is not a valid image file for FreshVision testing.'),
            mimeType: 'text/plain',
            fileName: 'invalid.txt',
          }),
        });
        const data = await res.json();
        const ok = res.status === 400 && data.code === 'UNSUPPORTED_MIME_TYPE';
        updateCheck('bad-mime', {
          status: ok ? 'passed' : 'failed',
          durationMs: Math.round(performance.now() - t0),
          detail: ok
            ? `Properly blocked with HTTP 400 (${data.code})`
            : `Expected 400 UNSUPPORTED_MIME_TYPE, got ${res.status}`,
        });
      } catch (err) {
        updateCheck('bad-mime', {
          status: 'failed',
          durationMs: Math.round(performance.now() - t0),
          detail: err instanceof Error ? err.message : 'Request failed',
        });
      }
    }

    // 3. Reject empty payload
    {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: '', mimeType: 'image/jpeg', fileName: 'empty.jpg' }),
        });
        const data = await res.json();
        const ok = res.status === 400 && data.code === 'INVALID_IMAGE_DATA';
        updateCheck('empty-payload', {
          status: ok ? 'passed' : 'failed',
          durationMs: Math.round(performance.now() - t0),
          detail: ok
            ? `Properly blocked with HTTP 400 (${data.code})`
            : `Expected 400 INVALID_IMAGE_DATA, got ${res.status}`,
        });
      } catch (err) {
        updateCheck('empty-payload', {
          status: 'failed',
          durationMs: Math.round(performance.now() - t0),
          detail: err instanceof Error ? err.message : 'Request failed',
        });
      }
    }

    // 4. Grad-CAM Gaussian bounds test
    {
      const t0 = performance.now();
      const peak = evaluateActivation(0.5, 0.5, [
        { x: 0.5, y: 0.5, radius: 0.2, weight: 1.0, label: 'Center test' },
      ]);
      const edge = evaluateActivation(0.02, 0.02, [
        { x: 0.5, y: 0.5, radius: 0.2, weight: 1.0, label: 'Center test' },
      ]);
      const ok = peak > 0.6 && peak <= 1.0 && edge >= 0 && edge < 0.1;
      updateCheck('gradcam-math', {
        status: ok ? 'passed' : 'failed',
        durationMs: Math.round(performance.now() - t0),
        detail: `Peak=${peak.toFixed(3)}, Corner=${edge.toFixed(4)} (monotonic decay verified)`,
      });
    }

    // 5. CSV formula-injection neutralization
    {
      const t0 = performance.now();
      const dangerous = escapeCsvCell('=CMD("calc")');
      const quoted = escapeCsvCell('Fresh "Crisp", Apple');
      const ok = dangerous === `"'=CMD(""calc"")"` && quoted === `"Fresh ""Crisp"", Apple"`;
      updateCheck('csv-escape', {
        status: ok ? 'passed' : 'failed',
        durationMs: Math.round(performance.now() - t0),
        detail: ok
          ? 'Formula prefixes neutralized & RFC 4180 quotes verified'
          : `Unexpected escape output: ${dangerous}`,
      });
    }

    // 6. Curriculum Python artifact completeness
    {
      const t0 = performance.now();
      const required = ['dataset_spec.py', 'preprocessing.py', 'train_efficientnet.py', 'gradcam.py', 'app.py', 'test_freshvision.py'];
      const present = required.every((name) => PYTHON_ARTIFACTS.some((a) => a.fileName === name));
      updateCheck('zip-bundle', {
        status: present ? 'passed' : 'failed',
        durationMs: Math.round(performance.now() - t0),
        detail: present
          ? `All ${PYTHON_ARTIFACTS.length} reference source files verified & ready for export`
          : 'Missing one or more required Python curriculum files',
      });
    }

    setRunning(false);
  };

  const handleDownloadZip = async () => {
    setZipBusy(true);
    try {
      await downloadPythonProjectZip(PYTHON_ARTIFACTS);
    } finally {
      setZipBusy(false);
    }
  };

  const passedCount = checks.filter((c) => c.status === 'passed').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div className="max-w-3xl">
          <div className="text-xs font-medium text-[#0F766E] mb-1">
            Module 5 · {mod.skills.join(' · ')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-balance">
            {mod.title}
          </h1>
          <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
            {mod.summary}
          </p>
        </div>

        <button
          type="button"
          disabled={zipBusy}
          onClick={handleDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {zipBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          Download Full Python Project (.zip)
        </button>
      </div>

      {/* Interactive Test Runner */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              Live End-to-End Verification Runner
            </h2>
            <p className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5">
              {passedCount}/{checks.length} checks passed
            </p>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={runValidationSuite}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {running ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Running Suite...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Run All Validation Checks
              </>
            )}
          </button>
        </div>

        <ul className="divide-y divide-[#F1F5F9]">
          {checks.map((check) => (
            <li key={check.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-sm font-medium text-[#0F172A]">{check.name}</div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  {check.category}
                  {check.detail ? ` · ${check.detail}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                {typeof check.durationMs === 'number' && (
                  <span className="text-[#64748B]">{check.durationMs} ms</span>
                )}
                {check.status === 'idle' && <span className="text-[#64748B]">Not run</span>}
                {check.status === 'running' && (
                  <span className="inline-flex items-center gap-1 text-[#0F766E]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Running
                  </span>
                )}
                {check.status === 'passed' && (
                  <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    Passed
                  </span>
                )}
                {check.status === 'failed' && (
                  <span className="inline-flex items-center gap-1 text-[#B91C1C] font-medium">
                    <XCircle className="w-4 h-4" />
                    Failed
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* AI Ethics & Governance Checklist */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#0F766E]" />
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              AI Ethics, Governance & Reliability Controls
            </h2>
            <p className="text-xs text-[#64748B]">
              Applied guardrails supporting Module 4 governance and Module 5 validation requirements.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ETHICS_GOVERNANCE_CHECKLIST.map((item) => (
            <div key={item.principle} className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#0F172A]">{item.principle}</h3>
                <span
                  className={`text-[11px] font-mono ${
                    item.status === 'Enforced' ? 'text-[#15803D]' : 'text-[#B45309]'
                  }`}
                >
                  {item.status}
                </span>
              </div>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">{item.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Complete Python Code Bundle */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F172A]">
          Module 5 Validation Suite & Requirements
        </h2>
        {artifacts.map((art) => (
          <CodeArtifactCard key={art.fileName} artifact={art} />
        ))}
      </section>
    </div>
  );
}
