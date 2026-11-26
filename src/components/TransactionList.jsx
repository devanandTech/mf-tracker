import React, { useState, useRef } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { parseDDMMYYYY, toInputDateFormat } from '../utils/dateUtils.js';
import { transactionsToCSV, parseTransactionsCSV } from '../utils/csvUtils.js';
import {
  ListOrdered,
  Search,
  Filter,
  PlusCircle,
  Edit2,
  Trash2,
  Tag,
  Download,
  Upload
} from 'lucide-react';

export default function TransactionList({ onOpenAddTx, onEditTx }) {
  const {
    transactions,
    deleteTransaction,
    bulkAddTransactions,
    accounts,
    activeAccountId,
    showToast
  } = usePortfolio();

  const fileInputRef = useRef(null);

  const [searchFilter, setSearchFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('date_desc');

  const filteredTxs = transactions.filter(tx => {
    const matchesSearch = !searchFilter || (tx.schemeName || '').toLowerCase().includes(searchFilter.toLowerCase());
    const matchesType = typeFilter === 'ALL' || (typeFilter === 'BUY' ? tx.type !== 'SELL' : tx.type === 'SELL');
    return matchesSearch && matchesType;
  }).sort((a, b) => {
    if (sortBy === 'date_desc') {
      const da = parseDDMMYYYY(a.date) || new Date(0);
      const db = parseDDMMYYYY(b.date) || new Date(0);
      return db - da;
    }
    if (sortBy === 'date_asc') {
      const da = parseDDMMYYYY(a.date) || new Date(0);
      const db = parseDDMMYYYY(b.date) || new Date(0);
      return da - db;
    }
    if (sortBy === 'amount_desc') return b.amount - a.amount;
    return 0;
  });

  const handleExportCSV = () => {
    if (filteredTxs.length === 0) {
      showToast('No orders to export', 'info');
      return;
    }
    const csv = transactionsToCSV(filteredTxs, accounts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mf-orders-${toInputDateFormat(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredTxs.length} order(s) to CSV`);
  };

  const handleImportCSV = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const defaultAccId = accounts.find(a => a.id !== 'acc_all')?.id || 'acc_all';
      const fallbackAcc = activeAccountId !== 'acc_all' ? activeAccountId : defaultAccId;
      const { validRows, errors } = parseTransactionsCSV(evt.target?.result, accounts, fallbackAcc);
      if (validRows.length === 0) {
        showToast(errors[0] || 'No valid rows found in CSV', 'error');
        return;
      }
      showToast(`Looking up historical NAVs for ${validRows.length} row(s)...`, 'info');
      const ok = await bulkAddTransactions(validRows);
      if (ok && errors.length > 0) {
        showToast(`Synced ${validRows.length} rows (${errors.length} skipped)`, 'info');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-2.5 sm:space-y-4">
      
      {/* Search, Filter & CSV Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-[#111622] border border-slate-800/90 rounded-2xl p-2.5 sm:p-3">
        
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Filter orders..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Filters & CSV Actions */}
        <div className="flex items-center justify-between sm:justify-start gap-1.5 flex-wrap">
          <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-xl border border-slate-800">
            {['ALL', 'BUY', 'SELL'].map(t => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-lg transition-colors active-press ${
                  typeFilter === t
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t === 'BUY' ? 'Buys' : t}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-2 py-1.5 text-[11px] text-slate-200 focus:outline-none"
          >
            <option value="date_desc">Newest</option>
            <option value="date_asc">Oldest</option>
            <option value="amount_desc">Highest ₹</option>
          </select>

          <button
            type="button"
            onClick={handleExportCSV}
            title="Export orders as CSV"
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-[11px] font-bold flex items-center gap-1 active-press"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Bulk update existing (by id) & insert new orders from CSV"
            className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1 active-press"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportCSV}
            className="hidden"
          />
        </div>

      </div>

      {/* MOBILE FLAT LIST VIEW (< 640px) */}
      <div className="bg-[#111622] border border-slate-800/90 rounded-2xl overflow-hidden divide-y divide-slate-800/70 sm:hidden">
        {filteredTxs.length === 0 ? (
          <div className="p-6 text-center text-slate-500 text-xs">
            No transactions found.
          </div>
        ) : (
          filteredTxs.map((tx) => (
            <div key={tx.id} className="px-3.5 py-2.5 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h4 className="text-[13px] font-semibold text-slate-100 truncate">{tx.schemeName}</h4>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 mt-0.5">
                    <span>{tx.date}</span>
                    <span>•</span>
                    <span className={tx.type === 'SELL' ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>{tx.type}</span>
                    <span>•</span>
                    <span>{parseFloat(tx.units).toFixed(3)}u @ ₹{parseFloat(tx.nav).toFixed(2)}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 font-mono">
                  <div className="text-[13px] font-bold text-white">₹{Math.round(tx.amount).toLocaleString('en-IN')}</div>
                  <div className="flex items-center justify-end gap-2 mt-0.5">
                    <button
                      onClick={() => onEditTx(tx)}
                      className="text-[10px] font-semibold text-slate-400 hover:text-white"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete ${tx.type} transaction for ${tx.schemeName}?`)) {
                          deleteTransaction(tx.id);
                        }
                      }}
                      className="text-[10px] font-semibold text-rose-400 hover:underline"
                    >
                      Del
                    </button>
                  </div>
                </div>
              </div>

              {tx.notes && (
                <div className="text-[10px] text-amber-300/90 flex items-center gap-1">
                  <Tag className="w-2.5 h-2.5" /> {tx.notes}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* DESKTOP TABLE VIEW (≥ 640px) */}
      <div className="hidden sm:block bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900 uppercase font-semibold text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Scheme Name</th>
                <th className="py-3.5 px-3 text-center">Type</th>
                <th className="py-3.5 px-3 text-right">NAV (₹)</th>
                <th className="py-3.5 px-3 text-right">Units</th>
                <th className="py-3.5 px-3 text-right">Total Amount</th>
                <th className="py-3.5 px-4">Notes</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredTxs.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-800/50 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-slate-300">{tx.date}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-100 max-w-xs">
                    <div className="truncate">{tx.schemeName}</div>
                    <div className="text-[10px] text-slate-500 font-mono">Code: {tx.schemeCode}</div>
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      tx.type === 'SELL'
                        ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                        : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    }`}>
                      {tx.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-slate-200">₹{parseFloat(tx.nav).toFixed(2)}</td>
                  <td className="py-3.5 px-3 text-right font-mono text-cyan-400 font-medium">{parseFloat(tx.units).toFixed(3)}</td>
                  <td className="py-3.5 px-3 text-right font-mono font-bold text-white">₹{Math.round(tx.amount).toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-4 text-slate-400 max-w-xs truncate">{tx.notes || '-'}</td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => onEditTx(tx)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete ${tx.type} transaction for ${tx.schemeName}?`)) {
                            deleteTransaction(tx.id);
                          }
                        }}
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
  );
}
