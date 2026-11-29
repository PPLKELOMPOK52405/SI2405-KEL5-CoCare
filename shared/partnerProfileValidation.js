const REQUIRED_FIELDS = [
  ['visi', 'Visi'],
  ['misi', 'Misi'],
  ['pengalaman', 'Pengalaman'],
  ['informasiLegalitas', 'Informasi legalitas'],
];

const VERIFICATION_STATUSES = new Set(['Pending', 'Verified', 'Rejected']);

export function validatePartnerProfile(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, errors: ['Body request harus berupa objek JSON.'] };
  }

  const data = {};
  const errors = [];

  for (const [field, label] of REQUIRED_FIELDS) {
    const value = typeof input[field] === 'string' ? input[field].trim() : '';
    data[field] = value;
    if (!value) errors.push(`${label} wajib diisi.`);
  }

  if (data.informasiLegalitas && data.informasiLegalitas.length < 5) {
    errors.push('Informasi legalitas harus berisi minimal 5 karakter.');
  }

  if (input.portofolio !== undefined && typeof input.portofolio !== 'string') {
    errors.push('Portofolio harus berupa teks.');
  } else {
    data.portofolio = typeof input.portofolio === 'string'
      ? input.portofolio.trim()
      : '';
  }

  if (input.verificationStatus !== undefined) {
    if (!VERIFICATION_STATUSES.has(input.verificationStatus)) {
      errors.push('Status verifikasi harus Pending, Verified, atau Rejected.');
    } else {
      data.verificationStatus = input.verificationStatus;
    }
  }

  if (Array.isArray(input.legalDocuments)) {
    data.legalDocuments = input.legalDocuments;
  }

  if (errors.length) return { valid: false, errors };

  for (const field of ['visi', 'pengalaman']) {
    const label = field === 'visi' ? 'Visi' : 'Pengalaman';
    const length = data[field].length;
    if (length < 20 || length > 1000) {
      errors.push(`${label} harus berisi 20 hingga 1000 karakter.`);
    }
  }

  return errors.length
    ? { valid: false, errors }
    : { valid: true, data };
}
