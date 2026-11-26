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
      <div className="bg-[#111622] border border-slate-800/90 rounded-2xl p-2.5 sm:p-3 flex items-center gap-2">
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
          <span className="text-xs font-bold text-white hidden sm:inline">Watchlist</span>
          <span className="text-[11px] font-mono text-slate-400">({watchlist.length})</span>
        </div>

        <div className="flex-1 relative min-w-0">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Filter watchlist..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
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

      {/* Watchlist Feed Grid */}
      {watchlist.length === 0 ? (
        <div className="mobile-card-glass rounded-2xl p-8 text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto">
            <Star className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white">Your Watchlist is Empty</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Use the top search bar to find schemes and add them to your watchlist for live NAV monitoring & custom return calculation.
          </p>
        </div>
      ) : filteredWatchlist.length === 0 ? (
        <div className="mobile-card-glass rounded-xl p-6 text-center text-xs text-slate-400">
          No watchlist schemes match "{query}".
        </div>
      ) : (
        <div className="bg-[#111622] border border-slate-800/90 rounded-2xl overflow-hidden divide-y divide-slate-800/70 md:divide-y-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-px md:bg-slate-800/70">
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

            return (
              <div
                key={item.schemeCode}
                onClick={() => onOpenSchemeModal(item.schemeCode)}
                className="bg-[#111622] hover:bg-[#151c2c] px-3.5 py-2.5 flex flex-col justify-between gap-1.5 cursor-pointer transition-colors"
              >
                {/* Top Row: Fund Name (left) + NAV & 1D % (right) */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[13px] font-semibold text-slate-100 leading-snug truncate" title={item.schemeName}>
                      {item.schemeName}
                    </h4>
                    <div className="text-[10px] text-slate-500 truncate">
                      {item.fundHouse || 'Mutual Fund'}
                      {latestDate ? ` • ${formatDate(latestDate)}` : ''}
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0 font-mono leading-tight">
                    {latestNAV ? (
                      <>
                        <div className="text-[13px] font-bold text-white">₹{latestNAV.toFixed(2)}</div>
                        {navChangePercent !== null && (
                          <div className={`text-[11px] font-semibold ${parseFloat(navChangePercent) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {parseFloat(navChangePercent) >= 0 ? '+' : ''}{navChangePercent}%
                            <span className="text-[9px] text-slate-500 font-sans ml-0.5">1D</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-[10px] text-slate-500 italic">
                        {loadingDetails || isSyncing ? 'Loading...' : 'NAV N/A'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom Row: Plain Inline Returns + Minimal Actions */}
                <div className="flex items-center justify-between gap-2 pt-1 text-[10px]">
                  <div className="flex items-center gap-2.5 font-mono text-slate-400 overflow-x-auto scrollbar-none">
                    <span>
                      <span className="text-slate-500 font-sans">1M </span>
                      <span className={return1M !== null ? (parseFloat(return1M) >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold') : 'text-slate-500'}>
                        {return1M !== null ? `${parseFloat(return1M) >= 0 ? '+' : ''}${return1M}%` : '—'}
                      </span>
                    </span>
                    <span>
                      <span className="text-slate-500 font-sans">1Y </span>
                      <span className={return1Y !== null ? (parseFloat(return1Y) >= 0 ? 'text-cyan-400 font-semibold' : 'text-rose-400 font-semibold') : 'text-slate-500'}>
                        {return1Y !== null ? `${parseFloat(return1Y) >= 0 ? '+' : ''}${return1Y}%` : '—'}
                      </span>
                    </span>
                    <span>
                      <span className="text-slate-500 font-sans">Custom </span>
                      <span className={customReturnPct !== null ? (parseFloat(customReturnPct) >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold') : 'text-slate-500'}>
                        {customReturnPct !== null ? `${parseFloat(customReturnPct) >= 0 ? '+' : ''}${customReturnPct}%` : '—'}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenAddTx(item.schemeName, item.schemeCode);
                      }}
                      className="text-[10px] font-bold text-emerald-400 hover:underline"
                    >
                      + Tx
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromWatchlist(item.schemeCode);
                      }}
                      title="Remove from Watchlist"
                      className="text-slate-500 hover:text-rose-400 transition-colors p-0.5"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
