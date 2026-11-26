import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { fetchSchemesThrottled, getCachedSchemeOnly } from '../api/mfApi.js';
import {
  initDB,
  saveTransactionsToDB,
  getTransactionsFromDB,
  saveAccountsToDB,
  getAccountsFromDB,
  saveFDsToDB,
  getFDsFromDB,
  saveRDsToDB,
  getRDsFromDB,
  saveInsurancesToDB,
  getInsurancesFromDB,
  saveWatchlistToDB,
  getWatchlistFromDB,
  clearAllStoresInDB
} from '../api/db.js';
import {
  calculateHoldings,
  calculatePortfolioSummary,
  findOversell
} from '../utils/calculations.js';
import { get15DayAlertStatus, calculateFDCurrentValue, calculateRDCurrentValue } from '../utils/interestUtils.js';
import { encryptData, decryptData } from '../utils/cryptoUtils.js';
import { findNAVForDate } from '../utils/dateUtils.js';

const PortfolioContext = createContext(null);

const DEFAULT_ACCOUNTS = [
  { id: 'acc_all', name: 'All Accounts (Combined)', broker: 'Multi-Broker', isDefault: true }
];

const INITIAL_SAMPLE_TRANSACTIONS = [];
const INITIAL_FDS = [];
const INITIAL_RDS = [];
const INITIAL_INSURANCES = [];

// Units are held per scheme per account (folio), so oversell checks are done per pair
function introducesOversell(prevTxs, nextTxs) {
  const groupByFolio = (txs) => {
    const groups = {};
    txs.forEach(t => {
      const key = `${t.accountId || ''}|${parseInt(t.schemeCode, 10)}`;
      (groups[key] = groups[key] || []).push(t);
    });
    return groups;
  };
  const prevGroups = groupByFolio(prevTxs);
  const nextGroups = groupByFolio(nextTxs);
  return Object.keys(nextGroups).some(key => findOversell(nextGroups[key]) && !findOversell(prevGroups[key] || []));
}

// Backups may come from older versions or be hand-edited; coerce the fields the UI does math on
function normalizeImportedTransactions(list) {
  return list
    .filter(t => t && (t.schemeCode || t.schemeName || t.amount))
    .map((t, idx) => ({
      ...t,
      id: t.id || `tx_import_${Date.now()}_${idx}`,
      schemeCode: parseInt(t.schemeCode, 10) || 0,
      schemeName: t.schemeName || `Scheme ${t.schemeCode || ''}`.trim(),
      type: ['BUY', 'SIP', 'SELL'].includes(String(t.type || '').toUpperCase()) ? String(t.type).toUpperCase() : 'BUY',
      amount: parseFloat(t.amount) || 0,
      nav: parseFloat(t.nav) || 0,
      units: parseFloat(t.units) || 0
    }));
}

