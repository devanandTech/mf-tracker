import React, { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import ExcelExportModal from './ExcelExportModal.jsx';
import {
  Building2,
  Plus,
  Edit3,
  Trash2,
  Database,
  Download,
  Upload,
  FileSpreadsheet
} from 'lucide-react';

export default function SettingsMasters() {
  const {
    accounts,
    addAccount,
    editAccount,
    deleteAccount,
    allTransactions,
    fds,
    rds,
    insurances,
    clearAllData,
    exportData,
    importData
  } = usePortfolio();

  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editBroker, setEditBroker] = useState('');

  const [newAccName, setNewAccName] = useState('');
  const [newAccBroker, setNewAccBroker] = useState('');

  const handleStartEdit = (acc) => {
    setEditingId(acc.id);
    setEditName(acc.name);
    setEditBroker(acc.broker || '');
  };

  const handleSaveEdit = (id) => {
    if (!editName.trim()) return;
    editAccount(id, editName.trim(), editBroker.trim() || 'Custom');
    setEditingId(null);
  };

  const handleAddAccount = (e) => {
    e.preventDefault();
    if (!newAccName.trim()) return;
    addAccount(newAccName.trim(), newAccBroker.trim() || 'Custom');
    setNewAccName('');
    setNewAccBroker('');
  };

  const handleDeleteAccount = (acc) => {
    if (window.confirm(`Are you sure you want to delete master account "${acc.name}"? All transactions and records linked to this account will be affected.`)) {
      deleteAccount(acc.id);
    }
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
    <div className="space-y-3 sm:space-y-4">

      {/* 1. Compact Groww-Style Header + Quick Exports */}
      <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-white">Settings &amp; Accounts</h2>
          <p className="text-[11px] text-[#8B94A5] mt-0.5">
            Manage broker accounts, local IndexedDB data, and backups
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsExcelModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#00D09C]/12 hover:bg-[#00D09C]/20 border border-[#00D09C]/30 text-[#00D09C] rounded-xl text-xs font-bold active-press"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel (.CSV)</span>
          </button>

          <button
            onClick={exportData}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-slate-200 rounded-xl text-xs font-bold active-press"
          >
            <Download className="w-3.5 h-3.5 text-[#00D09C]" />
            <span>Backup JSON</span>
          </button>
        </div>
      </div>

      {/* 2. Master Portfolio Accounts */}
      <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#00D09C]" />
            Portfolio Accounts <span className="text-xs font-mono text-[#8B94A5]">({accounts.length})</span>
          </h3>
        </div>

        {/* Inline Add Account Row */}
        <form onSubmit={handleAddAccount} className="p-3 border-b border-white/[0.07] bg-white/[0.02] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="text"
            required
            placeholder="Account name (e.g. Zerodha Coin)"
            value={newAccName}
            onChange={(e) => setNewAccName(e.target.value)}
            className="flex-1 px-3 py-1.5 bg-[#0F1115] border border-white/10 rounded-xl text-xs text-slate-100 placeholder-[#8B94A5] focus:outline-none focus:border-[#00D09C]"
          />
          <input
            type="text"
            placeholder="Broker / Bank (optional)"
            value={newAccBroker}
            onChange={(e) => setNewAccBroker(e.target.value)}
            className="sm:w-44 px-3 py-1.5 bg-[#0F1115] border border-white/10 rounded-xl text-xs text-slate-100 placeholder-[#8B94A5] focus:outline-none focus:border-[#00D09C]"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 bg-[#00D09C] hover:bg-[#00b88a] text-[#042F2E] font-extrabold rounded-xl active-press text-xs flex items-center justify-center gap-1 flex-shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {/* Hairline-Divided Accounts List */}
        <div className="divide-y divide-white/[0.07]">
          {accounts.map(acc => (
            <div key={acc.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors">
              {editingId === acc.id ? (
                <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-[#0F1115] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00D09C]"
                  />
                  <input
                    type="text"
                    placeholder="Broker"
                    value={editBroker}
                    onChange={(e) => setEditBroker(e.target.value)}
                    className="sm:w-40 px-3 py-1.5 bg-[#0F1115] border border-white/10 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-[#00D09C]"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSaveEdit(acc.id)}
                      className="px-3 py-1.5 bg-[#00D09C] text-[#042F2E] font-bold rounded-lg text-xs"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-2.5 py-1.5 bg-white/[0.06] text-slate-300 rounded-lg text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-white/[0.07] text-[#00D09C] flex items-center justify-center text-xs font-extrabold flex-shrink-0">
                      {(acc.name || 'A').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-100 text-[13px] truncate">{acc.name}</span>
                        {acc.isDefault && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#00D09C]/12 text-[#00D09C]">
                            Default
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#8B94A5] block truncate">{acc.broker || 'Custom'}</span>
                    </div>
                  </div>

                  {acc.id !== 'acc_all' && (
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => handleStartEdit(acc)}
                        title="Edit Account"
                        className="p-1.5 rounded-lg text-[#8B94A5] hover:text-white hover:bg-white/[0.06] transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {!acc.isDefault && (
                        <button
                          onClick={() => handleDeleteAccount(acc)}
                          title="Delete Account"
                          className="p-1.5 rounded-lg text-[#8B94A5] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 3. Storage Metrics & Data Actions */}
      <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-[#00D09C]" /> Local Storage (IndexedDB)
          </h3>
        </div>

        <div className="grid grid-cols-4 divide-x divide-white/[0.07] text-center py-3 font-mono">
          <div>
            <span className="text-[10px] font-sans text-[#8B94A5] block">MF Orders</span>
            <span className="text-sm sm:text-base font-extrabold text-[#00D09C]">{allTransactions.length}</span>
          </div>
          <div>
            <span className="text-[10px] font-sans text-[#8B94A5] block">FDs</span>
            <span className="text-sm sm:text-base font-extrabold text-cyan-300">{fds.length}</span>
          </div>
          <div>
            <span className="text-[10px] font-sans text-[#8B94A5] block">RDs</span>
            <span className="text-sm sm:text-base font-extrabold text-amber-300">{rds.length}</span>
          </div>
          <div>
            <span className="text-[10px] font-sans text-[#8B94A5] block">Policies</span>
            <span className="text-sm sm:text-base font-extrabold text-teal-300">{insurances.length}</span>
          </div>
        </div>

        <div className="px-3.5 py-3 border-t border-white/[0.07] flex items-center justify-between gap-2 flex-wrap">
          <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-slate-200 rounded-xl text-xs font-bold cursor-pointer active-press">
            <Upload className="w-3.5 h-3.5 text-[#00D09C]" />
            <span>Restore JSON</span>
            <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
          </label>

          <button
            onClick={() => { if (confirm('Are you sure you want to clear all portfolio data?')) clearAllData(); }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 rounded-xl text-xs font-bold active-press"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All Data</span>
          </button>
        </div>
      </div>

      {/* Excel Export Modal */}
      <ExcelExportModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
      />

    </div>
  );
}
