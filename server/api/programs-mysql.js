import { Router } from 'express';
import pool, { query, execute } from '../lib/mysql.js';
import { db, nextId } from '../db.js';

/**
 * Format angka ke format mata uang Rupiah
 * @param {number} amount 
 * @returns {string} Contoh: "Rp 750.000.000"
 */
function formatRupiah(amount) {
  if (typeof amount !== 'number' || isNaN(amount)) return 'Rp 0';
  return 'Rp ' + amount.toLocaleString('id-ID');
}

// In-memory fallback dataset jika MySQL offline
function getMemoryBeneficiaries() {
  if (!db.data.programBeneficiaries || db.data.programBeneficiaries.length === 0) {
    db.update((d) => {
      d.programBeneficiaries = [
        { id: 1, program_id: 1, category: 'Keluarga Nelayan & Petani Tambak', target_count: 1200, unit: 'KK', description: 'Mendapat manfaat langsung restorasi tambak dan pelatihan kepiting bakau', is_reported: true },
        { id: 2, program_id: 1, category: 'Kelompok Usaha Ibu Pesisir', target_count: 60, unit: 'Kelompok', description: 'Pelatihan pengolahan produk mangrove bernilai tambah', is_reported: false },
        { id: 3, program_id: 2, category: 'Keluarga Desa Rawan Kekeringan', target_count: 850, unit: 'Keluarga', description: 'Menerima sambungan pipa air bersih langsung ke tandon rumah tangga', is_reported: false },
        { id: 4, program_id: 3, category: 'Siswa Sekolah Dasar Pesisir', target_count: 320, unit: 'Siswa', description: 'Menerima modul edukasi ekologi mangrove dan beasiswa perlengkapan sekolah', is_reported: false },
      ];
      return d.programBeneficiaries;
    });
  }
  return db.data.programBeneficiaries;
}

/**
 * Router untuk PBI-05 (Program CSR & Proposal) dan PBI-06 (Target Penerima Manfaat)
 */
