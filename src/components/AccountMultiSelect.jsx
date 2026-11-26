import React, { useState, useRef, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { ChevronDown, Check } from 'lucide-react';

/**
 * Compact multi-select dropdown for filtering by one or more portfolio accounts
 */
export default function AccountMultiSelect({ className = '', buttonClassName = '' }) {
  const { accounts, selectedAccountIds, toggleAccountSelection } = usePortfolio();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const realAccounts = accounts.filter(a => a.id !== 'acc_all');
  const isAllSelected = selectedAccountIds.length === 0;

  let displayLabel = 'All Accounts';
  if (selectedAccountIds.length === 1) {
    displayLabel = realAccounts.find(a => a.id === selectedAccountIds[0])?.name || '1 Account';
  } else if (selectedAccountIds.length === 2) {
    const names = selectedAccountIds
      .map(id => realAccounts.find(a => a.id === id)?.name)
      .filter(Boolean);
    displayLabel = names.length > 0 ? names.join(', ') : '2 Accounts';
  } else if (selectedAccountIds.length > 2) {
    displayLabel = `${selectedAccountIds.length} Accounts`;
  }

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`w-full flex items-center justify-between gap-1.5 text-left focus:outline-none ${buttonClassName}`}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-52 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 divide-y divide-slate-800">
          <button
            type="button"
            onClick={() => toggleAccountSelection('acc_all')}
            className="w-full px-3 py-2 text-left hover:bg-slate-800 transition-colors flex items-center justify-between gap-2 text-xs"
          >
            <span className={`font-bold ${isAllSelected ? 'text-emerald-400' : 'text-slate-200'}`}>
              All Accounts
            </span>
            <span className={`w-4 h-4 rounded border flex items-center justify-center ${
              isAllSelected ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'border-slate-600'
            }`}>
              {isAllSelected && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
          </button>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-800/60">
            {realAccounts.map(acc => {
              const checked = selectedAccountIds.includes(acc.id);
              return (
                <button
                  type="button"
                  key={acc.id}
                  onClick={() => toggleAccountSelection(acc.id)}
                  className="w-full px-3 py-2 text-left hover:bg-slate-800 transition-colors flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className={`font-semibold truncate ${checked ? 'text-emerald-300' : 'text-slate-200'}`}>
                      {acc.name}
                    </div>
                    {acc.broker && (
                      <div className="text-[9px] text-slate-500 truncate">{acc.broker}</div>
                    )}
                  </div>
                  <span className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                    checked ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'border-slate-600'
                  }`}>
                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
