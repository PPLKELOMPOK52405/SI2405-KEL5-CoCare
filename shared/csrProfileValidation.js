import { CSR_SDG_OPTIONS } from './csrSdgs.js';

const VALID_SDG_PILLARS = new Set(CSR_SDG_OPTIONS.map(({ value }) => value));
const MIN_BUDGET = 10_000_000;
const MAX_BUDGET = 100_000_000_000;

const BUDGET_TOKEN_PATTERN =
  /(\d[\d.,]*)\s*(miliar|milyar|juta|jt|ribu|rb|m)?(?![a-z])/gi;

function parseBudgetAmount(numberText, unitText = '') {
  const normalizedNumber = numberText.includes(',')
    ? numberText.replace(/\./g, '').replace(',', '.')
    : numberText.replace(/[.,]/g, '');
  const amount = Number(normalizedNumber);

  if (!Number.isFinite(amount)) return null;

  const unit = unitText.toLowerCase();
  const multiplier = unit === 'miliar' || unit === 'milyar' || unit === 'm'
    ? 1_000_000_000
    : unit === 'juta' || unit === 'jt'
      ? 1_000_000
      : unit === 'ribu' || unit === 'rb'
        ? 1_000
        : 1;

  return amount * multiplier;
}

export function validateBudgetRange(value) {
  const input = typeof value === 'string' ? value.trim() : '';
  const invalidMessage =
    'Rentang Anggaran harus memuat nominal angka yang valid, misalnya Rp 10 jt atau Rp 10 jt - Rp 100 jt.';

  if (
    /^\s*-\s*(?:rp\s*)?\d/i.test(input)
    || /rp\s*-\s*\d/i.test(input)
    || /[-–—]\s*-\s*(?:rp\s*)?\d/i.test(input)
  ) {
    return { valid: false, error: 'Nilai anggaran tidak boleh negatif.' };
  }

  const matches = [...input.matchAll(BUDGET_TOKEN_PATTERN)];
  if (matches.length < 1 || matches.length > 2) {
    return { valid: false, error: invalidMessage };
  }

  if (matches.length === 2) {
    const betweenAmounts = input.slice(
      matches[0].index + matches[0][0].length,
      matches[1].index,
    );
    if (!/[-–—]|\b(?:sampai|hingga|to)\b/i.test(betweenAmounts)) {
      return { valid: false, error: invalidMessage };
    }
  }

  const amounts = matches.map((match) => parseBudgetAmount(match[1], match[2]));
  if (amounts.some((amount) => amount === null)) {
    return { valid: false, error: invalidMessage };
  }
  if (amounts.some((amount) => amount <= 0)) {
    return { valid: false, error: 'Nilai anggaran harus lebih besar dari Rp 0.' };
  }
  if (amounts.some((amount) => amount < MIN_BUDGET)) {
    return { valid: false, error: 'Batas minimum anggaran adalah Rp 10.000.000 (Rp 10 jt).' };
  }
  if (amounts.some((amount) => amount > MAX_BUDGET)) {
    return { valid: false, error: 'Batas maksimum anggaran adalah Rp 100.000.000.000 (Rp 100 M).' };
  }
  if (amounts.length === 2 && amounts[0] > amounts[1]) {
    return { valid: false, error: 'Batas bawah anggaran tidak boleh lebih besar dari batas atas.' };
  }

  return {
    valid: true,
    minBudget: amounts[0],
    maxBudget: amounts.length === 2 ? amounts[1] : amounts[0],
  };
}

export function validateCsrProfile(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, errors: ['Body request harus berupa objek JSON.'] };
  }

  const data = {
    fokusCsr: typeof input.fokusCsr === 'string'
      ? input.fokusCsr.trim()
      : typeof input.fokusCSR === 'string'
        ? input.fokusCSR.trim()
        : '',
    pilarSdgs: typeof input.pilarSdgs === 'string'
      ? input.pilarSdgs.trim()
      : typeof input.temaSDGs === 'string'
        ? input.temaSDGs.trim()
        : '',
    rentangAnggaran: typeof input.rentangAnggaran === 'string'
      ? input.rentangAnggaran.trim()
      : '',
    wilayahPrioritas: typeof input.wilayahPrioritas === 'string'
      ? input.wilayahPrioritas.trim()
      : '',
  };
  const errors = [];

  if (!data.fokusCsr) errors.push('Fokus CSR wajib diisi.');
  if (!data.pilarSdgs) errors.push('Pilar SDGs wajib dipilih.');
  if (!data.rentangAnggaran) errors.push('Rentang Anggaran wajib diisi.');
  if (!data.wilayahPrioritas) errors.push('Wilayah Prioritas wajib diisi.');
  if (errors.length) return { valid: false, errors };

  if (!VALID_SDG_PILLARS.has(data.pilarSdgs)) {
    return {
      valid: false,
      errors: ['Pilar SDGs tidak valid. Pilih salah satu dari SDG 1 sampai SDG 17.'],
    };
  }
  if (data.fokusCsr.length > 200) {
    return { valid: false, errors: ['Fokus CSR terlalu panjang (maks 200 karakter).'] };
  }
  if (data.rentangAnggaran.length > 100) {
    return { valid: false, errors: ['Rentang Anggaran terlalu panjang (maks 100 karakter).'] };
  }
  if (data.wilayahPrioritas.length > 150) {
    return { valid: false, errors: ['Wilayah Prioritas terlalu panjang (maks 150 karakter).'] };
  }

  const budgetValidation = validateBudgetRange(data.rentangAnggaran);
  if (!budgetValidation.valid) {
    return { valid: false, errors: [budgetValidation.error] };
  }

  return {
    valid: true,
    data: {
      ...data,
      minBudget: budgetValidation.minBudget,
      maxBudget: budgetValidation.maxBudget,
    },
  };
}
