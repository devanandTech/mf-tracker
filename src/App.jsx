import React, { useState, useMemo } from 'react';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext.jsx';
import Navbar from './components/Navbar.jsx';
import DashboardOverview from './components/DashboardOverview.jsx';
import PortfolioSummary from './components/PortfolioSummary.jsx';
import PortfolioChart from './components/PortfolioChart.jsx';
import BrokerPortfolioChart from './components/BrokerPortfolioChart.jsx';
import WatchlistManager from './components/WatchlistManager.jsx';
import DepositManager from './components/DepositManager.jsx';
import InsuranceManager from './components/InsuranceManager.jsx';
import SettingsMasters from './components/SettingsMasters.jsx';
import TransactionList from './components/TransactionList.jsx';
import TransactionModal from './components/TransactionModal.jsx';
import SchemeDetailModal from './components/SchemeDetailModal.jsx';
import SyncProgressModal from './components/SyncProgressModal.jsx';
import {
  TrendingUp,
  PlusCircle,
  CheckCircle2,
  ExternalLink,
  LineChart,
  Star,
  ListOrdered,
  Search
} from 'lucide-react';

function DashboardContent() {
  const {
    activeTab,
    holdings,
    selectedSchemeCode,
    setSelectedSchemeCode,
    toastMessage
  } = usePortfolio();

  const [mfSubTab, setMfSubTab] = useState('holdings'); // 'holdings' | 'watchlist' | 'orders' | 'analytics'
  const [holdingSearch, setHoldingSearch] = useState('');
  const [holdingPnlFilter, setHoldingPnlFilter] = useState('ALL'); // 'ALL' | 'PROFIT' | 'LOSS'
  const [holdingSortBy, setHoldingSortBy] = useState('val_desc'); // 'val_desc' | 'inv_desc' | 'ret_desc' | 'pct_desc' | 'day_desc' | 'day_inr_desc' | 'name_asc'
  const [expandedHoldingCode, setExpandedHoldingCode] = useState(null);

  const profitCount = useMemo(() => holdings.filter(h => h.totalReturnINR >= 0).length, [holdings]);
  const lossCount = useMemo(() => holdings.filter(h => h.totalReturnINR < 0).length, [holdings]);

  const filteredHoldings = useMemo(() => {
    const q = holdingSearch.trim().toLowerCase();
    return holdings
      .filter(h => {
        if (
          q &&
          !(h.schemeName || '').toLowerCase().includes(q) &&
          !(h.fundHouse || '').toLowerCase().includes(q) &&
          !String(h.schemeCode || '').includes(q)
        ) {
          return false;
        }
        if (holdingPnlFilter === 'PROFIT') return h.totalReturnINR >= 0;
        if (holdingPnlFilter === 'LOSS') return h.totalReturnINR < 0;
        return true;
      })
      .sort((a, b) => {
        switch (holdingSortBy) {
          case 'inv_desc': return (b.netInvested || 0) - (a.netInvested || 0);
          case 'ret_desc': return (b.totalReturnINR || 0) - (a.totalReturnINR || 0);
          case 'pct_desc': return (b.totalReturnPct || 0) - (a.totalReturnPct || 0);
          case 'day_desc': return (b.dailyChangePct || 0) - (a.dailyChangePct || 0);
          case 'day_inr_desc': return (b.dailyChangeINR || 0) - (a.dailyChangeINR || 0);
          case 'name_asc': return (a.schemeName || '').localeCompare(b.schemeName || '');
          case 'val_desc':
          default: return (b.currentValuation || 0) - (a.currentValuation || 0);
        }
      });
  }, [holdings, holdingSearch, holdingPnlFilter, holdingSortBy]);

  const [isAddTxOpen, setIsAddTxOpen] = useState(false);
  const [addTxInitialScheme, setAddTxInitialScheme] = useState({ name: '', code: null, type: 'BUY' });
  const [editingTx, setEditingTx] = useState(null);

  const handleOpenAddTx = (schemeName = '', schemeCode = null, type = 'BUY') => {
    setAddTxInitialScheme({ name: schemeName, code: schemeCode, type });
    setEditingTx(null);
    setIsAddTxOpen(true);
  };

  const handleEditTx = (tx) => {
    setEditingTx(tx);
    setIsAddTxOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#F5F7FA] flex flex-col font-sans selection:bg-[#00D09C] selection:text-[#042F2E]">
      
      {/* Navbar */}
      <Navbar
        onOpenAddTx={() => handleOpenAddTx()}
        onOpenSchemeModal={(code) => setSelectedSchemeCode(code)}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-16 sm:bottom-5 right-4 z-50 transition-all duration-300 animate-bounce">
          <div className={`px-3.5 py-2.5 rounded-2xl shadow-2xl border flex items-center gap-2.5 text-xs font-semibold ${
            toastMessage.type === 'error'
              ? 'bg-rose-900/90 text-rose-200 border-rose-700'
              : toastMessage.type === 'info'
                ? 'bg-cyan-900/90 text-cyan-200 border-cyan-700'
                : 'bg-emerald-900/90 text-emerald-200 border-emerald-700'
          }`}>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage.msg}</span>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-2.5 sm:px-6 lg:px-8 py-2.5 sm:py-6 pb-20 md:pb-8 space-y-2.5 sm:space-y-6">
        
        {/* Tab 1: Dashboard View */}
        {activeTab === 'dashboard' && (
          <DashboardOverview />
        )}

        {/* Tab 2: Mutual Funds View */}
        {activeTab === 'mf' && (
          <div className="space-y-2.5 sm:space-y-4">
            
            {/* MF Sub Navigation Bar (Groww Underlined Tabs) */}
            <div className="flex items-center gap-4 sm:gap-6 border-b border-white/[0.08] px-1 overflow-x-auto scrollbar-none">
              {[
                { id: 'holdings', label: 'Holdings', icon: TrendingUp },
                { id: 'watchlist', label: 'Watchlist', icon: Star },
                { id: 'orders', label: 'Orders', icon: ListOrdered },
                { id: 'analytics', label: 'Analytics', icon: LineChart }
              ].map(sub => {
                const Icon = sub.icon;
                return (
                  <button
                    key={sub.id}
                    onClick={() => setMfSubTab(sub.id)}
                    className={`flex items-center gap-1.5 pb-2.5 pt-1 text-xs sm:text-[13px] font-bold border-b-2 transition-all whitespace-nowrap ${
                      mfSubTab === sub.id
                        ? 'border-[#00D09C] text-[#00D09C]'
                        : 'border-transparent text-[#8B94A5] hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>

            {/* MF SubTab 1: Holdings (Groww Dark List & Table) */}
            {mfSubTab === 'holdings' && (() => {
              const renderActionButtons = (h, fullWidth = false) => (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSchemeCode(h.schemeCode);
                    }}
                    className="py-1.5 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 font-bold text-[11px] transition-colors active-press"
                  >
                    Chart
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenAddTx(h.schemeName, h.schemeCode, 'BUY');
                    }}
                    className={`${fullWidth ? 'flex-1 ' : ''}py-1.5 px-3 rounded-lg bg-[#00D09C]/15 hover:bg-[#00D09C]/25 text-[#00D09C] font-extrabold text-[11px] transition-colors active-press`}
                  >
                    + Buy
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenAddTx(h.schemeName, h.schemeCode, 'SELL');
                    }}
                    className={`${fullWidth ? 'flex-1 ' : ''}py-1.5 px-3 rounded-lg bg-rose-500/12 hover:bg-rose-500/20 text-rose-400 font-extrabold text-[11px] transition-colors active-press`}
                  >
                    Redeem
                  </button>
                </div>
              );

              const formatSignedINR = (val) => `${val >= 0 ? '+' : '-'}₹${Math.round(Math.abs(val || 0)).toLocaleString('en-IN')}`;

              return (
              <div className="space-y-2.5 sm:space-y-5">
                <PortfolioSummary />

                <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2.5 sm:px-5 sm:py-3 border-b border-white/[0.07]">
                    <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                      Holdings <span className="text-xs font-mono text-[#8B94A5]">({filteredHoldings.length})</span>
                    </h3>
                    <button
                      onClick={() => handleOpenAddTx()}
                      className="flex items-center gap-1 px-2.5 py-1 bg-[#00D09C]/12 hover:bg-[#00D09C]/20 text-[#00D09C] border border-[#00D09C]/30 rounded-lg text-[11px] font-bold transition-all active-press"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Add Tx</span>
                    </button>
                  </div>

                  {/* Holdings Filter & Sort Bar */}
                  <div className="px-3 py-2 sm:px-4 border-b border-white/[0.07] flex flex-wrap items-center gap-2 bg-white/[0.015]">
                    <div className="relative flex-1 min-w-[150px]">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8B94A5]" />
                      <input
                        type="text"
                        placeholder="Filter funds or code..."
                        value={holdingSearch}
                        onChange={(e) => setHoldingSearch(e.target.value)}
                        className="w-full pl-8 pr-2.5 py-1.5 bg-[#0F1115] border border-white/10 rounded-lg text-[11px] text-slate-200 placeholder-[#8B94A5] focus:outline-none focus:border-[#00D09C]"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      {[
                        { id: 'ALL', label: `All (${holdings.length})` },
                        { id: 'PROFIT', label: `Profit (${profitCount})` },
                        { id: 'LOSS', label: `Loss (${lossCount})` }
                      ].map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setHoldingPnlFilter(f.id)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors ${
                            holdingPnlFilter === f.id
                              ? 'bg-[#00D09C] text-[#042F2E]'
                              : 'text-[#8B94A5] hover:text-slate-200 bg-white/[0.04]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <select
                      value={holdingSortBy}
                      onChange={(e) => setHoldingSortBy(e.target.value)}
                      className="bg-[#0F1115] border border-white/10 rounded-lg px-2 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-[#00D09C]"
                    >
                      <option value="val_desc">Sort: Current</option>
                      <option value="inv_desc">Sort: Invested</option>
                      <option value="ret_desc">Sort: Returns ₹</option>
                      <option value="pct_desc">Sort: Returns %</option>
                      <option value="day_desc">Sort: 1D %</option>
                      <option value="day_inr_desc">Sort: 1D ₹</option>
                      <option value="name_asc">Sort: Name (A-Z)</option>
                    </select>
                  </div>

                  {filteredHoldings.length === 0 ? (
                    <div className="text-center py-8 text-[#8B94A5] text-xs px-4">
                      {holdings.length === 0
                        ? 'No active mutual fund holdings. Tap "Add Tx" to record transactions.'
                        : 'No holdings match the current filter.'}
                    </div>
                  ) : (
                    <>
                      {/* MOBILE GROWW-STYLE FLAT LIST (<640px, No Profile Badge, Click to Reveal Actions) */}
                      <div className="divide-y divide-white/[0.07] sm:hidden">
                        {filteredHoldings.map((h) => {
                          const isExpanded = expandedHoldingCode === h.schemeCode;
                          return (
                            <div
                              key={h.schemeCode}
                              onClick={() => setExpandedHoldingCode(prev => prev === h.schemeCode ? null : h.schemeCode)}
                              className={`px-3.5 py-3 cursor-pointer transition-colors ${
                                isExpanded ? 'bg-white/[0.03]' : 'hover:bg-white/[0.02]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <h4 className="text-[13px] font-semibold text-slate-100 truncate leading-snug min-w-0 flex-1" title={h.schemeName}>
                                  {h.schemeName}
                                </h4>
                                <div className="text-[13px] font-bold font-mono text-white flex-shrink-0">
                                  ₹{Math.round(h.currentValuation || 0).toLocaleString('en-IN')}
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 mt-1 text-[10.5px] font-mono">
                                <span className="text-[#8B94A5] truncate">
                                  Inv ₹{Math.round(h.netInvested || 0).toLocaleString('en-IN')} • {h.netUnits.toFixed(2)}u • ₹{h.currentNAV.toFixed(2)}
                                </span>
                                <span className={`font-semibold flex-shrink-0 ${h.totalReturnINR >= 0 ? 'text-[#00D09C]' : 'text-rose-400'}`}>
                                  {formatSignedINR(h.totalReturnINR)} ({h.totalReturnPct >= 0 ? '+' : ''}{h.totalReturnPct.toFixed(1)}%)
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 mt-0.5 text-[10px] font-mono">
                                <span className="text-[#8B94A5] truncate">Avg ₹{h.avgBuyNAV.toFixed(2)}</span>
                                <span className={`flex-shrink-0 ${h.dailyChangeINR >= 0 ? 'text-[#00D09C]/90' : 'text-rose-400/90'}`}>
                                  1D {formatSignedINR(h.dailyChangeINR)} ({h.dailyChangePct >= 0 ? '+' : ''}{(h.dailyChangePct || 0).toFixed(2)}%)
                                </span>
                              </div>

                              {isExpanded && (
                                <div className="mt-2.5 pt-2 border-t border-white/[0.06]">
                                  {renderActionButtons(h, true)}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* DESKTOP GROWW-STYLE TABLE (≥640px, Click Row to Reveal Actions) */}
                      <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full text-left text-xs text-slate-300">
                          <thead className="bg-white/[0.02] text-[#8B94A5] uppercase font-semibold text-[10.5px] border-b border-white/[0.07]">
                            <tr>
                              <th className="py-2.5 px-4">Scheme</th>
                              <th className="py-2.5 px-3 text-right">Current NAV</th>
                              <th className="py-2.5 px-3 text-right">Invested</th>
                              <th className="py-2.5 px-3 text-right">Current</th>
                              <th className="py-2.5 px-3 text-right">Returns</th>
                              <th className="py-2.5 px-4 text-right">1D Change</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.07]">
                            {filteredHoldings.map((h) => {
                              const isExpanded = expandedHoldingCode === h.schemeCode;
                              return (
                                <React.Fragment key={h.schemeCode}>
                                  <tr
                                    onClick={() => setExpandedHoldingCode(prev => prev === h.schemeCode ? null : h.schemeCode)}
                                    className={`cursor-pointer transition-colors ${
                                      isExpanded ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                                    }`}
                                  >
                                    <td className="py-3 px-4 max-w-[260px]">
                                      <div className="truncate font-semibold text-slate-100 text-[13px]" title={h.schemeName}>
                                        {h.schemeName}
                                      </div>
                                      <div className="text-[10.5px] text-[#8B94A5] font-mono truncate mt-0.5">
                                        {h.fundHouse || 'Mutual Fund'} • {h.netUnits.toFixed(2)}u • Avg ₹{h.avgBuyNAV.toFixed(2)}
                                      </div>
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-200">
                                      ₹{h.currentNAV.toFixed(2)}
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono text-slate-300">
                                      ₹{Math.round(h.netInvested || 0).toLocaleString('en-IN')}
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono font-bold text-white">
                                      ₹{Math.round(h.currentValuation || 0).toLocaleString('en-IN')}
                                    </td>
                                    <td className={`py-3 px-3 text-right font-mono ${h.totalReturnINR >= 0 ? 'text-[#00D09C]' : 'text-rose-400'}`}>
                                      <div className="font-bold">{formatSignedINR(h.totalReturnINR)}</div>
                                      <div className="text-[10px] opacity-90">
                                        {h.totalReturnPct >= 0 ? '+' : ''}{h.totalReturnPct.toFixed(1)}%
                                      </div>
                                    </td>
                                    <td className={`py-3 px-4 text-right font-mono ${h.dailyChangeINR >= 0 ? 'text-[#00D09C]' : 'text-rose-400'}`}>
                                      <div className="font-semibold">{formatSignedINR(h.dailyChangeINR)}</div>
                                      <div className="text-[10px] opacity-90">
                                        {h.dailyChangePct >= 0 ? '+' : ''}{(h.dailyChangePct || 0).toFixed(2)}%
                                      </div>
                                    </td>
                                  </tr>
                                  {isExpanded && (
                                    <tr className="bg-[#0F1115]/70">
                                      <td colSpan={6} className="px-4 py-2.5">
                                        <div className="flex items-center justify-between gap-3">
                                          <span className="text-[11px] font-mono text-[#8B94A5]">
                                            Scheme #{h.schemeCode} • {h.netUnits.toFixed(3)} units • Avg NAV ₹{h.avgBuyNAV.toFixed(2)}
                                          </span>
                                          {renderActionButtons(h, false)}
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              </div>
              );
            })()}

            {/* MF SubTab 2: Watchlist */}
            {mfSubTab === 'watchlist' && (
              <WatchlistManager
                onOpenAddTx={(name, code) => handleOpenAddTx(name, code)}
                onOpenSchemeModal={(code) => setSelectedSchemeCode(code)}
              />
            )}

            {/* MF SubTab 3: Orders */}
            {mfSubTab === 'orders' && <TransactionList onOpenAddTx={() => handleOpenAddTx()} onEditTx={(tx) => handleEditTx(tx)} />}

            {/* MF SubTab 4: Analytics (Charts) */}
            {mfSubTab === 'analytics' && (
              <div className="space-y-3 sm:space-y-5">
                <BrokerPortfolioChart />
                <PortfolioChart />
              </div>
            )}

          </div>
        )}

        {/* Tab 3: Fixed & Recurring Deposits (FD / RD) */}
        {activeTab === 'fdrd' && (
          <DepositManager />
        )}

        {/* Tab 4: Insurance Policies */}
        {activeTab === 'insurance' && (
          <InsuranceManager />
        )}

        {/* Tab 5: Settings & Master Data */}
        {activeTab === 'settings' && (
          <SettingsMasters />
        )}

      </main>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        isOpen={isAddTxOpen}
        onClose={() => setIsAddTxOpen(false)}
        initialSchemeName={addTxInitialScheme.name}
        initialSchemeCode={addTxInitialScheme.code}
        initialType={addTxInitialScheme.type}
        editTxData={editingTx}
      />

      {/* Scheme Detailed Charts Modal */}
      {selectedSchemeCode && (
        <SchemeDetailModal
          schemeCode={selectedSchemeCode}
          onClose={() => setSelectedSchemeCode(null)}
          onOpenAddTx={(name, code, type) => handleOpenAddTx(name, code, type)}
        />
      )}

      {/* Sync Prompt & Live Progress Modal */}
      <SyncProgressModal />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-6 pb-24 md:pb-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-[11px] text-slate-500 space-y-1.5">
          <div className="flex items-center justify-center gap-1.5">
            <span>Data provided by</span>
            <a
              href="https://www.mfapi.in"
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 hover:underline inline-flex items-center gap-1 font-semibold"
            >
              api.mfapi.in <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <p>© 2026 MF Pulse • Offline-First IndexedDB Multi-Entity Wealth Suite</p>
        </div>
      </footer>

    </div>
  );
}

export default function App() {
  return (
    <PortfolioProvider>
      <DashboardContent />
    </PortfolioProvider>
  );
}
