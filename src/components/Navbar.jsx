import React, { useState, useEffect, useRef } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { searchSchemes } from '../api/mfApi.js';
import { formatSyncTime } from '../utils/dateUtils.js';
import AccountMultiSelect from './AccountMultiSelect.jsx';
import {
  TrendingUp,
  LineChart,
  ListOrdered,
  PlusCircle,
  Download,
  Upload,
  Search,
  Loader2,
  Sparkles,
  Building2,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
  Smartphone,
  Landmark,
  PiggyBank,
  ShieldCheck,
  Settings,
  LayoutDashboard,
  Wallet
} from 'lucide-react';

export default function Navbar({ onOpenAddTx, onOpenSchemeModal }) {
  const {
    activeTab,
    setActiveTab,
    accounts,
    isOffline,
    isSyncing,
    lastSyncedAt,
    syncLiveData,
    exportData,
    importData,
    setSelectedSchemeCode,
    upcomingAlerts
  } = usePortfolio();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      const results = await searchSchemes(searchQuery);
      setSearchResults(results.slice(0, 10));
      setIsSearching(false);
      setShowDropdown(true);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectScheme = (scheme) => {
    setSelectedSchemeCode(scheme.schemeCode);
    setShowDropdown(false);
    setIsMobileSearchOpen(false);
    setSearchQuery('');
    if (onOpenSchemeModal) onOpenSchemeModal(scheme.schemeCode);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      importData(event.target.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#171A20]/95 backdrop-blur-xl border-b border-white/[0.08] header-safe-top">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-1.5 sm:gap-3">
            
            {/* Logo */}
            <div className="flex items-center gap-2 cursor-pointer active-press flex-shrink-0" onClick={() => setActiveTab('dashboard')}>
              <div className="w-8 h-8 rounded-xl bg-[#00D09C] flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-[#042F2E] font-extrabold" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm sm:text-base text-white tracking-tight">MF Pulse</span>
                  {isOffline ? (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-bold flex items-center gap-1">
                      <WifiOff className="w-2.5 h-2.5" /> <span className="hidden sm:inline">Offline</span>
                    </span>
                  ) : (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#00D09C]/12 text-[#00D09C] font-semibold flex items-center gap-1">
                      <Wifi className="w-2.5 h-2.5" /> <span className="hidden sm:inline">Live</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Master Account Multi-Select Dropdown */}
            <AccountMultiSelect
              className="min-w-0 max-w-[125px] xs:max-w-[150px] sm:max-w-[200px]"
              buttonClassName="bg-[#0F1115] border border-white/10 text-slate-200 rounded-xl text-xs font-bold px-2.5 py-1.5 hover:border-white/20"
            />

            {/* Desktop Search Autocomplete */}
            <div className="hidden md:block flex-1 max-w-xs lg:max-w-sm relative" ref={dropdownRef}>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8B94A5]" />
                <input
                  type="text"
                  placeholder="Search mutual funds..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => searchQuery.length >= 2 && setShowDropdown(true)}
                  className="w-full pl-9 pr-8 py-1.5 bg-[#0F1115] border border-white/10 rounded-xl text-xs sm:text-sm text-slate-200 placeholder-[#8B94A5] focus:outline-none focus:border-[#00D09C]"
                />
                {isSearching && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#00D09C] animate-spin" />
                )}
              </div>

              {showDropdown && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-[#171A20] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                  {searchResults.map((item) => (
                    <button
                      key={item.schemeCode}
                      onClick={() => handleSelectScheme(item)}
                      className="w-full px-4 py-2.5 text-left hover:bg-white/[0.04] transition-colors flex items-center justify-between group"
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-200 group-hover:text-[#00D09C]">
                          {item.schemeName}
                        </p>
                        <p className="text-[10px] text-[#8B94A5]">Code: {item.schemeCode}</p>
                      </div>
                      <LineChart className="w-4 h-4 text-[#8B94A5] group-hover:text-[#00D09C]" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {deferredPrompt && (
                <button
                  onClick={handleInstallApp}
                  title="Install App to Home Screen"
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-[#00D09C]/15 text-[#00D09C] border border-[#00D09C]/30 rounded-xl text-xs font-bold active-press"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Install</span>
                </button>
              )}

              <button
                onClick={syncLiveData}
                disabled={isSyncing}
                title={lastSyncedAt ? `Last synced: ${formatSyncTime(lastSyncedAt)} — Click to sync latest NAVs` : 'Sync Latest NAVs to IndexedDB'}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-slate-200 rounded-xl text-xs font-bold active-press"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#00D09C] ${isSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sync</span>
                {lastSyncedAt && (
                  <span className="hidden lg:inline text-[10px] font-mono font-normal text-[#8B94A5] border-l border-white/10 pl-1.5">
                    {formatSyncTime(lastSyncedAt)}
                  </span>
                )}
              </button>

              <button
                onClick={() => setIsMobileSearchOpen(true)}
                className="md:hidden p-1.5 rounded-xl bg-white/[0.06] text-slate-300 active-press border border-white/10"
              >
                <Search className="w-4 h-4 text-[#00D09C]" />
              </button>

              <button
                onClick={onOpenAddTx}
                className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 bg-[#00D09C] hover:bg-[#00b88a] text-[#042F2E] font-extrabold text-xs rounded-xl active-press"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Tx</span>
              </button>

              <button
                onClick={exportData}
                title="Export JSON Backup"
                className="p-2 rounded-xl bg-white/[0.06] text-slate-300 border border-white/10 hidden sm:block active-press"
              >
                <Download className="w-4 h-4" />
              </button>

              <label
                title="Import JSON Backup"
                className="p-2 rounded-xl bg-white/[0.06] text-slate-300 border border-white/10 hidden sm:block active-press cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <input type="file" accept=".json,application/json,text/plain,text/json" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          {/* Desktop Navigation Tabs (Clean Underlined Groww Bar) */}
          <div className="hidden md:flex items-center space-x-5 border-t border-white/[0.06] pt-1 overflow-x-auto scrollbar-none">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: upcomingAlerts.length },
              { id: 'mf', label: 'Mutual Funds', icon: TrendingUp },
              { id: 'fdrd', label: 'FD / RD', icon: Landmark },
              { id: 'insurance', label: 'Insurance', icon: ShieldCheck },
              { id: 'settings', label: 'Settings', icon: Settings }
            ].map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 py-2 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                    active
                      ? 'border-[#00D09C] text-[#00D09C]'
                      : 'border-transparent text-[#8B94A5] hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.badge > 0 && (
                    <span className="px-1.5 py-0.2 text-[9px] font-black bg-amber-500 text-slate-950 rounded-full">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Mobile Search Overlay Modal */}
      {isMobileSearchOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1115]/95 backdrop-blur-xl p-4 flex flex-col md:hidden pt-safe">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#00D09C]" />
              <input
                type="text"
                autoFocus
                placeholder="Search scheme name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#171A20] border border-white/10 rounded-xl text-sm text-slate-100 placeholder-[#8B94A5] focus:outline-none focus:border-[#00D09C]"
              />
              {isSearching && (
                <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#00D09C] animate-spin" />
              )}
            </div>
            <button
              onClick={() => setIsMobileSearchOpen(false)}
              className="p-2.5 rounded-xl bg-[#171A20] text-[#8B94A5] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
            {searchResults.map((item) => (
              <button
                key={item.schemeCode}
                onClick={() => handleSelectScheme(item)}
                className="w-full py-3 px-2 text-left flex items-center justify-between active-press"
              >
                <div>
                  <p className="text-xs font-bold text-slate-100">{item.schemeName}</p>
                  <p className="text-[10px] text-[#8B94A5] mt-0.5">Code: {item.schemeCode}</p>
                </div>
                <LineChart className="w-4 h-4 text-[#00D09C] flex-shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clean Groww-Style 5-Tab Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#171A20]/95 backdrop-blur-xl border-t border-white/[0.08] pb-safe">
        <div className="grid grid-cols-5 h-14 items-center px-1">
          {[
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard, dot: upcomingAlerts.length > 0 },
            { id: 'mf', label: 'Funds', icon: TrendingUp },
            { id: 'fdrd', label: 'FD/RD', icon: Landmark },
            { id: 'insurance', label: 'Policy', icon: ShieldCheck },
            { id: 'settings', label: 'Settings', icon: Settings }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1 transition-colors active-press relative ${
                  active ? 'text-[#00D09C]' : 'text-[#8B94A5] hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] mt-0.5 font-bold">{tab.label}</span>
                {tab.dot && (
                  <span className="absolute top-1 right-3.5 w-1.5 h-1.5 rounded-full bg-amber-400" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
