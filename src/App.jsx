import React, { useState } from 'react';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext.jsx';
import Navbar from './components/Navbar.jsx';
import DashboardOverview from './components/DashboardOverview.jsx';
import PortfolioSummary from './components/PortfolioSummary.jsx';
import PortfolioChart from './components/PortfolioChart.jsx';
import BrokerPortfolioChart from './components/BrokerPortfolioChart.jsx';
import WatchlistManager from './components/WatchlistManager.jsx';
import AMCAnalytics from './components/AMCAnalytics.jsx';
import AMCFilterChip from './components/AMCFilterChip.jsx';
import DepositManager from './components/DepositManager.jsx';
import InsuranceManager from './components/InsuranceManager.jsx';
import SettingsMasters from './components/SettingsMasters.jsx';
import TransactionList from './components/TransactionList.jsx';
import TransactionModal from './components/TransactionModal.jsx';
import SchemeDetailModal from './components/SchemeDetailModal.jsx';
import {
  TrendingUp,
  PlusCircle,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  LineChart,
  Filter,
  X,
  Building2,
  Sparkles,
  Star,
  ListOrdered
} from 'lucide-react';

function DashboardContent() {
  const {
    activeTab,
    holdings,
    summary,
    selectedSchemeCode,
    setSelectedSchemeCode,
    selectedAMCFilter,
    setSelectedAMCFilter,
    toastMessage
  } = usePortfolio();

  const [mfSubTab, setMfSubTab] = useState('holdings'); // 'holdings' | 'amc' | 'watchlist' | 'orders'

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
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      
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
            
            {/* MF Sub Navigation Bar */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl sm:rounded-2xl border border-slate-800 overflow-x-auto scrollbar-none">
              {[
                { id: 'holdings', label: 'Holdings', icon: TrendingUp },
                { id: 'watchlist', label: 'Watchlist', icon: Star },
                { id: 'orders', label: 'Orders', icon: ListOrdered },
                { id: 'amc', label: 'AMC', icon: Building2 }
              ].map(sub => {
                const Icon = sub.icon;
                return (
                  <button
                    key={sub.id}
                    onClick={() => setMfSubTab(sub.id)}
                    className={`flex items-center gap-1 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all active-press whitespace-nowrap ${
                      mfSubTab === sub.id
                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-extrabold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>

            {/* MF SubTab 1: Holdings */}
            {mfSubTab === 'holdings' && (
              <div className="space-y-2.5 sm:space-y-5">
                <AMCFilterChip />
                <PortfolioSummary />
                <BrokerPortfolioChart />
                <PortfolioChart />

                <div className="mobile-card-glass rounded-xl sm:rounded-3xl p-2.5 sm:p-6 shadow-xl space-y-2.5 sm:space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 sm:pb-3">
                    <div>
                      <h3 className="text-sm sm:text-lg font-black text-white flex items-center gap-1.5 sm:gap-2">
                        <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                        Holdings ({holdings.length})
                      </h3>
                    </div>
                    <button
                      onClick={() => handleOpenAddTx()}
                      className="flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all active-press"
                    >
                      <PlusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>Add Tx</span>
                    </button>
                  </div>

                  {/* MOBILE COMPACT LIST VIEW (<640px) - High-density broker-style tiles */}
                  <div className="space-y-1.5 sm:hidden">
                    {holdings.length === 0 ? (
                      <div className="text-center py-6 text-slate-500 text-xs">
                        No active mutual fund holdings. Tap "Add Tx" to record transactions.
                      </div>
                    ) : (
                      holdings.map((h) => (
                        <div
                          key={h.schemeCode}
                          className="bg-slate-950/75 border border-slate-800/80 rounded-xl p-2.5 space-y-1.5 active-press"
                          onClick={() => setSelectedSchemeCode(h.schemeCode)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <h4 className="text-xs font-bold text-slate-100 truncate leading-tight">
                                {h.schemeName}
                              </h4>
                              <p className="text-[9px] text-slate-500 font-mono truncate">
                                {h.netUnits.toFixed(2)}u • Avg ₹{h.avgBuyNAV.toFixed(2)} • NAV ₹{h.currentNAV.toFixed(2)}
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0 font-mono leading-tight">
                              <div className="text-xs font-black text-white">
                                ₹{Math.round(h.currentValuation).toLocaleString('en-IN')}
                              </div>
                              <div className={`text-[10px] font-bold ${h.totalReturnINR >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {h.totalReturnINR >= 0 ? '+' : ''}₹{Math.round(h.totalReturnINR).toLocaleString('en-IN')}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-800/60">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedSchemeCode(h.schemeCode);
                              }}
                              className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-cyan-400 text-[10px] font-bold"
                            >
                              Chart
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenAddTx(h.schemeName, h.schemeCode, 'BUY');
                              }}
                              className="px-2.5 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold"
                            >
                              Buy
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenAddTx(h.schemeName, h.schemeCode, 'SELL');
                              }}
                              className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-bold"
                            >
                              Redeem
                            </button>
                          </div>
                        </div>
                      ))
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
                        {holdings.map((h) => (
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

            {/* MF SubTab 4: AMC Analytics */}
            {mfSubTab === 'amc' && <AMCAnalytics />}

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

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-6">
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