export function createProgramsMysqlRouter() {
  const router = Router();

  // ==========================================================================
  // PBI-05: PROGRAM CSR & PROPOSAL (CSR Program Catalog)
  // ==========================================================================

  /**
   * [PBI-05 AC-2, AC-5] GET /api/programs
   * Melihat dan mencari daftar program CSR dengan filter & katalog matching
   */
  router.get('/programs', async (req, res, next) => {
    try {
      const {
        q,
        category,
        location,
        status,
        partner_id,
        min_budget,
        max_budget,
        sort = 'newest',
      } = req.query;

      let sql = `
        SELECT 
          p.id,
          p.partner_id,
          p.title,
          p.category,
          p.location,
          p.budget,
          p.budget_formatted,
          p.timeline,
          p.status,
          p.objectives,
          p.background,
          p.kpi,
          p.sdgs,
          p.proposal_file,
          p.proposal_url,
          p.img,
          p.has_active_project,
          p.match_score,
          p.created_at,
          p.updated_at,
          pt.name AS partner_name,
          pt.verification_status AS partner_verification_status,
          pt.verified AS partner_verified,
          pt.logo AS partner_logo,
          COALESCE(SUM(b.target_count), 0) AS total_beneficiaries_count
        FROM programs p
        LEFT JOIN partners pt ON p.partner_id = pt.id
        LEFT JOIN program_beneficiaries b ON p.id = b.program_id
        WHERE p.is_deleted = FALSE
      `;

      const params = [];

      // Filter Pencarian Teks (q)
      if (q) {
        sql += ` AND (p.title LIKE ? OR pt.name LIKE ? OR p.location LIKE ? OR p.category LIKE ? OR p.objectives LIKE ?)`;
        const needle = `%${q}%`;
        params.push(needle, needle, needle, needle, needle);
      }

      // Filter Kategori CSR
      if (category && category !== 'all') {
        sql += ` AND p.category = ?`;
        params.push(category);
      }

      // Filter Lokasi
      if (location && location !== 'all') {
        sql += ` AND p.location LIKE ?`;
        params.push(`%${location}%`);
      }

      // Filter Status Program
      if (status && status !== 'all') {
        sql += ` AND p.status = ?`;
        params.push(status);
      }

      // Filter Kepemilikan Mitra
      if (partner_id) {
        sql += ` AND p.partner_id = ?`;
        params.push(Number(partner_id));
      } else {
        // [AC-5] Jika akses publik (bukan filter partner_id sendiri), 
        // hanya tampilkan program dari mitra yang berstatus Verified
        // dan program yang bukan Draft
        sql += ` AND (pt.verification_status = 'Verified' AND p.status != 'Draft')`;
      }

      // Filter Rentang Anggaran
      if (min_budget) {
        sql += ` AND p.budget >= ?`;
        params.push(Number(min_budget));
      }
      if (max_budget) {
        sql += ` AND p.budget <= ?`;
        params.push(Number(max_budget));
      }

      sql += ` GROUP BY p.id, pt.id`;

      // Pengurutan (Sorting)
      switch (sort) {
        case 'budget-asc':
          sql += ` ORDER BY p.budget ASC`;
          break;
        case 'budget-desc':
          sql += ` ORDER BY p.budget DESC`;
          break;
        case 'match':
          sql += ` ORDER BY p.match_score DESC`;
          break;
        case 'beneficiaries':
          sql += ` ORDER BY total_beneficiaries_count DESC`;
          break;
        case 'newest':
        default:
          sql += ` ORDER BY p.created_at DESC`;
          break;
      }

      const rows = await query(sql, params);

      // Normalisasi kolom JSON sdgs jika perlu di-parse
      const programs = rows.map((row) => ({
        ...row,
        partner: row.partner_name || row.partner || 'Mitra Co-Care',
        partnerId: row.partner_id,
        budgetFormatted: row.budget_formatted || formatRupiah(row.budget),
        beneficiariesCount: Number(row.total_beneficiaries_count) || 0,
        sdgs: typeof row.sdgs === 'string' ? JSON.parse(row.sdgs) : row.sdgs || [],
        partner_verified: Boolean(row.partner_verified),
        has_active_project: Boolean(row.has_active_project),
      }));

      res.json(programs);
    } catch (error) {
      if (['ECONNREFUSED', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR'].includes(error.code)) {
        // Fallback ke memori jika MySQL belum berjalan
        let list = (db.data.programs || []).filter((p) => !p.is_deleted);
        const { q, category, location, status } = req.query;
        if (q) {
          const needle = String(q).toLowerCase();
          list = list.filter((p) => [p.title, p.partner, p.desc, p.location].some((f) => f?.toLowerCase().includes(needle)));
        }
        if (category && category !== 'all') list = list.filter((p) => p.category === category);
        if (location && location !== 'all') list = list.filter((p) => p.location?.toLowerCase().includes(location.toLowerCase()));
        if (status && status !== 'all') list = list.filter((p) => p.status === status);

        const bens = getMemoryBeneficiaries();
        list = list.map((p) => {
          const pBens = bens.filter((b) => Number(b.program_id) === Number(p.id));
          const totalCount = pBens.reduce((sum, b) => sum + (Number(b.target_count) || 0), 0);
          return {
            ...p,
            beneficiariesCount: totalCount > 0 ? totalCount : (p.beneficiariesCount || 0),
            has_active_project: Boolean(p.has_active_project || p.status === 'Sedang Berjalan'),
            partner_verified: Boolean(p.verified ?? true),
          };
        });

        return res.json(list);
      }
      console.error('[PBI-05] Error GET /api/programs:', error);
      res.status(500).json({ error: 'Gagal memuat katalog program CSR', details: error.message });
    }
  });

  /**
   * [PBI-05 AC-2] GET /api/programs/:id
   * Melihat detail spesifik program CSR beserta relasi partner dan target penerima manfaat
   */
  router.get('/programs/:id', async (req, res, next) => {
    try {
      const { id } = req.params;

      const programRows = await query(
        `SELECT 
          p.*,
          pt.name AS partner_name,
          pt.verification_status AS partner_verification_status,
          pt.verified AS partner_verified,
          pt.logo AS partner_logo,
          pt.desc AS partner_desc
        FROM programs p
        LEFT JOIN partners pt ON p.partner_id = pt.id
        WHERE p.id = ? AND p.is_deleted = FALSE`,
        [id]
      );

      if (programRows.length === 0) {
        return res.status(404).json({ error: `Program CSR dengan ID ${id} tidak ditemukan` });
      }

      const program = programRows[0];
      program.sdgs = typeof program.sdgs === 'string' ? JSON.parse(program.sdgs) : program.sdgs || [];
      program.partner_verified = Boolean(program.partner_verified);
      program.has_active_project = Boolean(program.has_active_project);
      program.budgetFormatted = program.budget_formatted || formatRupiah(program.budget);

      // Ambil rincian target penerima manfaat (PBI-06)
      const beneficiaries = await query(
        `SELECT id, program_id, category, target_count, unit, description, is_reported, created_at, updated_at
         FROM program_beneficiaries
         WHERE program_id = ?
         ORDER BY id ASC`,
        [id]
      );

      program.beneficiariesList = beneficiaries.map((b) => ({
        ...b,
        is_reported: Boolean(b.is_reported),
      }));

      res.json(program);
    } catch (error) {
      if (['ECONNREFUSED', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR'].includes(error.code)) {
        const idNum = Number(req.params.id);
        const p = (db.data.programs || []).find((item) => item.id === idNum && !item.is_deleted);
        if (!p) return res.status(404).json({ error: `Program CSR dengan ID ${idNum} tidak ditemukan` });
        const beneficiaries = getMemoryBeneficiaries().filter((b) => Number(b.program_id) === idNum);
        return res.json({
          ...p,
          has_active_project: Boolean(p.has_active_project || p.status === 'Sedang Berjalan'),
          partner_verified: Boolean(p.verified ?? true),
          beneficiariesList: beneficiaries,
        });
      }
      console.error('[PBI-05] Error GET /api/programs/:id:', error);
      res.status(500).json({ error: 'Gagal mengambil detail program', details: error.message });
    }
  });

  /**
   * [PBI-05 AC-1, AC-5] POST /api/programs
   * Menambahkan program CSR baru beserta proposal
   */
  router.post('/programs', async (req, res) => {
    try {
      const {
        partner_id = 1,
        partner = 'Yayasan Mitra Kolaborasi',
        title,
        category,
        location,
        budget,
        timeline,
        status = 'Membuka Mitra',
        objectives,
        background,
        kpi,
        sdgs = [],
        proposal_file,
        proposal_url,
        img = 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
        desc,
      } = req.body;

      // 1. Validasi Field Wajib (AC-1)
      if (!title || !title.trim()) {
        return res.status(400).json({ error: 'Judul program wajib diisi' });
      }
      if (!category || !category.trim()) {
        return res.status(400).json({ error: 'Kategori fokus CSR wajib diisi' });
      }
      if (!location || !location.trim()) {
        return res.status(400).json({ error: 'Lokasi pelaksanaan program wajib diisi' });
      }
      if (budget === undefined || budget === null || isNaN(Number(budget)) || Number(budget) <= 0) {
        return res.status(400).json({ error: 'Kebutuhan anggaran (budget) harus berupa angka lebih dari 0' });
      }
      if (!timeline || !timeline.trim()) {
        return res.status(400).json({ error: 'Timeline pelaksanaan program wajib diisi' });
      }
      if (!objectives || !objectives.trim()) {
        return res.status(400).json({ error: 'Tujuan program (objectives) wajib diisi' });
      }

      // 2. Simpan ke MySQL jika online
      try {
        const partners = await query(`SELECT id, name, verification_status, verified FROM partners WHERE id = ?`, [partner_id]);
        if (partners.length > 0) {
          const part = partners[0];
          const isPublishing = status === 'Membuka Mitra' || status === 'Sedang Berjalan';
          if (isPublishing && part.verification_status !== 'Verified') {
            return res.status(422).json({
              error: 'Program hanya dapat dipublikasikan jika organisasi pemilik berstatus Verified. Silakan simpan sebagai Draft terlebih dahulu.',
              partnerVerificationStatus: part.verification_status,
            });
          }
        }

        const formattedBudget = formatRupiah(Number(budget));
        const sdgsJson = JSON.stringify(Array.isArray(sdgs) ? sdgs : [sdgs]);

        const result = await execute(
          `INSERT INTO programs (
            partner_id, title, category, location, budget, budget_formatted,
            timeline, status, objectives, background, kpi, sdgs, proposal_file,
            proposal_url, img, has_active_project, match_score
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, FALSE, 92)`,
          [
            partner_id,
            title.trim(),
            category.trim(),
            location.trim(),
            Number(budget),
            formattedBudget,
            timeline.trim(),
            status,
            objectives.trim(),
            background || desc || null,
            kpi || null,
            sdgsJson,
            proposal_file || null,
            proposal_url || null,
            img || null,
          ]
        );

        const createdId = result.insertId;
        return res.status(201).json({
          success: true,
          message: 'Program CSR berhasil ditambahkan ke database MySQL!',
          programId: createdId,
        });
      } catch (mysqlErr) {
        if (!['ECONNREFUSED', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR'].includes(mysqlErr.code)) {
          throw mysqlErr;
        }
      }

      // Validasi status verifikasi mitra untuk fallback in-memory
      const part = (db.data.partners || []).find((p) => p.id === Number(partner_id));
      const isPublishing = status === 'Membuka Mitra' || status === 'Sedang Berjalan';
      if (part && isPublishing && part.verification_status && part.verification_status !== 'Verified') {
        return res.status(422).json({
          error: 'Program hanya dapat dipublikasikan jika organisasi pemilik berstatus Verified. Silakan simpan sebagai Draft terlebih dahulu.',
          partnerVerificationStatus: part.verification_status,
        });
      }

      // Fallback in-memory
      const newProg = db.update((d) => {
        const created = {
          id: nextId(d.programs),
          title: title.trim(),
          partner: part?.name || partner || 'Yayasan Mitra Kolaborasi',
          partnerId: Number(partner_id) || 1,
          partner_id: Number(partner_id) || 1,
          category: category.trim(),
          location: location.trim(),
          budget: Number(budget),
          budgetFormatted: formatRupiah(Number(budget)),
          timeline: timeline.trim(),
          status: status || 'Membuka Mitra',
          objectives: objectives.trim(),
          desc: desc || objectives.trim(),
          background: background || desc || '',
          kpi: kpi || '',
          sdgs: Array.isArray(sdgs) ? sdgs : [sdgs],
          proposalFile: proposal_file || 'Proposal_Program.pdf',
          img,
          beneficiaries: 'Target dalam pendataan',
          beneficiariesCount: 0,
          matchScore: 92,
          verified: part ? part.verification_status === 'Verified' : true,
          has_active_project: false,
          is_deleted: false,
        };
        d.programs.unshift(created);
        return created;
      });

      res.status(201).json({
        success: true,
        message: 'Program CSR berhasil diterbitkan!',
        program: newProg,
        programId: newProg.id,
      });
    } catch (error) {
      console.error('[PBI-05] Error POST /api/programs:', error);
      res.status(500).json({ error: 'Gagal menambahkan program CSR', details: error.message });
    }
  });

  /**
   * [PBI-05 AC-3, AC-5] PUT /api/programs/:id
   * Memperbarui informasi program CSR dan proposal
   */
  router.put('/programs/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const {
        title,
        category,
        location,
        budget,
        timeline,
        status,
        objectives,
        background,
        kpi,
        sdgs,
        proposal_file,
        proposal_url,
        img,
        desc,
      } = req.body || {};

      // Validasi budget jika dikirim
      if (budget !== undefined) {
        const bNum = Number(budget);
        if (isNaN(bNum) || bNum <= 0) {
          return res.status(400).json({ error: 'Kebutuhan anggaran (budget) harus berupa angka lebih dari 0' });
        }
      }
      if (title !== undefined && (!title || !String(title).trim())) {
        return res.status(400).json({ error: 'Judul program tidak boleh kosong' });
      }

      try {
        const existing = await query(`SELECT * FROM programs WHERE id = ? AND is_deleted = FALSE`, [id]);
        if (existing.length > 0) {
          const program = existing[0];
          if (status && (status === 'Membuka Mitra' || status === 'Sedang Berjalan')) {
            const partners = await query(`SELECT verification_status FROM partners WHERE id = ?`, [program.partner_id]);
            if (partners.length > 0 && partners[0].verification_status !== 'Verified') {
              return res.status(422).json({
                error: 'Program hanya dapat dipublikasikan jika organisasi pemilik berstatus Verified.',
              });
            }
          }

          const newBudget = budget !== undefined ? Number(budget) : program.budget;
          const newFormattedBudget = budget !== undefined ? formatRupiah(newBudget) : program.budget_formatted;
          const newSdgs = sdgs !== undefined ? JSON.stringify(Array.isArray(sdgs) ? sdgs : [sdgs]) : program.sdgs;

          await execute(
            `UPDATE programs SET
              title = COALESCE(?, title),
              category = COALESCE(?, category),
              location = COALESCE(?, location),
              budget = ?,
              budget_formatted = ?,
              timeline = COALESCE(?, timeline),
              status = COALESCE(?, status),
              objectives = COALESCE(?, objectives),
              background = COALESCE(?, background),
              kpi = COALESCE(?, kpi),
              sdgs = ?,
              proposal_file = COALESCE(?, proposal_file),
              proposal_url = COALESCE(?, proposal_url),
              img = COALESCE(?, img)
            WHERE id = ?`,
            [
              title ? title.trim() : null,
              category ? category.trim() : null,
              location ? location.trim() : null,
              newBudget,
              newFormattedBudget,
              timeline ? timeline.trim() : null,
              status || null,
              objectives ? objectives.trim() : null,
              background !== undefined ? background : null,
              kpi !== undefined ? kpi : null,
              newSdgs,
              proposal_file !== undefined ? proposal_file : null,
              proposal_url !== undefined ? proposal_url : null,
              img !== undefined ? img : null,
              id,
            ]
          );

          return res.json({
            success: true,
            message: 'Program CSR berhasil diperbarui',
            programId: Number(id),
          });
        }
      } catch (mysqlErr) {
        if (!['ECONNREFUSED', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR'].includes(mysqlErr.code)) {
          throw mysqlErr;
        }
      }

      // Fallback in-memory
      const idNum = Number(id);
      const programToUpdate = (db.data.programs || []).find((p) => p.id === idNum && !p.is_deleted);
      if (!programToUpdate) {
        return res.status(404).json({ error: `Program dengan ID ${id} tidak ditemukan` });
      }

      if (status && (status === 'Membuka Mitra' || status === 'Sedang Berjalan')) {
        const part = (db.data.partners || []).find((p) => p.id === (programToUpdate.partnerId || programToUpdate.partner_id));
        if (part && part.verification_status && part.verification_status !== 'Verified') {
          return res.status(422).json({
            error: 'Program hanya dapat dipublikasikan jika organisasi pemilik berstatus Verified.',
          });
        }
      }

      const updated = db.update((d) => {
        const item = (d.programs || []).find((p) => p.id === idNum);
        if (!item) return null;
        if (title) item.title = title.trim();
        if (category) item.category = category.trim();
        if (location) item.location = location.trim();
        if (budget !== undefined) {
          item.budget = Number(budget);
          item.budgetFormatted = formatRupiah(Number(budget));
        }
        if (timeline) item.timeline = timeline.trim();
        if (status) item.status = status;
        if (objectives) item.objectives = objectives.trim();
        if (desc) item.desc = desc;
        if (background !== undefined) item.background = background;
        if (kpi !== undefined) item.kpi = kpi;
        if (sdgs !== undefined) item.sdgs = Array.isArray(sdgs) ? sdgs : [sdgs];
        if (proposal_file !== undefined) item.proposalFile = proposal_file;
        if (img !== undefined) item.img = img;
        return item;
      });

      if (!updated) {
        return res.status(404).json({ error: `Program dengan ID ${id} tidak ditemukan` });
      }

      res.json({
        success: true,
        message: 'Program CSR berhasil diperbarui!',
        program: updated,
      });
    } catch (error) {
      console.error('[PBI-05] Error PUT /api/programs/:id:', error);
      res.status(500).json({ error: 'Gagal memperbarui program CSR', details: error.message });
    }
  });

  /**
   * [PBI-05 AC-4] DELETE /api/programs/:id
   * Menghapus draft atau menonaktifkan program yang belum terikat kolaborasi aktif.
   * Menolak jika program memiliki proyek aktif!
   */
  router.delete('/programs/:id', async (req, res) => {
    try {
      const { id } = req.params;

      try {
        const rows = await query(`SELECT id, partner_id, status, has_active_project FROM programs WHERE id = ?`, [id]);
        if (rows.length > 0) {
          const program = rows[0];
          // [AC-4] Proteksi: Program dengan proyek aktif tidak dapat dihapus permanen
          if (program.has_active_project || program.status === 'Sedang Berjalan') {
            return res.status(409).json({
              error: 'Penghapusan ditolak: Program sedang terikat dalam kolaborasi atau proyek aktif. Program hanya dapat dinonaktifkan.',
              has_active_project: true,
              status: program.status,
            });
          }

          await execute(`UPDATE programs SET is_deleted = TRUE, status = 'Nonaktif' WHERE id = ?`, [id]);
          return res.json({
            success: true,
            message: 'Program CSR berhasil dinonaktifkan/dihapus.',
            programId: Number(id),
          });
        }
      } catch (mysqlErr) {
        if (!['ECONNREFUSED', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR'].includes(mysqlErr.code)) {
          throw mysqlErr;
        }
      }

      // Fallback in-memory
      const idNum = Number(id);
      const program = (db.data.programs || []).find((p) => p.id === idNum);
      if (!program) {
        return res.status(404).json({ error: `Program dengan ID ${id} tidak ditemukan` });
      }

      if (program.status === 'Sedang Berjalan' || program.has_active_project) {
        return res.status(409).json({
          error: 'Penghapusan ditolak: Program sedang terikat dalam proyek aktif (Sedang Berjalan).',
          has_active_project: true,
          status: program.status,
        });
      }

      db.update((d) => {
        d.programs = (d.programs || []).filter((p) => p.id !== idNum);
      });

      res.json({
        success: true,
        message: 'Program CSR berhasil dihapus dari sistem.',
        programId: idNum,
      });
    } catch (error) {
      console.error('[PBI-05] Error DELETE /api/programs/:id:', error);
      res.status(500).json({ error: 'Gagal menghapus program', details: error.message });
    }
  });


  // ==========================================================================
  // PBI-06: TARGET PENERIMA MANFAAT (Beneficiary Target)
  // ==========================================================================

  /**
   * [PBI-06 AC-2] GET /api/programs/:id/beneficiaries
   * Melihat daftar target penerima manfaat pada program tertentu
   */
  const handleGetBeneficiaries = async (req, res) => {
    try {
      const programId = Number(req.params.id || req.params.programId);

      try {
        const program = await query(`SELECT id, title FROM programs WHERE id = ? AND is_deleted = FALSE`, [programId]);
        if (program.length > 0) {
          const rows = await query(
            `SELECT id, program_id, category, target_count, unit, description, is_reported, created_at, updated_at
             FROM program_beneficiaries
             WHERE program_id = ?
             ORDER BY id ASC`,
            [programId]
          );

          return res.json({
            programId,
            programTitle: program[0].title,
            targets: rows.map((r) => ({ ...r, is_reported: Boolean(r.is_reported) })),
          });
        }
      } catch (mysqlErr) {
        if (!['ECONNREFUSED', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR'].includes(mysqlErr.code)) {
          throw mysqlErr;
        }
      }

      // Fallback in-memory
      const program = (db.data.programs || []).find((p) => p.id === programId && !p.is_deleted);
      const allBeneficiaries = getMemoryBeneficiaries();
      const targets = allBeneficiaries.filter((b) => Number(b.program_id) === programId);

      res.json({
        programId,
        programTitle: program ? program.title : `Program #${programId}`,
        targets,
      });
    } catch (error) {
      console.error('[PBI-06] Error GET beneficiaries:', error);
      res.status(500).json({ error: 'Gagal memuat target penerima manfaat', details: error.message });
    }
  };

  /**
   * [PBI-06 AC-1, AC-3] POST /api/programs/:id/beneficiaries
   * Menambahkan target penerima manfaat baru pada program tertentu
   */
  const handleAddBeneficiary = async (req, res) => {
    try {
      const programId = Number(req.params.id || req.params.programId);
      const { category, target_count, unit, description } = req.body || {};

      // 1. Validasi input terlebih dahulu (AC-3: validasi angka dan satuan)
      if (!category || !String(category).trim()) {
        return res.status(400).json({ error: 'Kategori penerima manfaat wajib diisi (contoh: Nelayan, Siswa SD, dsb)' });
      }

      const countNum = Number(target_count);
      if (target_count === undefined || target_count === null || isNaN(countNum) || countNum <= 0) {
        return res.status(400).json({ error: 'Jumlah target penerima manfaat harus berupa angka lebih dari 0' });
      }

      if (!unit || !String(unit).trim()) {
        return res.status(400).json({ error: 'Satuan target penerima manfaat wajib diisi (contoh: Orang, KK, Jiwa)' });
      }

      // 2. Simpan ke MySQL jika online
      try {
        const program = await query(`SELECT id FROM programs WHERE id = ? AND is_deleted = FALSE`, [programId]);
        if (program.length > 0) {
          const result = await execute(
            `INSERT INTO program_beneficiaries (program_id, category, target_count, unit, description, is_reported)
             VALUES (?, ?, ?, ?, ?, FALSE)`,
            [
              programId,
              String(category).trim(),
              countNum,
              String(unit).trim(),
              description ? String(description).trim() : null,
            ]
          );

          return res.status(201).json({
            success: true,
            message: 'Target penerima manfaat berhasil ditambahkan ke MySQL',
            beneficiaryId: result.insertId,
            programId,
          });
        }
      } catch (mysqlErr) {
        if (!['ECONNREFUSED', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR'].includes(mysqlErr.code)) {
          throw mysqlErr;
        }
      }

      // Fallback in-memory
      const newBeneficiary = db.update((d) => {
        if (!d.programBeneficiaries) {
          d.programBeneficiaries = [
            { id: 1, program_id: 1, category: 'Keluarga Nelayan & Petani Tambak', target_count: 1200, unit: 'KK', description: 'Mendapat manfaat langsung restorasi tambak dan pelatihan kepiting bakau', is_reported: true },
            { id: 2, program_id: 1, category: 'Kelompok Usaha Ibu Pesisir', target_count: 60, unit: 'Kelompok', description: 'Pelatihan pengolahan produk mangrove bernilai tambah', is_reported: false },
            { id: 3, program_id: 2, category: 'Keluarga Desa Rawan Kekeringan', target_count: 850, unit: 'Keluarga', description: 'Menerima sambungan pipa air bersih langsung ke tandon rumah tangga', is_reported: false },
            { id: 4, program_id: 3, category: 'Siswa Sekolah Dasar Pesisir', target_count: 320, unit: 'Siswa', description: 'Menerima modul edukasi ekologi mangrove dan beasiswa perlengkapan sekolah', is_reported: false },
          ];
        }
        const created = {
          id: nextId(d.programBeneficiaries),
          program_id: programId,
          category: String(category).trim(),
          target_count: countNum,
          unit: String(unit).trim(),
          description: description ? String(description).trim() : '',
          is_reported: false,
        };
        d.programBeneficiaries.push(created);
        return created;
      });

      res.status(201).json({
        success: true,
        message: 'Target penerima manfaat berhasil ditambahkan!',
        beneficiary: newBeneficiary,
        beneficiaryId: newBeneficiary.id,
        programId,
      });
    } catch (error) {
      console.error('[PBI-06] Error POST beneficiary:', error);
      res.status(500).json({ error: 'Gagal menambahkan target penerima manfaat', details: error.message });
    }
  };

  /**
   * [PBI-06 AC-3] PUT /api/programs/:id/beneficiaries/:beneficiaryId & /api/beneficiaries/:id
   * Mengubah data target penerima manfaat (jumlah, kategori, satuan)
   */
  const handleUpdateBeneficiary = async (req, res) => {
    try {
      const beneficiaryId = Number(req.params.beneficiaryId || req.params.id);
      const { category, target_count, unit, description } = req.body || {};

      // Validasi angka jika dikirim
      let countNum;
      if (target_count !== undefined) {
        countNum = Number(target_count);
        if (isNaN(countNum) || countNum <= 0) {
          return res.status(400).json({ error: 'Jumlah target penerima manfaat harus berupa angka lebih dari 0' });
        }
      }

      // Validasi satuan jika dikirim
      if (unit !== undefined && (!unit || !String(unit).trim())) {
        return res.status(400).json({ error: 'Satuan target penerima manfaat tidak boleh kosong' });
      }

      if (category !== undefined && (!category || !String(category).trim())) {
        return res.status(400).json({ error: 'Kategori penerima manfaat tidak boleh kosong' });
      }

      try {
        const existing = await query(`SELECT * FROM program_beneficiaries WHERE id = ?`, [beneficiaryId]);
        if (existing.length > 0) {
          const current = existing[0];
          await execute(
            `UPDATE program_beneficiaries SET
              category = COALESCE(?, category),
              target_count = ?,
              unit = ?,
              description = COALESCE(?, description)
             WHERE id = ?`,
            [
              category ? String(category).trim() : null,
              countNum !== undefined ? countNum : current.target_count,
              unit !== undefined ? String(unit).trim() : current.unit,
              description !== undefined ? description : null,
              beneficiaryId,
            ]
          );

          return res.json({
            success: true,
            message: 'Target penerima manfaat berhasil diperbarui di MySQL',
            beneficiaryId,
          });
        }
      } catch (mysqlErr) {
        if (!['ECONNREFUSED', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR'].includes(mysqlErr.code)) {
          throw mysqlErr;
        }
      }

      // Fallback in-memory
      const updated = db.update((d) => {
        const allBeneficiaries = d.programBeneficiaries || getMemoryBeneficiaries();
        const target = allBeneficiaries.find((b) => b.id === beneficiaryId);
        if (!target) return null;

        if (category) target.category = String(category).trim();
        if (countNum !== undefined) target.target_count = countNum;
        if (unit) target.unit = String(unit).trim();
        if (description !== undefined) target.description = String(description).trim();
        return target;
      });

      if (!updated) {
        return res.status(404).json({ error: `Target penerima manfaat dengan ID ${beneficiaryId} tidak ditemukan` });
      }

      res.json({
        success: true,
        message: 'Target penerima manfaat berhasil diperbarui!',
        beneficiary: updated,
        beneficiaryId,
      });
    } catch (error) {
      console.error('[PBI-06] Error PUT beneficiary:', error);
      res.status(500).json({ error: 'Gagal memperbarui target penerima manfaat', details: error.message });
    }
  };

  /**
   * [PBI-06 AC-4] DELETE /api/programs/:id/beneficiaries/:beneficiaryId & /api/beneficiaries/:id
   * Menghapus target penerima manfaat jika belum dipakai dalam laporan final.
   * Menolak jika is_reported = true!
   */
  const handleDeleteBeneficiary = async (req, res) => {
    try {
      const beneficiaryId = Number(req.params.beneficiaryId || req.params.id);

      try {
        const rows = await query(`SELECT id, program_id, is_reported FROM program_beneficiaries WHERE id = ?`, [beneficiaryId]);
        if (rows.length > 0) {
          const target = rows[0];
          // [AC-4] Proteksi data: Jika sudah dipakai dalam laporan final, tidak boleh dihapus
          if (target.is_reported) {
            return res.status(409).json({
              error: 'Penghapusan ditolak: Target penerima manfaat ini telah digunakan dalam laporan final program. Data historis harus dipertahankan dan hanya dapat dikoreksi melalui riwayat laporan.',
              is_reported: true,
            });
          }

          await execute(`DELETE FROM program_beneficiaries WHERE id = ?`, [beneficiaryId]);
          return res.json({
            success: true,
            message: 'Target penerima manfaat berhasil dihapus dari MySQL',
            beneficiaryId,
          });
        }
      } catch (mysqlErr) {
        if (!['ECONNREFUSED', 'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR'].includes(mysqlErr.code)) {
          throw mysqlErr;
        }
      }

      // Fallback in-memory
      let isReported = false;
      let notFound = false;

      db.update((d) => {
        const allBeneficiaries = d.programBeneficiaries || getMemoryBeneficiaries();
        const target = allBeneficiaries.find((b) => b.id === beneficiaryId);
        if (!target) {
          notFound = true;
          return;
        }
        if (target.is_reported) {
          isReported = true;
          return;
        }
        const idx = allBeneficiaries.findIndex((b) => b.id === beneficiaryId);
        if (idx !== -1) allBeneficiaries.splice(idx, 1);
      });

      if (notFound) {
        return res.status(404).json({ error: `Target penerima manfaat dengan ID ${beneficiaryId} tidak ditemukan` });
      }

      if (isReported) {
        return res.status(409).json({
          error: 'Penghapusan ditolak: Target penerima manfaat ini telah digunakan dalam laporan final program. Data historis harus dipertahankan.',
          is_reported: true,
        });
      }

      res.json({
        success: true,
        message: 'Target penerima manfaat berhasil dihapus.',
        beneficiaryId,
      });
    } catch (error) {
      console.error('[PBI-06] Error DELETE beneficiary:', error);
      res.status(500).json({ error: 'Gagal menghapus target penerima manfaat', details: error.message });
    }
  };

  // --- ROUTE BINDINGS UNTUK PBI-06 (Mendukung Standar Nested dan Flat Alias) ---
  router.get('/programs/:id/beneficiaries', handleGetBeneficiaries);
  router.get('/programs/:programId/beneficiaries', handleGetBeneficiaries);

  router.post('/programs/:id/beneficiaries', handleAddBeneficiary);
  router.post('/programs/:programId/beneficiaries', handleAddBeneficiary);

  router.put('/programs/:id/beneficiaries/:beneficiaryId', handleUpdateBeneficiary);
  router.put('/programs/:programId/beneficiaries/:beneficiaryId', handleUpdateBeneficiary);
  router.put('/beneficiaries/:id', handleUpdateBeneficiary);

  router.delete('/programs/:id/beneficiaries/:beneficiaryId', handleDeleteBeneficiary);
  router.delete('/programs/:programId/beneficiaries/:beneficiaryId', handleDeleteBeneficiary);
  router.delete('/beneficiaries/:id', handleDeleteBeneficiary);

  return router;
}

export default createProgramsMysqlRouter;
