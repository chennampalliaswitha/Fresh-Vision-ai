import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  CLASSIFICATION_CHALLENGES,
  CURRICULUM_MODULES,
  EFFICIENTNET_STAGES,
  PYTHON_ARTIFACTS,
} from '../data/curriculum';
import { TWENTY_CLASS_TAXONOMY } from '../data/samples';
import { CodeArtifactCard } from './CodeArtifactCard';

export function ArchitectureView() {
  const [selectedStageIdx, setSelectedStageIdx] = useState(9); // Default to top_conv (Grad-CAM target)
  const [classFilter, setClassFilter] = useState<'all' | 'Fresh' | 'Rotten'>('all');
  const [search, setSearch] = useState('');

  const mod = CURRICULUM_MODULES[0];
  const artifacts = PYTHON_ARTIFACTS.filter((a) => a.moduleNumber === 1);
  const selectedStage = EFFICIENTNET_STAGES[selectedStageIdx];

  const filteredClasses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TWENTY_CLASS_TAXONOMY.filter((c) => {
      if (classFilter !== 'all' && c.freshness !== classFilter) return false;
      if (!q) return true;
      return (
        c.className.toLowerCase().includes(q) ||
        c.keyVisualCue.toLowerCase().includes(q)
      );
    });
  }, [classFilter, search]);

  const totalTrain = TWENTY_CLASS_TAXONOMY.reduce((sum, c) => sum + c.trainCount, 0);
  const totalVal = TWENTY_CLASS_TAXONOMY.reduce((sum, c) => sum + c.valCount, 0);
  const totalTest = TWENTY_CLASS_TAXONOMY.reduce((sum, c) => sum + c.testCount, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-[#E2E8F0] pb-5">
        <div className="text-xs font-medium text-[#0F766E] mb-1">
          Module 1 · {mod.skills.join(' · ')}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-balance">
          {mod.title}
        </h1>
        <p className="text-sm text-[#475569] mt-1.5 max-w-3xl leading-relaxed">
          {mod.summary}
        </p>
      </div>

      {/* Summary Numbers Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-[#E2E8F0] rounded-lg p-5">
        <div>
          <div className="text-xs text-[#64748B]">Dataset Classes</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">20</div>
          <div className="text-xs text-[#64748B] mt-0.5">10 produce types × Fresh/Rotten</div>
        </div>
        <div>
          <div className="text-xs text-[#64748B]">Target Backbone</div>
          <div className="text-2xl font-bold font-display text-[#0F172A] mt-0.5">EfficientNet-B0</div>
          <div className="text-xs text-[#64748B] mt-0.5 font-mono tabular-nums">~4.3M params w/ custom head</div>
        </div>
        <div>
          <div className="text-xs text-[#64748B]">Input Resolution</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">224×224×3</div>
          <div className="text-xs text-[#64748B] mt-0.5">Standard RGB ImageNet scale</div>
        </div>
        <div>
          <div className="text-xs text-[#64748B]">Benchmark Split (70/15/15)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
            {(totalTrain + totalVal + totalTest).toLocaleString()}
          </div>
          <div className="text-xs text-[#64748B] mt-0.5 font-mono tabular-nums">
            {totalTrain.toLocaleString()} / {totalVal.toLocaleString()} / {totalTest.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Interactive EfficientNet-B0 Layer Architecture */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">
            EfficientNet-B0 Transfer Architecture Explorer
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Click any block below to inspect tensor shape, channel depth, parameter count, and its role in food freshness detection.
          </p>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="flex items-stretch gap-2 min-w-[920px]">
            {EFFICIENTNET_STAGES.map((stage, idx) => {
              const isSelected = idx === selectedStageIdx;
              const isGradCam = stage.stage === 'top_conv';
              const isHead = stage.stage === 'Custom Head';
              return (
                <button
                  key={stage.stage}
                  type="button"
                  onClick={() => setSelectedStageIdx(idx)}
                  className={`flex-1 min-w-[78px] p-2.5 rounded-md border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-[#0F766E] bg-[#F0FDFA] ring-1 ring-[#0F766E]'
                      : isGradCam
                      ? 'border-[#D97706] bg-[#FFFBEB] hover:border-[#B45309]'
                      : isHead
                      ? 'border-[#1D4ED8] bg-[#EFF6FF] hover:border-[#1E40AF]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-[#0F172A] leading-tight">
                    {stage.stage}
                  </div>
                  <div className="mt-3">
                    <div
                      className="w-full rounded-sm bg-[#0F766E]/20"
                      style={{
                        height: `${Math.max(10, Math.min(44, Math.log2(stage.channels + 2) * 4))}px`,
                        backgroundColor: isGradCam
                          ? 'rgba(217, 119, 6, 0.35)'
                          : isHead
                          ? 'rgba(29, 78, 216, 0.3)'
                          : 'rgba(15, 118, 110, 0.25)',
                      }}
                    />
                    <div className="text-[10px] font-mono tabular-nums text-[#475569] mt-1.5">
                      {stage.channels} ch
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Stage Inspector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-4 border-t border-[#E2E8F0] text-sm">
          <div>
            <div className="text-xs text-[#64748B]">Selected Block</div>
            <div className="font-semibold text-[#0F172A] mt-0.5">{selectedStage.stage}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Operator</div>
            <div className="font-mono text-xs text-[#0F172A] mt-1">{selectedStage.operator}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Output Tensor Shape</div>
            <div className="font-mono tabular-nums text-xs text-[#0F172A] mt-1">
              {selectedStage.outputShape}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Parameters</div>
            <div className="font-mono tabular-nums text-xs text-[#0F172A] mt-1">
              {selectedStage.params}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Inspection Role</div>
            <div className="text-xs text-[#334155] mt-1">{selectedStage.role}</div>
          </div>
        </div>
      </section>

      {/* Classification Challenges */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F172A]">
          Key Image Classification Challenges & Mitigations
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CLASSIFICATION_CHALLENGES.map((ch) => (
            <div key={ch.title} className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0F172A]">{ch.title}</h3>
                <span
                  className={`text-xs font-mono ${
                    ch.impact === 'High' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                  }`}
                >
                  {ch.impact} impact
                </span>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">{ch.description}</p>
              <p className="text-xs text-[#0F766E] pt-1">
                <span className="font-medium">Mitigation:</span> {ch.mitigation}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 20-Class Dataset Taxonomy Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">20-Class Produce Dataset Schema</h2>
            <p className="text-xs text-[#64748B]">
              Visual spoilage definitions and target 70/15/15 train/val/test distribution per class.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter produce..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md w-44 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
            <div className="flex items-center gap-0.5 p-0.5 bg-[#E2E8F0] rounded-md">
              {(['all', 'Fresh', 'Rotten'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setClassFilter(tab)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    classFilter === tab ? 'bg-white text-[#0F172A]' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {tab === 'all' ? 'All' : tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-white text-[#64748B]">
                <th className="py-2.5 px-4 font-medium">Class Label</th>
                <th className="py-2.5 px-4 font-medium">Condition</th>
                <th className="py-2.5 px-4 font-medium text-right">Train</th>
                <th className="py-2.5 px-4 font-medium text-right">Val</th>
                <th className="py-2.5 px-4 font-medium text-right">Test</th>
                <th className="py-2.5 px-4 font-medium">Primary Visual Marker</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filteredClasses.map((cls) => (
                <tr key={cls.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                    {cls.className}
                  </td>
                  <td
                    className={`py-2.5 px-4 font-medium whitespace-nowrap ${
                      cls.freshness === 'Fresh' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {cls.freshness}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right text-[#334155]">
                    {cls.trainCount}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right text-[#334155]">
                    {cls.valCount}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right text-[#334155]">
                    {cls.testCount}
                  </td>
                  <td className="py-2.5 px-4 text-[#475569]">{cls.keyVisualCue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Module 1 Python Code */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F172A]">Module 1 Source Code</h2>
        {artifacts.map((art) => (
          <CodeArtifactCard key={art.fileName} artifact={art} />
        ))}
      </section>
    </div>
  );
}
