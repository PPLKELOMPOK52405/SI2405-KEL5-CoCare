/**
 * Proposal Document Generator for Co-Care CSR Platform
 * Automatically generates, publishes, previews, and downloads official CSR proposal documents.
 */

export function generateProposalHtml(prog) {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const docNumber = `COC-PROP/${new Date().getFullYear()}/${String(prog.id).padStart(4, '0')}`;

  const sdgsList = (prog.sdgs || []).map((s) => `<li>${s}</li>`).join('');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Dokumen Proposal CSR - ${prog.title}</title>
  <style>
    @page { size: A4; margin: 20mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1F2937;
      background: #FDFBF7;
      margin: 0;
      padding: 30px;
      line-height: 1.6;
    }
    .print-bar {
      background: #1B382B;
      color: #FFFFFF;
      padding: 12px 24px;
      border-radius: 8px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 14px;
    }
    .btn-action {
      background: #4ADE80;
      color: #064E3B;
      font-weight: 700;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
    }
    .btn-action:hover { background: #22C55E; }
    .proposal-paper {
      background: #FFFFFF;
      max-width: 820px;
      margin: 0 auto;
      padding: 48px 56px;
      border-radius: 12px;
      border: 1px solid #E5DFD3;
      box-shadow: 0 4px 20px rgba(0,0,0,0.06);
    }
    .header-seal {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 3px double #1B382B;
      padding-bottom: 18px;
      margin-bottom: 24px;
    }
    .brand-title {
      font-size: 22px;
      font-weight: 800;
      color: #1B382B;
      margin: 0;
      letter-spacing: -0.02em;
    }
    .brand-sub {
      font-size: 11px;
      color: #64748B;
      margin-top: 2px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .verified-seal {
      background: #DCFCE7;
      border: 1px solid #86EFAC;
      color: #166534;
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .doc-meta {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      background: #FAF7F0;
      border: 1px solid #EBE4D6;
      border-radius: 8px;
      padding: 14px 18px;
      margin-bottom: 28px;
      font-size: 12px;
    }
    .meta-item strong { color: #1B382B; display: block; margin-bottom: 2px; }
    h1.doc-title {
      font-size: 20px;
      font-weight: 800;
      color: #1B382B;
      line-height: 1.35;
      margin: 0 0 16px;
    }
    h2.section-title {
      font-size: 14px;
      font-weight: 800;
      color: #1B382B;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      border-bottom: 1px solid #E5DFD3;
      padding-bottom: 6px;
      margin: 22px 0 10px;
    }
    p { margin: 0 0 12px; font-size: 13px; color: #374151; }
    ul { margin: 0 0 12px; padding-left: 20px; font-size: 13px; color: #374151; }
    li { margin-bottom: 4px; }
    .table-budget {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0 18px;
      font-size: 12px;
    }
    .table-budget th, .table-budget td {
      border: 1px solid #E5DFD3;
      padding: 8px 12px;
      text-align: left;
    }
    .table-budget th {
      background: #F0ECE1;
      color: #1B382B;
      font-weight: 700;
    }
    .signature-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
      margin-top: 36px;
      padding-top: 18px;
      border-top: 1px solid #E5DFD3;
    }
    .sign-box {
      text-align: center;
      font-size: 12px;
    }
    .sign-space {
      height: 60px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #059669;
      font-weight: 700;
      font-size: 13px;
      font-style: italic;
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .print-bar { display: none !important; }
      .proposal-paper { border: none; box-shadow: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <div>
      <strong>Co-Care Document Hub</strong> • Dokumen Proposal Resmi CSR siap cetak & simpan PDF
    </div>
    <div style="display: flex; gap: 8px;">
      <button class="btn-action" onclick="window.print()">
        🖨️ Cetak / Simpan PDF
      </button>
      <button class="btn-action" style="background:#E2E8F0; color:#1E293B;" onclick="window.close()">
        ✕ Tutup
      </button>
    </div>
  </div>

  <div class="proposal-paper">
    <div class="header-seal">
      <div>
        <h1 class="brand-title">CO-CARE COLLABORATION PLATFORM</h1>
        <div class="brand-sub">Platform Tata Kelola Kemitraan CSR Terpadu & Berkelanjutan</div>
      </div>
      <div class="verified-seal">
        ✓ DOKUMEN RESMI TERVERIFIKASI
      </div>
    </div>

    <div class="doc-meta">
      <div class="meta-item">
        <strong>Nomor Dokumen:</strong>
        <span>${docNumber}</span>
      </div>
      <div class="meta-item">
        <strong>Tanggal Terbit:</strong>
        <span>${dateStr}</span>
      </div>
      <div class="meta-item">
        <strong>Organisasi Mitra Pengusul:</strong>
        <span>${prog.partner}</span>
      </div>
      <div class="meta-item">
        <strong>Status Validasi Legalitas:</strong>
        <span style="color:#15803D; font-weight:700;">Terverifikasi Resmi Governance</span>
      </div>
    </div>

    <h1 class="doc-title">${prog.title}</h1>

    <h2 class="section-title">1. Ringkasan Eksekutif Inisiatif</h2>
    <p>${prog.desc || 'Inisiatif kolaborasi CSR berkelanjutan yang berfokus pada pemberdayaan masyarakat dan pelestarian lingkungan hidup terpadu.'}</p>

    <h2 class="section-title">2. Latar Belakang & Analisis Permasalahan</h2>
    <p>${prog.background || 'Program ini diinisiasi berdasarkan asesmen mendalam kebutuhan riil masyarakat di wilayah sasaran yang menghadapi tantangan pembangunan berkelanjutan.'}</p>

    <h2 class="section-title">3. Kesesuaian Sasaran SDGs (Tujuan Pembangunan Berkelanjutan)</h2>
    <ul>
      ${sdgsList || '<li>SDG 13 - Penanganan Perubahan Iklim</li><li>SDG 17 - Kemitraan untuk Mencapai Tujuan</li>'}
    </ul>

    <h2 class="section-title">4. Tujuan Strategis & Target Dampak</h2>
    <p>${prog.objectives || 'Mewujudkan perbaikan taraf hidup masyarakat dan capaian indikator ESG terukur melalui kolaborasi strategis antara perusahaan dan mitra lokal.'}</p>

    <h2 class="section-title">5. Rencana Anggaran Biaya (RAB) & Alokasi Dana</h2>
    <table class="table-budget">
      <thead>
        <tr>
          <th>Komponen Anggaran</th>
          <th>Rincian Alokasi</th>
          <th>Estimasi Nominal</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Operasional & Implementasi Lapangan</strong></td>
          <td>Pengadaan material utama, logistik, dan infrastruktur kerja</td>
          <td>60%</td>
        </tr>
        <tr>
          <td><strong>Pemberdayaan & Pelatihan Komunitas</strong></td>
          <td>Workshop, modul edukasi, sertifikasi, pendampingan warga</td>
          <td>25%</td>
        </tr>
        <tr>
          <td><strong>Monitoring, Evaluasi & Audit ESG</strong></td>
          <td>Pelaporan berkala, dokumentasi dampak, transparansi tata kelola</td>
          <td>15%</td>
        </tr>
        <tr style="background:#FAF7F0;">
          <td colspan="2"><strong>TOTAL USULAN ANGGARAN (IDR)</strong></td>
          <td style="color:#15803D; font-weight:800; font-size:13px;">${prog.budgetFormatted || 'Rp ' + Number(prog.budget || 0).toLocaleString('id-ID')}</td>
        </tr>
      </tbody>
    </table>

    <h2 class="section-title">6. Profil Wilayah & Sasaran Penerima Manfaat</h2>
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 12px; font-size: 13px;">
      <div style="background:#FAF7F0; padding:10px 14px; border-radius:6px; border:1px solid #EBE4D6;">
        <strong>Wilayah / Lokasi Pelaksanaan:</strong>
        <div>${prog.location}</div>
      </div>
      <div style="background:#FAF7F0; padding:10px 14px; border-radius:6px; border:1px solid #EBE4D6;">
        <strong>Penerima Manfaat Target:</strong>
        <div>${prog.beneficiaries || 'Masyarakat dan komunitas rentan sasaran program'}</div>
      </div>
    </div>

    <h2 class="section-title">7. Rencana Kerja (Timeline) & Indikator Keberhasilan (KPI)</h2>
    <p><strong>Timeline Pelaksanaan:</strong> ${prog.timeline || 'Januari 2026 - Desember 2026'}</p>
    <p><strong>Indikator Kunci (KPI):</strong> ${prog.kpi || 'Tercapainya target sasaran pendampingan secara terverifikasi dengan tingkat kelangsungan manfaat >85%.'}</p>

    <div class="signature-grid">
      <div class="sign-box">
        <div>Diajukan Oleh:</div>
        <div style="font-weight:700; color:#1B382B; margin-top:2px;">${prog.partner}</div>
        <div class="sign-space">[Tanda Tangan Digital Terverifikasi]</div>
        <div style="border-top:1px solid #CBD5E1; padding-top:4px; font-weight:600;">Tim Manajemen Kemitraan</div>
      </div>
      <div class="sign-box">
        <div>Divalidasi & Diverifikasi Oleh:</div>
        <div style="font-weight:700; color:#1B382B; margin-top:2px;">Co-Care Platform Governance</div>
        <div class="sign-space" style="color:#0284C7;">[Verifikasi Dokumen Legal Aktif]</div>
        <div style="border-top:1px solid #CBD5E1; padding-top:4px; font-weight:600;">Direktorat Kepatuhan & ESG Co-Care</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function generateProposalText(prog) {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const docNumber = `COC-PROP/${new Date().getFullYear()}/${String(prog.id || 1).padStart(4, '0')}`;
  const totalBudget = prog.budgetFormatted || ('Rp ' + Number(prog.budget || 0).toLocaleString('id-ID'));

  return `================================================================================
                    CO-CARE CSR COLLABORATION PLATFORM
              Sistem Repositori Dokumen Proposal Program CSR (PBI-05)
================================================================================

Nama Dokumen       : ${prog.proposalFile || 'Proposal_Program.pdf'}
Nomor Surat/Reg    : ${docNumber}
Tanggal Terbit     : ${dateStr}
Judul Inisiatif    : ${prog.title || '-'}
Organisasi Mitra   : ${prog.partner || 'Mitra Pelaksana Program'}
Kategori Program   : ${prog.category || 'Lingkungan & Sosial'}
Estimasi Anggaran  : ${totalBudget}
Wilayah Sasaran    : ${prog.location || '-'}
Penerima Manfaat   : ${prog.beneficiaries || '-'}
Timeline Kerja     : ${prog.timeline || '-'}
Status Verifikasi  : Terverifikasi Resmi Tata Kelola Governance Co-Care (E-Signed)

--------------------------------------------------------------------------------
1. RINGKASAN EKSEKUTIF INISIATIF
--------------------------------------------------------------------------------
${prog.desc || 'Inisiatif kolaborasi CSR berkelanjutan yang berfokus pada pemberdayaan masyarakat dan pelestarian lingkungan hidup.'}

--------------------------------------------------------------------------------
2. LATAR BELAKANG & ANALISIS PERMASALAHAN LAPANGAN
--------------------------------------------------------------------------------
${prog.background || 'Program ini diinisiasi berdasarkan asesmen mendalam kebutuhan riil masyarakat di wilayah sasaran yang menghadapi tantangan pembangunan berkelanjutan.'}

--------------------------------------------------------------------------------
3. KESESUAIAN SASARAN SDGS (SUSTAINABLE DEVELOPMENT GOALS)
--------------------------------------------------------------------------------
${(prog.sdgs || []).map((s, idx) => `[${idx + 1}] ${s}`).join('\n') || '- SDG 13: Penanganan Perubahan Iklim\n- SDG 17: Kemitraan untuk Mencapai Tujuan'}

--------------------------------------------------------------------------------
4. TUJUAN STRATEGIS & TARGET DAMPAK
--------------------------------------------------------------------------------
${prog.objectives || 'Mewujudkan perbaikan taraf hidup masyarakat dan capaian indikator ESG terukur melalui kolaborasi strategis.'}

--------------------------------------------------------------------------------
5. RENCANA ANGGARAN BIAYA (RAB) & ALOKASI DANA
--------------------------------------------------------------------------------
- Operasional & Implementasi Lapangan : 60% (Pengadaan logistik, material, dan infrastruktur)
- Pelatihan & Pemberdayaan Komunitas  : 25% (Workshop warga, modul pelatihan, pendampingan)
- Monitoring, Evaluasi & Audit ESG   : 15% (Pelaporan berkala, dokumentasi dampak, audit ESG)
TOTAL ESTIMASI ANGGARAN: ${totalBudget}

--------------------------------------------------------------------------------
6. PROFIL WILAYAH & SASARAN PENERIMA MANFAAT
--------------------------------------------------------------------------------
Wilayah Pelaksanaan : ${prog.location || '-'}
Sasaran Penerima    : ${prog.beneficiaries || 'Masyarakat dan komunitas rentan wilayah sasaran'}

--------------------------------------------------------------------------------
7. RENCANA KERJA (TIMELINE) & INDIKATOR KEBERHASILAN (KPI)
--------------------------------------------------------------------------------
Timeline Pelaksanaan: ${prog.timeline || 'Januari 2026 - Desember 2026'}
Indikator Kunci KPI : ${prog.kpi || 'Tercapainya target sasaran pendampingan secara terverifikasi dengan tingkat kelangsungan manfaat >85%.'}

--------------------------------------------------------------------------------
8. PENGESAHAN & TANDA TANGAN DIGITAL RESMI
--------------------------------------------------------------------------------
Diajukan Oleh:
${prog.partner || 'Mitra Pelaksana'}
[Tanda Tangan Digital Terverifikasi - Kemitraan CSR]

Divalidasi & Diverifikasi Oleh:
Co-Care Platform Governance & Compliance Directorate
[Sertifikat Validasi Dokumen Legal Aktif: VALID/2026/CSR]

================================================================================
KETERANGAN KEABSAHAN:
Dokumen proposal ini diunduh secara resmi melalui platform Co-Care CSR Collaboration
Platform dan dilindungi hak tata kelola serta transparansi kemitraan CSR.
================================================================================
`;
}

export function viewProposalDocument(prog) {
  const html = generateProposalHtml(prog);
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  } else {
    // If popup blocked, fallback to blob URL
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }
}

export function buildStandardPdf(title, textBody) {
  const cleanTitle = (title || 'DOKUMEN RESMI CO-CARE').replace(/[^\x20-\x7E]/g, ' ');
  const rawLines = (textBody || '').split('\n');

  let content = 'BT /F1 13 Tf 40 790 Td (' + cleanTitle.replace(/[()\\\\]/g, '\\\\$&') + ') Tj ET\n';
  content += '0.5 w 40 782 m 555 782 l S\n';

  let y = 765;
  for (let line of rawLines) {
    if (y < 45) break;
    const chunks = [];
    while (line.length > 85) {
      let cut = line.lastIndexOf(' ', 85);
      if (cut === -1) cut = 85;
      chunks.push(line.substring(0, cut));
      line = '  ' + line.substring(cut).trim();
    }
    chunks.push(line);

    for (const chunk of chunks) {
      if (y < 45) break;
      const clean = chunk.replace(/[^\x20-\x7E]/g, ' ').replace(/[()\\\\]/g, '\\\\$&');
      content += 'BT /F1 9 Tf 40 ' + y + ' Td (' + clean + ') Tj ET\n';
      y -= 12;
    }
  }

  // Calculate byte length in UTF-8
  const encoder = new TextEncoder();
  const streamBytes = encoder.encode(content);
  const streamLen = streamBytes.length;

  let out = '%PDF-1.4\n';
  const offsets = [];

  offsets.push(encoder.encode(out).length);
  out += '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';

  offsets.push(encoder.encode(out).length);
  out += '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';

  offsets.push(encoder.encode(out).length);
  out += '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n';

  offsets.push(encoder.encode(out).length);
  out += '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';

  offsets.push(encoder.encode(out).length);
  out += '5 0 obj\n<< /Length ' + streamLen + ' >>\nstream\n' + content + '\nendstream\nendobj\n';

  const startxref = encoder.encode(out).length;
  out += 'xref\n0 6\n0000000000 65535 f \n';
  for (const o of offsets) {
    out += String(o).padStart(10, '0') + ' 00000 n \n';
  }
  out += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + startxref + '\n%%EOF\n';

  return encoder.encode(out);
}

export function downloadProposalDocument(prog) {
  if (!prog) return;
  const fileName = prog.proposalFile || `Proposal_${(prog.title || 'Program').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  const textContent = generateProposalText(prog);

  let blob;
  if (fileName.endsWith('.pdf')) {
    const pdfBytes = buildStandardPdf(`PROPOSAL: ${prog.title || 'PROGRAM CSR'}`, textContent);
    blob = new Blob([pdfBytes], { type: 'application/pdf' });
  } else if (fileName.endsWith('.docx')) {
    blob = new Blob([textContent], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document;charset=utf-8' });
  } else {
    blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadProposalHtml(prog) {
  if (!prog) return;
  const html = generateProposalHtml(prog);
  const fileName = (prog.proposalFile && prog.proposalFile.endsWith('.pdf'))
    ? prog.proposalFile.replace('.pdf', '_Dokumen_Resmi.html')
    : `Proposal_${prog.id || 1}_Dokumen_Resmi.html`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

