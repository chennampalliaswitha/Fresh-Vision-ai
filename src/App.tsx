/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { InspectionResult, NavTab } from './types';
import { LiveInspectorView } from './components/LiveInspectorView';
import { ArchitectureView } from './components/ArchitectureView';
import { PreprocessingView } from './components/PreprocessingView';
import { TrainingEvalView } from './components/TrainingEvalView';
import { ValidationView } from './components/ValidationView';
import { InspectionLogDrawer } from './components/InspectionLogDrawer';

const STORAGE_KEY = 'freshvision_inspection_history_v1';
const MAX_HISTORY_ITEMS = 25;

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'inspector', label: 'Live Inspector' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'preprocessing', label: 'Preprocessing' },
  { id: 'training', label: 'Training & Eval' },
  { id: 'validation', label: 'Validation' },
];

function loadHistory(): InspectionResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('inspector');
  const [history, setHistory] = useState<InspectionResult[]>(() => loadHistory());
  const [activeResult, setActiveResult] = useState<InspectionResult | null>(() => {
    const initial = loadHistory();
    return initial.length > 0 ? initial[0] : null;
  });
  const [logOpen, setLogOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS)));
    } catch {
      // Storage quota exceeded: keep only latest 5 records in localStorage
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 5)));
      } catch {
        // Ignore storage write failures in private browsing
      }
    }
  }, [history]);

  const handleResultReady = (result: InspectionResult) => {
    setActiveResult(result);
    if (result.isProduce) {
      setHistory((prev) => [result, ...prev].slice(0, MAX_HISTORY_ITEMS));
    }
  };

  const handleSelectRecord = (record: InspectionResult) => {
    setActiveResult(record);
    setActiveTab('inspector');
  };

  const handleDeleteRecord = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeResult?.id === id) {
      setActiveResult(null);
    }
  };

  const handleClearAll = () => {
    setHistory([]);
    setActiveResult(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('inspector')}
            className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded"
          >
            FreshVision AI
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium h-full"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`h-full flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none ${
                    isActive
                      ? 'border-[#0F766E] text-[#0F172A]'
                      : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setLogOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Inspection Log{history.length > 0 ? ` (${history.length})` : ''}
            </button>
          </div>
        </div>

        {/* Mobile scrollable nav bar */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden flex items-center gap-4 px-4 overflow-x-auto border-t border-[#F1F5F9] text-xs font-medium h-10"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full flex items-center border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-[#0F766E] text-[#0F172A]'
                    : 'border-transparent text-[#64748B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'inspector' && (
          <LiveInspectorView
            activeResult={activeResult}
            onResultReady={handleResultReady}
            onNavigateTab={setActiveTab}
          />
        )}
        {activeTab === 'architecture' && <ArchitectureView />}
        {activeTab === 'preprocessing' && <PreprocessingView />}
        {activeTab === 'training' && <TrainingEvalView />}
        {activeTab === 'validation' && <ValidationView />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white mt-auto">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>FreshVision AI · Intelligent Food Freshness Detection & Quality Inspection</span>
          <span>Advisory screening tool — complements certified human food safety inspection.</span>
        </div>
      </footer>

      {/* Inspection Log Drawer */}
      <InspectionLogDrawer
        open={logOpen}
        onClose={() => setLogOpen(false)}
        history={history}
        onSelectRecord={handleSelectRecord}
        onDeleteRecord={handleDeleteRecord}
        onClearAll={handleClearAll}
      />
    </div>
  );
}
