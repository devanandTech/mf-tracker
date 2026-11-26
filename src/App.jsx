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
  const [holdingSortBy, setHoldingSortBy] = useState('val_desc'); // 'val_desc' | 'inv_desc' | 'ret_desc' | 'pct_desc' | 'day_desc' | 'name_asc'

  const filteredHoldings = useMemo(() => {
    const q = holdingSearch.trim().toLowerCase();
    return holdings
      .filter(h => {
        if (q && !(h.schemeName || '').toLowerCase().includes(q) && !(h.fundHouse || '').toLowerCase().includes(q)) {
          return false;
        }
        if (holdingPnlFilter === 'PROFIT') return h.totalReturnINR >= 0;
        if (holdingPnlFilter === 'LOSS') return h.totalReturnINR < 0;
        return true;
      })
      .sort((a, b) => {
        switch (holdingSortBy) {
          case 'inv_desc': return b.totalInvested - a.totalInvested;
          case 'ret_desc': return b.totalReturnINR - a.totalReturnINR;
          case 'pct_desc': return b.totalReturnPct - a.totalReturnPct;
          case 'day_desc': {
            const pa = a.prevValuation > 0 ? (a.todayGain / a.prevValuation) : 0;
            const pb = b.prevValuation > 0 ? (b.todayGain / b.prevValuation) : 0;
            return pb - pa;
          }
          case 'name_asc': return (a.schemeName || '').localeCompare(b.schemeName || '');
          case 'val_desc':
          default: return b.currentValuation - a.currentValuation;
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

            {/* MF SubTab 1: Holdings */}
            {mfSubTab === 'holdings' && (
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
                  <div className="px-3 py-2 border-b border-white/[0.07] flex flex-wrap items-center gap-1.5 bg-white/[0.015]">
                    <div className="relative flex-1 min-w-[130px]">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8B94A5]" />
                      <input
                        type="text"
                        placeholder="Filter funds..."
                        value={holdingSearch}
                        onChange={(e) => setHoldingSearch(e.target.value)}
                        className="w-full pl-8 pr-2.5 py-1 bg-[#0F1115] border border-white/10 rounded-lg text-[11px] text-slate-200 placeholder-[#8B94A5] focus:outline-none focus:border-[#00D09C]"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      {[
                        { id: 'ALL', label: 'All' },
                        { id: 'PROFIT', label: 'Profit' },
                        { id: 'LOSS', label: 'Loss' }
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
                      className="bg-[#0F1115] border border-white/10 rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
                    >
                      <option value="val_desc">Value (High)</option>
                      <option value="inv_desc">Invested (High)</option>
                      <option value="ret_desc">Returns ₹</option>
                      <option value="pct_desc">Returns %</option>
                      <option value="day_desc">1D Change %</option>
                      <option value="name_asc">Name (A-Z)</option>
                    </select>
                  </div>

                  {/* MOBILE GROWW-STYLE FLAT LIST (<640px) */}
                  <div className="divide-y divide-white/[0.07] sm:hidden">
                    {filteredHoldings.length === 0 ? (
                      <div className="text-center py-6 text-[#8B94A5] text-xs">
                        {holdings.length === 0
                          ? 'No active mutual fund holdings. Tap "Add Tx" to record transactions.'
                          : 'No holdings match the current filter.'}
                      </div>
                    ) : (
                      filteredHoldings.map((h) => {
                        const initials = (h.schemeName || 'MF').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
                        return (
                        <div
                          key={h.schemeCode}
                          className="px-3.5 py-3 hover:bg-white/[0.02] transition-colors active-press"
                          onClick={() => setSelectedSchemeCode(h.schemeCode)}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className="w-8 h-8 rounded-full bg-white/[0.07] text-[#00D09C] flex items-center justify-center text-[10px] font-extrabold flex-shrink-0">
                                {initials}
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="text-[13px] font-semibold text-slate-100 truncate leading-snug">
                                  {h.schemeName}
                                </h4>
                                <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-[#8B94A5] font-mono">
                                  <span>{h.netUnits.toFixed(2)}u</span>
                                  <span>•</span>
                                  <span>NAV ₹{h.currentNAV.toFixed(2)}</span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right flex-shrink-0 font-mono">
                              <div className="text-[13px] font-bold text-white">
                                ₹{Math.round(h.currentValuation).toLocaleString('en-IN')}
                              </div>
                              <div className={`text-[11px] font-semibold ${h.totalReturnINR >= 0 ? 'text-[#00D09C]' : 'text-rose-400'}`}>
                                {h.totalReturnINR >= 0 ? '+' : ''}₹{Math.round(h.totalReturnINR).toLocaleString('en-IN')}
                                <span className="ml-1 text-[9px] opacity-85">
                                  ({h.totalReturnPct >= 0 ? '+' : ''}{h.totalReturnPct.toFixed(1)}%)
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between mt-1.5 pl-10">
                            <span className="text-[10px] text-[#8B94A5] font-mono">Avg ₹{h.avgBuyNAV.toFixed(2)}</span>
                            <div className="flex items-center gap-2.5">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenAddTx(h.schemeName, h.schemeCode, 'BUY');
                                }}
                                className="text-[10px] font-bold text-[#00D09C] hover:underline"
                              >
                                + Buy
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenAddTx(h.schemeName, h.schemeCode, 'SELL');
                                }}
                                className="text-[10px] font-bold text-rose-400 hover:underline"
                              >
                                Redeem
                              </button>
                            </div>
                          </div>
                        </div>
                        );
                      })
                    )}
                  </div>

                  {/* DESKTOP STREAMLINED TABLE (≥640px) */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900/90 text-slate-400 uppercase font-semibold text-[11px] border-b border-slate-700/80">
                        <tr>
                          <th className="py-3 px-4">Scheme Name</th>
                          <th className="py-3 px-3 text-right">Units</th>
                          <th className="py-3 px-3 text-right">Avg NAV</th>
                          <th className="py-3 px-3 text-right">Current NAV</th>
                          <th className="py-3 px-3 text-right">Valuation (₹)</th>
                          <th className="py-3 px-3 text-right">Gain / Loss</th>
                          <th className="py-3 px-4 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/50">
                        {filteredHoldings.map((h) => (
                          <tr key={h.schemeCode} className="hover:bg-slate-700/40 transition-colors">
                            <td className="py-3 px-4 font-semibold text-slate-100 max-w-[240px] truncate">
                              <div className="truncate font-bold text-xs">{h.schemeName}</div>
                              <div className="text-[10px] text-slate-500 font-mono truncate">{h.fundHouse}</div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-cyan-400">{h.netUnits.toFixed(3)}</td>
                            <td className="py-3 px-3 text-right font-mono text-cyan-300 font-bold">₹{h.avgBuyNAV.toFixed(2)}</td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-white">₹{h.currentNAV.toFixed(2)}</td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-white">₹{Math.round(h.currentValuation).toLocaleString('en-IN')}</td>
                            <td className={`py-3 px-3 text-right font-mono font-bold ${h.totalReturnINR >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {h.totalReturnINR >= 0 ? '+' : ''}₹{Math.round(h.totalReturnINR).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => setSelectedSchemeCode(h.schemeCode)}
                                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-cyan-400 border border-slate-700 text-xs font-bold transition-all active-press"
                                >
                                  Chart
                                </button>
                                <button
                                  onClick={() => handleOpenAddTx(h.schemeName, h.schemeCode, 'BUY')}
                                  className="px-3 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all active-press"
                                >
                                  Buy
                                </button>
                                <button
                                  onClick={() => handleOpenAddTx(h.schemeName, h.schemeCode, 'SELL')}
                                  className="px-3 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition-all active-press"
                                >
                                  Redeem
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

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
