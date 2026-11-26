import React, { useState, useRef } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { parseDDMMYYYY, toInputDateFormat } from '../utils/dateUtils.js';
import { transactionsToCSV, parseTransactionsCSV } from '../utils/csvUtils.js';
import {
  Search,
  Edit2,
  Trash2,
  Tag,
  Download,
  Upload
} from 'lucide-react';

export default function TransactionList({ onEditTx }) {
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
    <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl overflow-hidden">

      {/* Uncluttered 2-Row Header: Search + CSV on Row 1, Type + Sort on Row 2 */}
      <div className="p-3 border-b border-white/[0.07] space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8B94A5]" />
            <input
              type="text"
              placeholder="Search orders..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[#0F1115] border border-white/10 rounded-xl text-xs text-slate-100 placeholder-[#8B94A5] focus:outline-none focus:border-[#00D09C]"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            title="Export orders as CSV"
            className="px-2.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 border border-white/10 text-[11px] font-bold flex items-center gap-1 flex-shrink-0 active-press"
          >
            <Download className="w-3.5 h-3.5 text-[#00D09C]" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Bulk update existing (by id) & insert new orders from CSV"
            className="px-2.5 py-1.5 rounded-xl bg-[#00D09C]/12 hover:bg-[#00D09C]/20 text-[#00D09C] border border-[#00D09C]/30 text-[11px] font-bold flex items-center gap-1 flex-shrink-0 active-press"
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

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1">
            {[
              { id: 'ALL', label: `All (${filteredTxs.length})` },
              { id: 'BUY', label: 'Buys' },
              { id: 'SELL', label: 'Redeems' }
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setTypeFilter(t.id)}
                className={`px-2.5 py-1 rounded-full font-bold transition-colors ${
                  typeFilter === t.id
                    ? 'bg-[#00D09C] text-[#042F2E]'
                    : 'text-[#8B94A5] hover:text-white bg-white/[0.04]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-[#0F1115] border border-white/10 rounded-lg px-2 py-1 text-[11px] text-slate-300 focus:outline-none"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="amount_desc">Highest Amount</option>
          </select>
        </div>
      </div>

      {/* MOBILE FLAT LIST (< 640px) */}
      <div className="divide-y divide-white/[0.07] sm:hidden">
        {filteredTxs.length === 0 ? (
          <div className="p-8 text-center text-[#8B94A5] text-xs">
            No orders found.
          </div>
        ) : (
          filteredTxs.map((tx) => (
            <div key={tx.id} className="px-3.5 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                    tx.type === 'SELL' ? 'bg-rose-500/15 text-rose-400' : 'bg-[#00D09C]/15 text-[#00D09C]'
                  }`}>
                    {tx.type}
                  </span>
                  <span className="text-[10px] font-mono text-[#8B94A5]">{tx.date}</span>
                </div>
                <h4 className="text-[12.5px] font-semibold text-slate-100 truncate mt-1">{tx.schemeName}</h4>
                <div className="text-[10.5px] font-mono text-[#8B94A5] mt-0.5">
                  {parseFloat(tx.units).toFixed(3)}u @ ₹{parseFloat(tx.nav).toFixed(2)}
                </div>
                {tx.notes && (
                  <div className="text-[10px] text-amber-300/90 flex items-center gap-1 mt-0.5">
                    <Tag className="w-2.5 h-2.5" /> {tx.notes}
                  </div>
                )}
              </div>

              <div className="text-right flex-shrink-0">
                <div className="text-[13px] font-bold font-mono text-white">₹{Math.round(tx.amount).toLocaleString('en-IN')}</div>
                <div className="flex items-center justify-end gap-2 mt-1.5">
                  <button
                    onClick={() => onEditTx(tx)}
                    className="p-1 rounded text-[#8B94A5] hover:text-white"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Delete ${tx.type} transaction for ${tx.schemeName}?`)) {
                        deleteTransaction(tx.id);
                      }
                    }}
                    className="p-1 rounded text-[#8B94A5] hover:text-rose-400"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* DESKTOP TABLE (≥ 640px) */}
      <div className="hidden sm:block overflow-x-auto">
        {filteredTxs.length === 0 ? (
          <div className="p-10 text-center text-[#8B94A5] text-xs">
            No orders found.
          </div>
        ) : (
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-white/[0.02] text-[#8B94A5] uppercase font-semibold text-[10px] border-b border-white/[0.07]">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Scheme Name</th>
                <th className="py-3 px-3 text-center">Type</th>
                <th className="py-3 px-3 text-right">NAV</th>
                <th className="py-3 px-3 text-right">Units</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredTxs.map((tx) => (
                <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-4 font-mono text-[#8B94A5] whitespace-nowrap">{tx.date}</td>
                  <td className="py-3 px-4 font-semibold text-slate-100 max-w-xs">
                    <div className="truncate">{tx.schemeName}</div>
                    <div className="text-[10px] text-[#8B94A5] font-mono">#{tx.schemeCode}</div>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      tx.type === 'SELL'
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-[#00D09C]/15 text-[#00D09C]'
                    }`}>
                      {tx.type}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-200">₹{parseFloat(tx.nav).toFixed(2)}</td>
                  <td className="py-3 px-3 text-right font-mono text-slate-300">{parseFloat(tx.units).toFixed(3)}</td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-white">₹{Math.round(tx.amount).toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4 text-[#8B94A5] max-w-xs truncate">{tx.notes || '—'}</td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => onEditTx(tx)} className="p-1.5 rounded-lg text-[#8B94A5] hover:text-white hover:bg-white/[0.06]">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete ${tx.type} transaction for ${tx.schemeName}?`)) {
                            deleteTransaction(tx.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-[#8B94A5] hover:text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
}
