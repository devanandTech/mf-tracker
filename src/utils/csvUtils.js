import { inputToDDMMYYYY } from './dateUtils.js';

const CSV_HEADERS = ['id', 'date', 'type', 'schemeCode', 'schemeName', 'amount', 'nav', 'units', 'accountName', 'notes'];

function escapeCSVField(val) {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Parses a single CSV line respecting quoted fields and escaped quotes ("")
 */
function parseCSVLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function normalizeCSVDate(raw) {
  if (!raw) return '';
  const cleaned = raw.trim().replace(/\//g, '-');
  const parts = cleaned.split('-');
  if (parts.length !== 3) return '';
  if (parts[0].length === 4) {
    return inputToDDMMYYYY(cleaned);
  }
  const dd = parts[0].padStart(2, '0');
  const mm = parts[1].padStart(2, '0');
  const yyyy = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Serializes mutual fund transactions to an RFC 4180 CSV string
 */
export function transactionsToCSV(transactions = [], accounts = []) {
  const accountNameById = new Map(accounts.map(a => [a.id, a.name]));
  const rows = [CSV_HEADERS.join(',')];

  transactions.forEach(tx => {
    const accountName = accountNameById.get(tx.accountId) || tx.accountId || '';
    const line = [
      tx.id || '',
      tx.date || '',
      tx.type || 'BUY',
      tx.schemeCode || '',
      tx.schemeName || '',
      tx.amount ?? '',
      tx.nav ?? '',
      tx.units ?? '',
      accountName,
      tx.notes || ''
    ].map(escapeCSVField).join(',');
    rows.push(line);
  });

  return rows.join('\r\n');
}

/**
 * Parses a CSV string into normalized transaction objects for bulk import
 */
export function parseTransactionsCSV(csvText, accounts = [], fallbackAccountId = 'acc_all') {
  const lines = String(csvText || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(line => line.trim().length > 0);

  if (lines.length < 2) {
    return { validRows: [], errors: ['CSV file must contain a header row and at least one data row.'] };
  }

  const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().replace(/\s+/g, ''));
  const colIndex = (aliases) => headers.findIndex(h => aliases.includes(h));

  const idxId = colIndex(['id', 'txid', 'orderid']);
  const idxDate = colIndex(['date', 'txdate', 'orderdate']);
  const idxType = colIndex(['type', 'txtype', 'ordertype']);
  const idxCode = colIndex(['schemecode', 'code', 'amficode']);
  const idxName = colIndex(['schemename', 'scheme', 'fundname']);
  const idxAmount = colIndex(['amount', 'amt', 'value']);
  const idxNav = colIndex(['nav', 'price']);
  const idxUnits = colIndex(['units', 'qty', 'quantity']);
  const idxAccount = colIndex(['accountname', 'account', 'accountid', 'broker']);
  const idxNotes = colIndex(['notes', 'note', 'remarks']);

  if (idxDate === -1 || idxCode === -1 || idxNav === -1 || (idxAmount === -1 && idxUnits === -1)) {
    return {
      validRows: [],
      errors: ['Missing required columns: date, schemeCode, nav, and amount (or units).']
    };
  }

  const realAccounts = accounts.filter(a => a.id !== 'acc_all');
  const validRows = [];
  const errors = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const rowNum = i + 1;

    const date = normalizeCSVDate(cols[idxDate]);
    const schemeCode = parseInt(cols[idxCode], 10);
    const schemeName = (idxName !== -1 ? cols[idxName] : '') || `Scheme #${schemeCode}`;
    const rawType = (idxType !== -1 ? cols[idxType] : 'BUY').toUpperCase();
    const type = ['BUY', 'SIP', 'SELL'].includes(rawType) ? rawType : 'BUY';

    const nav = parseFloat(cols[idxNav]);
    let amount = idxAmount !== -1 ? parseFloat(cols[idxAmount]) : NaN;
    let units = idxUnits !== -1 ? parseFloat(cols[idxUnits]) : NaN;

    if (!(amount > 0) && units > 0 && nav > 0) {
      amount = parseFloat((units * nav).toFixed(2));
    }
    if (!(units > 0) && amount > 0 && nav > 0) {
      units = parseFloat((amount / nav).toFixed(4));
    }

    if (!date || !(schemeCode > 0) || !(nav > 0) || !(amount > 0) || !(units > 0)) {
      errors.push(`Row ${rowNum}: invalid date, schemeCode, nav, or amount/units`);
      continue;
    }

    let accountId = fallbackAccountId;
    if (idxAccount !== -1 && cols[idxAccount]) {
      const accNeedle = cols[idxAccount].toLowerCase();
      const matched = realAccounts.find(
        a => a.id.toLowerCase() === accNeedle || (a.name || '').toLowerCase() === accNeedle
      );
      if (matched) accountId = matched.id;
    }

    validRows.push({
      id: idxId !== -1 && cols[idxId] ? cols[idxId].trim() : '',
      accountId,
      schemeCode,
      schemeName,
      type,
      date,
      nav,
      amount,
      units,
      notes: idxNotes !== -1 ? (cols[idxNotes] || '') : ''
    });
  }

  return { validRows, errors };
}
