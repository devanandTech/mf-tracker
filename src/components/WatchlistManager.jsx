import React, { useState, useMemo, useRef, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { findNAVForDate, formatDate } from '../utils/dateUtils.js';
import {
  Star,
  Search,
  Trash2,
  Calendar
} from 'lucide-react';

export default function WatchlistManager({ onOpenAddTx, onOpenSchemeModal }) {
  const {
    watchlist,
    removeFromWatchlist,
    schemeDetailsMap,
    loadingDetails,
    isSyncing
  } = usePortfolio();

  // Helper for default 6 months ago date in local YYYY-MM-DD
  const get6MonthsAgoStr = () => {
    const d = new Date();
    d.setMonth(d.getMonth() - 6);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const [query, setQuery] = useState('');
  const [showDatePopover, setShowDatePopover] = useState(false);
  const [expandedCode, setExpandedCode] = useState(null);
  const datePopoverRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (datePopoverRef.current && !datePopoverRef.current.contains(e.target)) {
        setShowDatePopover(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Custom From & To dates (defaults From date to 6 months ago)
  const [customStartDate, setCustomStartDate] = useState(() => {
    return localStorage.getItem('mf_watchlist_custom_from_date') || get6MonthsAgoStr();
  });
  const [customEndDate, setCustomEndDate] = useState('');

  const handleStartDateChange = (val) => {
    const newVal = val || get6MonthsAgoStr();
    setCustomStartDate(newVal);
    localStorage.setItem('mf_watchlist_custom_from_date', newVal);
  };

  // Local-only filter over watchlist items (never hits API)
  const filteredWatchlist = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return watchlist;
    return watchlist.filter(item =>
      (item.schemeName || '').toLowerCase().includes(q) ||
      String(item.schemeCode || '').includes(q) ||
      (item.fundHouse || '').toLowerCase().includes(q)
    );
  }, [watchlist, query]);

  return (
    <div className="space-y-2.5 sm:space-y-3">
      
      {/* Compact Single-Row Watchlist Bar (Search + Date Popup) */}
      <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl p-2.5 sm:p-3 flex items-center gap-2">
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Star className="w-3.5 h-3.5 text-[#00D09C] fill-[#00D09C]" />
          <span className="text-xs font-bold text-white hidden sm:inline">Watchlist</span>
          <span className="text-[11px] font-mono text-[#8B94A5]">({watchlist.length})</span>
        </div>

        <div className="flex-1 relative min-w-0">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8B94A5]" />
          <input
            type="text"
            placeholder="Filter watchlist..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-[#0F1115] border border-white/10 rounded-xl text-xs text-slate-100 placeholder-[#8B94A5] focus:outline-none focus:border-[#00D09C]"
          />
        </div>

        {/* Custom Period Popover Trigger */}
        <div className="relative flex-shrink-0" ref={datePopoverRef}>
          <button
            type="button"
            onClick={() => setShowDatePopover(prev => !prev)}
            title="Custom return date range"
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors active-press ${
              showDatePopover
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline font-mono text-[11px]">{formatDate(customStartDate)}</span>
          </button>

          {showDatePopover && (
            <div className="absolute right-0 top-full mt-1.5 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-3 z-50 space-y-2.5">
              <div className="text-[11px] font-bold text-slate-200 flex items-center justify-between">
                <span>Custom Return Period</span>
                <button
                  type="button"
                  onClick={() => {
                    handleStartDateChange(get6MonthsAgoStr());
                    setCustomEndDate('');
                  }}
                  className="text-[10px] text-emerald-400 hover:underline font-semibold"
                >
                  Reset 6M
                </button>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <label className="block text-slate-400">
                  From
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 focus:outline-none font-mono"
                  />
                </label>
                <label className="block text-slate-400">
                  To (blank = latest)
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 focus:outline-none font-mono"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Watchlist Feed */}
      {watchlist.length === 0 ? (
        <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl p-8 text-center space-y-2">
          <div className="w-10 h-10 rounded-full bg-[#00D09C]/12 text-[#00D09C] flex items-center justify-center mx-auto">
            <Star className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white">Your Watchlist is Empty</h3>
          <p className="text-xs text-[#8B94A5] max-w-md mx-auto">
            Use the top search bar to find schemes and add them to your watchlist.
          </p>
        </div>
      ) : filteredWatchlist.length === 0 ? (
        <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl p-6 text-center text-xs text-[#8B94A5]">
          No watchlist schemes match "{query}".
        </div>
      ) : (
        <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl overflow-hidden divide-y divide-white/[0.07]">
          {filteredWatchlist.map((item) => {
            const schemeCode = parseInt(item.schemeCode, 10);
            const details = schemeDetailsMap[schemeCode];
            
            let latestNAV = null;
            let latestDate = null;
            let prevNAV = null;
            let navChangePercent = null;
            let return1M = null;
            let return1Y = null;
            let customReturnPct = null;

            if (details && details.data && details.data.length > 0) {
              latestNAV = parseFloat(details.data[0].nav);
              latestDate = details.data[0].date;
              
              if (details.data.length > 1) {
                prevNAV = parseFloat(details.data[1].nav);
                if (prevNAV > 0) {
                  navChangePercent = (((latestNAV - prevNAV) / prevNAV) * 100).toFixed(2);
                }
              }

              if (details.data.length > 20) {
                const nav1M = parseFloat(details.data[20].nav);
                if (nav1M > 0) return1M = (((latestNAV - nav1M) / nav1M) * 100).toFixed(1);
              }

              if (details.data.length > 250) {
                const nav1Y = parseFloat(details.data[250].nav);
                if (nav1Y > 0) return1Y = (((latestNAV - nav1Y) / nav1Y) * 100).toFixed(1);
              }

              // Compute Custom Date Range Return (defaults to 6 months ago)
              if (customStartDate) {
                const startNav = findNAVForDate(details.data, customStartDate);
                const endNav = customEndDate ? findNAVForDate(details.data, customEndDate) : latestNAV;
                if (startNav && startNav > 0 && endNav) {
                  customReturnPct = (((endNav - startNav) / startNav) * 100).toFixed(2);
                }
              }
            }

            const isExpanded = expandedCode === schemeCode;

            return (
              <div
                key={item.schemeCode}
                onClick={() => setExpandedCode(prev => prev === schemeCode ? null : schemeCode)}
                className={`px-3.5 py-3 cursor-pointer transition-colors ${
                  isExpanded ? 'bg-white/[0.03]' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  {/* Left: Fund Name + Returns Strip (No Profile Circle) */}
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[13px] font-semibold text-slate-100 leading-snug truncate" title={item.schemeName}>
                      {item.schemeName}
                    </h4>
                    <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-[10.5px] text-[#8B94A5] font-mono mt-1">
                      {latestDate && <span className="font-sans">{formatDate(latestDate)}</span>}
                      <span>
                        1M <strong className={return1M !== null ? (parseFloat(return1M) >= 0 ? 'text-[#00D09C]' : 'text-rose-400') : 'text-slate-500'}>
                          {return1M !== null ? `${parseFloat(return1M) >= 0 ? '+' : ''}${return1M}%` : '—'}
                        </strong>
                      </span>
                      <span>
                        1Y <strong className={return1Y !== null ? (parseFloat(return1Y) >= 0 ? 'text-[#00D09C]' : 'text-rose-400') : 'text-slate-500'}>
                          {return1Y !== null ? `${parseFloat(return1Y) >= 0 ? '+' : ''}${return1Y}%` : '—'}
                        </strong>
                      </span>
                      <span>
                        Custom <strong className={customReturnPct !== null ? (parseFloat(customReturnPct) >= 0 ? 'text-[#00D09C]' : 'text-rose-400') : 'text-slate-500'}>
                          {customReturnPct !== null ? `${parseFloat(customReturnPct) >= 0 ? '+' : ''}${customReturnPct}%` : '—'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Right: NAV + 1D Badge */}
                  <div className="text-right font-mono leading-tight flex-shrink-0">
                    {latestNAV ? (
                      <>
                        <div className="text-[13px] font-bold text-white">₹{latestNAV.toFixed(2)}</div>
                        {navChangePercent !== null && (
                          <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            parseFloat(navChangePercent) >= 0
                              ? 'bg-[#00D09C]/12 text-[#00D09C]'
                              : 'bg-rose-500/12 text-rose-400'
                          }`}>
                            {parseFloat(navChangePercent) >= 0 ? '+' : ''}{navChangePercent}% 1D
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-[10px] text-[#8B94A5] italic">
                        {loadingDetails || isSyncing ? 'Loading...' : 'NAV N/A'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Row (Revealed on Click) */}
                {isExpanded && (
                  <div className="flex items-center gap-1.5 mt-2.5 pt-2 border-t border-white/[0.06]">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenSchemeModal(item.schemeCode);
                      }}
                      className="py-1.5 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 font-bold text-[11px] transition-colors active-press"
                    >
                      Chart
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenAddTx(item.schemeName, item.schemeCode);
                      }}
                      className="flex-1 sm:flex-initial py-1.5 px-4 rounded-lg bg-[#00D09C]/15 hover:bg-[#00D09C]/25 text-[#00D09C] font-extrabold text-[11px] transition-colors active-press"
                    >
                      + Tx
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromWatchlist(item.schemeCode);
                      }}
                      title="Remove from Watchlist"
                      className="ml-auto p-1.5 rounded-lg bg-white/[0.04] hover:bg-rose-500/15 text-[#8B94A5] hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
