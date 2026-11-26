import React, { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { calculateFDMaturity, calculateRDMaturity, calculateMaturityDate, get15DayAlertStatus } from '../utils/interestUtils.js';
import { numberToWordsINR } from '../utils/numberUtils.js';
import { toInputDateFormat } from '../utils/dateUtils.js';
import {
  Landmark,
  PlusCircle,
  PiggyBank,
  Calendar,
  AlertTriangle,
  Clock,
  Trash2,
  Edit3,
  CheckCircle2,
  RefreshCw,
  ArrowRightLeft
} from 'lucide-react';

export default function DepositManager() {
  const { fds, rds, addFD, editFD, deleteFD, addRD, editRD, deleteRD, accounts, activeAccountId } = usePortfolio();

  const [isFDModalOpen, setIsFDModalOpen] = useState(false);
  const [isRDModalOpen, setIsRDModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const firstAccId = accounts.find(a => a.id !== 'acc_all')?.id || 'acc_all';

  // Form states for FD
  const [fdAccountId, setFdAccountId] = useState(activeAccountId !== 'acc_all' ? activeAccountId : firstAccId);
  const [fdBankName, setFdBankName] = useState('');
  const [fdTitle, setFdTitle] = useState('');
  const [fdPrincipal, setFdPrincipal] = useState('');
  const [fdRate, setFdRate] = useState('');
  const [fdTenure, setFdTenure] = useState('');
  const [fdStartDate, setFdStartDate] = useState(() => toInputDateFormat(new Date()));
  const [fdPayoutFrequency, setFdPayoutFrequency] = useState('At Maturity'); // 'At Maturity' | 'Monthly' | 'Quarterly' | 'Yearly'
  const [fdMaturityAction, setFdMaturityAction] = useState('Auto-Renew (Principal + Interest)'); // 'Auto-Renew (Principal + Interest)' | 'Auto-Renew (Principal Only)' | 'Auto-Close & Credit to Account'
  const [fdNotes, setFdNotes] = useState('');

  // Form states for RD
  const [rdAccountId, setRdAccountId] = useState(activeAccountId !== 'acc_all' ? activeAccountId : firstAccId);
  const [rdBankName, setRdBankName] = useState('');
  const [rdTitle, setRdTitle] = useState('');
  const [rdInstallment, setRdInstallment] = useState('');
  const [rdRate, setRdRate] = useState('');
  const [rdTenure, setRdTenure] = useState('');
  const [rdStartDate, setRdStartDate] = useState(() => toInputDateFormat(new Date()));
  const [rdNotes, setRdNotes] = useState('');

  // Computed FD values
  const computedFDMaturityObj = calculateFDMaturity(fdPrincipal, fdRate, fdTenure, fdPayoutFrequency);
  const computedFDMaturityDate = calculateMaturityDate(fdStartDate, fdTenure);

  // Computed RD values
  const computedRDMaturityAmount = calculateRDMaturity(rdInstallment, rdRate, rdTenure);
  const computedRDMaturityDate = calculateMaturityDate(rdStartDate, rdTenure);

  const handleOpenAddFD = () => {
    setEditingItem(null);
    setFdAccountId(activeAccountId !== 'acc_all' ? activeAccountId : firstAccId);
    setFdBankName('');
    setFdTitle('');
    setFdPrincipal('');
    setFdRate('7.1');
    setFdTenure('12');
    setFdPayoutFrequency('At Maturity');
    setFdMaturityAction('Auto-Renew (Principal + Interest)');
    setFdNotes('');
    setIsFDModalOpen(true);
  };

  const handleEditFD = (f) => {
    setEditingItem(f);
    setFdAccountId(f.accountId || (activeAccountId !== 'acc_all' ? activeAccountId : firstAccId));
    setFdBankName(f.bankName || '');
    setFdTitle(f.title || '');
    setFdPrincipal(String(f.principalAmount || ''));
    setFdRate(String(f.interestRate || ''));
    setFdTenure(String(f.tenureMonths || ''));
    setFdStartDate(f.startDate || toInputDateFormat(new Date()));
    setFdPayoutFrequency(f.payoutFrequency || 'At Maturity');
    setFdMaturityAction(f.maturityAction || 'Auto-Renew (Principal + Interest)');
    setFdNotes(f.notes || '');
    setIsFDModalOpen(true);
  };

  const handleOpenAddRD = () => {
    setEditingItem(null);
    setRdAccountId(activeAccountId !== 'acc_all' ? activeAccountId : firstAccId);
    setRdBankName('');
    setRdTitle('');
    setRdInstallment('');
    setRdRate('6.8');
    setRdTenure('12');
    setRdNotes('');
    setIsRDModalOpen(true);
  };

  const handleEditRD = (r) => {
    setEditingItem(r);
    setRdAccountId(r.accountId);
    setRdBankName(r.bankName || '');
    setRdTitle(r.title || '');
    setRdInstallment(String(r.monthlyInstallment || ''));
    setRdRate(String(r.interestRate || ''));
    setRdTenure(String(r.tenureMonths || ''));
    setRdStartDate(r.startDate || toInputDateFormat(new Date()));
    setRdNotes(r.notes || '');
    setIsRDModalOpen(true);
  };

  const handleSaveFD = (e) => {
    e.preventDefault();
    if (!fdBankName.trim() || !fdTitle.trim() || !fdPrincipal) {
      alert('Please enter Bank Name, FD Title, and Principal Amount');
      return;
    }

    const payload = {
      accountId: fdAccountId,
      bankName: fdBankName.trim(),
      title: fdTitle.trim(),
      principalAmount: parseFloat(fdPrincipal),
      interestRate: parseFloat(fdRate || 0),
      tenureMonths: parseInt(fdTenure || 0, 10),
      startDate: fdStartDate,
      payoutFrequency: fdPayoutFrequency,
      maturityAction: fdMaturityAction,
      maturityDate: computedFDMaturityDate,
      maturityAmount: computedFDMaturityObj.maturityAmount,
      periodicPayout: computedFDMaturityObj.periodicPayout,
      totalInterestPaid: computedFDMaturityObj.totalInterestPaid,
      notes: fdNotes.trim()
    };

    if (editingItem) {
      editFD({ ...editingItem, ...payload });
    } else {
      addFD(payload);
    }
    setIsFDModalOpen(false);
  };

  const handleSaveRD = (e) => {
    e.preventDefault();
    if (!rdBankName.trim() || !rdTitle.trim() || !rdInstallment) {
      alert('Please enter Bank Name, RD Title, and Monthly Installment');
      return;
    }

    const totalDeposited = parseFloat(rdInstallment) * parseInt(rdTenure || 12, 10);

    const payload = {
      accountId: rdAccountId,
      bankName: rdBankName.trim(),
      title: rdTitle.trim(),
      monthlyInstallment: parseFloat(rdInstallment),
      totalDeposited,
      interestRate: parseFloat(rdRate || 0),
      tenureMonths: parseInt(rdTenure || 0, 10),
      startDate: rdStartDate,
      maturityDate: computedRDMaturityDate,
      maturityAmount: computedRDMaturityAmount,
      notes: rdNotes.trim()
    };

    if (editingItem) {
      editRD({ ...editingItem, ...payload });
    } else {
      addRD(payload);
    }
    setIsRDModalOpen(false);
  };

  const totalFDValuation = fds.reduce((acc, f) => acc + parseFloat(f.principalAmount || 0), 0);
  const totalFDMaturity = fds.reduce((acc, f) => acc + parseFloat(f.maturityAmount || 0), 0);
  const totalRDValuation = rds.reduce((acc, r) => acc + parseFloat(r.totalDeposited || 0), 0);

  return (
    <div className="space-y-3 sm:space-y-4">
      
      {/* Unified Groww-Style Bank Deposits Summary */}
      <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/[0.07]">
          <div>
            <span className="text-[11px] font-medium text-slate-400 block">
              Bank Deposits ({fds.length + rds.length})
            </span>
            <div className="text-xl sm:text-2xl font-extrabold font-mono text-white tracking-tight mt-0.5">
              ₹{Math.round(totalFDValuation + totalRDValuation).toLocaleString('en-IN')}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              onClick={handleOpenAddFD}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-[#00D09C] hover:bg-[#00b88a] text-[#042F2E] font-extrabold rounded-xl text-xs active-press"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>+ FD</span>
            </button>
            <button
              onClick={handleOpenAddRD}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-white/[0.07] hover:bg-white/[0.12] text-amber-300 border border-white/10 font-bold rounded-xl text-xs active-press"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>+ RD</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2.5 text-left">
          <div>
            <span className="text-[10px] text-slate-400 block">FD Principal</span>
            <span className="text-xs sm:text-sm font-bold font-mono text-cyan-300">
              ₹{Math.round(totalFDValuation).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="text-center">
            <span className="text-[10px] text-slate-400 block">FD Maturity</span>
            <span className="text-xs sm:text-sm font-bold font-mono text-[#00D09C]">
              ₹{Math.round(totalFDMaturity).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block">RD Capital ({rds.length})</span>
            <span className="text-xs sm:text-sm font-bold font-mono text-amber-300">
              ₹{Math.round(totalRDValuation).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Fixed Deposits (FD) List */}
      <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Landmark className="w-4 h-4 text-cyan-400" /> Fixed Deposits ({fds.length})
          </h3>
          <button onClick={handleOpenAddFD} className="text-[11px] text-[#00D09C] font-bold hover:underline">
            + New FD
          </button>
        </div>

        <div className="divide-y divide-white/[0.07]">
          {fds.length === 0 ? (
            <div className="py-8 px-4 text-center text-slate-500 text-xs">
              No Fixed Deposits recorded. Click "+ FD" to add a bank FD with payout options and auto-renew settings.
            </div>
          ) : (
            fds.map(f => {
              const alertStatus = get15DayAlertStatus(f.maturityDate);
              const accountObj = accounts.find(a => a.id === f.accountId);
              return (
                <div key={f.id} className="px-3.5 py-3 space-y-2 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                        <span className="font-bold text-cyan-300">{f.bankName || 'Bank FD'}</span>
                        {accountObj && <span>• {accountObj.name}</span>}
                        <span>• {f.interestRate || 0}% p.a.</span>
                        <span>• {f.tenureMonths || 12}m</span>
                      </div>
                      <h4 className="text-[13px] font-bold text-slate-100 truncate mt-0.5">{f.title}</h4>
                    </div>

                    <div className="text-right font-mono flex-shrink-0">
                      <div className="text-[13px] font-bold text-white">₹{Math.round(f.principalAmount || 0).toLocaleString('en-IN')}</div>
                      <div className="text-[10px] font-semibold text-[#00D09C]">
                        Mat: ₹{Math.round(f.maturityAmount || f.principalAmount || 0).toLocaleString('en-IN')}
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
                        {alertStatus.isMatured ? 'FD MATURED!' : `Maturing in ${alertStatus.daysLeft} days`}
                      </span>
                      <span className="text-[10px]">Due {f.maturityDate}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                    <div className="flex flex-wrap items-center gap-2 font-mono">
                      <span>{f.payoutFrequency || 'At Maturity'}</span>
                      <span>•</span>
                      <span className={(f.maturityAction || '').includes('Auto-Renew') ? 'text-[#00D09C]' : 'text-amber-300'}>
                        {f.maturityAction || 'Auto-Close'}
                      </span>
                      <span>•</span>
                      <span>Mat {f.maturityDate || 'N/A'}</span>
                      {f.periodicPayout > 0 && (
                        <>
                          <span>•</span>
                          <span className="text-cyan-300">Payout ₹{Math.round(f.periodicPayout).toLocaleString('en-IN')}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleEditFD(f)} className="text-slate-400 hover:text-white font-semibold flex items-center gap-1">
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button onClick={() => { if (window.confirm(`Delete FD "${f.title}"?`)) deleteFD(f.id); }} className="text-rose-400 hover:underline font-semibold flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Del
                      </button>
                    </div>
                  </div>
                  {f.notes && <p className="text-[10px] text-slate-500 italic">"{f.notes}"</p>}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Recurring Deposits (RD) List */}
      <div className="bg-[#171A20] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <PiggyBank className="w-4 h-4 text-amber-400" /> Recurring Deposits ({rds.length})
          </h3>
          <button onClick={handleOpenAddRD} className="text-[11px] text-amber-400 font-bold hover:underline">
            + New RD
          </button>
        </div>

        <div className="divide-y divide-white/[0.07]">
          {rds.length === 0 ? (
            <div className="py-8 px-4 text-center text-slate-500 text-xs">
              No Recurring Deposits recorded. Click "+ RD" to track monthly deposit schemes.
            </div>
          ) : (
            rds.map(r => {
              const alertStatus = get15DayAlertStatus(r.maturityDate);
              const accountObj = accounts.find(a => a.id === r.accountId);
              return (
                <div key={r.id} className="px-3.5 py-3 space-y-2 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <span className="font-bold text-amber-300">{r.bankName || 'Bank RD'}</span>
                        {accountObj && <span>• {accountObj.name}</span>}
                        <span>• ₹{Math.round(r.monthlyInstallment || 0).toLocaleString('en-IN')}/mo</span>
                      </div>
                      <h4 className="text-[13px] font-bold text-slate-100 truncate mt-0.5">{r.title}</h4>
                    </div>

                    <div className="text-right font-mono flex-shrink-0">
                      <div className="text-[13px] font-bold text-white">₹{Math.round(r.totalDeposited || 0).toLocaleString('en-IN')}</div>
                      <div className="text-[10px] font-semibold text-amber-300">
                        Mat: ₹{Math.round(r.maturityAmount || 0).toLocaleString('en-IN')}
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
                        {alertStatus.isMatured ? 'RD MATURED!' : `Maturing in ${alertStatus.daysLeft} days`}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-3 text-[10px]">
                    <button onClick={() => handleEditRD(r)} className="text-slate-400 hover:text-white font-semibold flex items-center gap-1">
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button onClick={() => { if (window.confirm(`Delete RD "${r.title}"?`)) deleteRD(r.id); }} className="text-rose-400 hover:underline font-semibold flex items-center gap-1">
                      <Trash2 className="w-3 h-3" /> Del
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add / Edit FD Modal */}
      {isFDModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm pt-safe pb-safe overflow-y-auto">
          <div className="w-full max-w-md bg-[#171A20] border border-white/10 rounded-2xl overflow-hidden shadow-2xl my-auto">
            <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#00D09C]" /> {editingItem ? 'Edit Fixed Deposit' : 'Add Fixed Deposit'}
              </h3>
              <button type="button" onClick={() => setIsFDModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 text-xs font-bold">✕</button>
            </div>

            <form onSubmit={handleSaveFD} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Master Account</label>
                <select
                  value={fdAccountId}
                  onChange={(e) => setFdAccountId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-200"
                >
                  {accounts.filter(a => a.id !== 'acc_all').map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Bank Name <span className="text-rose-400">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HDFC Bank, SBI, ICICI"
                  value={fdBankName}
                  onChange={(e) => setFdBankName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">FD Title / Scheme Name <span className="text-rose-400">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 3-Year Tax Saver FD"
                  value={fdTitle}
                  onChange={(e) => setFdTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Principal Amount (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 100000"
                    value={fdPrincipal}
                    onChange={(e) => setFdPrincipal(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono"
                  />
                  {fdPrincipal && parseFloat(fdPrincipal) > 0 && (
                    <span className="text-[10px] text-cyan-300 font-semibold mt-1 block font-mono">
                      {numberToWordsINR(fdPrincipal)}
                    </span>
                  )}
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Interest Rate (% p.a.)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 7.25"
                    value={fdRate}
                    onChange={(e) => setFdRate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Tenure (Months)</label>
                  <input
                    type="number"
                    placeholder="e.g. 12 or 36"
                    value={fdTenure}
                    onChange={(e) => setFdTenure(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={fdStartDate}
                    onChange={(e) => setFdStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white"
                  />
                </div>
              </div>

              {/* NEW FIELDS: Interest Payout Frequency & Maturity Action */}
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0">
                  <label className="block text-slate-400 mb-1 truncate">Interest Payout</label>
                  <select
                    value={fdPayoutFrequency}
                    onChange={(e) => setFdPayoutFrequency(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0F1115] border border-white/10 rounded-xl text-white font-semibold"
                  >
                    <option value="At Maturity">At Maturity (Cumulative)</option>
                    <option value="Monthly">Monthly Payout</option>
                    <option value="Quarterly">Quarterly Payout</option>
                    <option value="Yearly">Yearly Payout</option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="block text-slate-400 mb-1 truncate">Maturity Action</label>
                  <select
                    value={fdMaturityAction}
                    onChange={(e) => setFdMaturityAction(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0F1115] border border-white/10 rounded-xl text-white font-semibold"
                  >
                    <option value="Auto-Renew (Principal + Interest)">Auto-Renew (Principal + Interest)</option>
                    <option value="Auto-Renew (Principal Only)">Auto-Renew (Principal Only)</option>
                    <option value="Auto-Close & Credit to Account">Auto-Close & Credit to Account</option>
                  </select>
                </div>
              </div>

              {/* Auto Calculated Preview */}
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 space-y-1 font-mono text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Maturity Date:</span>
                  <span className="text-white font-bold">{computedFDMaturityDate || 'N/A'}</span>
                </div>
                {computedFDMaturityObj.periodicPayout > 0 && (
                  <div className="flex justify-between text-emerald-400 font-bold">
                    <span>Periodic Interest Payout:</span>
                    <span>₹{Math.round(computedFDMaturityObj.periodicPayout).toLocaleString('en-IN')} / {fdPayoutFrequency.toLowerCase()}</span>
                  </div>
                )}
                <div className="flex justify-between text-cyan-300 font-bold">
                  <span>Maturity Amount:</span>
                  <span>₹{Math.round(computedFDMaturityObj.maturityAmount).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setIsFDModalOpen(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-cyan-500 text-slate-950 font-bold rounded-xl">Save FD</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit RD Modal */}
      {isRDModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm pt-safe pb-safe overflow-y-auto">
          <div className="w-full max-w-md bg-[#171A20] border border-white/10 rounded-2xl overflow-hidden shadow-2xl my-auto">
            <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <PiggyBank className="w-4 h-4 text-amber-400" /> {editingItem ? 'Edit Recurring Deposit' : 'Add Recurring Deposit'}
              </h3>
              <button type="button" onClick={() => setIsRDModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 text-xs font-bold">✕</button>
            </div>

            <form onSubmit={handleSaveRD} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Master Account</label>
                <select
                  value={rdAccountId}
                  onChange={(e) => setRdAccountId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-200"
                >
                  {accounts.filter(a => a.id !== 'acc_all').map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Bank Name <span className="text-rose-400">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SBI, HDFC Bank"
                  value={rdBankName}
                  onChange={(e) => setRdBankName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">RD Title <span className="text-rose-400">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Monthly Wealth Builder RD"
                  value={rdTitle}
                  onChange={(e) => setRdTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Monthly Installment (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 5000"
                    value={rdInstallment}
                    onChange={(e) => setRdInstallment(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono"
                  />
                  {rdInstallment && parseFloat(rdInstallment) > 0 && (
                    <span className="text-[10px] text-amber-300 font-semibold mt-1 block font-mono">
                      {numberToWordsINR(rdInstallment)}
                    </span>
                  )}
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Interest Rate (% p.a.)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 6.8"
                    value={rdRate}
                    onChange={(e) => setRdRate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Tenure (Months)</label>
                  <input
                    type="number"
                    placeholder="e.g. 12 or 24"
                    value={rdTenure}
                    onChange={(e) => setRdTenure(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={rdStartDate}
                    onChange={(e) => setRdStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white"
                  />
                </div>
              </div>

              {/* Auto Calculated Preview */}
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 space-y-1 font-mono text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Maturity Date:</span>
                  <span className="text-white font-bold">{computedRDMaturityDate || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-amber-300 font-bold">
                  <span>Auto Maturity Amount:</span>
                  <span>₹{Math.round(computedRDMaturityAmount).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setIsRDModalOpen(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-amber-500 text-slate-950 font-bold rounded-xl">Save RD</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
