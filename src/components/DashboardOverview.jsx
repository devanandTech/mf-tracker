import React from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import PortfolioSummary from './PortfolioSummary.jsx';
import PortfolioChart from './PortfolioChart.jsx';
import BrokerPortfolioChart from './BrokerPortfolioChart.jsx';
import AccountMultiSelect from './AccountMultiSelect.jsx';
import {
  TrendingUp,
  AlertTriangle,
  Landmark,
  PiggyBank,
  ShieldCheck,
  Building2,
  ChevronRight,
  Filter,
  Layers,
  ArrowUpRight,
  Clock,
  Sparkles,
  PieChart,
  ShieldAlert
} from 'lucide-react';

export default function DashboardOverview() {
  const {
    upcomingAlerts,
    globalWealthSummary,
    accounts,
    selectedAccountIds,
    entityFilter,
    setEntityFilter,
    setActiveTab,
    holdings
  } = usePortfolio();

  const selectedAccountLabel = selectedAccountIds.length === 0
    ? 'All Accounts'
    : selectedAccountIds.length === 1
      ? (accounts.find(a => a.id === selectedAccountIds[0])?.name || '1 Account')
      : `${selectedAccountIds.length} Accounts`;

  const showMF = entityFilter === 'ALL' || entityFilter === 'MF';
  const showFDRD = entityFilter === 'ALL' || entityFilter === 'FDRD';
  const showInsurance = entityFilter === 'ALL' || entityFilter === 'INSURANCE';

  // Net worth counts assets only (insurance cover is protection, not an asset), scoped by the asset filter
  const assetSegments = [
    { id: 'mf', label: 'MF', title: 'Mutual Funds', value: showMF ? globalWealthSummary.mfValuation : 0, color: 'bg-emerald-500' },
    { id: 'fd', label: 'FD', title: 'Fixed Deposits', value: showFDRD ? globalWealthSummary.fdValuation : 0, color: 'bg-cyan-400' },
    { id: 'rd', label: 'RD', title: 'Recurring Deposits', value: showFDRD ? globalWealthSummary.rdValuation : 0, color: 'bg-amber-400' }
  ].filter(seg => seg.value > 0);

  const displayedNetWorth = assetSegments.reduce((acc, seg) => acc + seg.value, 0);
  const isInsuranceOnly = entityFilter === 'INSURANCE';
  const heroValue = isInsuranceOnly ? globalWealthSummary.insuranceCover : displayedNetWorth;
  const formatPct = (value) => {
    const pct = (value / displayedNetWorth) * 100;
    return pct >= 10 || pct === 0 ? pct.toFixed(0) : pct.toFixed(1);
  };

  return (
    <div className="space-y-2.5 sm:space-y-4">
      
      {/* Compact Inline Account & Asset Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 bg-[#111622] border border-slate-800/90 rounded-xl px-2.5 py-1.5 min-w-[140px]">
          <Filter className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
          <AccountMultiSelect
            buttonClassName="text-slate-100 font-bold text-xs"
          />
        </div>

        <div className="flex items-center gap-1 bg-[#111622] p-1 rounded-xl border border-slate-800/90 overflow-x-auto scrollbar-none">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'MF', label: 'Mutual Funds' },
            { id: 'FDRD', label: 'FD & RD' },
            { id: 'INSURANCE', label: 'Insurance' }
          ].map(ent => (
            <button
              key={ent.id}
              onClick={() => setEntityFilter(ent.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all active-press whitespace-nowrap ${
                entityFilter === ent.id
                  ? 'bg-emerald-500 text-slate-950 font-extrabold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {ent.label}
            </button>
          ))}
        </div>
      </div>

      {/* Unified Groww-Style Net Worth + Asset Breakdown Card */}
      <div className="obsidian-hero-card rounded-2xl p-3.5 sm:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <span className="text-[11px] font-medium text-slate-400">
              {isInsuranceOnly ? 'Total Insurance Cover' : entityFilter === 'ALL' ? 'Net Worth' : 'Portfolio Value'}
              <span className="text-slate-500"> • {selectedAccountLabel}</span>
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold font-mono text-white tracking-tight mt-0.5">
              ₹{Math.round(heroValue).toLocaleString('en-IN')}
            </h1>
          </div>
        </div>

        {/* Thin Asset Allocation Bar */}
        {!isInsuranceOnly && (
          <div className="mt-3 space-y-1.5">
            <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden flex">
              {assetSegments.map(seg => (
                <div
                  key={seg.id}
                  style={{ width: `${(seg.value / displayedNetWorth) * 100}%` }}
                  className={`${seg.color} h-full transition-all duration-500`}
                  title={`${seg.title}: ₹${Math.round(seg.value).toLocaleString('en-IN')}`}
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>
                {assetSegments.length === 0
                  ? 'No assets recorded yet'
                  : assetSegments.map(seg => `${seg.label} ${formatPct(seg.value)}%`).join('  •  ')}
              </span>
            </div>
          </div>
        )}

        {/* Inline Asset Strip (Replaces 3 separate bulky tiles) */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 grid grid-cols-3 gap-2 divide-x divide-slate-800/70">
          {showMF && (
            <button
              type="button"
              onClick={() => setActiveTab('mf')}
              className="text-left pr-1 hover:opacity-80 transition-opacity"
            >
              <span className="text-[10px] text-slate-400 block">Mutual Funds</span>
              <span className="text-xs sm:text-sm font-bold font-mono text-emerald-400">
                ₹{Math.round(globalWealthSummary.mfValuation).toLocaleString('en-IN')}
              </span>
            </button>
          )}
          {showFDRD && (
            <button
              type="button"
              onClick={() => setActiveTab('fdrd')}
              className="text-left pl-2 pr-1 hover:opacity-80 transition-opacity"
            >
              <span className="text-[10px] text-slate-400 block">FD & RD</span>
              <span className="text-xs sm:text-sm font-bold font-mono text-cyan-300">
                ₹{Math.round(globalWealthSummary.fdValuation + globalWealthSummary.rdValuation).toLocaleString('en-IN')}
              </span>
            </button>
          )}
          {showInsurance && (
            <button
              type="button"
              onClick={() => setActiveTab('insurance')}
              className="text-left pl-2 hover:opacity-80 transition-opacity"
            >
              <span className="text-[10px] text-slate-400 block">Insurance</span>
              <span className="text-xs sm:text-sm font-bold font-mono text-teal-300">
                ₹{Math.round(globalWealthSummary.insuranceCover).toLocaleString('en-IN')}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 15-DAY MATURITY & RENEWAL WARNING BANNER */}
      {upcomingAlerts.length > 0 && (
        <div className="bg-gradient-to-r from-amber-950/90 via-slate-900 to-rose-950/90 border border-amber-500/60 rounded-2xl p-3 sm:p-4 shadow-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black text-amber-300 tracking-tight">
                  15-Day Renewal & Maturity Alerts ({upcomingAlerts.length})
                </h3>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-amber-500 text-slate-950 shadow-sm">
              URGENT
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 pt-0.5">
            {upcomingAlerts.map(alert => (
              <div
                key={alert.id}
                onClick={() => setActiveTab(alert.entityType === 'INSURANCE' ? 'insurance' : 'fdrd')}
                className="bg-slate-950/90 border border-amber-500/40 p-2.5 rounded-xl flex items-center justify-between gap-2.5 cursor-pointer hover:border-amber-400 transition-all active-press"
              >
                <div>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="px-1.5 py-0.2 rounded text-[8px] font-extrabold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {alert.entityType}
                    </span>
                    <span className="text-[9px] text-slate-400">• {alert.bankName || alert.provider}</span>
                  </div>
                  <h4 className="text-xs font-bold text-white line-clamp-1">{alert.title}</h4>
                  <span className="text-[9px] text-amber-400 font-mono font-bold">
                    Target: {alert.targetDate} ({alert.daysLeft < 0 ? 'OVERDUE' : `${alert.daysLeft}d left`})
                  </span>
                </div>

                <div className="text-right flex-shrink-0">
                  <span className="text-xs font-black font-mono text-emerald-400 block">
                    ₹{Math.round(alert.amount || 0).toLocaleString('en-IN')}
                  </span>
                  <span className="text-[9px] text-cyan-400 flex items-center justify-end gap-0.5 font-bold">
                    View <ChevronRight className="w-2.5 h-2.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Asset Allocation & Performance Charts */}
      {showMF && (
        <>
          <PortfolioSummary />
          <BrokerPortfolioChart />
          <PortfolioChart />
        </>
      )}

    </div>
  );
}
