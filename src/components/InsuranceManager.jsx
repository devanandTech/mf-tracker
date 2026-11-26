import React, { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { get15DayAlertStatus } from '../utils/interestUtils.js';
import { numberToWordsINR } from '../utils/numberUtils.js';
import {
  ShieldCheck,
  PlusCircle,
  AlertTriangle,
  Calendar,
  Trash2,
  Edit3,
  Building2,
  ShieldAlert
} from 'lucide-react';

export default function InsuranceManager() {
  const { insurances, addInsurance, editInsurance, deleteInsurance, accounts, activeAccountId } = usePortfolio();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(null);

  const firstAccId = accounts.find(a => a.id !== 'acc_all')?.id || 'acc_all';

  // Form state
  const [accountId, setAccountId] = useState(activeAccountId !== 'acc_all' ? activeAccountId : firstAccId);
  const [policyName, setPolicyName] = useState('');
  const [provider, setProvider] = useState('');
  const [policyType, setPolicyType] = useState('Health');
  const [policyNumber, setPolicyNumber] = useState('');
  const [sumAssured, setSumAssured] = useState('');
  const [premiumAmount, setPremiumAmount] = useState('');
  const [premiumFrequency, setPremiumFrequency] = useState('Yearly');
  const [nextDueDate, setNextDueDate] = useState('');
  const [notes, setNotes] = useState('');

  const handleOpenAdd = () => {
    setEditingPolicy(null);
    setAccountId(activeAccountId !== 'acc_all' ? activeAccountId : firstAccId);
    setPolicyName('');
    setProvider('');
    setPolicyType('Health');
    setPolicyNumber('');
    setSumAssured('');
    setPremiumAmount('');
    setPremiumFrequency('3-Yearly (3 Years Direct)');
    setNextDueDate('');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleEdit = (p) => {
    setEditingPolicy(p);
    setAccountId(p.accountId || (activeAccountId !== 'acc_all' ? activeAccountId : 'acc_groww'));
    setPolicyName(p.policyName || '');
    setProvider(p.provider || '');
    setPolicyType(p.policyType || 'Health');
    setPolicyNumber(p.policyNumber || '');
    setSumAssured(String(p.sumAssured || ''));
    setPremiumAmount(String(p.premiumAmount || ''));
    setPremiumFrequency(p.premiumFrequency || 'Yearly');
    setNextDueDate(p.nextDueDate || '');
    setNotes(p.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!policyName.trim() || !provider.trim() || !premiumAmount) {
      alert('Please enter Policy Name, Provider, and Premium Amount');
      return;
    }

    const payload = {
      accountId,
      policyName: policyName.trim(),
      provider: provider.trim(),
      policyType,
      policyNumber: policyNumber.trim(),
      sumAssured: parseFloat(sumAssured || 0),
      premiumAmount: parseFloat(premiumAmount || 0),
      premiumFrequency,
      nextDueDate,
      notes: notes.trim()
    };

    if (editingPolicy) {
      editInsurance({ ...editingPolicy, ...payload });
    } else {
      addInsurance(payload);
    }
    setIsModalOpen(false);
  };

  const totalSumAssured = insurances.reduce((acc, p) => acc + parseFloat(p.sumAssured || 0), 0);
  
  // Calculate normalized annual recurring premium based on frequency (including 3-Year & 2-Year policies!)
  const totalAnnualPremiums = insurances.reduce((acc, p) => {
    const amt = parseFloat(p.premiumAmount || 0);
    const freq = p.premiumFrequency || 'Yearly';
    if (freq.includes('3-Year') || freq.includes('3 Years')) return acc + (amt / 3);
    if (freq.includes('2-Year') || freq.includes('2 Years')) return acc + (amt / 2);
    if (freq.includes('Half-Yearly')) return acc + (amt * 2);
    if (freq.includes('Quarterly')) return acc + (amt * 4);
    if (freq.includes('Monthly')) return acc + (amt * 12);
    if (freq.includes('Single') || freq.includes('One-Time')) return acc;
    return acc + amt; // Default Yearly
  }, 0);

  return (
    <div className="space-y-3 sm:space-y-4">
      
      {/* Unified Groww-Style Protection Summary */}
      <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/[0.07]">
          <div>
            <span className="text-[11px] font-medium text-slate-400 block">
              Total Coverage ({insurances.length} Policies)
            </span>
            <div className="text-xl sm:text-2xl font-extrabold font-mono text-white tracking-tight mt-0.5">
              ₹{Math.round(totalSumAssured).toLocaleString('en-IN')}
            </div>
          </div>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1 px-3 py-1.5 bg-[#00D09C] hover:bg-[#00b88a] text-[#042F2E] font-extrabold rounded-xl text-xs active-press flex-shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>+ Policy</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2.5 text-left">
          <div>
            <span className="text-[10px] text-slate-400 block">Annualized Premium</span>
            <span className="text-xs sm:text-sm font-bold font-mono text-amber-300">
              ₹{Math.round(totalAnnualPremiums).toLocaleString('en-IN')}/yr
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block">Active Policies</span>
            <span className="text-xs sm:text-sm font-bold font-mono text-[#00D09C]">
              {insurances.length}
            </span>
          </div>
        </div>
      </div>

      {/* Policies List */}
      <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#00D09C]" /> Managed Policies ({insurances.length})
          </h3>
          <button onClick={handleOpenAdd} className="text-[11px] text-[#00D09C] font-bold hover:underline">
            + New Policy
          </button>
        </div>

        <div className="divide-y divide-white/[0.07]">
          {insurances.length === 0 ? (
            <div className="py-8 px-4 text-center text-slate-500 text-xs">
              No insurance policies recorded. Click "+ Policy" to track health, term, or life policies.
            </div>
          ) : (
            insurances.map(p => {
              const alertStatus = get15DayAlertStatus(p.nextDueDate);
              const accountObj = accounts.find(a => a.id === p.accountId);
              return (
                <div key={p.id} className="px-3.5 py-3 space-y-2 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 flex-wrap">
                        <span className="font-bold text-[#00D09C]">{p.policyType || 'Policy'}</span>
                        <span>• {p.provider}</span>
                        {accountObj && <span>• {accountObj.name}</span>}
                        {p.policyNumber && <span className="font-mono text-slate-500">#{p.policyNumber}</span>}
                      </div>
                      <h4 className="text-[13px] font-bold text-slate-100 truncate mt-0.5">{p.policyName}</h4>
                    </div>

                    <div className="text-right font-mono flex-shrink-0">
                      <div className="text-[13px] font-bold text-white">₹{Math.round(p.sumAssured || 0).toLocaleString('en-IN')}</div>
                      <div className="text-[10px] font-semibold text-amber-300">
                        ₹{Math.round(p.premiumAmount || 0).toLocaleString('en-IN')} ({p.premiumFrequency})
                      </div>
                    </div>
                  </div>

                  {alertStatus.isWithin15Days && (
                    <div className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-between border ${
                      alertStatus.isMatured
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}>
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {alertStatus.isMatured ? 'PREMIUM OVERDUE!' : `Renewal Due in ${alertStatus.daysLeft} days`}
                      </span>
                      <span className="text-[10px]">Due {p.nextDueDate}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span className="font-mono">Next Due: <strong className="text-slate-200">{p.nextDueDate || 'N/A'}</strong></span>
                    <div className="flex items-center gap-3">
                      <button onClick={() => handleEdit(p)} className="text-slate-400 hover:text-white font-semibold flex items-center gap-1">
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button onClick={() => deleteInsurance(p.id)} className="text-rose-400 hover:underline font-semibold flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Del
                      </button>
                    </div>
                  </div>

                  {p.notes && <p className="text-[10px] text-slate-500 italic">"{p.notes}"</p>}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add / Edit Policy Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm pt-safe pb-safe overflow-y-auto">
          <div className="w-full max-w-md bg-[#171A20] border border-white/10 rounded-2xl overflow-hidden shadow-2xl my-auto">
            <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#00D09C]" /> {editingPolicy ? 'Edit Insurance Policy' : 'Add Insurance Policy'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 text-xs font-bold">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Master Account</label>
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-200"
                >
                  {accounts.filter(a => a.id !== 'acc_all').map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Policy Title / Name <span className="text-rose-400">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HDFC Optima Secure Health (3 Years)"
                  value={policyName}
                  onChange={(e) => setPolicyName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Insurer / Provider <span className="text-rose-400">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HDFC Ergo, Niva Bupa, Star Health"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Policy Type</label>
                  <select
                    value={policyType}
                    onChange={(e) => setPolicyType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-semibold"
                  >
                    <option value="Health">Health Insurance</option>
                    <option value="Term">Term Life</option>
                    <option value="Life">Life Insurance (ULIP/Endowment)</option>
                    <option value="Vehicle">Vehicle Insurance</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Sum Assured (Cover ₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 1000000"
                    value={sumAssured}
                    onChange={(e) => setSumAssured(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono"
                  />
                  {sumAssured && parseFloat(sumAssured) > 0 && (
                    <span className="text-[10px] text-teal-300 font-semibold mt-1 block font-mono">
                      {numberToWordsINR(sumAssured)}
                    </span>
                  )}
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Premium Amount (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 35000"
                    value={premiumAmount}
                    onChange={(e) => setPremiumAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono"
                  />
                  {premiumAmount && parseFloat(premiumAmount) > 0 && (
                    <span className="text-[10px] text-amber-300 font-semibold mt-1 block font-mono">
                      {numberToWordsINR(premiumAmount)}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Premium Payment Cycle</label>
                  <select
                    value={premiumFrequency}
                    onChange={(e) => setPremiumFrequency(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-semibold"
                  >
                    <option value="3-Yearly (3 Years Direct)">3-Yearly (3 Years Direct)</option>
                    <option value="2-Yearly (2 Years Direct)">2-Yearly (2 Years Direct)</option>
                    <option value="Yearly">Yearly (Annual)</option>
                    <option value="Half-Yearly">Half-Yearly (6 Months)</option>
                    <option value="Quarterly">Quarterly (3 Months)</option>
                    <option value="Monthly">Monthly (1 Month)</option>
                    <option value="Single Premium / One-Time">Single Premium / One-Time</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Next Premium / Renewal Due Date</label>
                  <input
                    type="date"
                    required
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-teal-500 text-slate-950 font-bold rounded-xl">Save Policy</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