export function PortfolioProvider({ children }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [accounts, setAccounts] = useState(DEFAULT_ACCOUNTS);
  const [selectedAccountIds, setSelectedAccountIds] = useState(() => {
    try {
      const saved = localStorage.getItem('mf_selected_account_ids_v1');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('mf_selected_account_ids_v1', JSON.stringify(selectedAccountIds));
    } catch {
      // Ignore storage errors
    }
  }, [selectedAccountIds]);
  const activeAccountId = selectedAccountIds.length === 1 ? selectedAccountIds[0] : 'acc_all';
  const setActiveAccountId = (id) => {
    setSelectedAccountIds(!id || id === 'acc_all' ? [] : [id]);
  };
  const toggleAccountSelection = (id) => {
    if (!id || id === 'acc_all') {
      setSelectedAccountIds([]);
      return;
    }
    setSelectedAccountIds(prev => (
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    ));
  };
  const [entityFilter, setEntityFilter] = useState('ALL'); // 'ALL' | 'MF' | 'FDRD' | 'INSURANCE'
  
  const [transactions, setTransactions] = useState([]);
  const [fds, setFds] = useState([]);
  const [rds, setRds] = useState([]);
  const [insurances, setInsurances] = useState([]);
  const [watchlist, setWatchlist] = useState([]);

  const [schemeDetailsMap, setSchemeDetailsMap] = useState({});
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [hasCheckedStartupSync, setHasCheckedStartupSync] = useState(false);
  const [syncProgress, setSyncProgress] = useState({
    active: false,
    title: '',
    subtitle: '',
    completed: 0,
    total: 0,
    currentCode: null
  });
  
  const [selectedSchemeCode, setSelectedSchemeCode] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'mf' | 'fdrd' | 'insurance' | 'settings'
  const [toastMessage, setToastMessage] = useState(null);

  // Monitor network online/offline state
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initialize IndexedDB on startup
  useEffect(() => {
    async function loadFromDB() {
      await initDB();
      
      const dbTxs = await getTransactionsFromDB();
      setTransactions(dbTxs || []);

      const dbAccs = await getAccountsFromDB();
      if (dbAccs && dbAccs.length > 0) {
        setAccounts(dbAccs);
      } else {
        setAccounts(DEFAULT_ACCOUNTS);
        await saveAccountsToDB(DEFAULT_ACCOUNTS);
      }

      const dbFds = await getFDsFromDB();
      setFds(dbFds || []);

      const dbRds = await getRDsFromDB();
      setRds(dbRds || []);

      const dbIns = await getInsurancesFromDB();
      setInsurances(dbIns || []);

      const dbWl = await getWatchlistFromDB();
      setWatchlist(dbWl || []);

      setIsLoaded(true);
    }
    loadFromDB();
  }, []);

  // Save changes to IndexedDB ONLY after DB loading completes (prevents race condition)
  useEffect(() => { if (isLoaded) saveTransactionsToDB(transactions); }, [transactions, isLoaded]);
  useEffect(() => { if (isLoaded && accounts.length > 0) saveAccountsToDB(accounts); }, [accounts, isLoaded]);
  useEffect(() => { if (isLoaded) saveFDsToDB(fds); }, [fds, isLoaded]);
  useEffect(() => { if (isLoaded) saveRDsToDB(rds); }, [rds, isLoaded]);
  useEffect(() => { if (isLoaded) saveInsurancesToDB(insurances); }, [insurances, isLoaded]);
  useEffect(() => { if (isLoaded) saveWatchlistToDB(watchlist); }, [watchlist, isLoaded]);

  // Auto-sync bought schemes into watchlist by default
  useEffect(() => {
    if (!isLoaded) return;
    const rawHoldings = calculateHoldings(transactions, schemeDetailsMap);
    if (!rawHoldings || rawHoldings.length === 0) return;

    setWatchlist(prev => {
      let updated = [...prev];
      let hasChanges = false;
      rawHoldings.forEach(h => {
        const code = parseInt(h.schemeCode, 10);
        if (code && !updated.some(w => parseInt(w.schemeCode, 10) === code)) {
          updated.push({
            schemeCode: code,
            schemeName: h.schemeName,
            fundHouse: h.fundHouse || 'Mutual Fund',
            addedAt: new Date().toISOString()
          });
          hasChanges = true;
        }
      });
      return hasChanges ? updated : prev;
    });
  }, [isLoaded, transactions, schemeDetailsMap]);

  // Load cached scheme details from IndexedDB ONLY (no network sync on app open)
  const loadCachedSchemeDetails = useCallback(async () => {
    const uniqueCodes = [...new Set([
      ...transactions.map(t => parseInt(t.schemeCode, 10)),
      ...watchlist.map(w => parseInt(w.schemeCode, 10))
    ])].filter(Boolean);

    if (uniqueCodes.length === 0) {
      setSchemeDetailsMap({});
      return {};
    }

    setLoadingDetails(true);
    const cachedMap = {};
    await Promise.all(
      uniqueCodes.map(async (code) => {
        const cached = await getCachedSchemeOnly(code);
        if (cached) cachedMap[code] = cached;
      })
    );

    setSchemeDetailsMap(prevMap => ({ ...prevMap, ...cachedMap }));
    setLoadingDetails(false);
    return { uniqueCodes, cachedMap };
  }, [transactions, watchlist]);

  useEffect(() => {
    if (!isLoaded) return;
    loadCachedSchemeDetails().then((res) => {
      if (hasCheckedStartupSync || !res || !res.uniqueCodes || res.uniqueCodes.length === 0) return;
      setHasCheckedStartupSync(true);

      const { uniqueCodes, cachedMap } = res;
      const todayStr = new Date().toDateString();
      const allUpdatedToday = uniqueCodes.every((code) => {
        const item = cachedMap[code];
        return item?.updatedAt && new Date(item.updatedAt).toDateString() === todayStr;
      });

      // Only show startup sync prompt if any scheme is missing or not updated today
      if (!allUpdatedToday) {
        setSyncModalOpen(true);
      }
    });
  }, [isLoaded, hasCheckedStartupSync, loadCachedSchemeDetails]);

  // Most recent NAV sync timestamp across all loaded schemes
  const lastSyncedAt = useMemo(() => {
    let latest = 0;
    Object.values(schemeDetailsMap).forEach((details) => {
      const t = details?.updatedAt ? new Date(details.updatedAt).getTime() : 0;
      if (t > latest) latest = t;
    });
    return latest > 0 ? new Date(latest).toISOString() : null;
  }, [schemeDetailsMap]);

  // Compute cache stats & recommended default days for the Sync modal
  const syncPromptStats = useMemo(() => {
    const uniqueCodes = [...new Set([
      ...transactions.map(t => parseInt(t.schemeCode, 10)),
      ...watchlist.map(w => parseInt(w.schemeCode, 10))
    ])].filter(Boolean);

    const cachedCount = uniqueCodes.filter(c => schemeDetailsMap[c]?.data?.length > 0).length;
    let oldestSyncTime = Infinity;
    uniqueCodes.forEach(c => {
      const t = schemeDetailsMap[c]?.updatedAt ? new Date(schemeDetailsMap[c].updatedAt).getTime() : 0;
      if (t > 0 && t < oldestSyncTime) oldestSyncTime = t;
    });
    const daysSince = oldestSyncTime < Infinity
      ? Math.max(1, Math.ceil((Date.now() - oldestSyncTime) / (24 * 60 * 60 * 1000)))
      : 7;

    return {
      totalSchemes: uniqueCodes.length,
      cachedSchemes: cachedCount,
      defaultDays: Math.min(90, Math.max(3, daysSince + 2)),
      lastSyncedAt
    };
  }, [transactions, watchlist, schemeDetailsMap, lastSyncedAt]);

  // Execute sync with chosen days ('ALL' or number) and live progress popup
  const startSync = async ({ days = 'ALL' } = {}) => {
    if (isOffline) {
      showToast('Offline Mode: Connect to internet to sync live NAVs', 'info');
      return;
    }
    const uniqueCodes = [...new Set([
      ...transactions.map(t => parseInt(t.schemeCode, 10)),
      ...watchlist.map(w => parseInt(w.schemeCode, 10))
    ])].filter(Boolean);

    if (uniqueCodes.length === 0) {
      setSyncModalOpen(false);
      showToast('No mutual fund schemes to sync', 'info');
      return;
    }

    setSyncModalOpen(false);
    setIsSyncing(true);
    setSyncProgress({
      active: true,
      title: days === 'ALL' ? 'Full NAV Sync (All Data)' : `Syncing Last ${days} Days`,
      subtitle: 'Fetching NAVs gently from api.mfapi.in...',
      completed: 0,
      total: uniqueCodes.length,
      currentCode: uniqueCodes[0]
    });

    const fetchedMap = await fetchSchemesThrottled(uniqueCodes, true, {
      days,
      onProgress: ({ completed, total, currentCode }) => {
        setSyncProgress(prev => ({ ...prev, completed, total, currentCode }));
      }
    });

    setSchemeDetailsMap(prev => ({ ...prev, ...fetchedMap }));
    setIsSyncing(false);
    setSyncProgress(prev => ({ ...prev, active: false }));
    showToast(`Synced ${Object.keys(fetchedMap).length} of ${uniqueCodes.length} fund(s)!`);
  };

  // Opens the Sync selection modal (used by Navbar & Watchlist Sync buttons)
  const syncLiveData = () => {
    if (isOffline) {
      showToast('Offline Mode: Connect to internet to sync live NAVs', 'info');
      return;
    }
    setSyncModalOpen(true);
  };

  // Toast notification
  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filter transactions by selected accounts
  const filteredTransactions = useMemo(() => {
    if (selectedAccountIds.length === 0) return transactions;
    return transactions.filter(t =>
      selectedAccountIds.includes(t.accountId) || (!t.accountId && selectedAccountIds.includes('acc_groww'))
    );
  }, [transactions, selectedAccountIds]);

  // Filter FDs, RDs, Insurances by selected accounts
  const filteredFds = useMemo(() => {
    if (selectedAccountIds.length === 0) return fds;
    return fds.filter(f => selectedAccountIds.includes(f.accountId));
  }, [fds, selectedAccountIds]);

  const filteredRds = useMemo(() => {
    if (selectedAccountIds.length === 0) return rds;
    return rds.filter(r => selectedAccountIds.includes(r.accountId));
  }, [rds, selectedAccountIds]);

  const filteredInsurances = useMemo(() => {
    if (selectedAccountIds.length === 0) return insurances;
    return insurances.filter(i => selectedAccountIds.includes(i.accountId));
  }, [insurances, selectedAccountIds]);

  // Compute MF holdings & summary
  const allHoldings = useMemo(() => {
    return calculateHoldings(filteredTransactions, schemeDetailsMap);
  }, [filteredTransactions, schemeDetailsMap]);

  // Active positions only; fully redeemed schemes are kept separately for realised P&L
  const holdings = useMemo(() => {
    return allHoldings.filter(h => !h.isExited);
  }, [allHoldings]);

  const exitedHoldings = useMemo(() => {
    return allHoldings.filter(h => h.isExited);
  }, [allHoldings]);

  const summary = useMemo(() => {
    return calculatePortfolioSummary(holdings, exitedHoldings);
  }, [holdings, exitedHoldings]);

  // 15-DAY MATURITY & RENEWAL ALERTS DETECTOR
  const upcomingAlerts = useMemo(() => {
    const alerts = [];

    // FDs maturing within 15 days
    filteredFds.forEach(f => {
      const status = get15DayAlertStatus(f.maturityDate);
      if (status.isWithin15Days) {
        alerts.push({
          id: `alert_fd_${f.id}`,
          entityType: 'FD',
          title: f.title,
          bankName: f.bankName || 'Bank',
          targetDate: f.maturityDate,
          daysLeft: status.daysLeft,
          isMatured: status.isMatured,
          amount: f.maturityAmount || f.principalAmount
        });
      }
    });

    // RDs maturing within 15 days
    filteredRds.forEach(r => {
      const status = get15DayAlertStatus(r.maturityDate);
      if (status.isWithin15Days) {
        alerts.push({
          id: `alert_rd_${r.id}`,
          entityType: 'RD',
          title: r.title,
          bankName: r.bankName || 'Bank',
          targetDate: r.maturityDate,
          daysLeft: status.daysLeft,
          isMatured: status.isMatured,
          amount: r.maturityAmount || r.totalDeposited
        });
      }
    });

    // Insurances with premium due within 15 days
    filteredInsurances.forEach(i => {
      const status = get15DayAlertStatus(i.nextDueDate);
      if (status.isWithin15Days) {
        alerts.push({
          id: `alert_ins_${i.id}`,
          entityType: 'INSURANCE',
          title: i.policyName,
          provider: i.provider || 'Insurer',
          targetDate: i.nextDueDate,
          daysLeft: status.daysLeft,
          isOverdue: status.isMatured,
          amount: i.premiumAmount
        });
      }
    });

    return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [filteredFds, filteredRds, filteredInsurances]);

  // Unified Multi-Entity Wealth Summary
  const globalWealthSummary = useMemo(() => {
    // Net worth is not narrowed by the AMC filter, which only scopes the MF views
    const mfValuation = allHoldings.reduce((acc, h) => acc + h.currentValuation, 0);
    const mfInvested = allHoldings.reduce((acc, h) => acc + h.netInvested, 0);
    const fdValuation = filteredFds.reduce((acc, f) => acc + calculateFDCurrentValue(f), 0);
    const rdValuation = filteredRds.reduce((acc, r) => acc + calculateRDCurrentValue(r), 0);
    const insuranceCover = filteredInsurances.reduce((acc, i) => acc + parseFloat(i.sumAssured || 0), 0);
    const totalNetWorth = mfValuation + fdValuation + rdValuation;

    return {
      mfValuation,
      mfInvested,
      fdValuation,
      rdValuation,
      insuranceCover,
      totalNetWorth
    };
  }, [allHoldings, filteredFds, filteredRds, filteredInsurances]);

  // Entity CRUD actions
  const addTransaction = (txData) => {
    const defaultAccId = accounts.find(a => a.id !== 'acc_all')?.id || 'acc_all';
    const newTx = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      accountId: txData.accountId || (activeAccountId !== 'acc_all' ? activeAccountId : defaultAccId),
      ...txData,
      schemeCode: parseInt(txData.schemeCode, 10),
      amount: parseFloat(txData.amount),
      nav: parseFloat(txData.nav),
      units: parseFloat(txData.units)
    };
    if (introducesOversell(transactions, [newTx, ...transactions])) {
      showToast('Cannot redeem more units than were held on that date', 'error');
      return false;
    }
    setTransactions(prev => [newTx, ...prev]);
    showToast(`Added ${newTx.type} record for ${newTx.schemeName}`);
    return true;
  };

  const bulkAddTransactions = async (txList = []) => {
    if (!Array.isArray(txList) || txList.length === 0) return false;
    const defaultAccId = accounts.find(a => a.id !== 'acc_all')?.id || 'acc_all';
    const baseTime = Date.now();
    const updatesById = new Map();
    const inserts = [];

    // 1. Auto-create any missing accounts named in the CSV
    const workingAccounts = [...accounts];
    const createdAccounts = [];
    const resolveAccountId = (txData) => {
      const rawName = (txData.accountName || '').trim();
      if (rawName) {
        const needle = rawName.toLowerCase();
        const existing = workingAccounts.find(
          a => a.id !== 'acc_all' && (a.id.toLowerCase() === needle || (a.name || '').toLowerCase() === needle)
        );
        if (existing) return existing.id;

        const newAcc = {
          id: `acc_${baseTime}_${createdAccounts.length}_${Math.random().toString(36).slice(2, 6)}`,
          name: rawName,
          broker: 'CSV Import',
          isDefault: false
        };
        workingAccounts.push(newAcc);
        createdAccounts.push(newAcc);
        return newAcc.id;
      }
      return txData.accountId || (activeAccountId !== 'acc_all' ? activeAccountId : defaultAccId);
    };

    // 2. Fetch historical NAV data gently (throttled) with live progress popup
    const uniqueCodes = [...new Set(txList.map(t => parseInt(t.schemeCode, 10)).filter(Boolean))];
    const missingCodes = uniqueCodes.filter(code => !schemeDetailsMap[code]?.data?.length);
    let fetchedDetails = {};
    if (missingCodes.length > 0) {
      setSyncProgress({
        active: true,
        title: 'Importing CSV & Syncing NAVs',
        subtitle: `Fetching historical NAVs for ${missingCodes.length} scheme(s)...`,
        completed: 0,
        total: missingCodes.length,
        currentCode: missingCodes[0]
      });
      fetchedDetails = await fetchSchemesThrottled(missingCodes, false, {
        onProgress: ({ completed, total, currentCode }) => {
          setSyncProgress(prev => ({ ...prev, completed, total, currentCode }));
        }
      });
      setSyncProgress(prev => ({ ...prev, active: false }));
    }
    const detailsByCode = { ...schemeDetailsMap, ...fetchedDetails };

    const existingIds = new Set(transactions.map(t => t.id));
    // Fallback signature matching when CSV has no 'id' column: prevents duplicating orders on re-import
    const existingBySig = new Map();
    transactions.forEach(t => {
      const sig = `${t.accountId}|${parseInt(t.schemeCode, 10)}|${t.date}|${t.type}|${parseFloat(t.amount)}`;
      if (!existingBySig.has(sig)) existingBySig.set(sig, []);
      existingBySig.get(sig).push(t.id);
    });
    let skippedCount = 0;

    txList.forEach((txData, idx) => {
      const code = parseInt(txData.schemeCode, 10);
      const details = detailsByCode[code];
      // Strict: NEVER use CSV NAV; always resolve NAV from scheme history by transaction date
      const nav = details?.data?.length ? findNAVForDate(details.data, txData.date) : null;

      let amount = parseFloat(txData.amount);
      let units = parseFloat(txData.units);
      if (nav > 0) {
        if (amount > 0) {
          units = parseFloat((amount / nav).toFixed(4));
        } else if (units > 0) {
          amount = parseFloat((units * nav).toFixed(2));
        }
      }

      if (!(nav > 0) || !(amount > 0) || !(units > 0)) {
        skippedCount++;
        return;
      }

      const resolvedAccountId = resolveAccountId(txData);
      const normalized = {
        accountId: resolvedAccountId,
        schemeCode: code,
        schemeName: (txData.schemeName && !txData.schemeName.startsWith('Scheme #'))
          ? txData.schemeName
          : (details?.meta?.scheme_name || txData.schemeName || `Scheme #${code}`),
        type: txData.type || 'BUY',
        date: txData.date,
        nav,
        amount,
        units,
        notes: txData.notes || ''
      };

      if (txData.id && existingIds.has(txData.id)) {
        updatesById.set(txData.id, { ...normalized, id: txData.id });
      } else {
        const sig = `${resolvedAccountId}|${code}|${normalized.date}|${normalized.type}|${amount}`;
        const matchedQueue = existingBySig.get(sig);
        if (!txData.id && matchedQueue && matchedQueue.length > 0) {
          const matchedId = matchedQueue.shift();
          updatesById.set(matchedId, { ...normalized, id: matchedId });
        } else {
          inserts.push({
            ...normalized,
            id: txData.id || `tx_csv_${baseTime}_${idx}_${Math.random().toString(36).slice(2, 6)}`
          });
        }
      }
    });

    if (updatesById.size === 0 && inserts.length === 0) {
      showToast('No valid rows could be imported (missing NAV for date)', 'error');
      return false;
    }

    const merged = [
      ...inserts,
      ...transactions.map(t => (updatesById.has(t.id) ? { ...t, ...updatesById.get(t.id) } : t))
    ];

    if (introducesOversell(transactions, merged)) {
      showToast('CSV import rejected: a SELL row redeems more units than held on that date', 'error');
      return false;
    }

    if (createdAccounts.length > 0) {
      setAccounts(workingAccounts);
    }
    setSchemeDetailsMap(prev => ({ ...prev, ...detailsByCode }));
    setTransactions(merged);

    const accNote = createdAccounts.length > 0 ? ` • ${createdAccounts.length} account(s) created` : '';
    const skipNote = skippedCount > 0 ? ` (${skippedCount} skipped)` : '';
    showToast(`CSV synced: ${updatesById.size} updated, ${inserts.length} added${accNote}${skipNote}`);
    return true;
  };

  const editTransaction = (updatedTx) => {
    const next = transactions.map(t => t.id === updatedTx.id ? updatedTx : t);
    if (introducesOversell(transactions, next)) {
      showToast('This change would leave a redemption with more units than were held', 'error');
      return false;
    }
    setTransactions(next);
    showToast('Transaction updated');
    return true;
  };

  const deleteTransaction = (id) => {
    const next = transactions.filter(t => t.id !== id);
    if (introducesOversell(transactions, next)) {
      showToast('Cannot delete: a later redemption depends on these units. Delete the redemption first.', 'error');
      return false;
    }
    setTransactions(next);
    showToast('Transaction removed', 'info');
    return true;
  };

  // FD CRUD
  const addFD = (fdData) => {
    const defaultAccId = accounts.find(a => a.id !== 'acc_all')?.id || 'acc_all';
    const newFD = {
      id: `fd_${Date.now()}`,
      accountId: fdData.accountId || (activeAccountId !== 'acc_all' ? activeAccountId : defaultAccId),
      ...fdData
    };
    setFds(prev => [newFD, ...prev]);
    showToast(`Recorded FD "${newFD.title}"`);
  };

  const editFD = (updatedFD) => {
    setFds(prev => prev.map(f => f.id === updatedFD.id ? updatedFD : f));
    showToast(`Updated FD "${updatedFD.title}"`);
  };

  const deleteFD = (id) => {
    setFds(prev => prev.filter(f => f.id !== id));
    showToast('FD removed', 'info');
  };

  // RD CRUD
  const addRD = (rdData) => {
    const defaultAccId = accounts.find(a => a.id !== 'acc_all')?.id || 'acc_all';
    const newRD = {
      id: `rd_${Date.now()}`,
      accountId: rdData.accountId || (activeAccountId !== 'acc_all' ? activeAccountId : defaultAccId),
      ...rdData
    };
    setRds(prev => [newRD, ...prev]);
    showToast(`Recorded RD "${newRD.title}"`);
  };

  const editRD = (updatedRD) => {
    setRds(prev => prev.map(r => r.id === updatedRD.id ? updatedRD : r));
    showToast(`Updated RD "${updatedRD.title}"`);
  };

  const deleteRD = (id) => {
    setRds(prev => prev.filter(r => r.id !== id));
    showToast('RD removed', 'info');
  };

  // Insurance CRUD
  const addInsurance = (insData) => {
    const defaultAccId = accounts.find(a => a.id !== 'acc_all')?.id || 'acc_all';
    const newIns = {
      id: `ins_${Date.now()}`,
      accountId: insData.accountId || (activeAccountId !== 'acc_all' ? activeAccountId : defaultAccId),
      ...insData
    };
    setInsurances(prev => [newIns, ...prev]);
    showToast(`Recorded Policy "${newIns.policyName}"`);
  };

  const editInsurance = (updatedIns) => {
    setInsurances(prev => prev.map(i => i.id === updatedIns.id ? updatedIns : i));
    showToast(`Updated Policy "${updatedIns.policyName}"`);
  };

  const deleteInsurance = (id) => {
    setInsurances(prev => prev.filter(i => i.id !== id));
    showToast('Insurance Policy removed', 'info');
  };

  // Account Management CRUD
  const addAccount = (name, broker) => {
    const newAcc = {
      id: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      broker: broker || 'Custom',
      isDefault: false
    };
    setAccounts(prev => [...prev, newAcc]);
    setActiveAccountId(newAcc.id);
    showToast(`Created Master Account "${name}"`);
    return newAcc;
  };

  const editAccount = (id, name, broker) => {
    setAccounts(prev => prev.map(a => a.id === id ? { ...a, name, broker } : a));
    showToast('Account updated');
  };

  const deleteAccount = (id) => {
    if (id === 'acc_all') {
      showToast('Cannot delete default system account', 'error');
      return;
    }
    const linkedCount = [transactions, fds, rds, insurances]
      .reduce((count, list) => count + list.filter(item => item.accountId === id).length, 0);
    if (linkedCount > 0) {
      showToast(`Cannot delete: ${linkedCount} record(s) still belong to this account. Move or delete them first.`, 'error');
      return;
    }
    setAccounts(prev => prev.filter(a => a.id !== id));
    setSelectedAccountIds(prev => prev.filter(item => item !== id));
    showToast('Account removed', 'info');
  };

  // Watchlist CRUD Actions
  const addToWatchlist = (schemeObj) => {
    if (!schemeObj || !schemeObj.schemeCode) return;
    const code = parseInt(schemeObj.schemeCode, 10);
    if (watchlist.some(w => parseInt(w.schemeCode, 10) === code)) {
      showToast(`${schemeObj.schemeName || 'Scheme'} is already in Watchlist`, 'info');
      return;
    }
    const item = {
      schemeCode: code,
      schemeName: schemeObj.schemeName || `Scheme ${code}`,
      fundHouse: schemeObj.fundHouse || schemeObj.meta?.fund_house || 'Mutual Fund',
      addedAt: new Date().toISOString()
    };
    setWatchlist(prev => [item, ...prev]);
    showToast(`Added "${item.schemeName}" to Watchlist!`, 'success');
  };

  const removeFromWatchlist = (schemeCode) => {
    const code = parseInt(schemeCode, 10);
    setWatchlist(prev => prev.filter(w => parseInt(w.schemeCode, 10) !== code));
    showToast('Removed from Watchlist', 'info');
  };

  const toggleWatchlist = (schemeObj) => {
    if (!schemeObj || !schemeObj.schemeCode) return;
    const code = parseInt(schemeObj.schemeCode, 10);
    if (watchlist.some(w => parseInt(w.schemeCode, 10) === code)) {
      removeFromWatchlist(code);
    } else {
      addToWatchlist(schemeObj);
    }
  };

  const isWatchlisted = (schemeCode) => {
    if (!schemeCode) return false;
    const code = parseInt(schemeCode, 10);
    return watchlist.some(w => parseInt(w.schemeCode, 10) === code);
  };

  const clearAllData = async () => {
    await clearAllStoresInDB();
    setTransactions([]);
    setFds([]);
    setRds([]);
    setInsurances([]);
    setWatchlist([]);
    setSchemeDetailsMap({});
    showToast('All wealth records cleared', 'info');
  };

  const loadSampleData = () => {
    setTransactions(INITIAL_SAMPLE_TRANSACTIONS);
    setFds(INITIAL_FDS);
    setRds(INITIAL_RDS);
    setInsurances(INITIAL_INSURANCES);
    saveTransactionsToDB(INITIAL_SAMPLE_TRANSACTIONS);
    saveFDsToDB(INITIAL_FDS);
    saveRDsToDB(INITIAL_RDS);
    saveInsurancesToDB(INITIAL_INSURANCES);
    showToast('Sample wealth portfolio restored!');
  };

  const exportData = async (customPassphrase = null) => {
    const payload = { accounts, transactions, fds, rds, insurances, watchlist };
    const rawJson = JSON.stringify(payload, null, 2);

    let finalContent = rawJson;
    let isEncryptedFile = false;

    // Handle React SyntheticEvent objects when passed from onClick={exportData}
    let pass = (typeof customPassphrase === 'string')
      ? customPassphrase
      : window.prompt("Security Lock: Enter an Encryption Password to secure your backup file (Or leave empty for standard unencrypted JSON):");

    if (pass && typeof pass === 'string' && pass.trim()) {
      try {
        finalContent = await encryptData(rawJson, pass.trim());
        isEncryptedFile = true;
        showToast('Backup encrypted with AES-256!', 'success');
      } catch (err) {
        showToast('Encryption failed: ' + err.message, 'error');
        return;
      }
    }

    // Use Blob and URL.createObjectURL to ensure Android Chrome saves file with exact .json extension
    const blob = new Blob([finalContent], { type: 'application/json' });
    const blobUrl = URL.createObjectURL(blob);

    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", blobUrl);
    const prefix = isEncryptedFile ? 'Encrypted_Wealth_Portfolio' : 'Wealth_Portfolio_Backup';
    const filename = `${prefix}_${new Date().toISOString().split('T')[0]}.json`;
    downloadAnchor.setAttribute("download", filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();

    setTimeout(() => {
      downloadAnchor.remove();
      URL.revokeObjectURL(blobUrl);
    }, 1000);
    
    if (!isEncryptedFile) {
      showToast('Standard unencrypted portfolio backup exported');
    }
  };

  const importData = async (fileInputData, customPassphrase = null) => {
    let jsonContent = fileInputData;
    const initialPass = (typeof customPassphrase === 'string') ? customPassphrase : null;

    // Handle string inputs (parse JSON or decrypt)
    if (typeof fileInputData === 'string') {
      try {
        const parsedObj = JSON.parse(fileInputData);
        if (parsedObj && parsedObj.isEncrypted) {
          const pass = initialPass !== null
            ? initialPass
            : window.prompt("Encrypted File Detected: Enter Decryption Key / Password:");

          if (!pass || typeof pass !== 'string' || !pass.trim()) {
            showToast('Decryption cancelled', 'info');
            return;
          }

          const decryptedStr = await decryptData(fileInputData, pass.trim());
          jsonContent = JSON.parse(decryptedStr);
          showToast('File decrypted successfully!', 'success');
        } else {
          jsonContent = parsedObj;
        }
      } catch (err) {
        showToast('Import Error: ' + err.message, 'error');
        return;
      }
    } else if (fileInputData && fileInputData.isEncrypted) {
      const pass = initialPass !== null
        ? initialPass
        : window.prompt("Encrypted File Detected: Enter Decryption Key / Password:");

      if (!pass || typeof pass !== 'string' || !pass.trim()) {
        showToast('Decryption cancelled', 'info');
        return;
      }

      try {
        const decryptedStr = await decryptData(fileInputData, pass.trim());
        jsonContent = JSON.parse(decryptedStr);
        showToast('File decrypted successfully!', 'success');
      } catch (err) {
        showToast('Decryption Failed: ' + err.message, 'error');
        return;
      }
    }

    if (!jsonContent) {
      showToast('Empty or invalid file content', 'error');
      return;
    }

    // Unwrap nested wrappers if present (e.g. jsonContent.data or jsonContent.portfolio)
    let payload = jsonContent;
    if (jsonContent.data && typeof jsonContent.data === 'object' && !Array.isArray(jsonContent.data)) {
      payload = jsonContent.data;
    } else if (jsonContent.portfolio && typeof jsonContent.portfolio === 'object' && !Array.isArray(jsonContent.portfolio)) {
      payload = jsonContent.portfolio;
    }

    let importedTxCount = 0;
    let importedFDCount = 0;
    let importedRDCount = 0;
    let importedInsCount = 0;
    let importedAccCount = 0;
    let importedWlCount = 0;

    // Case 1: Direct Array of Transactions (Legacy Export Format)
    if (Array.isArray(payload)) {
      const validTxs = normalizeImportedTransactions(payload);
      if (validTxs.length > 0) {
        setTransactions(validTxs);
        saveTransactionsToDB(validTxs);
        importedTxCount = validTxs.length;
      }
    } else if (typeof payload === 'object') {
      // Case 2: Standard Object Backup
      const backupTxs = Array.isArray(payload.transactions)
        ? payload.transactions
        : Array.isArray(payload.allTransactions) ? payload.allTransactions : null;
      if (backupTxs) {
        const validTxs = normalizeImportedTransactions(backupTxs);
        setTransactions(validTxs);
        saveTransactionsToDB(validTxs);
        importedTxCount = validTxs.length;
      }

      if (Array.isArray(payload.fds)) {
        setFds(payload.fds);
        saveFDsToDB(payload.fds);
        importedFDCount = payload.fds.length;
      }

      if (Array.isArray(payload.rds)) {
        setRds(payload.rds);
        saveRDsToDB(payload.rds);
        importedRDCount = payload.rds.length;
      }

      if (Array.isArray(payload.insurances)) {
        setInsurances(payload.insurances);
        saveInsurancesToDB(payload.insurances);
        importedInsCount = payload.insurances.length;
      }

      if (Array.isArray(payload.watchlist)) {
        setWatchlist(payload.watchlist);
        saveWatchlistToDB(payload.watchlist);
        importedWlCount = payload.watchlist.length;
      }

      if (Array.isArray(payload.accounts) && payload.accounts.length > 0) {
        setAccounts(payload.accounts);
        saveAccountsToDB(payload.accounts);
        importedAccCount = payload.accounts.length;
      }
    }

    // Auto-recover missing referenced master accounts if old transactions reference account IDs not in state
    const allImportedItems = [
      ...(Array.isArray(payload.transactions) ? payload.transactions : Array.isArray(payload) ? payload : []),
      ...(Array.isArray(payload.fds) ? payload.fds : []),
      ...(Array.isArray(payload.rds) ? payload.rds : []),
      ...(Array.isArray(payload.insurances) ? payload.insurances : [])
    ];

    const referencedAccIds = new Set(allImportedItems.map(i => i.accountId).filter(Boolean));
    if (referencedAccIds.size > 0) {
      setAccounts(prevAccounts => {
        let updated = [...prevAccounts];
        let hasChanges = false;
        referencedAccIds.forEach(accId => {
          if (accId !== 'acc_all' && !updated.some(a => a.id === accId)) {
            let label = accId.replace(/^acc_/, '').toUpperCase();
            updated.push({
              id: accId,
              name: `${label} Account`,
              broker: label,
              isDefault: false
            });
            hasChanges = true;
          }
        });
        if (hasChanges) {
          saveAccountsToDB(updated);
        }
        return updated;
      });
    }

    const totalImported = importedTxCount + importedFDCount + importedRDCount + importedInsCount + importedWlCount;
    if (totalImported > 0 || importedAccCount > 0) {
      showToast(`Successfully imported ${totalImported} wealth records (${importedTxCount} Txs, ${importedFDCount} FDs, ${importedRDCount} RDs, ${importedInsCount} Insurances, ${importedWlCount} Watchlists)`, 'success');
    } else {
      showToast('No valid transactions or wealth records found in backup file', 'error');
    }
  };

  return (
    <PortfolioContext.Provider
      value={{
        accounts,
        activeAccountId,
        setActiveAccountId,
        selectedAccountIds,
        setSelectedAccountIds,
        toggleAccountSelection,
        entityFilter,
        setEntityFilter,
        addAccount,
        editAccount,
        deleteAccount,
        transactions: filteredTransactions,
        allTransactions: transactions,
        fds: filteredFds,
        rds: filteredRds,
        insurances: filteredInsurances,
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        toggleWatchlist,
        isWatchlisted,
        upcomingAlerts,
        globalWealthSummary,
        addTransaction,
        bulkAddTransactions,
        editTransaction,
        deleteTransaction,
        addFD,
        editFD,
        deleteFD,
        addRD,
        editRD,
        deleteRD,
        addInsurance,
        editInsurance,
        deleteInsurance,
        holdings,
        exitedHoldings,
        summary,
        schemeDetailsMap,
        lastSyncedAt,
        loadingDetails,
        isSyncing,
        isOffline,
        selectedSchemeCode,
        setSelectedSchemeCode,
        activeTab,
        setActiveTab,
        toastMessage,
        showToast,
        syncLiveData,
        startSync,
        syncModalOpen,
        setSyncModalOpen,
        syncProgress,
        syncPromptStats,
        clearAllData,
        loadSampleData,
        exportData,
        importData
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error('usePortfolio must be used within PortfolioProvider');
  return context;
}
