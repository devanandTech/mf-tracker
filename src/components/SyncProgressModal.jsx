import React, { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { formatSyncTime } from '../utils/dateUtils.js';
import { RefreshCw, X, Database, CheckCircle2 } from 'lucide-react';

export default function SyncProgressModal() {
  const {
    syncModalOpen,
    setSyncModalOpen,
    syncProgress,
    syncPromptStats,
    startSync,
    isOffline
  } = usePortfolio();

  const [selectedMode, setSelectedMode] = useState('AUTO'); // 'AUTO' | '7' | '30' | 'ALL'

  useEffect(() => {
    if (syncModalOpen) {
      setSelectedMode(syncPromptStats.cachedSchemes > 0 ? 'AUTO' : 'ALL');
    }
  }, [syncModalOpen, syncPromptStats.cachedSchemes]);

  const isRunning = syncProgress.active;
  if (!syncModalOpen && !isRunning) return null;

  const pct = syncProgress.total > 0
    ? Math.round((syncProgress.completed / syncProgress.total) * 100)
    : 0;

  const handleStart = () => {
    const days = selectedMode === 'AUTO'
      ? syncPromptStats.defaultDays
      : selectedMode === 'ALL'
        ? 'ALL'
        : Number(selectedMode);
    startSync({ days });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#111622] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 text-emerald-400 ${isRunning ? 'animate-spin' : ''}`} />
            <h3 className="text-sm font-bold text-white">
              {isRunning ? syncProgress.title : 'Sync Mutual Fund NAVs'}
            </h3>
          </div>
          {!isRunning && (
            <button
              type="button"
              onClick={() => setSyncModalOpen(false)}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {isRunning ? (
          /* Live Progress View (for both Sync & CSV Import) */
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium truncate">
                {syncProgress.subtitle || 'Syncing scheme data...'}
              </span>
              <span className="font-mono font-bold text-emerald-400 flex-shrink-0 ml-2">
                {syncProgress.completed} / {syncProgress.total}
              </span>
            </div>

            <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
              <div
                style={{ width: `${pct}%` }}
                className="h-full bg-emerald-500 transition-all duration-300"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>
                {syncProgress.currentCode ? `Fetching scheme #${syncProgress.currentCode}` : 'Preparing...'}
              </span>
              <span>{pct}%</span>
            </div>
          </div>
        ) : (
          /* Sync Selection Prompt */
          <div className="p-4 space-y-3.5 text-xs">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Database className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-400">Last Synced</div>
                  <div className="font-mono font-bold text-slate-100 truncate">
                    {syncPromptStats.lastSyncedAt ? formatSyncTime(syncPromptStats.lastSyncedAt) : 'Never synced'}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono flex-shrink-0">
                <div className="text-[10px] text-slate-400 font-sans">Cached</div>
                <div className="font-bold text-emerald-400">
                  {syncPromptStats.cachedSchemes}/{syncPromptStats.totalSchemes} funds
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-400">
                Select Data Range to Sync
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    id: 'AUTO',
                    label: `Recent (${syncPromptStats.defaultDays}d)`,
                    desc: 'Default based on cache',
                    disabled: syncPromptStats.cachedSchemes === 0
                  },
                  { id: '7', label: 'Last 7 Days', desc: 'Quick weekly update', disabled: syncPromptStats.cachedSchemes === 0 },
                  { id: '30', label: 'Last 30 Days', desc: 'Monthly refresh', disabled: syncPromptStats.cachedSchemes === 0 },
                  { id: 'ALL', label: 'All Data (Full)', desc: 'Re-fetch full history', disabled: false }
                ].map(opt => (
                  <button
                    type="button"
                    key={opt.id}
                    disabled={opt.disabled}
                    onClick={() => setSelectedMode(opt.id)}
                    className={`p-2.5 rounded-xl border text-left transition-colors disabled:opacity-40 ${
                      selectedMode === opt.id
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>{opt.label}</span>
                      {selectedMode === opt.id && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSyncModalOpen(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
              >
                Later
              </button>
              <button
                type="button"
                disabled={isOffline || syncPromptStats.totalSchemes === 0}
                onClick={handleStart}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isOffline ? 'Offline' : 'Sync Now'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
