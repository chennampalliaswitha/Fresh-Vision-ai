import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BINARY_CONFUSION_MATRIX,
  CURRICULUM_MODULES,
  PYTHON_ARTIFACTS,
  REFERENCE_CLASS_METRICS,
  REFERENCE_TRAINING_CURVE,
  SPECIES_CONFUSION_MATRIX,
} from '../data/curriculum';
import { CodeArtifactCard } from './CodeArtifactCard';

export function TrainingEvalView() {
  const mod = CURRICULUM_MODULES[2];
  const artifacts = PYTHON_ARTIFACTS.filter((a) => a.moduleNumber === 3);

  const [curveMetric, setCurveMetric] = useState<'accuracy' | 'loss'>('accuracy');
  const [matrixMode, setMatrixMode] = useState<'binary' | 'species'>('binary');
  const [sortBy, setSortBy] = useState<'className' | 'precision' | 'recall' | 'f1'>('f1');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const sortedMetrics = useMemo(() => {
    return [...REFERENCE_CLASS_METRICS].sort((a, b) => {
      const valA = a[sortBy];
      const valB = b[sortBy];
      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortDir === 'asc' ? Number(valA) - Number(valB) : Number(valB) - Number(valA);
    });
  }, [sortBy, sortDir]);

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir(col === 'className' ? 'asc' : 'desc');
    }
  };

  const macroPrecision =
    REFERENCE_CLASS_METRICS.reduce((s, r) => s + r.precision, 0) / REFERENCE_CLASS_METRICS.length;
  const macroRecall =
    REFERENCE_CLASS_METRICS.reduce((s, r) => s + r.recall, 0) / REFERENCE_CLASS_METRICS.length;
  const macroF1 =
    REFERENCE_CLASS_METRICS.reduce((s, r) => s + r.f1, 0) / REFERENCE_CLASS_METRICS.length;

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2E8F0] pb-5">
        <div className="text-xs font-medium text-[#0F766E] mb-1">
          Module 3 · {mod.skills.join(' · ')}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-balance">
          {mod.title}
        </h1>
        <p className="text-sm text-[#475569] mt-1.5 max-w-3xl leading-relaxed">
          {mod.summary}
        </p>
        <p className="text-xs text-[#64748B] mt-2">
          Note: Curves and evaluation tables below present the reference EfficientNet-B0 curriculum benchmark on a 3,550-image unseen test split to illustrate two-stage convergence and error analysis.
        </p>
      </div>

      {/* Macro Evaluation Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-[#E2E8F0] rounded-lg p-5">
        <div>
          <div className="text-xs text-[#64748B]">Test Accuracy (Top-1)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
            96.3<span className="text-xs font-normal text-[#64748B] ml-1">%</span>
          </div>
          <div className="text-xs text-[#15803D] mt-0.5 font-mono tabular-nums">
            +4.1% from Stage 2 fine-tune
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748B]">Macro Precision</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
            {macroPrecision.toFixed(1)}<span className="text-xs font-normal text-[#64748B] ml-1">%</span>
          </div>
          <div className="text-xs text-[#64748B] mt-0.5">20 classes averaged</div>
        </div>
        <div>
          <div className="text-xs text-[#64748B]">Macro Recall</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
            {macroRecall.toFixed(1)}<span className="text-xs font-normal text-[#64748B] ml-1">%</span>
          </div>
          <div className="text-xs text-[#64748B] mt-0.5">Unseen test split (n=3,550)</div>
        </div>
        <div>
          <div className="text-xs text-[#64748B]">Macro F1-Score</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
            {macroF1.toFixed(1)}<span className="text-xs font-normal text-[#64748B] ml-1">%</span>
          </div>
          <div className="text-xs text-[#64748B] mt-0.5">Balanced Fresh vs. Rotten</div>
        </div>
      </div>

      {/* Two-Stage Transfer Learning Schedule */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4">
          <div className="text-xs font-mono text-[#0F766E] font-medium">Stage 1 · Epochs 1–10</div>
          <h3 className="text-sm font-semibold text-[#0F172A] mt-0.5">
            Frozen Backbone Head Warm-Up
          </h3>
          <p className="text-xs text-[#475569] mt-1 leading-relaxed">
            EfficientNet-B0 ImageNet weights stay locked (<code className="font-mono">trainable=False</code>). Only the GAP → Dropout(0.3) → Dense(256, Swish) → Softmax(20) head learns with Adam (<code className="font-mono">lr=1e-3</code>) so random head gradients never distort pretrained convolutional filters.
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4">
          <div className="text-xs font-mono text-[#1D4ED8] font-medium">Stage 2 · Epochs 11–20</div>
          <h3 className="text-sm font-semibold text-[#0F172A] mt-0.5">
            Top-30 Layer Fine-Tuning (Vertex AI)
          </h3>
          <p className="text-xs text-[#475569] mt-1 leading-relaxed">
            Unfreeze the final 30 convolutional layers while keeping <code className="font-mono">BatchNormalization</code> frozen. Apply CosineDecay (<code className="font-mono">lr=1e-5</code>) with label smoothing (<code className="font-mono">0.05</code>) to specialize surface decay and mold detectors without overfitting.
          </p>
        </div>
      </div>

      {/* Curves + Confusion Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Two-Stage Convergence Curves
              </h2>
              <p className="text-xs text-[#64748B]">
                Dashed vertical divider marks transition to Stage 2 fine-tuning at epoch 10.
              </p>
            </div>
            <div className="flex items-center gap-0.5 p-0.5 bg-[#E2E8F0] rounded-md">
              <button
                type="button"
                onClick={() => setCurveMetric('accuracy')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  curveMetric === 'accuracy' ? 'bg-white text-[#0F172A]' : 'text-[#475569]'
                }`}
              >
                Accuracy (%)
              </button>
              <button
                type="button"
                onClick={() => setCurveMetric('loss')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  curveMetric === 'loss' ? 'bg-white text-[#0F172A]' : 'text-[#475569]'
                }`}
              >
                Loss
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={REFERENCE_TRAINING_CURVE} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="epoch" tick={{ fontSize: 11, fill: '#64748B' }} label={{ value: 'Epoch', position: 'insideBottom', offset: -4, fontSize: 11 }} />
                <YAxis
                  domain={curveMetric === 'accuracy' ? [65, 100] : [0, 1.2]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                />
                <Tooltip contentStyle={{ fontSize: 12, borderColor: '#CBD5E1', borderRadius: 6 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine x={10} stroke="#64748B" strokeDasharray="4 4" label={{ value: 'Unfreeze', position: 'top', fontSize: 10, fill: '#475569' }} />
                <Line
                  type="monotone"
                  dataKey={curveMetric === 'accuracy' ? 'trainAcc' : 'trainLoss'}
                  name={curveMetric === 'accuracy' ? 'Train Accuracy' : 'Train Loss'}
                  stroke="#0F766E"
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey={curveMetric === 'accuracy' ? 'valAcc' : 'valLoss'}
                  name={curveMetric === 'accuracy' ? 'Val Accuracy' : 'Val Loss'}
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  dot={{ r: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Confusion Matrix */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-lg p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Confusion Matrix</h2>
              <p className="text-xs text-[#64748B]">Unseen test split errors</p>
            </div>
            <div className="flex items-center gap-0.5 p-0.5 bg-[#E2E8F0] rounded-md">
              <button
                type="button"
                onClick={() => setMatrixMode('binary')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  matrixMode === 'binary' ? 'bg-white text-[#0F172A]' : 'text-[#475569]'
                }`}
              >
                Fresh / Rotten
              </button>
              <button
                type="button"
                onClick={() => setMatrixMode('species')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  matrixMode === 'species' ? 'bg-white text-[#0F172A]' : 'text-[#475569]'
                }`}
              >
                10 Species
              </button>
            </div>
          </div>

          {matrixMode === 'binary' ? (
            <div className="flex-1 flex flex-col justify-center">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div />
                <div className="font-medium text-[#475569] pb-1">Pred Fresh</div>
                <div className="font-medium text-[#475569] pb-1">Pred Rotten</div>

                {BINARY_CONFUSION_MATRIX.labels.map((rowLabel, rIdx) => (
                  <div key={rowLabel} className="contents">
                    <div className="flex items-center justify-end pr-2 font-medium text-[#475569]">
                      {rowLabel}
                    </div>
                    {BINARY_CONFUSION_MATRIX.values[rIdx].map((val, cIdx) => {
                      const isDiag = rIdx === cIdx;
                      return (
                        <div
                          key={`${rIdx}-${cIdx}`}
                          className={`p-5 rounded border font-mono tabular-nums ${
                            isDiag
                              ? 'bg-[#F0FDFA] border-[#0F766E]/40 text-[#0F172A]'
                              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                          }`}
                        >
                          <div className="text-xl font-bold">{val.toLocaleString()}</div>
                          <div className="text-[11px] opacity-80 mt-0.5">
                            {isDiag
                              ? rIdx === 0
                                ? 'True Fresh'
                                : 'True Rotten'
                              : rIdx === 0
                              ? 'False Spoilage'
                              : 'Missed Spoilage'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#64748B] mt-4">
                Missed spoilage (68 samples) is the highest-risk error in food safety; lowering the Rotten decision threshold slightly increases recall.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1 flex items-center">
              <table className="w-full text-[10px] font-mono tabular-nums border-collapse text-center">
                <thead>
                  <tr>
                    <th className="p-1 text-[#64748B]">A\P</th>
                    {SPECIES_CONFUSION_MATRIX.labels.map((lbl) => (
                      <th key={lbl} className="p-1 text-[#475569]">
                        {lbl}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SPECIES_CONFUSION_MATRIX.matrix.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td className="p-1 font-medium text-[#475569] text-left">
                        {SPECIES_CONFUSION_MATRIX.labels[rIdx]}
                      </td>
                      {row.map((val, cIdx) => {
                        const isDiag = rIdx === cIdx;
                        const alpha = isDiag
                          ? Math.min(0.95, 0.45 + val / 650)
                          : val > 0
                          ? Math.min(0.65, 0.1 + val / 10)
                          : 0;
                        return (
                          <td
                            key={cIdx}
                            className="p-1 border border-white rounded-sm"
                            style={{
                              backgroundColor: isDiag
                                ? `rgba(15, 118, 110, ${alpha})`
                                : val > 0
                                ? `rgba(185, 28, 28, ${alpha})`
                                : '#F8FAFC',
                              color: isDiag ? '#FFFFFF' : val > 3 ? '#FFFFFF' : '#64748B',
                            }}
                          >
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Per-Class Precision / Recall / F1 Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              Per-Class Classification Report
            </h2>
            <p className="text-xs text-[#64748B]">Click any column header to sort results.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#475569]">
                <th className="py-2.5 px-4">
                  <button type="button" onClick={() => toggleSort('className')} className="font-semibold hover:text-[#0F172A] cursor-pointer">
                    Class Name {sortBy === 'className' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-4 font-semibold">Condition</th>
                <th className="py-2.5 px-4 font-semibold text-right">Support</th>
                <th className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => toggleSort('precision')} className="font-semibold hover:text-[#0F172A] cursor-pointer">
                    Precision (%) {sortBy === 'precision' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => toggleSort('recall')} className="font-semibold hover:text-[#0F172A] cursor-pointer">
                    Recall (%) {sortBy === 'recall' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                </th>
                <th className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => toggleSort('f1')} className="font-semibold hover:text-[#0F172A] cursor-pointer">
                    F1-Score (%) {sortBy === 'f1' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {sortedMetrics.map((row) => (
                <tr key={row.className} className="hover:bg-[#F8FAFC]">
                  <td className="py-2 px-4 font-medium text-[#0F172A]">{row.className}</td>
                  <td className={`py-2 px-4 font-medium ${row.freshness === 'Fresh' ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                    {row.freshness}
                  </td>
                  <td className="py-2 px-4 font-mono tabular-nums text-right text-[#475569]">
                    {row.support}
                  </td>
                  <td className="py-2 px-4 font-mono tabular-nums text-right text-[#0F172A]">
                    {row.precision.toFixed(1)}
                  </td>
                  <td className="py-2 px-4 font-mono tabular-nums text-right text-[#0F172A]">
                    {row.recall.toFixed(1)}
                  </td>
                  <td className="py-2 px-4 font-mono tabular-nums text-right font-semibold text-[#0F766E]">
                    {row.f1.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Module 3 Python Code */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F172A]">Module 3 Source Code</h2>
        {artifacts.map((art) => (
          <CodeArtifactCard key={art.fileName} artifact={art} />
        ))}
      </section>
    </div>
  );
}
