import React from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';

export default function PortfolioSummary() {
  const { summary, loadingDetails } = usePortfolio();

  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val || 0);
  };

  const dayPct = summary.totalValuation > 0
    ? (summary.todayGainINR / (summary.totalValuation - summary.todayGainINR)) * 100
    : 0;

  return (
    <div className="bg-[#111622] border border-slate-800/90 rounded-2xl p-3.5 sm:p-4 mb-2.5 sm:mb-4">
      {/* Top Row: Current Value & 1D Return (Groww Investments Header Style) */}
      <div className="flex items-end justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <span className="text-[11px] font-medium text-slate-400 block">
            Current ({summary.activeSchemesCount} Funds)
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-white tracking-tight font-mono mt-0.5">
            {loadingDetails ? (
              <span className="animate-pulse text-slate-500 text-xs">Fetching...</span>
            ) : (
              formatINR(summary.totalValuation)
            )}
          </div>
        </div>

        <div className="text-right font-mono">
          <span className="text-[10px] font-sans font-medium text-slate-400 block">1D Return</span>
          <div className={`text-xs sm:text-sm font-bold mt-0.5 ${summary.todayGainINR >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {summary.todayGainINR >= 0 ? '+' : ''}{formatINR(summary.todayGainINR)}
            <span className="ml-1 text-[10px] opacity-90">
              ({dayPct >= 0 ? '+' : ''}{dayPct.toFixed(2)}%)
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Strip: Invested | Total Returns | XIRR */}
      <div className="grid grid-cols-3 gap-2 pt-2.5 text-left">
        <div>
          <span className="text-[10px] text-slate-400 block">Invested</span>
          <span className="text-xs sm:text-sm font-bold text-slate-200 font-mono">
            {formatINR(summary.totalInvested)}
          </span>
        </div>

        <div className="text-center">
          <span className="text-[10px] text-slate-400 block">Total Returns</span>
          <span className={`text-xs sm:text-sm font-bold font-mono ${summary.totalReturnINR >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {summary.totalReturnINR >= 0 ? '+' : ''}{formatINR(summary.totalReturnINR)}
            <span className="block text-[9px] opacity-90">
              ({summary.totalReturnPct >= 0 ? '+' : ''}{summary.totalReturnPct.toFixed(2)}%)
            </span>
          </span>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-slate-400 block" title="Annualised return (XIRR); needs 30+ days">
            XIRR
          </span>
          <span className={`text-xs sm:text-sm font-bold font-mono ${
            summary.xirr === null ? 'text-slate-500' : summary.xirr >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}>
            {summary.xirr === null ? '—' : `${summary.xirr >= 0 ? '+' : ''}${summary.xirr.toFixed(1)}%`}
          </span>
        </div>
      </div>
    </div>
  );
}
