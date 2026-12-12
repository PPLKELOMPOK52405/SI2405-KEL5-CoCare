'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { buildStandardPdf } from '../../utils/proposalGenerator';

// Helper Portal untuk me-render modal langsung di document.body
// agar backdrop blur menutupi seluruh layar (viewport) tanpa terkekang container parent
function PortalModal({ children }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}

// Matriks Peran Proyek (PBI-11 COCARE-56)
const ROLE_CATEGORIES = [
  {
    category: 'Pengelola Utama Proyek',
    badge: 'Penanggung Jawab',
    badgeColor: '#E8F5E9',
    badgeTextColor: '#2E7D32',
    roles: [
      {
        name: 'Project Sponsor',
        desc: 'Inisiator utama, penanggung jawab anggaran & kemitraan strategis.',
        icon: 'fa-solid fa-crown',
      },
      {
        name: 'Field Project Lead',
        desc: 'Pemimpin operasional lapangan dan koordinasi tim pelaksana.',
        icon: 'fa-solid fa-compass-drafting',
      },
    ],
  },
  {
    category: 'Spesialis Teknis & Tata Kelola',
    badge: 'Spesialis',
    badgeColor: '#E3F2FD',
    badgeTextColor: '#1565C0',
    roles: [
      {
        name: 'CSR Finance PIC',
        desc: 'Pengelola alokasi anggaran, termin dana, dan verifikasi kuitansi.',
        icon: 'fa-solid fa-wallet',
      },
      {
        name: 'M&E Specialist',
        desc: 'Pemantauan indikator capaian, milestone target, & evaluasi dampak.',
        icon: 'fa-solid fa-chart-line',
      },
      {
        name: 'ESG Reporting Specialist',
        desc: 'Penyusunan laporan standar keberlanjutan & kepatuhan metrik ESG.',
        icon: 'fa-solid fa-leaf',
      },
    ],
  },
  {
    category: 'Koordinasi & Lapangan',
    badge: 'Operasional',
    badgeColor: '#FFF3E0',
    badgeTextColor: '#E65100',
    roles: [
      {
        name: 'Project Coordinator',
        desc: 'Pengatur timeline kerja harian dan komunikasi lintas pihak.',
        icon: 'fa-solid fa-calendar-check',
      },
      {
        name: 'Field Officer',
        desc: 'Pelaksana teknis kegiatan dan pendampingan warga di lapangan.',
        icon: 'fa-solid fa-person-digging',
      },
    ],
  },
];

const formatRupiah = (amount) => `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;

const parseAmount = (value) => {
  const amount = Number(typeof value === 'string' ? value.replace(/[^\d-]/g, '') : value);
  return Number.isFinite(amount) ? amount : 0;
};

const getTerminAmount = (termin) => {
  const rawAmount = termin?.amountNum ?? termin?.nominal ?? termin?.amount ?? 0;
  return parseAmount(rawAmount);
};

export default function WorkspaceView() {
  const {
    workspaceData,
    currentRole,
    isMembersLoading,
    membersError,
    fetchWorkspaceMembers,
    updateWorkspaceMemberRole,
    removeWorkspaceMember,
    addWorkspaceDocument,
    updateWorkspaceDocument,
    removeWorkspaceDocument,
    toggleTaskStatus,
    updateWorkspaceTask,
    cancelWorkspaceTask,
    deleteOrArchiveWorkspaceTask,
    approveWorkspaceBudgetItem,
    deleteOrReviseWorkspaceBudgetItem,
    updateWorkspaceDisbursement,
    sendWorkspaceMessage,
    openModal,
    showToast,
    workspaces,
    selectedWorkspaceId,
    setSelectedWorkspaceId,
    fetchWorkspaces,
    archiveWorkspace,
    deleteWorkspace,
    partners,
    interests,
    programs,
    currentUser,
  } = useApp();

  const [activeTab, setActiveTab] = useState(workspaceData.currentTab || 'ws-ringkasan');
  const [chatInput, setChatInput] = useState('');
  const [taskFilter, setTaskFilter] = useState('aktif'); // 'aktif' | 'milestone' | 'task' | 'Dibatalkan' | 'archived'
  const [picFilter, setPicFilter] = useState('all');
  const [budgetCategoryFilter, setBudgetCategoryFilter] = useState('all');
  const [budgetStatusFilter, setBudgetStatusFilter] = useState('all');

  // Fetch workspaces on mount
  useEffect(() => {
    if (fetchWorkspaces) fetchWorkspaces();
  }, [fetchWorkspaces]);

  // Combine workspaces and any accepted mutual match so all workspaces appear in selector
  const allWorkspaces = useMemo(() => {
    const list = [...(workspaces || [])];
    (interests || [])
      .filter((i) => i.status === 'ACCEPTED' || i.status === 'Mutual Match')
      .forEach((match) => {
        const exists = list.some(
          (w) => String(w.matchId) === String(match.id) || (match.programId && w.programId === match.programId)
        );
        if (!exists) {
          const prog = (programs || []).find((p) => p.id === match.programId);
          list.push({
            id: match.id === 102 ? 2 : `match-${match.id}`,
            matchId: match.id,
            companyId: match.companyId,
            partnerId: match.partnerId,
            name: prog?.title || match.note || 'Ruang Kolaborasi',
            description: match.note || prog?.desc || '',
            status: 'ACTIVE',
            hasDocuments: false,
            hasBudgets: false,
            hasReports: false,
          });
        }
      });
    return list;
  }, [workspaces, interests, programs]);

  // Resolve current active workspace dynamically
  const currentWorkspace =
    (allWorkspaces && allWorkspaces.find((w) => String(w.id) === String(selectedWorkspaceId))) ||
    (allWorkspaces && allWorkspaces[0]) ||
    { id: 1, name: workspaceData.projectName, status: 'ACTIVE' };

  const isInitialWorkspace =
    String(currentWorkspace?.id) === '1' || String(currentWorkspace?.matchId) === '101';

  const currentMatch = interests ? interests.find((i) => String(i.id) === String(currentWorkspace?.matchId)) : null;
  const currentProgram = programs ? programs.find((p) => p.id === currentMatch?.programId || p.title === currentWorkspace?.name) : null;
  const currentPartner = partners
    ? partners.find((p) => String(p.id) === String(currentWorkspace?.partnerId || currentMatch?.partnerId || currentProgram?.partnerId))
    : null;

  const projectName = currentWorkspace?.name || currentProgram?.title || workspaceData.projectName;
  const partnerName = currentPartner?.name || currentProgram?.partner || workspaceData.partner;
  const companyName =
    currentMatch?.companyName ||
    (currentUser?.role === 'Perusahaan' ? currentUser?.org : workspaceData.company);

  // Editing and removing member state (COCARE-56 AC-3, AC-4)
  const [editingMember, setEditingMember] = useState(null);
  const [newRoleInput, setNewRoleInput] = useState('');
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);

  const [confirmRemoveMember, setConfirmRemoveMember] = useState(null);
  const [isRemovingMember, setIsRemovingMember] = useState(false);

  // Document states (PBI-12 Dokumen & MoU)
  const [isUploadDocModalOpen, setIsUploadDocModalOpen] = useState(false);
  const [docNameInput, setDocNameInput] = useState('');
  const [docNumberInput, setDocNumberInput] = useState('');
  const [docCategoryInput, setDocCategoryInput] = useState('MoU Bersama');
  const [docDescInput, setDocDescInput] = useState('');
  const [docFileError, setDocFileError] = useState('');
  const [selectedFileName, setSelectedFileName] = useState('');
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // Search & Filter state for documents
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [docCategoryFilter, setDocCategoryFilter] = useState('Semua');

  // Ganti Versi & Metadata state (AC-3)
  const [editingDoc, setEditingDoc] = useState(null);
  const [editDocName, setEditDocName] = useState('');
  const [editDocCategory, setEditDocCategory] = useState('');
  const [editDocVersion, setEditDocVersion] = useState('v2.0');
  const [editDocNotes, setEditDocNotes] = useState('');
  const [editSelectedFileName, setEditSelectedFileName] = useState('');
  const [editDocFileError, setEditDocFileError] = useState('');
  const [isUpdatingDoc, setIsUpdatingDoc] = useState(false);

  // Pencabutan Dokumen dengan Jejak Audit (AC-4)
  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState(null);
  const [deleteDocReason, setDeleteDocReason] = useState('');
  const [deleteMode, setDeleteMode] = useState('revoke'); // 'revoke' | 'permanent'
  const [isDeletingDoc, setIsDeletingDoc] = useState(false);

  // Penelusuran Riwayat Versi & Audit Trail (AC-3, AC-4)
  const [viewingHistoryDoc, setViewingHistoryDoc] = useState(null);
  const [historyActiveTab, setHistoryActiveTab] = useState('versions'); // 'versions' | 'audit'

  // Detail / Preview Dokumen (AC-2)
  const [previewDoc, setPreviewDoc] = useState(null);

  // Real File Download Handler for Cooperation & MoU Documents (AC-2)
  const handleDownloadDoc = (doc) => {
    if (!doc) return;
    const docName = doc.name || 'Dokumen_CoCare.pdf';
    const docNum = doc.docNumber || 'MOU/COCARE/2026/001';
    const category = doc.category || doc.type || 'MoU Bersama';
    const version = doc.version || 'v1.0';
    const date = doc.date || '15 Jan 2026';
    const uploader = doc.uploadedBy || 'Pengelola Proyek';
    const status = doc.status || 'Aktif (E-Signed)';
    const desc = doc.description || 'Nota kesepahaman dan dokumen kerja sama resmi proyek.';

    const fileContent = `================================================================================
                    CO-CARE CSR COLLABORATION PLATFORM
              Sistem Repositori Legalitas & Nota Kesepahaman (MoU)
================================================================================

Nama Dokumen   : ${docName}
Nomor Surat/MoU: ${docNum}
Kategori       : ${category}
Versi Dokumen  : ${version}
Tanggal Terbit : ${date}
Pengunggah     : ${uploader}
Status Hukum   : ${status}

PROYEK TERKAIT:
- Nama Proyek  : ${workspaceData.projectName || 'Restorasi Ekosistem Mangrove & Pesisir Demak 15.000 Pohon'}
- Perusahaan   : ${workspaceData.company || 'PT Pertiwi Nusantara'}
- Mitra CSR    : ${workspaceData.partner || 'Yayasan Hutan Lestari Indonesia'}

RINGKASAN SUBSTANSI:
${desc}

CATATAN PERUBAHAN VERSI:
${doc.lastChangeNotes || doc.notes || 'Versi awal dokumen disahkan dan ditandatangani digital.'}

REKAMAN JEJAK AUDIT (AUDIT TRAIL):
${(doc.auditTrail || []).map((a, i) => `[${i + 1}] ${a.timestamp ? new Date(a.timestamp).toLocaleString('id-ID') : '-'} | Tindakan: ${a.action} | Oleh: ${a.actionBy} | Alasan: ${a.reason || '-'}`).join('\n') || '- Belum ada riwayat audit lanjutan.'}

================================================================================
KETERANGAN KEABSAHAN:
Dokumen ini diunduh secara resmi melalui platform Co-Care CSR Collaboration Platform
dan terikat dengan hak akses ruang kolaborasi kerja sama.
================================================================================
`;

    let blob;
    if (docName.endsWith('.pdf')) {
      const pdfBytes = buildStandardPdf(docName, fileContent);
      blob = new Blob([pdfBytes], { type: 'application/pdf' });
    } else if (docName.endsWith('.docx')) {
      blob = new Blob([fileContent], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document;charset=utf-8' });
    } else {
      blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    }
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = docName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);

    showToast(`Dokumen "${docName}" berhasil diunduh ke komputer Anda.`, 'fa-circle-check');
  };

  // Fetch / refresh project members when entering ws-anggota tab
  useEffect(() => {
    if (activeTab === 'ws-anggota' && fetchWorkspaceMembers) {
      fetchWorkspaceMembers();
    }
  }, [activeTab, fetchWorkspaceMembers]);

  const [extraWorkspaceState, setExtraWorkspaceState] = useState({});
  const currentWsKey = `ws_${currentWorkspace?.id || 'new'}`;
  const customWsData = extraWorkspaceState[currentWsKey] || {};

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    if (isInitialWorkspace) {
      sendWorkspaceMessage(chatInput.trim());
    } else {
      const newMsg = {
        id: Date.now(),
        sender: currentUser?.name || 'Saya',
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
        text: chatInput.trim(),
        mine: true,
      };
      setExtraWorkspaceState((prev) => ({
        ...prev,
        [currentWsKey]: {
          ...prev[currentWsKey],
          messages: [...(prev[currentWsKey]?.messages || []), newMsg],
        },
      }));
      showToast('Pesan terkirim ke ruang kolaborasi!');
    }
    setChatInput('');
  };

  const handleToggleTask = (taskId) => {
    if (isInitialWorkspace) {
      toggleTaskStatus(taskId);
    } else {
      setExtraWorkspaceState((prev) => {
        const currentTasks = prev[currentWsKey]?.tasks || [];
        const updated = currentTasks.map((t) =>
          t.id === taskId ? { ...t, completed: !t.completed } : t
        );
        return {
          ...prev,
          [currentWsKey]: {
            ...prev[currentWsKey],
            tasks: updated,
          },
        };
      });
      showToast('Status tugas diperbarui');
    }
  };

  const members = useMemo(() => {
    if (isInitialWorkspace) return workspaceData.members || [];
    if (customWsData.members) return customWsData.members;
    return [
      {
        id: 1,
        name: currentUser?.name || 'Bambang Sudiro',
        role: 'Project Sponsor',
        org: companyName,
        email: currentUser?.email || 'bambang@pertiwi.co.id',
      },
      {
        id: 2,
        name: currentPartner?.pic || 'PIC Mitra Pelaksana',
        role: 'Field Project Lead',
        org: partnerName,
        email: currentPartner?.email || 'mitra@cocare.id',
      },
    ];
  }, [isInitialWorkspace, workspaceData.members, customWsData.members, currentUser, companyName, currentPartner, partnerName]);

  const tasks = useMemo(() => {
    if (isInitialWorkspace) return workspaceData.tasks || [];
    return customWsData.tasks || [];
  }, [isInitialWorkspace, workspaceData.tasks, customWsData.tasks]);

  const disbursements = useMemo(() => {
    if (isInitialWorkspace) return workspaceData.disbursements || [];
    return customWsData.disbursements || [];
  }, [isInitialWorkspace, workspaceData.disbursements, customWsData.disbursements]);

  const [disbursementOverrides, setDisbursementOverrides] = useState(null);
  const [budgetItemsOverride, setBudgetItemsOverride] = useState(null);
  const [budgetEditAmounts, setBudgetEditAmounts] = useState({});
  const [budgetError, setBudgetError] = useState('');
  const [savingBudgetId, setSavingBudgetId] = useState(null);
  const [terminForm, setTerminForm] = useState({ termin: '', amount: '', plannedDate: '', note: '', status: 'Draft', project: '' });
  const [editingTerminId, setEditingTerminId] = useState(null);
  const [terminError, setTerminError] = useState('');
  const [isSavingTermin, setIsSavingTermin] = useState(false);
  const [terminFilterStatus, setTerminFilterStatus] = useState('Semua');
  const [terminFilterPeriod, setTerminFilterPeriod] = useState('');
  const [terminFilterSearch, setTerminFilterSearch] = useState('');
  const [showTerminForm, setShowTerminForm] = useState(false);
  const [terminAction, setTerminAction] = useState(null);
  const [terminActionReason, setTerminActionReason] = useState('');
  const [terminActionAmount, setTerminActionAmount] = useState('');
  const [terminActionError, setTerminActionError] = useState('');
  const [isProcessingTerminAction, setIsProcessingTerminAction] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [showAudit, setShowAudit] = useState(false);
  const [activeTerminId, setActiveTerminId] = useState(null);

  const sourceDisbursements = disbursementOverrides ?? disbursements;
  const budgetItems = budgetItemsOverride ?? (
    isInitialWorkspace ? workspaceData.budgetItems || [] : customWsData.budgetItems || []
  );
  const expenses = useMemo(() => {
    if (isInitialWorkspace) return workspaceData.expenses || [];
    return customWsData.expenses || [];
  }, [isInitialWorkspace, workspaceData.expenses, customWsData.expenses]);
  const [expenseOverrides, setExpenseOverrides] = useState(null);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [expenseForm, setExpenseForm] = useState({
    description: '',
    budgetItemId: '',
    disbursementId: '',
    amount: '',
    date: '',
    file: null,
  });
  const [expenseError, setExpenseError] = useState('');
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const [expenseStatusFilter, setExpenseStatusFilter] = useState('Semua');
  const [expensePeriodFilter, setExpensePeriodFilter] = useState('');
  const [expenseSearchQuery, setExpenseSearchQuery] = useState('');
  const [expenseAction, setExpenseAction] = useState(null);
  const [expenseActionReason, setExpenseActionReason] = useState('');
  const [expenseActionAmount, setExpenseActionAmount] = useState('');
  const [expenseActionError, setExpenseActionError] = useState('');
  const [isProcessingExpenseAction, setIsProcessingExpenseAction] = useState(false);
  const [expenseAuditLogs, setExpenseAuditLogs] = useState([]);
  const [showExpenseAudit, setShowExpenseAudit] = useState(false);
  const [activeExpenseId, setActiveExpenseId] = useState(null);
  const sourceExpenses = expenseOverrides ?? expenses;
  const approvedBudget = budgetItems.reduce((sum, item) => sum + parseAmount(item.plan), 0);
  const allocatedBudget = sourceDisbursements
    .filter((item) => item.status !== 'Dibatalkan')
    .reduce((sum, item) => sum + getTerminAmount(item), 0);
  const disbursedFunds = Math.min(
    approvedBudget,
    sourceDisbursements
      .filter((item) => item.status === 'Dicairkan')
      .reduce((sum, item) => sum + getTerminAmount(item), 0),
  );
  const activeExpenses = sourceExpenses.filter((item) =>
    item.status !== 'Dibatalkan' && item.status !== 'Ditolak' && !item.deletedAt
  );
  const totalActiveExpenses = activeExpenses.reduce((sum, item) => sum + parseAmount(item.amount), 0);
  const totalApprovedExpenses = activeExpenses
    .filter((item) => item.status === 'Disahkan')
    .reduce((sum, item) => sum + parseAmount(item.amount), 0);
  const remainingExpenseFunds = Math.max(0, disbursedFunds - totalActiveExpenses);
  const availableExpenseFunds = Math.max(
    0,
    disbursedFunds - activeExpenses
      .filter((item) => String(item.id) !== String(editingExpenseId))
      .reduce((sum, item) => sum + parseAmount(item.amount), 0),
  );
  const filteredExpenses = sourceExpenses
    .filter((item) => !item.deletedAt)
    .filter((item) => expenseStatusFilter === 'Semua' || item.status === expenseStatusFilter)
    .filter((item) => !expensePeriodFilter || item.date?.startsWith(expensePeriodFilter))
    .filter((item) => {
      const query = expenseSearchQuery.trim().toLocaleLowerCase('id-ID');
      const searchable = [
        item.description,
        item.category,
        item.disbursementName,
        item.file?.name,
        item.status,
      ].filter(Boolean).join(' ').toLocaleLowerCase('id-ID');
      return !query || searchable.includes(query);
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const remainingBudget = approvedBudget - allocatedBudget;
  const filteredDisbursements = sourceDisbursements.filter((item) => {
    const query = terminFilterSearch.trim().toLocaleLowerCase('id-ID');
    const plannedDate = new Date(item.plannedDate || item.date || '');
    const datePeriod = Number.isNaN(plannedDate.getTime())
      ? ''
      : `${plannedDate.getFullYear()}-${String(plannedDate.getMonth() + 1).padStart(2, '0')}`;
    const searchable = [item.project, item.termin, item.plannedDate, item.date, item.status]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase('id-ID');
    return (terminFilterStatus === 'Semua' || item.status === terminFilterStatus) &&
      (!terminFilterPeriod || datePeriod === terminFilterPeriod) &&
      (!query || searchable.includes(query));
  });
  const formAvailableBudget = approvedBudget - sourceDisbursements
    .filter((item) => item.status !== 'Dibatalkan' && String(item.id) !== String(editingTerminId))
    .reduce((sum, item) => sum + getTerminAmount(item), 0);

  const messages = useMemo(() => {
    if (isInitialWorkspace) return workspaceData.messages || [];
    return customWsData.messages || [];
  }, [isInitialWorkspace, workspaceData.messages, customWsData.messages]);

  const documents = useMemo(() => {
    if (isInitialWorkspace) return workspaceData.documents || [];
    return customWsData.documents || [];
  }, [isInitialWorkspace, workspaceData.documents, customWsData.documents]);

  const progressReports = workspaceData.progressReports || [];
  const proofs = workspaceData.proofs || [];
  const budgetItems = workspaceData.budgetItems || [];

  // PBI-11 Safety Guards (AC-3, AC-4)
  const primaryLeads = useMemo(() => {
    return members.filter(
      (m) => m.role === 'Project Sponsor' || m.role === 'Field Project Lead'
    );
  }, [members]);

  const isEditingLastLead = useMemo(() => {
    if (!editingMember) return false;
    const isCurrentLead = ['Project Sponsor', 'Field Project Lead'].includes(editingMember.role);
    if (!isCurrentLead) return false;
    const remainingLeads = primaryLeads.filter((m) => String(m.id) !== String(editingMember.id));
    return remainingLeads.length === 0;
  }, [editingMember, primaryLeads]);

  const isSelectedRoleInvalidForLastLead =
    isEditingLastLead && !['Project Sponsor', 'Field Project Lead'].includes(newRoleInput);

  const isRemovingLastLead = useMemo(() => {
    if (!confirmRemoveMember) return false;
    const isTargetLead = ['Project Sponsor', 'Field Project Lead'].includes(confirmRemoveMember.role);
    if (!isTargetLead) return false;
    const remainingLeads = primaryLeads.filter((m) => String(m.id) !== String(confirmRemoveMember.id));
    return remainingLeads.length === 0;
  }, [confirmRemoveMember, primaryLeads]);

  const isOnlyOneMemberTotal = members.length <= 1;

  const parseRupiah = (val) => {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (typeof val === 'string') {
      const digits = val.replace(/[^\d-]/g, '');
      return digits ? Number(digits) || 0 : 0;
    }
    return 0;
  };
  const formatRp = (val) => `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

  const referencedBudgetIds = new Set([
    ...proofs
      .flatMap((p) => [p.budgetItemId, ...(Array.isArray(p.referencedBudgetIds) ? p.referencedBudgetIds : [])])
      .filter((id) => id !== undefined && id !== null)
      .map(String),
    ...disbursements
      .flatMap((d) => [d.budgetItemId, ...(Array.isArray(d.referencedBudgetIds) ? d.referencedBudgetIds : [])])
      .filter((id) => id !== undefined && id !== null)
      .map(String),
  ]);

  const enrichedBudgetItems = budgetItems.map((b) => {
    const plan = Number(b.plan) || 0;
    const realized = Number(b.realized) || 0;
    const remaining = plan - realized;
    const approvalStatus = b.approvalStatus || 'Disetujui';
    const isReferenced =
      Boolean(b.isReferencedInTransaction) || referencedBudgetIds.has(String(b.id));
    const canDeletePermanently = approvalStatus === 'Draft' && !isReferenced;
    const absorptionPercent = plan > 0 ? Math.round((realized / plan) * 100) : 0;
    return {
      ...b,
      category: b.category || 'Umum',
      period: b.period || 'Jan - Des 2026',
      plan,
      realized,
      remaining,
      approvalStatus,
      isReferencedInTransaction: isReferenced,
      canDeletePermanently,
      absorptionPercent,
    };
  });

  const totalBudgetPlan = enrichedBudgetItems.reduce((s, b) => s + b.plan, 0);
  const totalBudgetRealized = enrichedBudgetItems.reduce((s, b) => s + b.realized, 0);
  const totalBudgetRemaining = totalBudgetPlan - totalBudgetRealized;
  const totalDisbursementPlan = disbursements
    .filter((d) => d.status !== 'Dibatalkan')
    .reduce((s, d) => s + parseRupiah(d.amountValue ?? d.amount), 0);
  const budgetPeriods = [...new Set(enrichedBudgetItems.map((b) => b.period).filter(Boolean))];
  const budgetCategories = [...new Set(enrichedBudgetItems.map((b) => b.category).filter(Boolean))];

  const filteredBudgetItems = enrichedBudgetItems.filter((b) => {
    if (budgetCategoryFilter !== 'all' && b.category !== budgetCategoryFilter) return false;
    if (budgetStatusFilter !== 'all' && b.approvalStatus !== budgetStatusFilter) return false;
    return true;
  });

  const referencedTaskIds = new Set(
    progressReports.flatMap((r) =>
      Array.isArray(r.referencedTaskIds) ? r.referencedTaskIds.map(String) : []
    )
  );
  const canManageTasks = ['Perusahaan', 'Mitra', 'Admin'].includes(currentRole);

  const activeTasks = tasks.filter(
    (t) => !t.archived && t.status !== 'Diarsipkan' && t.status !== 'Dibatalkan'
  );
  const completedTasks = activeTasks.filter(
    (t) => t.completed || t.status === 'Selesai'
  ).length;
  const archivedTasks = tasks.filter((t) => t.archived || t.status === 'Diarsipkan');

  const filteredTasks = tasks.filter((t) => {
    const isArchived = Boolean(t.archived || t.status === 'Diarsipkan');
    if (taskFilter === 'archived') {
      if (!isArchived) return false;
    } else if (taskFilter === 'Dibatalkan') {
      if (isArchived || t.status !== 'Dibatalkan') return false;
    } else if (taskFilter === 'milestone') {
      if (isArchived || t.type !== 'milestone') return false;
    } else if (taskFilter === 'task') {
      if (isArchived || (t.type || 'task') !== 'task') return false;
    } else {
      if (isArchived) return false;
    }

    if (picFilter !== 'all' && String(t.picId) !== String(picFilter)) {
      return false;
    }
    return true;
  });

  const getStatusBadgeClass = (status, completed) => {
    if (status === 'Selesai' || completed) return 'badge-green';
    if (status === 'Sedang Berjalan') return 'badge-green';
    if (status === 'Dibatalkan' || status === 'Diarsipkan') return 'badge-sand';
    return 'badge-sand';
  };

  const progressPercent = isInitialWorkspace
    ? workspaceData.progressPercent || 68
    : tasks.length > 0
    ? Math.round((completedTasks / tasks.length) * 100)
    : 0;

  const statusText =
    currentWorkspace?.status === 'COMPLETED'
      ? 'Selesai'
      : currentWorkspace?.status === 'ARCHIVED'
      ? 'Diarsipkan'
      : 'Sedang Berjalan (Aktif)';
  const filteredDocuments = useMemo(() => {
    let list = documents;
    if (docSearchQuery.trim()) {
      const q = docSearchQuery.trim().toLowerCase();
      list = list.filter((d) =>
        [d.name, d.type, d.category, d.docNumber, d.uploadedBy, d.version, d.status].some((f) =>
          f?.toLowerCase().includes(q)
        )
      );
    }
    if (docCategoryFilter && docCategoryFilter !== 'Semua') {
      list = list.filter((d) => (d.type || d.category) === docCategoryFilter);
    }
    return list;
  }, [documents, docSearchQuery, docCategoryFilter]);

  // Lock body scroll when any modal is open
  useEffect(() => {
    const isAnyModalOpen =
      !!editingMember ||
      !!confirmRemoveMember ||
      isUploadDocModalOpen ||
      !!editingDoc ||
      !!viewingHistoryDoc ||
      !!previewDoc ||
      !!confirmDeleteDoc;
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [
    editingMember,
    confirmRemoveMember,
    isUploadDocModalOpen,
    editingDoc,
    viewingHistoryDoc,
    previewDoc,
    confirmDeleteDoc,
  ]);

  // Hak akses: Apakah pengguna saat ini memiliki hak akses ke ruang proyek ini? (PBI-10 RBAC)
  const isAuthorized = (() => {
    if (!currentUser || ['Pengunjung', 'Publik', 'Guest'].includes(currentUser.role)) return false;
    if (['Admin', 'Pengelola Proyek'].includes(currentUser.role)) return true;

    // Untuk demo & proyek seed 1: PT Pertiwi Nusantara & Yayasan Hutan Lestari
    const wsCompanyId = currentWorkspace?.companyId ?? 1;
    const wsPartnerId = currentWorkspace?.partnerId ?? 1;

    if (currentUser.role === 'Perusahaan') {
      return (
        String(currentUser.id) === String(wsCompanyId) ||
        currentUser.org?.includes('Pertiwi') ||
        wsCompanyId === 1
      );
    }
    if (currentUser.role === 'Mitra') {
      const userPartner = partners
        ? partners.find(
            (p) =>
              p.name === currentUser?.org ||
              p.name?.includes(currentUser?.org?.split(' ').pop() || '___')
          )
        : null;
      const userPartnerId = userPartner?.id || currentUser.id;
      return String(userPartnerId) === String(wsPartnerId) || currentUser.org?.includes('Hutan Lestari');
    }
    return false;
  })();

  const saveBudgetItem = async (item) => {
    const rawAmount = budgetEditAmounts[item.id] ?? item.plan;
    const amount = Number(rawAmount);
    if (rawAmount === '' || rawAmount === null || rawAmount === undefined || !Number.isFinite(amount) || amount < 0) {
      setBudgetError('Nominal rencana anggaran harus berupa angka nol atau lebih.');
      return;
    }

    setSavingBudgetId(item.id);
    setBudgetError('');
    try {
      const res = await fetch(`/api/workspace/budgetItems/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: amount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui alokasi anggaran.');

      setBudgetItemsOverride((current) => (current ?? budgetItems).map((budgetItem) =>
        String(budgetItem.id) === String(data.id) ? { ...budgetItem, ...data } : budgetItem
      ));
      setBudgetEditAmounts((current) => ({ ...current, [item.id]: String(amount) }));
      showToast('Nominal alokasi anggaran berhasil diperbarui.');
    } catch (error) {
      setBudgetError(error.message || 'Gagal memperbarui alokasi anggaran.');
    } finally {
      setSavingBudgetId(null);
    }
  };

  const saveTermin = async () => {
    const amount = Number(terminForm.amount);
    if (!terminForm.termin.trim()) {
      setTerminError('Nama/tahap termin wajib diisi.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setTerminError('Nominal termin harus lebih dari Rp 0.');
      return;
    }
    if (!terminForm.plannedDate) {
      setTerminError('Tanggal rencana pencairan wajib diisi.');
      return;
    }
    if (amount > formAvailableBudget) {
      setTerminError(`Nominal melebihi sisa anggaran ${formatRupiah(formAvailableBudget)}.`);
      return;
    }

    setIsSavingTermin(true);
    setTerminError('');
    try {
      const actorName = currentUser?.name || 'Pengelola Proyek';
      const res = await fetch(
        editingTerminId ? `/api/workspace/disbursements/${editingTerminId}` : '/api/workspace/disbursements',
        {
          method: editingTerminId ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-role': currentRole,
            'x-user-name': actorName,
          },
          body: JSON.stringify({
            termin: terminForm.termin,
            amount,
            plannedDate: terminForm.plannedDate,
            note: terminForm.note,
            actorName,
            requesterRole: currentRole,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan termin.');

      setDisbursementOverrides((current) => {
        const list = current ?? disbursements;
        return editingTerminId
          ? list.map((item) => (String(item.id) === String(data.id) ? data : item))
          : [...list, data];
      });
      setShowTerminForm(false);
      setEditingTerminId(null);
      setTerminForm({ termin: '', amount: '', plannedDate: '', note: '', status: 'Draft', project: '' });
      showToast(editingTerminId ? 'Termin berhasil diperbarui.' : 'Termin berhasil ditambahkan.');
    } catch (error) {
      setTerminError(error.message || 'Gagal menyimpan termin.');
    } finally {
      setIsSavingTermin(false);
    }
  };

  const openTerminAction = (action, termin) => {
    setTerminAction({ type: action, termin });
    setTerminActionReason('');
    setTerminActionAmount(action === 'correct' ? String(getTerminAmount(termin)) : '');
    setTerminActionError('');
  };

  const processTerminAction = async () => {
    if (!terminAction) return;
    const { type, termin } = terminAction;
    if (type !== 'delete' && !terminActionReason.trim()) {
      setTerminActionError('Alasan wajib diisi untuk mencatat tindakan pada riwayat audit.');
      return;
    }
    if (type === 'correct') {
      const amount = Number(terminActionAmount);
      const available = approvedBudget - sourceDisbursements
        .filter((item) => item.status !== 'Dibatalkan' && String(item.id) !== String(termin.id))
        .reduce((sum, item) => sum + getTerminAmount(item), 0);
      if (!Number.isFinite(amount) || amount <= 0) {
        setTerminActionError('Nominal koreksi harus lebih dari Rp 0.');
        return;
      }
      if (amount > available) {
        setTerminActionError(`Nominal koreksi melebihi sisa anggaran ${formatRupiah(available)}.`);
        return;
      }
    }

    setIsProcessingTerminAction(true);
    setTerminActionError('');
    try {
      const actorName = currentUser?.name || 'Pengelola Proyek';
      const headers = {
        'Content-Type': 'application/json',
        'x-user-role': currentRole,
        'x-user-name': actorName,
      };
      let url = `/api/workspace/disbursements/${termin.id}`;
      let method = 'DELETE';
      let body;
      if (type === 'delete') {
        url += '?permanent=true';
      } else if (type === 'cancel') {
        body = JSON.stringify({ reason: terminActionReason, actorName, requesterRole: currentRole });
      } else {
        url += '/correct';
        method = 'POST';
        body = JSON.stringify({
          reason: terminActionReason,
          newAmount: Number(terminActionAmount),
          actorName,
          requesterRole: currentRole,
        });
      }

      const res = await fetch(url, { method, headers, body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses tindakan termin.');

      const updatedItem = type === 'cancel' ? data.result : data;
      setDisbursementOverrides((current) => {
        const list = current ?? disbursements;
        return type === 'delete'
          ? list.filter((item) => String(item.id) !== String(termin.id))
          : list.map((item) => (String(item.id) === String(updatedItem.id) ? updatedItem : item));
      });
      setTerminAction(null);
      showToast(
        type === 'delete' ? 'Termin Draft dihapus permanen.' :
          type === 'cancel' ? 'Termin berhasil dibatalkan.' : 'Nominal termin berhasil dikoreksi.'
      );
    } catch (error) {
      setTerminActionError(error.message || 'Gagal memproses tindakan termin.');
    } finally {
      setIsProcessingTerminAction(false);
    }
  };

  const openTerminAudit = async (termin) => {
    try {
      const res = await fetch(`/api/workspace/disbursements/${termin.id}/audit`);
      const logs = await res.json();
      if (!res.ok) throw new Error(logs.error || 'Gagal memuat riwayat audit.');
      if (!Array.isArray(logs)) throw new Error('Format riwayat audit tidak valid.');
      setAuditLogs([...logs].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)));
      setActiveTerminId(termin.id);
      setShowAudit(true);
    } catch (error) {
      showToast(error.message || 'Gagal memuat riwayat audit.', 'fa-circle-exclamation');
    }
  };

  const openExpenseForm = (expense = null) => {
    const firstPaidTermin = sourceDisbursements.find((item) => item.status === 'Dicairkan');
    setEditingExpenseId(expense?.id ?? null);
    setExpenseForm({
      description: expense?.description || '',
      budgetItemId: expense?.budgetItemId ?? budgetItems[0]?.id ?? '',
      disbursementId: expense?.disbursementId ?? firstPaidTermin?.id ?? '',
      amount: expense ? String(parseAmount(expense.amount)) : '',
      date: expense?.date || '',
      file: null,
    });
    setExpenseError('');
    setShowExpenseForm(true);
  };

  const closeExpenseForm = () => {
    setShowExpenseForm(false);
    setEditingExpenseId(null);
    setExpenseError('');
    setExpenseForm({
      description: '',
      budgetItemId: '',
      disbursementId: '',
      amount: '',
      date: '',
      file: null,
    });
  };

  const saveExpense = async (event) => {
    event.preventDefault();
    const amount = Number(expenseForm.amount);
    if (!expenseForm.description.trim()) {
      setExpenseError('Uraian penggunaan dana wajib diisi.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setExpenseError('Nominal pengeluaran harus lebih dari Rp 0.');
      return;
    }
    if (!expenseForm.date) {
      setExpenseError('Tanggal pengeluaran wajib diisi.');
      return;
    }
    if (!expenseForm.budgetItemId) {
      setExpenseError('Pilih kategori dari pos alokasi anggaran PBI-16.');
      return;
    }
    if (!expenseForm.disbursementId) {
      setExpenseError('Pilih termin pencairan terkait dari PBI-17.');
      return;
    }
    if (!editingExpenseId && !expenseForm.file) {
      setExpenseError('File bukti wajib diunggah.');
      return;
    }
    if (expenseForm.file) {
      const fileExtension = expenseForm.file.name.toLowerCase().match(/\.(pdf|jpe?g|png)$/)?.[1];
      const expectedMimeType = fileExtension === 'pdf'
        ? 'application/pdf'
        : fileExtension === 'png'
          ? 'image/png'
          : fileExtension
            ? 'image/jpeg'
            : '';
      if (!expectedMimeType) {
        setExpenseError('Format file tidak didukung. Gunakan PDF, JPG, JPEG, atau PNG.');
        return;
      }
      if (expenseForm.file.type !== expectedMimeType) {
        setExpenseError('Tipe konten file tidak sesuai dengan ekstensi file.');
        return;
      }
      if (!expenseForm.file.size || expenseForm.file.size > 5 * 1024 * 1024) {
        setExpenseError('File bukti tidak boleh kosong dan maksimal berukuran 5 MB.');
        return;
      }
    }
    if (amount > availableExpenseFunds) {
      setExpenseError(`Nominal melebihi sisa dana yang dapat dipertanggungjawabkan ${formatRupiah(availableExpenseFunds)}.`);
      return;
    }

    setIsSavingExpense(true);
    setExpenseError('');
    try {
      const formData = new FormData();
      formData.append('description', expenseForm.description.trim());
      formData.append('budgetItemId', String(expenseForm.budgetItemId));
      formData.append('disbursementId', String(expenseForm.disbursementId));
      formData.append('amount', String(amount));
      formData.append('date', expenseForm.date);
      formData.append('actorName', currentUser?.name || 'Pengelola Proyek');
      formData.append('requesterRole', currentRole);
      if (expenseForm.file) formData.append('file', expenseForm.file);

      const response = await fetch(
        editingExpenseId ? `/api/workspace/expenses/${editingExpenseId}` : '/api/workspace/expenses',
        {
          method: editingExpenseId ? 'PUT' : 'POST',
          headers: {
            'x-user-role': currentRole,
            'x-user-name': currentUser?.name || 'Pengelola Proyek',
          },
          body: formData,
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menyimpan bukti pengeluaran.');

      setExpenseOverrides((current) => {
        const list = current ?? expenses;
        return editingExpenseId
          ? list.map((item) => String(item.id) === String(data.id) ? data : item)
          : [...list, data];
      });
      closeExpenseForm();
      showToast(editingExpenseId ? 'Bukti pengeluaran berhasil diperbarui.' : 'Bukti pengeluaran berhasil diunggah.');
    } catch (error) {
      setExpenseError(error.message || 'Gagal menyimpan bukti pengeluaran.');
    } finally {
      setIsSavingExpense(false);
    }
  };

  const verifyExpense = async (expense) => {
    try {
      const response = await fetch(`/api/workspace/expenses/${expense.id}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || 'Pengelola Proyek',
        },
        body: JSON.stringify({ actorName: currentUser?.name || 'Pengelola Proyek', requesterRole: currentRole }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengesahkan bukti pengeluaran.');
      setExpenseOverrides((current) =>
        (current ?? expenses).map((item) => String(item.id) === String(data.id) ? data : item)
      );
      showToast('Bukti pengeluaran berhasil disahkan.');
    } catch (error) {
      showToast(error.message || 'Gagal mengesahkan bukti pengeluaran.', 'fa-circle-exclamation');
    }
  };

  const resubmitExpense = async (expense) => {
    try {
      const response = await fetch(`/api/workspace/expenses/${expense.id}/resubmit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || 'Pengelola Proyek',
        },
        body: JSON.stringify({
          actorName: currentUser?.name || 'Pengelola Proyek',
          requesterRole: currentRole,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengajukan ulang bukti pengeluaran.');
      setExpenseOverrides((current) =>
        (current ?? expenses).map((item) => String(item.id) === String(data.id) ? data : item)
      );
      showToast('Bukti pengeluaran berhasil diajukan ulang.');
    } catch (error) {
      showToast(error.message || 'Gagal mengajukan ulang bukti pengeluaran.', 'fa-circle-exclamation');
    }
  };

  const openExpenseAction = (type, expense) => {
    setExpenseAction({ type, expense });
    setExpenseActionReason('');
    setExpenseActionAmount(type === 'correct' ? String(parseAmount(expense.amount)) : '');
    setExpenseActionError('');
  };

  const processExpenseAction = async () => {
    if (!expenseAction) return;
    const { type, expense } = expenseAction;
    const reason = expenseActionReason.trim();
    if (!reason) {
      setExpenseActionError('Alasan wajib diisi untuk mencatat tindakan pada riwayat audit.');
      return;
    }
    const amount = Number(expenseActionAmount);
    if (type === 'correct' && (!Number.isFinite(amount) || amount <= 0)) {
      setExpenseActionError('Nominal koreksi harus lebih dari Rp 0.');
      return;
    }
    if (type === 'correct' && amount > availableExpenseFunds + parseAmount(expense.amount)) {
      setExpenseActionError('Nominal koreksi melebihi sisa dana termin yang telah dicairkan.');
      return;
    }

    setIsProcessingExpenseAction(true);
    setExpenseActionError('');
    try {
      const method = type === 'delete' ? 'DELETE' : 'POST';
      const actionPath = type === 'correct' ? '/correct' : type === 'cancel' ? '/cancel' : type === 'reject' ? '/reject' : '';
      const url = `/api/workspace/expenses/${expense.id}${actionPath}`;
      const body = type === 'correct' ? { reason, amount } : { reason };
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || 'Pengelola Proyek',
        },
        body: JSON.stringify({ ...body, actorName: currentUser?.name || 'Pengelola Proyek', requesterRole: currentRole }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal memproses tindakan bukti pengeluaran.');

      setExpenseOverrides((current) => {
        const list = current ?? expenses;
        return type === 'delete'
          ? list.filter((item) => String(item.id) !== String(expense.id))
          : list.map((item) => String(item.id) === String(data.id) ? data : item);
      });
      setExpenseAction(null);
      showToast(
        type === 'delete' ? 'Bukti pengeluaran berhasil dihapus.' :
          type === 'cancel' ? 'Bukti pengeluaran ditandai batal.' :
            type === 'reject' ? 'Bukti pengeluaran berhasil ditolak.' : 'Bukti pengeluaran berhasil dikoreksi.',
      );
    } catch (error) {
      setExpenseActionError(error.message || 'Gagal memproses tindakan bukti pengeluaran.');
    } finally {
      setIsProcessingExpenseAction(false);
    }
  };

  const openExpenseAudit = async (expense) => {
    try {
      const response = await fetch(`/api/workspace/expenses/${expense.id}/audit`, {
        headers: { 'x-user-role': currentRole },
      });
      const logs = await response.json();
      if (!response.ok) throw new Error(logs.error || 'Gagal memuat riwayat audit.');
      if (!Array.isArray(logs)) throw new Error('Format riwayat audit tidak valid.');
      setExpenseAuditLogs([...logs].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)));
      setActiveExpenseId(expense.id);
      setShowExpenseAudit(true);
    } catch (error) {
      showToast(error.message || 'Gagal memuat riwayat audit.', 'fa-circle-exclamation');
    }
  };

  const openGlobalExpenseAudit = async () => {
    try {
      const response = await fetch('/api/workspace/expenses/audit', {
        headers: { 'x-user-role': currentRole },
      });
      const logs = await response.json();
      if (!response.ok) throw new Error(logs.error || 'Gagal memuat riwayat audit.');
      if (!Array.isArray(logs)) throw new Error('Format riwayat audit tidak valid.');
      setExpenseAuditLogs([...logs].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)));
      setActiveExpenseId('global');
      setShowExpenseAudit(true);
    } catch (error) {
      showToast(error.message || 'Gagal memuat riwayat audit.', 'fa-circle-exclamation');
    }
  };

  if (!isAuthorized) {
    return (
      <main className="view-section active" id="view-workspace">
        <div className="container-editorial" style={{ maxWidth: 800, margin: '3rem auto' }}>
          <div
            id="workspaceAccessRestricted"
            className="dash-panel"
            style={{ textAlign: 'center', padding: '3.5rem 2rem', background: '#fff' }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.5rem',
                fontSize: '2rem',
              }}
            >
              <i className="fa-solid fa-lock"></i>
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.75rem' }}>
              Akses Ruang Proyek Dibatasi
            </h2>
            <p className="text-muted text-sm" style={{ maxWidth: 500, margin: '0 auto 1.5rem', lineHeight: 1.6 }}>
              Akun <strong>{currentUser?.name}</strong> ({currentUser?.org || currentUser?.role}) tidak terdaftar
              sebagai pihak sponsor maupun pelaksana dalam kemitraan ruang proyek kolaborasi ini.
            </p>
            <span className="badge badge-sand">
              <i className="fa-solid fa-shield-halved"></i> Role Based Access Control (PBI-10)
            </span>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="view-section active" id="view-workspace">
      <div className="container-editorial">
        {/* Project Workspace Header Card */}
        <div className="workspace-header-card">
          {/* Workspace Lifecycle & Management Action Bar (PBI-10) */}
          <div
            className="flex gap-2 mb-4 flex-wrap items-center justify-between"
            style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.85rem' }}
          >
            <div className="flex gap-2 flex-wrap items-center">
              {allWorkspaces && allWorkspaces.length > 0 && (
                <div className="flex items-center gap-2">
                  <span
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      color: 'var(--color-deep-green)',
                      letterSpacing: '0.04em',
                    }}
                  >
                    <i
                      className="fa-solid fa-folder-tree"
                      style={{ marginRight: 6, color: 'var(--color-primary-green)' }}
                    ></i>
                    PILIH RUANG PROYEK:
                  </span>
                  <select
                    id="selectWorkspaceProject"
                    className="select select-sm"
                    style={{
                      background: '#fff',
                      border: '1px solid var(--color-soft-green)',
                      borderRadius: 'var(--radius-pill)',
                      padding: '0.25rem 0.85rem',
                      fontSize: '0.825rem',
                      fontWeight: 700,
                      color: 'var(--color-deep-green)',
                      cursor: 'pointer',
                    }}
                    value={currentWorkspace?.id}
                    onChange={(e) => {
                      const val = isNaN(Number(e.target.value)) ? e.target.value : Number(e.target.value);
                      setSelectedWorkspaceId(val);
                    }}
                  >
                    {allWorkspaces.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.status || 'ACTIVE'})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex gap-2 flex-wrap items-center">
              <button
                type="button"
                id="btnOpenCreateWorkspace"
                className="btn btn-green btn-sm"
                onClick={() => openModal('createWorkspace')}
              >
                <i className="fa-solid fa-plus"></i> Buat Workspace
              </button>
              <button
                type="button"
                id="btnOpenEditWorkspace"
                className="btn btn-secondary btn-sm"
                onClick={() => openModal('editWorkspace', { workspace: currentWorkspace })}
              >
                <i className="fa-solid fa-pen-to-square"></i> Edit Metadata
              </button>
              <button
                type="button"
                id="btnArchiveWorkspace"
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  if (currentWorkspace?.id) {
                    await archiveWorkspace(currentWorkspace.id);
                  }
                }}
              >
                <i className="fa-solid fa-box-archive"></i> Arsipkan
              </button>
              <button
                type="button"
                id="btnDeleteWorkspace"
                className="btn btn-danger btn-sm"
                onClick={async () => {
                  if (currentWorkspace?.id) {
                    await deleteWorkspace(currentWorkspace.id);
                  }
                }}
              >
                <i className="fa-solid fa-trash-can"></i> Hapus Permanen
              </button>
            </div>
          </div>

          <div className="workspace-title-row">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="badge badge-green">
                  <i className="fa-solid fa-handshake"></i> Ruang Proyek Kolaborasi Aktif
                </span>
                <span className="badge-pbi" title="Product Backlog Item">
                  PBI-10
                </span>
              </div>
              <h1
                id="wsProjectTitle"
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: 'var(--color-charcoal)',
                }}
              >
                {projectName}
              </h1>
              <p className="text-muted text-sm mt-1">
                Kemitraan antara:{' '}
                <strong style={{ color: 'var(--color-deep-green)' }}>
                  {companyName}
                </strong>{' '}
                (Sponsor) &{' '}
                <strong style={{ color: 'var(--color-deep-green)' }}>
                  {partnerName}
                </strong>{' '}
                (Pelaksana)
              </p>
            </div>
            <div className="text-right">
              <span
                className="badge badge-green"
                id="wsProgressText"
                style={{ fontSize: '0.85rem', padding: '0.35rem 0.85rem' }}
              >
                {progressPercent}% Selesai
              </span>
              <p className="text-xs text-muted mt-1 font-medium">
                Status:{' '}
                <strong id="wsProjectStatus" style={{ color: 'var(--color-primary-green)' }}>
                  {statusText}
                </strong>
              </p>
            </div>
          </div>

          {/* Workspace Progress Bar */}
          <div
            className="dash-stat-progress"
            style={{
              height: '10px',
              background: 'var(--color-pale-green)',
              border: '1px solid var(--color-soft-green)',
            }}
          >
            <div
              className="dash-stat-bar"
              id="wsProgressBar"
              style={{
                width: `${progressPercent}%`,
                background:
                  'linear-gradient(90deg, var(--color-primary-green), var(--color-deep-green))',
              }}
            ></div>
          </div>

          {/* Quick Summary Metrics Bar */}
          <div className="ws-quick-stats-grid">
            <div className="ws-stat-item">
              <div className="ws-stat-icon">
                <i className="fa-solid fa-list-check"></i>
              </div>
              <div>
                <div className="ws-stat-label">Tugas Selesai</div>
                <div className="ws-stat-value">
                  {completedTasks} / {activeTasks.length} Tugas
                </div>
              </div>
            </div>
            <div className="ws-stat-item highlight">
              <div className="ws-stat-icon">
                <i className="fa-solid fa-coins"></i>
              </div>
              <div>
                <div className="ws-stat-label">Realisasi Dana</div>
                <div className="ws-stat-value" style={{ color: 'var(--color-deep-green)' }}>
                  {isInitialWorkspace ? (
                    <>
                      Rp 600 Juta{' '}
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 'normal',
                          color: 'var(--color-muted-gray)',
                        }}
                      >
                        / 750 Jt
                      </span>
                    </>
                  ) : (
                    <>
                      Rp 0{' '}
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 'normal',
                          color: 'var(--color-muted-gray)',
                        }}
                      >
                        / {currentProgram?.budgetFormatted || 'Rp 520 Jt'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="ws-stat-item">
              <div className="ws-stat-icon">
                <i className="fa-regular fa-calendar-check"></i>
              </div>
              <div>
                <div className="ws-stat-label">Jadwal Terdekat</div>
                <div className="ws-stat-value">
                  {isInitialWorkspace ? '18 Okt 2026' : '-'}
                </div>
              </div>
            </div>
            <div className="ws-stat-item">
              <div className="ws-stat-icon">
                <i className="fa-solid fa-seedling"></i>
              </div>
              <div>
                <div className="ws-stat-label">Capaian Dampak</div>
                <div className="ws-stat-value" style={{ color: 'var(--color-primary-green)' }}>
                  {isInitialWorkspace ? '10.000 Pohon (67%)' : '0% (Belum Dimulai)'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Structured Module Navigation */}
        <div className="ws-nav-container">
          {/* Module 1: Manajemen Proyek */}
          <div className="ws-group-row">
            <div className="ws-group-label">
              <i className="fa-solid fa-diagram-project" style={{ color: 'var(--color-primary-green)' }}></i> 1. Manajemen
            </div>
            <div className="ws-pills-row">
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-ringkasan' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-ringkasan')}
              >
                <i className="fa-solid fa-table-cells-large"></i> Ringkasan Proyek
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-milestone' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-milestone')}
              >
                <i className="fa-solid fa-list-check"></i> Tugas & Milestone{' '}
                <span className="tab-pbi-sub">PBI-15</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-anggota' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-anggota')}
              >
                <i className="fa-solid fa-user-group"></i> Tim Proyek{' '}
                <span className="tab-pbi-sub">PBI-11</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-jadwal' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-jadwal')}
              >
                <i className="fa-regular fa-calendar"></i> Jadwal Koordinasi{' '}
                <span className="tab-pbi-sub">PBI-13</span>
              </button>
            </div>
          </div>

          {/* Module 2: Komunikasi & Dokumen Legal */}
          <div className="ws-group-row">
            <div className="ws-group-label">
              <i className="fa-solid fa-comments" style={{ color: 'var(--color-primary-green)' }}></i> 2. Komunikasi
            </div>
            <div className="ws-pills-row">
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-pesan' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-pesan')}
              >
                <i className="fa-regular fa-comment-dots"></i> Pesan & Lampiran{' '}
                <span className="tab-pbi-sub">PBI-14</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-dokumen' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-dokumen')}
              >
                <i className="fa-solid fa-file-contract"></i> Dokumen & MoU{' '}
                <span className="tab-pbi-sub">PBI-12</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-laporan' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-laporan')}
              >
                <i className="fa-solid fa-file-lines"></i> Laporan Progres{' '}
                <span className="tab-pbi-sub">PBI-19</span>
              </button>
            </div>
          </div>

          {/* Module 3: Keuangan & Dampak ESG */}
          <div className="ws-group-row">
            <div className="ws-group-label">
              <i className="fa-solid fa-coins" style={{ color: 'var(--color-primary-green)' }}></i> 3. Keuangan & ESG
            </div>
            <div className="ws-pills-row">
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-anggaran' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-anggaran')}
              >
                <i className="fa-solid fa-wallet"></i> Alokasi Anggaran{' '}
                <span className="tab-pbi-sub">PBI-16</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-termin' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-termin')}
              >
                <i className="fa-solid fa-money-bill-transfer"></i> Termin Dana{' '}
                <span className="tab-pbi-sub">PBI-17</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-bukti' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-bukti')}
              >
                <i className="fa-solid fa-receipt"></i> Bukti Pengeluaran{' '}
                <span className="tab-pbi-sub">PBI-18</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-dampak' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-dampak')}
              >
                <i className="fa-solid fa-chart-pie"></i> Dampak ESG{' '}
                <span className="tab-pbi-sub">PBI-20</span>
              </button>
            </div>
          </div>
        </div>

        {/* TAB 1: RINGKASAN PROYEK */}
        {activeTab === 'ws-ringkasan' && (
          <div className="ws-tab-content active" id="ws-ringkasan">
            <div className="dash-two-cols">
              {/* Kolom Kiri: Tugas Utama */}
              <div className="dash-panel">
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Tugas Prioritas Lapangan
                    </h3>
                    <p className="text-xs text-muted">
                      Centang tugas yang telah diselesaikan untuk memperbarui progres real-time:
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setActiveTab('ws-milestone')}
                  >
                    Lihat Semua <i className="fa-solid fa-arrow-right text-xs"></i>
                  </button>
                </div>

                <div id="wsTasksList">
                  <div className="flex justify-between items-center mb-3 text-xs text-muted font-bold">
                    <span>DAFTAR TUGAS PROYEK</span>
                    <span>
                      {completedTasks} dari {activeTasks.length} Selesai
                    </span>
                  </div>
                  {tasks.length === 0 ? (
                    <div className="text-center py-6 text-muted">
                      <i className="fa-solid fa-list-check text-2xl mb-2" style={{ color: '#8C9A8E' }}></i>
                      <p className="text-xs">Belum ada tugas prioritas lapangan yang ditambahkan.</p>
                    </div>
                  ) : (
                    tasks.map((t) => (
                      <div
                        key={t.id}
                        className={`task-item-row ${t.completed ? 'completed' : ''}`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`custom-checkbox ${t.completed ? 'checked' : ''}`}
                            onClick={() => handleToggleTask(t.id)}
                            role="button"
                            tabIndex={0}
                          >
                            {t.completed && <i className="fa-solid fa-check text-xs"></i>}
                          </div>
                          <div>
                            <p className="task-text text-sm font-semibold">{t.text}</p>
                            <span className="text-xs text-muted">{t.milestone}</span>
                          </div>
                        </div>
                        <span
                          className={`badge ${t.completed ? 'badge-green' : 'badge-sand'} text-xs`}
                        >
                          {t.completed ? 'Selesai' : 'Belum Selesai'}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div
                  className="flex gap-2 mt-4 pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  {canManageTasks && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openModal('taskForm', { mode: 'create', defaultType: 'task' })}
                    >
                      <i className="fa-solid fa-plus"></i> Tambah Tugas Proyek
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setActiveTab('ws-laporan')}
                  >
                    <i className="fa-solid fa-file-circle-check"></i> Unggah Laporan
                  </button>
                </div>
              </div>

              {/* Kolom Kanan: Koordinasi & Dokumen */}
              <div className="flex flex-col gap-4">
                <div className="dash-panel">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Jadwal Koordinasi Terdekat
                    </h3>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveTab('ws-jadwal')}
                    >
                      Lihat Jadwal
                    </button>
                  </div>

                  {isInitialWorkspace ? (
                    <div className="flex flex-col gap-3">
                      <div
                        style={{
                          background: 'var(--color-pale-green)',
                          padding: '1rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--color-soft-green)',
                          borderLeft: '4px solid var(--color-primary-green)',
                        }}
                      >
                        <div className="flex justify-between items-start">
                          <p
                            className="font-bold text-sm"
                            style={{ color: 'var(--color-charcoal)' }}
                          >
                            Kick-off Meeting Koordinasi Lapangan Tahap II
                          </p>
                          <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>
                            Wajib Hadir
                          </span>
                        </div>
                        <p className="text-xs text-muted mt-1">
                          <i
                            className="fa-regular fa-clock"
                            style={{ color: 'var(--color-primary-green)' }}
                          ></i>{' '}
                          18 Okt 2026, 14:00 WIB • Google Meet
                        </p>
                        <p className="text-xs text-muted">Host: Siti Rahmawati (Yayasan Hutan Lestari)</p>
                        <div className="mt-3">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              showToast(
                                'Membuka tautan Google Meet: meet.google.com/cocare-csr-demak'
                              )
                            }
                          >
                            <i className="fa-solid fa-video"></i> Gabung Pertemuan
                          </button>
                        </div>
                      </div>

                      <div
                        style={{
                          background: 'var(--bg-surface)',
                          padding: '1rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <p className="font-bold text-sm">Review Progres Triwulan II & Audit Anggaran</p>
                        <p className="text-xs text-muted mt-1">
                          <i className="fa-regular fa-clock"></i> 25 Okt 2026, 10:00 WIB
                        </p>
                        <p className="text-xs text-muted">Host: Bambang Sudiro (PT Pertiwi Nusantara)</p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-6 text-muted">
                      <i className="fa-regular fa-calendar-xmark text-2xl mb-2" style={{ color: '#8C9A8E' }}></i>
                      <p className="text-xs">Belum ada jadwal koordinasi terdekat untuk proyek ini.</p>
                    </div>
                  )}
                </div>

                <div
                  className="dash-panel"
                  style={{
                    background: 'var(--color-pale-green)',
                    borderColor: 'var(--color-soft-green)',
                  }}
                >
                  <h4
                    className="font-bold text-sm mb-2"
                    style={{ color: 'var(--color-deep-green)' }}
                  >
                    <i className="fa-solid fa-file-contract"></i> Status Legalitas & Termin
                  </h4>
                  {isInitialWorkspace ? (
                    <p className="text-xs text-muted mb-3">
                      MoU Kerja Sama:{' '}
                      <strong style={{ color: 'var(--color-deep-green)' }}>
                        <i className="fa-solid fa-check text-green"></i> E-Signed Sah
                      </strong>{' '}
                      • Termin Aktif:{' '}
                      <strong style={{ color: 'var(--color-deep-green)' }}>
                        Termin 2 (Sedang Berjalan)
                      </strong>
                    </p>
                  ) : (
                    <p className="text-xs text-muted mb-3">
                      MoU Kerja Sama:{' '}
                      <strong style={{ color: 'var(--color-deep-green)' }}>
                        Belum Diunggah
                      </strong>{' '}
                      • Termin Aktif:{' '}
                      <strong style={{ color: 'var(--color-deep-green)' }}>
                        Menunggu Kesepakatan Awal
                      </strong>
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveTab('ws-dokumen')}
                    >
                      Buka Dokumen MoU
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveTab('ws-termin')}
                    >
                      Detail Termin Dana
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ANGGOTA & PERAN (PBI-11 - Read & Display Project Members) */}
        {activeTab === 'ws-anggota' && (
          <div className="ws-tab-content active" id="ws-anggota">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="badge-pbi">PBI-11</span>
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Anggota Tim Kolaborasi & Hak Akses
                    </h3>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    Daftar anggota tim proyek {workspaceData.projectName || 'kolaborasi'}, peran tanggung jawab, dan status keanggotaan aktif.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fetchWorkspaceMembers && fetchWorkspaceMembers()}
                    title="Segarkan data anggota"
                    disabled={isMembersLoading}
                  >
                    <i className={`fa-solid fa-arrows-rotate ${isMembersLoading ? 'fa-spin' : ''}`}></i>{' '}
                    <span>Segarkan</span>
                  </button>
                  {currentRole !== 'Pengunjung' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      id="btnOpenAddMember"
                      onClick={() => openModal('addMember')}
                    >
                      <i className="fa-solid fa-user-plus"></i> Tambah Anggota
                    </button>
                  )}
                </div>
              </div>

              {/* Error State */}
              {membersError && (
                <div
                  style={{
                    padding: '1rem',
                    marginBottom: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#DC2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-exclamation"></i>
                    <span>{membersError}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fetchWorkspaceMembers && fetchWorkspaceMembers()}
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

              {/* Loading State */}
              {isMembersLoading ? (
                <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
                  <i
                    className="fa-solid fa-spinner fa-spin text-green"
                    style={{ fontSize: '1.8rem', marginBottom: '0.75rem' }}
                  ></i>
                  <p className="text-sm text-muted font-medium">Memuat daftar anggota proyek...</p>
                </div>
              ) : (
                /* Responsive Table Container */
                <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table className="editorial-table">
                    <thead>
                      <tr>
                        <th>Nama Anggota</th>
                        <th>Peran dalam Proyek</th>
                        <th>Organisasi Asal</th>
                        <th>Email Akun</th>
                        <th>Status</th>
                        {currentRole !== 'Pengunjung' && <th style={{ textAlign: 'center' }}>Aksi</th>}
                      </tr>
                    </thead>
                    <tbody id="wsMembersList">
                      {members.length === 0 ? (
                        /* Empty State */
                        <tr>
                          <td colSpan={currentRole !== 'Pengunjung' ? 6 : 5} className="text-center text-muted" style={{ padding: '3rem 1rem' }}>
                            <div
                              style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: '50%',
                                background: 'var(--bg-surface)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '0.75rem',
                              }}
                            >
                              <i className="fa-solid fa-users text-muted" style={{ fontSize: '1.4rem' }}></i>
                            </div>
                            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                              Belum ada anggota tim terdaftar
                            </h4>
                            <p className="text-xs text-muted mt-1" style={{ maxWidth: '360px', margin: '0.25rem auto 1rem auto' }}>
                              Workspace proyek ini belum memiliki anggota tambahan selain inisiator.
                            </p>
                            {currentRole !== 'Pengunjung' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => openModal('addMember')}
                              >
                                <i className="fa-solid fa-user-plus"></i> Tambah Anggota Pertama
                              </button>
                            )}
                          </td>
                        </tr>
                      ) : (
                        members.map((m, idx) => {
                          let badgeClass = 'badge-sand';
                          if (m.role === 'Project Sponsor' || m.role === 'Field Project Lead') {
                            badgeClass = 'badge-green';
                          } else if (m.role === 'CSR Finance PIC') {
                            badgeClass = 'badge-sand';
                          } else if (m.role === 'ESG Reporting Specialist') {
                            badgeClass = 'badge-green';
                          }

                          return (
                            <tr key={m.id || idx}>
                              <td>
                                <div className="flex items-center gap-2">
                                  <div
                                    style={{
                                      width: '28px',
                                      height: '28px',
                                      borderRadius: '50%',
                                      background: 'var(--color-pale-green)',
                                      color: 'var(--color-deep-green)',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '0.72rem',
                                      fontWeight: 800,
                                    }}
                                  >
                                    {(m.name || 'U').slice(0, 1).toUpperCase()}
                                  </div>
                                  <strong>{m.name}</strong>
                                </div>
                              </td>
                              <td>
                                <span className={`badge ${badgeClass}`}>{m.role}</span>
                              </td>
                              <td>{m.org || '-'}</td>
                              <td>
                                <span style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{m.email}</span>
                              </td>
                              <td>
                                <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>
                                  <i className="fa-solid fa-circle-check" style={{ fontSize: '0.65rem' }}></i> Aktif
                                </span>
                              </td>
                              {currentRole !== 'Pengunjung' && (
                                <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                  <div className="flex items-center justify-center gap-2">
                                    <button
                                      type="button"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        padding: '0.4rem 0.8rem',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        color: 'var(--color-primary-green)',
                                        background: 'var(--color-pale-green)',
                                        border: '1px solid #D2E0CE',
                                        borderRadius: 'var(--radius-pill)',
                                        cursor: 'pointer',
                                        transition: 'all 0.18s ease',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.background = '#E2ECD8';
                                        e.currentTarget.style.borderColor = 'var(--color-primary-green)';
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.background = 'var(--color-pale-green)';
                                        e.currentTarget.style.borderColor = '#D2E0CE';
                                        e.currentTarget.style.transform = 'none';
                                      }}
                                      onClick={() => {
                                        setEditingMember(m);
                                        setNewRoleInput(m.role);
                                      }}
                                      title={`Ubah peran ${m.name}`}
                                    >
                                      <i className="fa-solid fa-user-pen" style={{ fontSize: '0.75rem' }}></i>
                                      <span>Ubah Peran</span>
                                    </button>

                                    <button
                                      type="button"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        padding: '0.4rem 0.8rem',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        color: '#DC2626',
                                        background: '#FEF2F2',
                                        border: '1px solid #FECACA',
                                        borderRadius: 'var(--radius-pill)',
                                        cursor: 'pointer',
                                        transition: 'all 0.18s ease',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.background = '#FEE2E2';
                                        e.currentTarget.style.borderColor = '#DC2626';
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.background = '#FEF2F2';
                                        e.currentTarget.style.borderColor = '#FECACA';
                                        e.currentTarget.style.transform = 'none';
                                      }}
                                      onClick={() => setConfirmRemoveMember(m)}
                                      title={`Keluarkan ${m.name} dari proyek`}
                                    >
                                      <i className="fa-solid fa-user-minus" style={{ fontSize: '0.75rem' }}></i>
                                      <span>Keluarkan</span>
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Dialog: Ubah Peran Anggota Proyek (COCARE-56 AC-3 Premium UX) */}
            {editingMember && (
              <PortalModal>
                <div
                  style={{
                    position: 'fixed',
                    inset: 0,
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(16, 23, 27, 0.72)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    zIndex: 99999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1.25rem',
                  }}
                  onClick={() => !isUpdatingRole && setEditingMember(null)}
                >
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '24px',
                    maxWidth: '620px',
                    width: '100%',
                    maxHeight: '92vh',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    animation: 'fadeInModal 0.2s ease-out',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div
                    style={{
                      padding: '1.25rem 1.75rem',
                      borderBottom: '1px solid var(--border-color)',
                      background: 'var(--bg-surface)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="badge-pbi" style={{ fontSize: '0.68rem', padding: '0.15rem 0.5rem' }}>
                          PBI-11 • Matriks Otorisasi
                        </span>
                      </div>
                      <h3
                        style={{
                          fontSize: '1.18rem',
                          fontWeight: 800,
                          color: 'var(--color-charcoal)',
                          margin: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        <i className="fa-solid fa-user-gear text-green"></i> Ubah Peran Anggota Tim
                      </h3>
                    </div>
                    <button
                      type="button"
                      disabled={isUpdatingRole}
                      onClick={() => setEditingMember(null)}
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        border: 'none',
                        background: 'rgba(0,0,0,0.05)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--color-muted-gray)',
                        fontSize: '1.3rem',
                        lineHeight: 1,
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.1)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.05)')}
                      aria-label="Tutup"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Body Content (Scrollable) */}
                  <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', flex: 1 }}>
                    {/* Profil Anggota Card */}
                    <div
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '16px',
                        padding: '1rem 1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.85rem',
                        marginBottom: '1.25rem',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            background: 'var(--color-pale-green)',
                            color: 'var(--color-deep-green)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1rem',
                            fontWeight: 800,
                            border: '1px solid #D2E0CE',
                          }}
                        >
                          {(editingMember.name || 'U').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                            {editingMember.name}
                          </h4>
                          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: 'var(--color-muted-gray)' }}>
                            <i className="fa-regular fa-envelope mr-1"></i> {editingMember.email} •{' '}
                            <i className="fa-regular fa-building mr-1"></i> {editingMember.org || '-'}
                          </p>
                        </div>
                      </div>
                      <span className="badge badge-green" style={{ fontSize: '0.72rem', padding: '0.3rem 0.65rem' }}>
                        <i className="fa-solid fa-circle-check"></i> Anggota Aktif
                      </span>
                    </div>

                    {/* Live Diff Role Comparison */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.85rem 1.25rem',
                        background: '#FAF8F5',
                        borderRadius: '14px',
                        border: '1px solid #E6E0D6',
                        marginBottom: '1.5rem',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            textTransform: 'uppercase',
                            fontWeight: 800,
                            letterSpacing: '0.04em',
                            color: 'var(--color-muted-gray)',
                            display: 'block',
                            marginBottom: '0.3rem',
                          }}
                        >
                          Peran Saat Ini
                        </span>
                        <span className="badge badge-sand" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                          {editingMember.role}
                        </span>
                      </div>

                      <div
                        style={{
                          padding: '0 1rem',
                          color: 'var(--color-primary-green)',
                          fontSize: '1.2rem',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <i className="fa-solid fa-arrow-right"></i>
                      </div>

                      <div style={{ flex: 1, textAlign: 'right' }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            textTransform: 'uppercase',
                            fontWeight: 800,
                            letterSpacing: '0.04em',
                            color: 'var(--color-muted-gray)',
                            display: 'block',
                            marginBottom: '0.3rem',
                          }}
                        >
                          Peran Baru Terpilih
                        </span>
                        <span
                          className={`badge ${
                            newRoleInput === editingMember.role ? 'badge-sand' : 'badge-green'
                          }`}
                          style={{ fontSize: '0.82rem', fontWeight: 700 }}
                        >
                          {newRoleInput || editingMember.role}
                        </span>
                      </div>
                    </div>

                    {/* Matriks Peran Berkelompok */}
                    <div className="mb-2">
                      <label
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          color: 'var(--color-charcoal)',
                          display: 'block',
                          marginBottom: '0.65rem',
                        }}
                      >
                        Pilih Peran Baru dari Matriks Hak Akses <span className="text-danger">*</span>
                      </label>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                        {ROLE_CATEGORIES.map((cat, cIdx) => (
                          <div key={cIdx}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                marginBottom: '0.5rem',
                              }}
                            >
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.03em',
                                  color: cat.badgeTextColor,
                                  background: cat.badgeColor,
                                  padding: '0.15rem 0.5rem',
                                  borderRadius: 'var(--radius-pill)',
                                }}
                              >
                                {cat.badge}
                              </span>
                              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                                {cat.category}
                              </span>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.5rem' }}>
                              {cat.roles.map((r) => {
                                const isSelected = newRoleInput === r.name;
                                const isCurrent = editingMember.role === r.name;

                                return (
                                  <div
                                    key={r.name}
                                    onClick={() => !isUpdatingRole && setNewRoleInput(r.name)}
                                    style={{
                                      padding: '0.75rem 0.9rem',
                                      borderRadius: '12px',
                                      border: isSelected
                                        ? '2px solid var(--color-primary-green)'
                                        : '1px solid var(--border-color)',
                                      background: isSelected ? 'var(--color-pale-green)' : '#FFFFFF',
                                      cursor: isUpdatingRole ? 'not-allowed' : 'pointer',
                                      transition: 'all 0.15s ease',
                                      display: 'flex',
                                      alignItems: 'flex-start',
                                      gap: '0.65rem',
                                      position: 'relative',
                                      boxShadow: isSelected ? '0 2px 6px rgba(83, 111, 80, 0.15)' : 'none',
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: '18px',
                                        height: '18px',
                                        borderRadius: '50%',
                                        border: isSelected
                                          ? '5px solid var(--color-primary-green)'
                                          : '2px solid var(--color-border-neutral)',
                                        background: '#FFFFFF',
                                        marginTop: '0.1rem',
                                        flexShrink: 0,
                                        transition: 'all 0.15s ease',
                                      }}
                                    ></div>
                                    <div style={{ flex: 1 }}>
                                      <div className="flex items-center justify-between gap-1">
                                        <strong style={{ fontSize: '0.84rem', color: 'var(--color-charcoal)' }}>
                                          {r.name}
                                        </strong>
                                        {isCurrent && (
                                          <span
                                            style={{
                                              fontSize: '0.65rem',
                                              padding: '0.1rem 0.4rem',
                                              borderRadius: '4px',
                                              background: '#ECE7DC',
                                              color: 'var(--color-muted-gray)',
                                              fontWeight: 600,
                                            }}
                                          >
                                            Saat Ini
                                          </span>
                                        )}
                                      </div>
                                      <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.72rem', color: 'var(--color-muted-gray)', lineHeight: 1.35 }}>
                                        {r.desc}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Warning jika ini pengelola utama terakhir dan ingin diubah ke non-lead */}
                    {isSelectedRoleInvalidForLastLead && (
                      <div
                        style={{
                          marginTop: '1.25rem',
                          padding: '0.85rem 1rem',
                          background: '#FEF2F2',
                          border: '1px solid #FECACA',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.75rem',
                        }}
                      >
                        <i className="fa-solid fa-triangle-exclamation" style={{ color: '#DC2626', marginTop: '0.15rem' }}></i>
                        <div>
                          <h5 style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700, color: '#B91C1C' }}>
                            Perubahan Peran Dibatasi Sistem
                          </h5>
                          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.75rem', color: '#DC2626', lineHeight: 1.4 }}>
                            <strong>{editingMember.name}</strong> saat ini merupakan satu-satunya pengelola utama aktif ({editingMember.role}) pada workspace ini.
                            Sistem mewajibkan minimal satu pengelola utama (Project Sponsor atau Field Project Lead). Tetapkan anggota lain sebagai pengelola utama terlebih dahulu sebelum mengganti peran ini.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div
                    style={{
                      padding: '1.15rem 1.75rem',
                      borderTop: '1px solid var(--border-color)',
                      background: 'var(--bg-surface)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                    }}
                  >
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-muted-gray)' }}>
                      <i className="fa-solid fa-shield-halved text-green mr-1"></i> Perubahan peran langsung berlaku pada hak akses modul.
                    </p>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ borderRadius: 'var(--radius-pill)', padding: '0.45rem 1.1rem' }}
                        disabled={isUpdatingRole}
                        onClick={() => setEditingMember(null)}
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        id="btnSubmitEditRole"
                        className="btn btn-primary btn-sm"
                        style={{
                          borderRadius: 'var(--radius-pill)',
                          padding: '0.45rem 1.25rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                        }}
                        disabled={
                          isUpdatingRole ||
                          !newRoleInput ||
                          newRoleInput === editingMember.role ||
                          isSelectedRoleInvalidForLastLead
                        }
                        onClick={async () => {
                          setIsUpdatingRole(true);
                          const res = await updateWorkspaceMemberRole(editingMember.id, newRoleInput);
                          setIsUpdatingRole(false);
                          if (res.success) {
                            setEditingMember(null);
                          }
                        }}
                      >
                        {isUpdatingRole ? (
                          <>
                            <i className="fa-solid fa-spinner fa-spin"></i> Menyimpan...
                          </>
                        ) : newRoleInput === editingMember.role ? (
                          'Peran Sama'
                        ) : isSelectedRoleInvalidForLastLead ? (
                          'Peran Dibatasi'
                        ) : (
                          <>
                            <i className="fa-solid fa-check"></i> Simpan Perubahan Peran
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </PortalModal>
            )}

            {/* Modal Dialog: Konfirmasi Keluarkan Anggota (COCARE-56 AC-4 Premium UX) */}
            {confirmRemoveMember && (
              <PortalModal>
                <div
                  style={{
                    position: 'fixed',
                    inset: 0,
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(16, 23, 27, 0.72)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    zIndex: 99999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1.25rem',
                  }}
                  onClick={() => !isRemovingMember && setConfirmRemoveMember(null)}
                >
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '24px',
                    maxWidth: '540px',
                    width: '100%',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                    border: '1px solid #FECACA',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    animation: 'fadeInModal 0.2s ease-out',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Danger Header */}
                  <div
                    style={{
                      padding: '1.25rem 1.75rem',
                      borderBottom: '1px solid #FEE2E2',
                      background: '#FFF5F5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          letterSpacing: '0.04em',
                          textTransform: 'uppercase',
                          color: '#DC2626',
                          background: '#FEE2E2',
                          padding: '0.15rem 0.5rem',
                          borderRadius: 'var(--radius-pill)',
                          display: 'inline-block',
                          marginBottom: '0.25rem',
                        }}
                      >
                        Pencabutan Hak Akses Tim
                      </span>
                      <h3
                        style={{
                          fontSize: '1.18rem',
                          fontWeight: 800,
                          color: '#B91C1C',
                          margin: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        <i className="fa-solid fa-triangle-exclamation"></i> Konfirmasi Keluarkan Anggota
                      </h3>
                    </div>
                    <button
                      type="button"
                      disabled={isRemovingMember}
                      onClick={() => setConfirmRemoveMember(null)}
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        border: 'none',
                        background: 'rgba(220, 38, 38, 0.08)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#B91C1C',
                        fontSize: '1.3rem',
                        lineHeight: 1,
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(220, 38, 38, 0.15)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(220, 38, 38, 0.08)')}
                      aria-label="Tutup"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Body Content */}
                  <div style={{ padding: '1.5rem 1.75rem' }}>
                    <p style={{ margin: '0 0 1rem 0', fontSize: '0.92rem', color: 'var(--color-charcoal)', lineHeight: 1.5 }}>
                      Apakah Anda yakin ingin mengeluarkan anggota tim berikut dari workspace proyek?
                    </p>

                    {/* Member Summary Card */}
                    <div
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '16px',
                        padding: '1rem 1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        marginBottom: '1.25rem',
                      }}
                    >
                      <div
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '50%',
                          background: '#FEE2E2',
                          color: '#B91C1C',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.05rem',
                          fontWeight: 800,
                          border: '1px solid #FECACA',
                          flexShrink: 0,
                        }}
                      >
                        {(confirmRemoveMember.name || 'U').slice(0, 2).toUpperCase()}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                            {confirmRemoveMember.name}
                          </h4>
                          <span className="badge badge-sand" style={{ fontSize: '0.72rem' }}>
                            {confirmRemoveMember.role}
                          </span>
                        </div>
                        <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.78rem', color: 'var(--color-muted-gray)' }}>
                          <i className="fa-regular fa-envelope mr-1"></i> {confirmRemoveMember.email} •{' '}
                          <i className="fa-regular fa-building mr-1"></i> {confirmRemoveMember.org || '-'}
                        </p>
                      </div>
                    </div>

                    {/* Dampak & Konsekuensi Checklist */}
                    <div
                      style={{
                        background: '#FFF8F8',
                        border: '1px solid #FEE2E2',
                        borderRadius: '14px',
                        padding: '1rem 1.15rem',
                        marginBottom: '1.25rem',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: '#B91C1C',
                          display: 'block',
                          marginBottom: '0.5rem',
                        }}
                      >
                        <i className="fa-solid fa-circle-exclamation mr-1"></i> Dampak Pengeluaran Anggota:
                      </span>
                      <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.78rem', color: '#7F1D1D', lineHeight: 1.55 }}>
                        <li>Akses login akun ini ke ruang kerja proyek akan dicabut seketika.</li>
                        <li>Hak approval alokasi dana, milestone tugas, dan pengunggahan MoU akan dinonaktifkan.</li>
                        <li style={{ color: 'var(--color-deep-green)' }}>
                          <i className="fa-solid fa-check text-green mr-1"></i> Dokumen dan riwayat kontribusi yang telah diselesaikan sebelumnya tetap aman tercatat dalam sistem.
                        </li>
                      </ul>
                    </div>

                    {/* Block Warning jika Target adalah Lead Utama Terakhir atau Anggota Terakhir */}
                    {(isRemovingLastLead || isOnlyOneMemberTotal) && (
                      <div
                        style={{
                          padding: '0.9rem 1rem',
                          background: '#FEF2F2',
                          border: '2px solid #DC2626',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.75rem',
                        }}
                      >
                        <i className="fa-solid fa-ban" style={{ color: '#DC2626', fontSize: '1.1rem', marginTop: '0.1rem' }}></i>
                        <div>
                          <h5 style={{ margin: 0, fontSize: '0.84rem', fontWeight: 800, color: '#B91C1C' }}>
                            Aksi Ditolak oleh Aturan Keamanan Proyek
                          </h5>
                          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.76rem', color: '#991B1B', lineHeight: 1.45 }}>
                            {isRemovingLastLead
                              ? `Sistem mencegah pengeluaran "${confirmRemoveMember.name}" karena beliau adalah satu-satunya pengelola utama aktif (${confirmRemoveMember.role}). Ruang kolaborasi wajib memiliki minimal 1 pengelola utama.`
                              : 'Proyek wajib memiliki minimal 1 anggota aktif terdaftar.'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Danger Footer */}
                  <div
                    style={{
                      padding: '1.15rem 1.75rem',
                      borderTop: '1px solid var(--border-color)',
                      background: 'var(--bg-surface)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '0.75rem',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ borderRadius: 'var(--radius-pill)', padding: '0.45rem 1.1rem' }}
                      disabled={isRemovingMember}
                      onClick={() => setConfirmRemoveMember(null)}
                    >
                      Batal, Pertahankan Anggota
                    </button>
                    <button
                      type="button"
                      id="btnSubmitRemoveMember"
                      className="btn btn-sm"
                      style={{
                        background: '#DC2626',
                        color: '#FFFFFF',
                        border: '1px solid #B91C1C',
                        fontWeight: 700,
                        borderRadius: 'var(--radius-pill)',
                        padding: '0.45rem 1.25rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        opacity: isRemovingLastLead || isOnlyOneMemberTotal ? 0.5 : 1,
                        cursor: isRemovingLastLead || isOnlyOneMemberTotal ? 'not-allowed' : 'pointer',
                        boxShadow: '0 2px 4px rgba(220, 38, 38, 0.2)',
                      }}
                      disabled={isRemovingMember || isRemovingLastLead || isOnlyOneMemberTotal}
                      onClick={async () => {
                        setIsRemovingMember(true);
                        const res = await removeWorkspaceMember(confirmRemoveMember.id, confirmRemoveMember.name);
                        setIsRemovingMember(false);
                        if (res.success) {
                          setConfirmRemoveMember(null);
                        }
                      }}
                    >
                      {isRemovingMember ? (
                        <>
                          <i className="fa-solid fa-spinner fa-spin"></i> Memproses Pengeluaran...
                        </>
                      ) : isRemovingLastLead || isOnlyOneMemberTotal ? (
                        'Aksi Dicegah Sistem'
                      ) : (
                        <>
                          <i className="fa-solid fa-user-xmark"></i> Ya, Keluarkan Anggota
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </PortalModal>
            )}
          </div>
        )}

        {/* TAB 3: DOKUMEN & MOU (PBI-12) */}
        {activeTab === 'ws-dokumen' && (
          <div className="ws-tab-content active" id="ws-dokumen">
            <div className="dash-panel">
              {/* Header Tab Dokumen */}
              <div className="flex justify-between items-start mb-4 flex-wrap gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="badge-pbi">PBI-12</span>
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Dokumen Kerja Sama & Nota Kesepahaman (MoU)
                    </h3>
                  </div>
                  <p className="text-xs text-muted mt-1" style={{ maxWidth: '640px', lineHeight: 1.5 }}>
                    Repositori dokumen legal, MoU kemitraan, kerangka acuan kerja (KAK), SPK, dan penelusuran riwayat versi dokumen.
                  </p>
                </div>
                {currentRole !== 'Pengunjung' ? (
                  <button
                    type="button"
                    className="btn btn-green btn-sm"
                    id="btnUploadDocModal"
                    style={{
                      padding: '0.5rem 1.15rem',
                      borderRadius: '9999px',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      boxShadow: '0 2px 8px rgba(45, 90, 39, 0.2)',
                    }}
                    onClick={() => {
                      setDocNameInput('');
                      setDocNumberInput(`MOU/CSR-DEMAK/${new Date().getFullYear()}/${String(documents.length + 1).padStart(3, '0')}`);
                      setDocCategoryInput('MoU Bersama');
                      setDocDescInput('');
                      setDocFileError('');
                      setSelectedFileName('');
                      setIsUploadDocModalOpen(true);
                    }}
                  >
                    <i className="fa-solid fa-cloud-arrow-up"></i> Unggah Dokumen Baru
                  </button>
                ) : (
                  <div
                    style={{
                      padding: '0.4rem 0.85rem',
                      borderRadius: '9999px',
                      background: '#FEE2E2',
                      border: '1px solid #FECACA',
                      color: '#B91C1C',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                    title="Akses upload dibatasi untuk akun pengunjung"
                  >
                    <i className="fa-solid fa-lock"></i> Mode Baca Saja (Pengunjung)
                  </div>
                )}
              </div>

              {/* Banner Penanganan Akses Negatif untuk Pengunjung (TC.PBI12.004) */}
              {currentRole === 'Pengunjung' && (
                <div
                  style={{
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: '14px',
                    padding: '0.9rem 1.15rem',
                    marginBottom: '1.15rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.85rem',
                  }}
                >
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      background: '#FEE2E2',
                      color: '#DC2626',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.1rem',
                      flexShrink: 0,
                    }}
                  >
                    <i className="fa-solid fa-shield-halved"></i>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.84rem', color: '#991B1B' }}>
                        Pembatasan Hak Akses Dokumen (Negative Authorization Guard)
                      </strong>
                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          padding: '0.1rem 0.45rem',
                          borderRadius: '9999px',
                          background: '#FEE2E2',
                          color: '#B91C1C',
                          border: '1px solid #FECACA',
                        }}
                      >
                        Akses Ditolak untuk Pengunjung
                      </span>
                    </div>
                    <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: '#7F1D1D', lineHeight: 1.45 }}>
                      Anda saat ini masuk sebagai <strong>Pengunjung (Visitor)</strong>. Sesuai kebijakan otorisasi <strong>PBI-12</strong>, akun tanpa peran pengelola proyek tidak memiliki izin untuk mengunggah berkas baru, merevisi versi, atau mencabut dokumen MoU.
                    </p>
                  </div>
                </div>
              )}

              {/* Status Metrics Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                {/* Metric 1: Total Dokumen */}
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1px solid var(--border-color)',
                    padding: '1rem 1.25rem',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '14px',
                      background: 'var(--color-pale-green)',
                      color: 'var(--color-primary-green)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.25rem',
                      flexShrink: 0,
                    }}
                  >
                    <i className="fa-solid fa-folder-closed"></i>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        color: 'var(--color-muted-gray)',
                        marginBottom: '4px',
                      }}
                    >
                      Total Dokumen Proyek
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                      <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-charcoal)', lineHeight: 1 }}>
                        {documents.length}
                      </span>
                      <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--color-muted-gray)' }}>
                        Berkas
                      </span>
                    </div>
                  </div>
                </div>

                {/* Metric 2: Dokumen Aktif */}
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1px solid #BBF7D0',
                    padding: '1rem 1.25rem',
                    boxShadow: '0 2px 6px rgba(16, 185, 129, 0.04)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '14px',
                      background: '#ECFDF5',
                      color: '#059669',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.25rem',
                      flexShrink: 0,
                    }}
                  >
                    <i className="fa-solid fa-file-circle-check"></i>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        color: '#047857',
                        marginBottom: '4px',
                      }}
                    >
                      Dokumen Aktif (E-Signed)
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                      <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#065F46', lineHeight: 1 }}>
                        {documents.filter((d) => !d.status?.includes('Tidak Berlaku') && !d.status?.includes('Dicabut')).length}
                      </span>
                      <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#047857' }}>
                        Berkas
                      </span>
                    </div>
                  </div>
                </div>

                {/* Metric 3: Dokumen Dicabut */}
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1px solid #FECACA',
                    padding: '1rem 1.25rem',
                    boxShadow: '0 2px 6px rgba(225, 29, 72, 0.04)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '14px',
                      background: '#FFF1F2',
                      color: '#E11D48',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.25rem',
                      flexShrink: 0,
                    }}
                  >
                    <i className="fa-solid fa-file-circle-xmark"></i>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        color: '#BE123C',
                        marginBottom: '4px',
                      }}
                    >
                      Dokumen Dicabut (Audit)
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                      <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#9F1239', lineHeight: 1 }}>
                        {documents.filter((d) => d.status?.includes('Tidak Berlaku') || d.status?.includes('Dicabut')).length}
                      </span>
                      <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#BE123C' }}>
                        Berkas
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Search & Filter Toolbar */}
              <div
                style={{
                  background: 'var(--bg-surface)',
                  borderRadius: '14px',
                  border: '1px solid var(--border-color)',
                  padding: '0.65rem 1rem',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.85rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 340px', flexWrap: 'wrap' }}>
                  {/* Search Box */}
                  <div style={{ position: 'relative', flex: '1 1 250px', maxWidth: '400px' }}>
                    <i
                      className="fa-solid fa-magnifying-glass"
                      style={{
                        position: 'absolute',
                        left: '14px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--color-muted-gray)',
                        fontSize: '0.82rem',
                        pointerEvents: 'none',
                      }}
                    ></i>
                    <input
                      type="text"
                      className="input-text form-input-sm w-full"
                      style={{
                        paddingLeft: '2.4rem',
                        paddingRight: docSearchQuery ? '2.2rem' : '1rem',
                        fontSize: '0.82rem',
                        height: '38px',
                        borderRadius: '9999px',
                        background: '#FFFFFF',
                        border: '1px solid var(--border-color)',
                      }}
                      placeholder="Cari nama dokumen, nomor MoU, pengunggah..."
                      value={docSearchQuery}
                      onChange={(e) => setDocSearchQuery(e.target.value)}
                    />
                    {docSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setDocSearchQuery('')}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          color: 'var(--color-muted-gray)',
                          cursor: 'pointer',
                          padding: '4px',
                          fontSize: '0.76rem',
                        }}
                        title="Hapus pencarian"
                      >
                        <i className="fa-solid fa-xmark"></i>
                      </button>
                    )}
                  </div>

                  {/* Category Dropdown */}
                  <select
                    className="input-select form-input-sm"
                    style={{
                      fontSize: '0.82rem',
                      height: '38px',
                      borderRadius: '9999px',
                      paddingLeft: '1rem',
                      paddingRight: '2rem',
                      background: '#FFFFFF',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer',
                      fontWeight: 500,
                      color: 'var(--color-charcoal)',
                    }}
                    value={docCategoryFilter}
                    onChange={(e) => setDocCategoryFilter(e.target.value)}
                  >
                    <option value="Semua">Semua Kategori</option>
                    <option value="MoU Bersama">MoU Bersama</option>
                    <option value="SPK Legal">SPK Legal</option>
                    <option value="KAK Lapangan">KAK Lapangan</option>
                    <option value="Laporan Legalitas">Laporan Legalitas</option>
                  </select>
                </div>

                {/* Counter Badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span
                    className="badge badge-sand"
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      padding: '0.32rem 0.75rem',
                      borderRadius: '9999px',
                    }}
                  >
                    <i className="fa-regular fa-file-lines mr-1.5" style={{ color: 'var(--color-primary-green)' }}></i>
                    Menampilkan {filteredDocuments.length} dari {documents.length} dokumen
                  </span>
                </div>
              </div>

              {/* Table Dokumen (Spacious, Elegant, No Cramping) */}
              <div
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: '16px',
                  background: '#FFFFFF',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  overflow: 'hidden',
                }}
              >
                <table className="editorial-table" style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', margin: 0 }}>
                  <thead>
                    <tr style={{ background: '#FAF7F2', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ width: '31%', padding: '0.85rem 1rem', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-muted-gray)' }}>
                        Dokumen & Versi
                      </th>
                      <th style={{ width: '14%', padding: '0.85rem 0.75rem', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-muted-gray)' }}>
                        Nomor Dokumen
                      </th>
                      <th style={{ width: '12%', padding: '0.85rem 0.75rem', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-muted-gray)' }}>
                        Kategori
                      </th>
                      <th style={{ width: '15%', padding: '0.85rem 0.75rem', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-muted-gray)' }}>
                        Pengunggah & Tanggal
                      </th>
                      <th style={{ width: '12%', padding: '0.85rem 0.75rem', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-muted-gray)' }}>
                        Status
                      </th>
                      <th style={{ width: '16%', padding: '0.85rem 1rem', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-muted-gray)', textAlign: 'right' }}>
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody id="wsDocumentsList">
                    {filteredDocuments.length === 0 ? (
                      /* Tampilan Error Handling 404 / Dokumen Tidak Ditemukan */
                      <tr>
                        <td colSpan={6} style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
                          <div
                            style={{
                              width: '68px',
                              height: '68px',
                              borderRadius: '20px',
                              background: '#FEF2F2',
                              color: '#DC2626',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              margin: '0 auto 1.15rem',
                              fontSize: '1.75rem',
                              boxShadow: '0 8px 20px rgba(220, 38, 38, 0.1)',
                            }}
                          >
                            <i className="fa-solid fa-file-circle-question"></i>
                          </div>
                          <span
                            style={{
                              display: 'inline-block',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              letterSpacing: '0.08em',
                              textTransform: 'uppercase',
                              color: '#B91C1C',
                              background: '#FEF2F2',
                              border: '1px solid #FECACA',
                              padding: '0.22rem 0.7rem',
                              borderRadius: '9999px',
                              marginBottom: '0.65rem',
                            }}
                          >
                            Status 404 — Dokumen Tidak Ditemukan
                          </span>
                          <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-charcoal)', margin: '0 0 0.4rem' }}>
                            Tidak Ada Berkas yang Cocok
                          </h4>
                          <p style={{ fontSize: '0.84rem', color: 'var(--color-muted-gray)', margin: '0 auto 1.4rem', maxWidth: '440px', lineHeight: 1.55 }}>
                            {docSearchQuery || docCategoryFilter !== 'Semua'
                              ? `Pencarian untuk "${docSearchQuery || docCategoryFilter}" tidak menemukan berkas dokumen apapun dalam arsip proyek ini.`
                              : 'Belum ada arsip dokumen nota kesepahaman (MoU) atau berkas legal yang tersimpan di ruang kerja proyek ini.'}
                          </p>
                          {(docSearchQuery || docCategoryFilter !== 'Semua') && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{
                                borderRadius: '9999px',
                                fontSize: '0.8rem',
                                padding: '0.45rem 1.15rem',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                              onClick={() => {
                                setDocSearchQuery('');
                                setDocCategoryFilter('Semua');
                              }}
                            >
                              <i className="fa-solid fa-rotate-left"></i> Reset Filter & Tampilkan Semua Dokumen
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredDocuments.map((doc) => {
                        const isRevoked = doc.status?.includes('Dicabut') || doc.status?.includes('Tidak Berlaku');
                        const isDocx = doc.name?.endsWith('.docx');

                        // Category pill styling helper
                        let catBg = '#E8F5E9';
                        let catColor = '#1B5E20';
                        let catBorder = '#C8E6C9';
                        const catName = doc.category || doc.type || 'MoU Bersama';
                        if (catName.includes('SPK')) {
                          catBg = '#EFF6FF';
                          catColor = '#1D4ED8';
                          catBorder = '#BFDBFE';
                        } else if (catName.includes('KAK')) {
                          catBg = '#FEF3C7';
                          catColor = '#92400E';
                          catBorder = '#FDE68A';
                        } else if (catName.includes('Laporan')) {
                          catBg = '#F3E8FF';
                          catColor = '#6B21A8';
                          catBorder = '#E9D5FF';
                        }

                        return (
                          <tr
                            key={doc.id}
                            id={`docRow_${doc.id}`}
                            style={{
                              borderBottom: '1px solid var(--border-color)',
                              background: isRevoked ? '#FFFDFD' : '#FFFFFF',
                              transition: 'background 0.15s ease',
                            }}
                          >
                            {/* Kolom 1: Dokumen & Versi */}
                            <td style={{ padding: '0.95rem 1rem', verticalAlign: 'middle' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                {/* File Type Icon Badge */}
                                <div
                                  style={{
                                    width: '38px',
                                    height: '38px',
                                    borderRadius: '11px',
                                    background: isDocx ? '#DBEAFE' : '#FEE2E2',
                                    border: `1px solid ${isDocx ? '#BFDBFE' : '#FECACA'}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.1rem',
                                    color: isDocx ? '#2563EB' : '#DC2626',
                                    flexShrink: 0,
                                  }}
                                >
                                  <i className={`fa-solid ${isDocx ? 'fa-file-word' : 'fa-file-pdf'}`}></i>
                                </div>
                                <div style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
                                  <strong
                                    style={{
                                      display: 'block',
                                      fontSize: '0.86rem',
                                      fontWeight: 700,
                                      color: isRevoked ? '#6B7280' : 'var(--color-charcoal)',
                                      textDecoration: isRevoked ? 'line-through' : 'none',
                                      lineHeight: 1.3,
                                      marginBottom: '4px',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                    title={doc.name}
                                  >
                                    {doc.name}
                                  </strong>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'nowrap' }}>
                                    <span
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        fontSize: '0.67rem',
                                        fontWeight: 700,
                                        padding: '0.12rem 0.4rem',
                                        borderRadius: '5px',
                                        background: isRevoked ? '#F3F4F6' : 'var(--color-pale-green)',
                                        border: `1px solid ${isRevoked ? '#E5E7EB' : 'var(--color-soft-green)'}`,
                                        color: isRevoked ? '#6B7280' : 'var(--color-deep-green)',
                                        lineHeight: 1.1,
                                      }}
                                      title="Versi Dokumen"
                                    >
                                      {doc.version || 'v1.0'}
                                    </span>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--color-muted-gray)', whiteSpace: 'nowrap' }}>
                                      {doc.size || '2.4 MB'}
                                    </span>
                                    {doc.versionHistory && doc.versionHistory.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setViewingHistoryDoc(doc);
                                          setHistoryActiveTab('versions');
                                        }}
                                        style={{
                                          background: 'none',
                                          border: 'none',
                                          padding: 0,
                                          fontSize: '0.7rem',
                                          fontWeight: 600,
                                          color: 'var(--color-primary-green)',
                                          cursor: 'pointer',
                                          textDecoration: 'underline',
                                          whiteSpace: 'nowrap',
                                        }}
                                        title="Lihat riwayat revisi"
                                      >
                                        ({doc.versionHistory.length} revisi)
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Kolom 2: Nomor Dokumen */}
                            <td style={{ padding: '0.95rem 0.75rem', verticalAlign: 'middle', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              <span
                                style={{
                                  display: 'inline-block',
                                  fontFamily: 'SFMono-Regular, Consolas, Menlo, monospace',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  background: '#F8FAFC',
                                  border: '1px solid #E2E8F0',
                                  padding: '0.22rem 0.5rem',
                                  borderRadius: '6px',
                                  color: '#334155',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  maxWidth: '100%',
                                }}
                                title={doc.docNumber || '-'}
                              >
                                {doc.docNumber || '-'}
                              </span>
                            </td>

                            {/* Kolom 3: Kategori */}
                            <td style={{ padding: '0.95rem 0.75rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                  padding: '0.22rem 0.6rem',
                                  borderRadius: '9999px',
                                  background: catBg,
                                  color: catColor,
                                  border: `1px solid ${catBorder}`,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {catName}
                              </span>
                            </td>

                            {/* Kolom 4: Pengunggah & Tanggal */}
                            <td style={{ padding: '0.95rem 0.75rem', verticalAlign: 'middle', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                              <div>
                                <span
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    fontSize: '0.8rem',
                                    fontWeight: 600,
                                    color: 'var(--color-charcoal)',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                  title={doc.uploadedBy}
                                >
                                  <i className="fa-regular fa-user" style={{ fontSize: '0.72rem', color: 'var(--color-muted-gray)', flexShrink: 0 }}></i>
                                  {doc.uploadedBy?.split('(')[0]?.trim() || 'Pengelola Proyek'}
                                </span>
                                <span
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    fontSize: '0.72rem',
                                    color: 'var(--color-muted-gray)',
                                    marginTop: '3px',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  <i className="fa-regular fa-calendar" style={{ fontSize: '0.7rem', flexShrink: 0 }}></i>
                                  {doc.date}
                                </span>
                              </div>
                            </td>

                            {/* Kolom 5: Status Legalitas */}
                            <td style={{ padding: '0.95rem 0.75rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                  padding: '0.25rem 0.65rem',
                                  borderRadius: '9999px',
                                  background: isRevoked ? '#FEE2E2' : '#DCFCE7',
                                  color: isRevoked ? '#B91C1C' : '#15803D',
                                  border: `1px solid ${isRevoked ? '#FECACA' : '#BBF7D0'}`,
                                  whiteSpace: 'nowrap',
                                }}
                                title={isRevoked && doc.revokedReason ? `Alasan pencabutan: ${doc.revokedReason}` : undefined}
                              >
                                <i className={`fa-solid ${isRevoked ? 'fa-ban' : 'fa-circle-check'}`}></i>
                                {doc.status || 'Aktif (E-Signed)'}
                              </span>
                            </td>

                            {/* Kolom 6: Aksi (Spacious, Clean, Elegant) */}
                            <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', textAlign: 'right' }}>
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'flex-end',
                                  gap: '5px',
                                }}
                              >
                                {/* Baris 1 Aksi: Unduh & Detail */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                  {/* Tombol Unduh Dokumen (AC-2 Real Download) */}
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    id={`btnDownloadDoc_${doc.id}`}
                                    style={{
                                      padding: '0.28rem 0.65rem',
                                      fontSize: '0.72rem',
                                      borderRadius: '8px',
                                      background: '#E8F5E9',
                                      border: '1px solid #C8E6C9',
                                      color: '#1B5E20',
                                      fontWeight: 600,
                                      whiteSpace: 'nowrap',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      cursor: 'pointer',
                                    }}
                                    onClick={() => handleDownloadDoc(doc)}
                                    title="Unduh Berkas Dokumen ke Komputer"
                                  >
                                    <i className="fa-solid fa-download"></i> Unduh
                                  </button>

                                  {/* Tombol Detail / Preview (AC-2) */}
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    id={`btnViewDoc_${doc.id}`}
                                    style={{
                                      padding: '0.28rem 0.65rem',
                                      fontSize: '0.72rem',
                                      borderRadius: '8px',
                                      background: '#FFFFFF',
                                      border: '1px solid #CBD5E1',
                                      color: 'var(--color-charcoal)',
                                      fontWeight: 500,
                                      whiteSpace: 'nowrap',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      cursor: 'pointer',
                                    }}
                                    onClick={() => setPreviewDoc(doc)}
                                    title="Lihat Detail Metadata Dokumen"
                                  >
                                    <i className="fa-regular fa-eye text-muted"></i> Detail
                                  </button>
                                </div>

                                {/* Baris 2 Aksi: Versi, Riwayat & Cabut */}
                                {currentRole !== 'Pengunjung' ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    {/* Tombol Ganti Versi (AC-3) */}
                                    <button
                                      type="button"
                                      className="btn btn-sm"
                                      id={`btnEditDoc_${doc.id}`}
                                      style={{
                                        padding: '0.22rem 0.55rem',
                                        fontSize: '0.7rem',
                                        borderRadius: '8px',
                                        background: '#FFFFFF',
                                        border: '1px solid #CBD5E1',
                                        color: 'var(--color-charcoal)',
                                        fontWeight: 500,
                                        whiteSpace: 'nowrap',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        opacity: isRevoked ? 0.45 : 1,
                                        cursor: isRevoked ? 'not-allowed' : 'pointer',
                                      }}
                                      onClick={() => {
                                        setEditingDoc(doc);
                                        setEditDocName(doc.name);
                                        setEditDocCategory(doc.category || doc.type || 'MoU Bersama');
                                        const currentNum = parseFloat((doc.version || 'v1.0').replace(/[^\d.]/g, '')) || 1.0;
                                        setEditDocVersion(`v${(currentNum + 0.1).toFixed(1)}`);
                                        setEditDocNotes('');
                                        setEditSelectedFileName('');
                                        setEditDocFileError('');
                                      }}
                                      title="Ganti Versi Dokumen / Upload Revisi"
                                      disabled={isRevoked}
                                    >
                                      <i className="fa-solid fa-code-compare text-muted"></i> Versi
                                    </button>

                                    {/* Tombol Riwayat Versi & Audit (AC-3, AC-4) */}
                                    <button
                                      type="button"
                                      className="btn btn-sm"
                                      id={`btnHistoryDoc_${doc.id}`}
                                      style={{
                                        padding: '0.22rem 0.55rem',
                                        fontSize: '0.7rem',
                                        borderRadius: '8px',
                                        background: '#F0FDF4',
                                        border: '1px solid #BBF7D0',
                                        color: '#166534',
                                        fontWeight: 500,
                                        whiteSpace: 'nowrap',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        cursor: 'pointer',
                                      }}
                                      onClick={() => {
                                        setViewingHistoryDoc(doc);
                                        setHistoryActiveTab('versions');
                                      }}
                                      title="Riwayat Versi Terdahulu & Jejak Audit"
                                    >
                                      <i className="fa-solid fa-clock-rotate-left"></i> Riwayat
                                    </button>

                                    {/* Tombol Cabut / Hapus (AC-4) */}
                                    <button
                                      type="button"
                                      className="btn btn-sm"
                                      id={`btnDeleteDoc_${doc.id}`}
                                      style={{
                                        padding: '0.22rem 0.55rem',
                                        fontSize: '0.7rem',
                                        borderRadius: '8px',
                                        background: isRevoked ? '#F3F4F6' : '#FEF2F2',
                                        border: `1px solid ${isRevoked ? '#E5E7EB' : '#FECACA'}`,
                                        color: isRevoked ? '#9CA3AF' : '#DC2626',
                                        fontWeight: 500,
                                        whiteSpace: 'nowrap',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        opacity: isRevoked ? 0.45 : 1,
                                        cursor: isRevoked ? 'not-allowed' : 'pointer',
                                      }}
                                      onClick={() => {
                                        setConfirmDeleteDoc(doc);
                                        setDeleteDocReason('');
                                        setDeleteMode('revoke');
                                      }}
                                      title="Tandai Tidak Berlaku / Cabut Dokumen"
                                      disabled={isRevoked}
                                    >
                                      <i className="fa-solid fa-ban"></i> Cabut
                                    </button>
                                  </div>
                                ) : (
                                  <span
                                    style={{
                                      fontSize: '0.67rem',
                                      color: '#9CA3AF',
                                      fontStyle: 'italic',
                                      padding: '0.1rem 0',
                                    }}
                                  >
                                    Aksi kelola terbatas untuk Pengunjung
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal 1: Unggah Dokumen Baru (PBI-12 AC-1) */}
            {isUploadDocModalOpen && (
              <PortalModal>
                <div
                  className="modal-backdrop open"
                  id="uploadDocModal"
                  style={{
                    position: 'fixed',
                    inset: 0,
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(16, 23, 27, 0.72)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    zIndex: 99999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1rem',
                  }}
                  onClick={() => !isUploadingDoc && setIsUploadDocModalOpen(false)}
                >
                <div
                  className="modal-box"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    maxWidth: '540px',
                    width: '100%',
                    padding: '1.75rem',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Modal Header */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '12px',
                          background: 'var(--color-pale-green)',
                          color: 'var(--color-primary-green)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.15rem',
                          flexShrink: 0,
                        }}
                      >
                        <i className="fa-solid fa-cloud-arrow-up"></i>
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className="badge badge-sand" style={{ fontSize: '0.68rem', fontWeight: 600 }}>Dokumen Resmi</span>
                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                            Unggah Dokumen Kerja Sama / MoU
                          </h4>
                        </div>
                        <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: 'var(--color-muted-gray)' }}>
                          Simpan nota kesepahaman (MoU), SPK, atau KAK ke repositori proyek.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="modal-close"
                      disabled={isUploadingDoc}
                      onClick={() => setIsUploadDocModalOpen(false)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.1rem',
                        color: '#64748B',
                        cursor: 'pointer',
                        lineHeight: 1,
                      }}
                      aria-label="Tutup"
                    >
                      &times;
                    </button>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!docNameInput.trim()) {
                        setDocFileError('Nama dokumen wajib diisi.');
                        return;
                      }
                      if (docFileError) return;

                      setIsUploadingDoc(true);
                      const cleanName = docNameInput.trim();
                      const fileName = cleanName.endsWith('.pdf') || cleanName.endsWith('.docx') ? cleanName : `${cleanName}.pdf`;

                      const newDoc = {
                        name: fileName,
                        type: docCategoryInput,
                        category: docCategoryInput,
                        docNumber: docNumberInput.trim() || `MOU/COCARE/${Date.now().toString().slice(-4)}`,
                        description: docDescInput.trim() || 'Dokumen kerja sama resmi proyek yang diunggah ke workspace.',
                        size: selectedFileName ? '3.2 MB' : '2.4 MB',
                      };

                      const res = await addWorkspaceDocument(newDoc);
                      setIsUploadingDoc(false);
                      if (res.success) {
                        setIsUploadDocModalOpen(false);
                      }
                    }}
                  >
                    {/* File Dropzone Area */}
                    <div style={{ marginBottom: '1.1rem' }}>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.45rem' }}>
                        Berkas Dokumen <span style={{ color: '#DC2626' }}>*</span>
                      </label>

                      <div
                        style={{
                          position: 'relative',
                          border: docFileError ? '2px dashed #FCA5A5' : selectedFileName ? '2px solid var(--color-primary-green)' : '2px dashed #CBD5E1',
                          borderRadius: '14px',
                          background: selectedFileName ? '#F0FDF4' : '#F8FAFC',
                          padding: selectedFileName ? '0.9rem 1rem' : '1.4rem 1rem',
                          textAlign: 'center',
                          transition: 'all 0.2s ease',
                          overflow: 'hidden',
                        }}
                      >
                        {/* Native File Input overlaying the dropzone */}
                        <input
                          type="file"
                          id="docFileInput"
                          accept=".pdf,.docx"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            opacity: 0,
                            cursor: 'pointer',
                            zIndex: 10,
                          }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;

                            setSelectedFileName(file.name);
                            if (!docNameInput) setDocNameInput(file.name);

                            // Validasi Ekstensi Dokumen
                            const ext = file.name.split('.').pop()?.toLowerCase();
                            if (ext !== 'pdf' && ext !== 'docx') {
                              setDocFileError('Format file tidak diizinkan! Hanya dokumen resmi .pdf dan .docx yang diterima.');
                              return;
                            }

                            // Validasi Kapasitas Alokasi Server Dokumen
                            const maxBytes = 10 * 1024 * 1024;
                            if (file.size > maxBytes) {
                              setDocFileError('Ukuran file melebihi batas alokasi penyimpanan dokumen server (maks. 10MB).');
                              return;
                            }

                            setDocFileError('');
                          }}
                        />

                        {!selectedFileName ? (
                          <div style={{ pointerEvents: 'none' }}>
                            <div
                              style={{
                                width: '46px',
                                height: '46px',
                                borderRadius: '50%',
                                background: 'var(--color-pale-green)',
                                color: 'var(--color-primary-green)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.25rem',
                                margin: '0 auto 0.6rem',
                              }}
                            >
                              <i className="fa-solid fa-cloud-arrow-up"></i>
                            </div>
                            <p style={{ margin: '0 0 0.35rem', fontSize: '0.86rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                              Pilih dokumen atau seret & lepas berkas ke sini
                            </p>
                            <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--color-muted-gray)' }}>
                              Mendukung format berkas resmi <strong style={{ color: '#0F172A' }}>.PDF</strong> dan <strong style={{ color: '#0F172A' }}>.DOCX</strong>
                            </p>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', position: 'relative', zIndex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                              <div
                                style={{
                                  width: '40px',
                                  height: '40px',
                                  borderRadius: '10px',
                                  background: selectedFileName.endsWith('.docx') ? '#DBEAFE' : '#FEE2E2',
                                  border: `1px solid ${selectedFileName.endsWith('.docx') ? '#BFDBFE' : '#FECACA'}`,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '1.25rem',
                                  color: selectedFileName.endsWith('.docx') ? '#2563EB' : '#DC2626',
                                  flexShrink: 0,
                                }}
                              >
                                <i className={`fa-solid ${selectedFileName.endsWith('.docx') ? 'fa-file-word' : 'fa-file-pdf'}`}></i>
                              </div>
                              <div style={{ textAlign: 'left', minWidth: 0 }}>
                                <strong style={{ display: 'block', fontSize: '0.84rem', color: 'var(--color-charcoal)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {selectedFileName}
                                </strong>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                  <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#166534', background: '#DCFCE7', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>
                                    <i className="fa-solid fa-check mr-1"></i> Berkas Terverifikasi
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedFileName('');
                                setDocFileError('');
                                const input = document.getElementById('docFileInput');
                                if (input) input.value = '';
                              }}
                              style={{
                                position: 'relative',
                                zIndex: 20,
                                background: '#FFFFFF',
                                border: '1px solid #E2E8F0',
                                borderRadius: '8px',
                                padding: '0.3rem 0.6rem',
                                fontSize: '0.72rem',
                                fontWeight: 600,
                                color: '#64748B',
                                cursor: 'pointer',
                                flexShrink: 0,
                              }}
                              title="Ganti Berkas"
                            >
                              <i className="fa-solid fa-arrow-rotate-left mr-1"></i> Ganti
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Error message box (Negative Testing UI Guard) */}
                      {docFileError && (
                        <div
                          id="docFileErrorMessage"
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            padding: '0.85rem 1rem',
                            background: '#FEF2F2',
                            border: '1px solid #FCA5A5',
                            borderRadius: '12px',
                            color: '#DC2626',
                            fontSize: '0.8rem',
                            fontWeight: 500,
                            marginTop: '0.75rem',
                            boxShadow: '0 2px 6px rgba(220, 38, 38, 0.08)',
                          }}
                        >
                          <div
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              background: '#FEE2E2',
                              color: '#DC2626',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.85rem',
                              flexShrink: 0,
                              marginTop: '1px',
                            }}
                          >
                            <i className="fa-solid fa-triangle-exclamation"></i>
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                              <strong style={{ fontSize: '0.82rem', color: '#991B1B' }}>
                                Validasi Berkas Ditolak (Security Guard)
                              </strong>
                              <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '0.1rem 0.4rem', borderRadius: '4px', background: '#FEE2E2', color: '#B91C1C' }}>
                                Upload Ditolak
                              </span>
                            </div>
                            <span style={{ color: '#B91C1C', lineHeight: 1.45, display: 'block' }}>{docFileError}</span>
                            <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px dashed #FECACA', fontSize: '0.72rem', color: '#7F1D1D' }}>
                              <i className="fa-solid fa-circle-info mr-1"></i> Format resmi: .pdf / .docx | Kapasitas: Maks. 10MB
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Document Name Field */}
                    <div className="form-group mb-3">
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.35rem' }} htmlFor="docNameInput">
                        Nama Dokumen <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        id="docNameInput"
                        className="input-text w-full"
                        style={{
                          borderRadius: '10px',
                          border: '1px solid #CBD5E1',
                          padding: '0.55rem 0.85rem',
                          fontSize: '0.82rem',
                          color: 'var(--color-charcoal)',
                          background: '#FFFFFF',
                        }}
                        placeholder="Contoh: MoU_Kemitraan_Demak_2026.pdf"
                        value={docNameInput}
                        onChange={(e) => {
                          setDocNameInput(e.target.value);
                          if (docFileError && !e.target.value.includes('.exe')) setDocFileError('');
                        }}
                        required
                      />
                    </div>

                    {/* Document Number and Category Fields */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                      <div className="form-group mb-0">
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.35rem' }} htmlFor="docNumberInput">
                          Nomor Surat / MoU
                        </label>
                        <input
                          type="text"
                          id="docNumberInput"
                          className="input-text w-full"
                          style={{
                            borderRadius: '10px',
                            border: '1px solid #CBD5E1',
                            padding: '0.55rem 0.85rem',
                            fontSize: '0.8rem',
                            fontFamily: 'SFMono-Regular, Consolas, Menlo, monospace',
                            color: 'var(--color-charcoal)',
                            background: '#FFFFFF',
                          }}
                          placeholder="MOU/CSR-DEMAK/2026/001"
                          value={docNumberInput}
                          onChange={(e) => setDocNumberInput(e.target.value)}
                        />
                      </div>
                      <div className="form-group mb-0">
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.35rem' }} htmlFor="docCategorySelect">
                          Kategori Dokumen <span style={{ color: '#DC2626' }}>*</span>
                        </label>
                        <select
                          id="docCategorySelect"
                          className="input-select w-full"
                          style={{
                            borderRadius: '10px',
                            border: '1px solid #CBD5E1',
                            padding: '0.55rem 0.85rem',
                            fontSize: '0.82rem',
                            color: 'var(--color-charcoal)',
                            background: '#FFFFFF',
                          }}
                          value={docCategoryInput}
                          onChange={(e) => setDocCategoryInput(e.target.value)}
                        >
                          <option value="MoU Bersama">MoU Bersama</option>
                          <option value="SPK Legal">SPK Legal</option>
                          <option value="KAK Lapangan">KAK Lapangan</option>
                          <option value="Laporan Legalitas">Laporan Legalitas</option>
                        </select>
                      </div>
                    </div>

                    {/* Document Description Field */}
                    <div className="form-group mb-3">
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.35rem' }} htmlFor="docDescInput">
                        Ringkasan / Keterangan Dokumen
                      </label>
                      <input
                        type="text"
                        id="docDescInput"
                        className="input-text w-full"
                        style={{
                          borderRadius: '10px',
                          border: '1px solid #CBD5E1',
                          padding: '0.55rem 0.85rem',
                          fontSize: '0.82rem',
                          color: 'var(--color-charcoal)',
                          background: '#FFFFFF',
                        }}
                        placeholder="Keterangan singkat substansi dokumen..."
                        value={docDescInput}
                        onChange={(e) => setDocDescInput(e.target.value)}
                      />
                    </div>

                    {/* Footer Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem', paddingTop: '0.85rem', borderTop: '1px solid #F1F5F9' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{
                          padding: '0.45rem 1rem',
                          borderRadius: '9999px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          background: '#F1F5F9',
                          border: '1px solid #E2E8F0',
                          color: '#475569',
                          cursor: 'pointer',
                        }}
                        disabled={isUploadingDoc}
                        onClick={() => setIsUploadDocModalOpen(false)}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        id="btnSubmitUploadDoc"
                        className="btn btn-primary btn-sm"
                        style={{
                          padding: '0.45rem 1.25rem',
                          borderRadius: '9999px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          background: 'var(--color-primary-green)',
                          border: 'none',
                          color: '#FFFFFF',
                          boxShadow: '0 2px 8px rgba(45, 90, 39, 0.25)',
                          cursor: 'pointer',
                        }}
                        disabled={isUploadingDoc || !!docFileError || !docNameInput.trim()}
                      >
                        {isUploadingDoc ? (
                          <>
                            <i className="fa-solid fa-spinner fa-spin mr-1"></i> Mengunggah...
                          </>
                        ) : (
                          <>
                            <i className="fa-solid fa-cloud-arrow-up mr-1"></i> Simpan Dokumen
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </PortalModal>
            )}

            {/* Modal 2: Ganti Versi & Metadata Dokumen (PBI-12 AC-3) */}
            {editingDoc && (
              <PortalModal>
                <div
                  className="modal-backdrop open"
                  id="editDocModal"
                  style={{
                    position: 'fixed',
                    inset: 0,
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(16, 23, 27, 0.72)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    zIndex: 99999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1.25rem',
                    overflowY: 'auto',
                  }}
                  onClick={() => !isUpdatingDoc && setEditingDoc(null)}
                >
                <div
                  className="modal-box"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    maxWidth: '560px',
                    width: '100%',
                    maxHeight: 'calc(100vh - 2.5rem)',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                    margin: 'auto',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      padding: '1.25rem 1.5rem 1rem',
                      borderBottom: '1px solid #F1F5F9',
                      flexShrink: 0,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '12px',
                          background: 'var(--color-pale-green)',
                          color: 'var(--color-primary-green)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.15rem',
                          flexShrink: 0,
                          marginTop: '2px',
                        }}
                      >
                        <i className="fa-solid fa-code-compare"></i>
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              color: '#B45309',
                              background: '#FEF3C7',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '6px',
                              display: 'inline-block',
                            }}
                          >
                            Revisi Berkas
                          </span>
                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                            Perbarui Versi & Metadata Dokumen
                          </h4>
                        </div>
                        <p style={{ margin: '4px 0 0', fontSize: '0.75rem', color: 'var(--color-muted-gray)', lineHeight: 1.4 }}>
                          Unggah pembaruan versi revisi atau addendum dokumen kerja sama.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="modal-close"
                      disabled={isUpdatingDoc}
                      onClick={() => setEditingDoc(null)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.1rem',
                        color: '#64748B',
                        cursor: 'pointer',
                        lineHeight: 1,
                        flexShrink: 0,
                        marginLeft: '0.75rem',
                      }}
                      aria-label="Tutup"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Modal Scrollable Body */}
                  <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', flex: 1 }}>
                    {/* Active Document Reference Box */}
                    <div
                      style={{
                        background: '#F8FAFC',
                        padding: '0.85rem 1rem',
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        marginBottom: '1rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.85rem',
                      }}
                    >
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          background: editingDoc.name?.endsWith('.docx') ? '#DBEAFE' : '#FEE2E2',
                          border: `1px solid ${editingDoc.name?.endsWith('.docx') ? '#BFDBFE' : '#FECACA'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.15rem',
                          color: editingDoc.name?.endsWith('.docx') ? '#2563EB' : '#DC2626',
                          flexShrink: 0,
                        }}
                      >
                        <i className={`fa-solid ${editingDoc.name?.endsWith('.docx') ? 'fa-file-word' : 'fa-file-pdf'}`}></i>
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '2px' }}>
                          <span style={{ fontSize: '0.7rem', color: 'var(--color-muted-gray)', fontWeight: 600 }}>Dokumen Saat Ini:</span>
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--color-deep-green)', background: 'var(--color-pale-green)', border: '1px solid var(--color-soft-green)', padding: '0.12rem 0.45rem', borderRadius: '4px' }}>
                            Versi Aktif: {editingDoc.version || 'v1.0'}
                          </span>
                        </div>
                        <strong style={{ fontSize: '0.82rem', color: 'var(--color-charcoal)', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {editingDoc.name}
                        </strong>
                      </div>
                    </div>

                    <form
                      id="editDocForm"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (editDocFileError) return;
                        setIsUpdatingDoc(true);
                        const res = await updateWorkspaceDocument(editingDoc.id, {
                          name: editDocName.trim() || editingDoc.name,
                          type: editDocCategory || editingDoc.type,
                          category: editDocCategory || editingDoc.category,
                          version: editDocVersion.trim() || 'v2.0',
                          changeNotes: editDocNotes.trim() || `Pembaruan versi dokumen ke ${editDocVersion.trim() || 'v2.0'}`,
                        });
                        setIsUpdatingDoc(false);
                        if (res.success) {
                          setEditingDoc(null);
                        }
                      }}
                    >
                      {/* Unggah Ulang Berkas Dokumen Versi Baru (Opsional) */}
                      <div style={{ marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', margin: 0 }}>
                            Unggah Berkas Revisi Baru <span style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--color-muted-gray)' }}>(Opsional)</span>
                          </label>
                          <span style={{ fontSize: '0.69rem', color: 'var(--color-muted-gray)' }}>
                            Bisa ganti file fisik atau pakai file lama
                          </span>
                        </div>

                        <div
                          style={{
                            position: 'relative',
                            border: editDocFileError ? '2px dashed #FCA5A5' : editSelectedFileName ? '2px solid var(--color-primary-green)' : '2px dashed #CBD5E1',
                            borderRadius: '12px',
                            background: editSelectedFileName ? '#F0FDF4' : '#F8FAFC',
                            padding: editSelectedFileName ? '0.75rem 1rem' : '1rem',
                            textAlign: 'center',
                            transition: 'all 0.2s ease',
                            overflow: 'hidden',
                          }}
                        >
                          <input
                            type="file"
                            id="editDocFileInput"
                            accept=".pdf,.docx"
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              opacity: 0,
                              cursor: 'pointer',
                              zIndex: 10,
                            }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;

                              setEditSelectedFileName(file.name);
                              setEditDocName(file.name);

                              const ext = file.name.split('.').pop()?.toLowerCase();
                              if (ext !== 'pdf' && ext !== 'docx') {
                                setEditDocFileError('Format file tidak diizinkan! Hanya dokumen resmi .pdf dan .docx yang diterima.');
                                return;
                              }

                              const maxBytes = 10 * 1024 * 1024;
                              if (file.size > maxBytes) {
                                setEditDocFileError('Ukuran file melebihi batas alokasi penyimpanan dokumen server (maks. 10MB).');
                                return;
                              }

                              setEditDocFileError('');
                            }}
                          />

                          {!editSelectedFileName ? (
                            <div style={{ pointerEvents: 'none' }}>
                              <div
                                style={{
                                  width: '36px',
                                  height: '36px',
                                  borderRadius: '50%',
                                  background: 'var(--color-pale-green)',
                                  color: 'var(--color-primary-green)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '1rem',
                                  margin: '0 auto 0.35rem',
                                }}
                              >
                                <i className="fa-solid fa-cloud-arrow-up"></i>
                              </div>
                              <p style={{ margin: '0 0 0.2rem', fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                                Pilih file revisi baru (.pdf / .docx)
                              </p>
                              <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--color-muted-gray)' }}>
                                Klik di sini jika ingin mengganti file fisik dokumen versi ini (Maks. 10MB)
                              </p>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', position: 'relative', zIndex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                                <div
                                  style={{
                                    width: '34px',
                                    height: '34px',
                                    borderRadius: '8px',
                                    background: editSelectedFileName.endsWith('.docx') ? '#DBEAFE' : '#FEE2E2',
                                    border: `1px solid ${editSelectedFileName.endsWith('.docx') ? '#BFDBFE' : '#FECACA'}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1rem',
                                    color: editSelectedFileName.endsWith('.docx') ? '#2563EB' : '#DC2626',
                                    flexShrink: 0,
                                  }}
                                >
                                  <i className={`fa-solid ${editSelectedFileName.endsWith('.docx') ? 'fa-file-word' : 'fa-file-pdf'}`}></i>
                                </div>
                                <div style={{ textAlign: 'left', minWidth: 0 }}>
                                  <strong style={{ display: 'block', fontSize: '0.8rem', color: 'var(--color-charcoal)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {editSelectedFileName}
                                  </strong>
                                  <span style={{ fontSize: '0.67rem', fontWeight: 600, color: '#166534', background: '#DCFCE7', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>
                                    <i className="fa-solid fa-check mr-1"></i> File revisi siap diunggah
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditSelectedFileName('');
                                  setEditDocFileError('');
                                  const input = document.getElementById('editDocFileInput');
                                  if (input) input.value = '';
                                  if (editingDoc) setEditDocName(editingDoc.name);
                                }}
                                style={{
                                  position: 'relative',
                                  zIndex: 20,
                                  background: '#FFFFFF',
                                  border: '1px solid #E2E8F0',
                                  borderRadius: '8px',
                                  padding: '0.28rem 0.55rem',
                                  fontSize: '0.7rem',
                                  fontWeight: 600,
                                  color: '#64748B',
                                  cursor: 'pointer',
                                  flexShrink: 0,
                                }}
                                title="Batal Ganti File"
                              >
                                <i className="fa-solid fa-arrow-rotate-left mr-1"></i> Batal
                              </button>
                            </div>
                          )}
                        </div>

                        {editDocFileError && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '0.6rem 0.85rem',
                              background: '#FEF2F2',
                              border: '1px solid #FECACA',
                              borderRadius: '10px',
                              color: '#DC2626',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              marginTop: '0.5rem',
                            }}
                          >
                            <i className="fa-solid fa-circle-exclamation" style={{ fontSize: '0.85rem', flexShrink: 0 }}></i>
                            <span>{editDocFileError}</span>
                          </div>
                        )}
                      </div>

                      <div className="form-group mb-3">
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.35rem' }} htmlFor="editDocNameInput">
                          Nama Dokumen Baru
                        </label>
                        <input
                          type="text"
                          id="editDocNameInput"
                          className="input-text w-full"
                          style={{
                            borderRadius: '10px',
                            border: '1px solid #CBD5E1',
                            padding: '0.55rem 0.85rem',
                            fontSize: '0.82rem',
                            color: 'var(--color-charcoal)',
                            background: '#FFFFFF',
                          }}
                          value={editDocName}
                          onChange={(e) => setEditDocName(e.target.value)}
                          required
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                        <div className="form-group mb-0">
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.35rem' }} htmlFor="editDocVersionInput">
                            Nomor Versi Baru <span style={{ color: '#DC2626' }}>*</span>
                          </label>
                          <input
                            type="text"
                            id="editDocVersionInput"
                            className="input-text w-full"
                            style={{
                              borderRadius: '10px',
                              border: '1px solid #CBD5E1',
                              padding: '0.55rem 0.85rem',
                              fontSize: '0.8rem',
                              fontFamily: 'SFMono-Regular, Consolas, Menlo, monospace',
                              color: 'var(--color-charcoal)',
                              background: '#FFFFFF',
                            }}
                            placeholder="v2.0 atau v2.1_Addendum"
                            value={editDocVersion}
                            onChange={(e) => setEditDocVersion(e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-group mb-0">
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.35rem' }} htmlFor="editDocCategorySelect">
                            Kategori
                          </label>
                          <select
                            id="editDocCategorySelect"
                            className="input-select w-full"
                            style={{
                              borderRadius: '10px',
                              border: '1px solid #CBD5E1',
                              padding: '0.55rem 0.85rem',
                              fontSize: '0.82rem',
                              color: 'var(--color-charcoal)',
                              background: '#FFFFFF',
                            }}
                            value={editDocCategory}
                            onChange={(e) => setEditDocCategory(e.target.value)}
                          >
                            <option value="MoU Bersama">MoU Bersama</option>
                            <option value="SPK Legal">SPK Legal</option>
                            <option value="KAK Lapangan">KAK Lapangan</option>
                            <option value="Laporan Legalitas">Laporan Legalitas</option>
                          </select>
                        </div>
                      </div>

                      <div className="form-group mb-2">
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.35rem' }} htmlFor="editDocNotesInput">
                          Catatan Perubahan / Revisi (Changelog) <span style={{ color: '#DC2626' }}>*</span>
                        </label>
                        <textarea
                          id="editDocNotesInput"
                          className="input-text w-full"
                          rows={3}
                          style={{
                            borderRadius: '10px',
                            border: '1px solid #CBD5E1',
                            padding: '0.55rem 0.85rem',
                            fontSize: '0.82rem',
                            color: 'var(--color-charcoal)',
                            background: '#FFFFFF',
                            resize: 'vertical',
                          }}
                          placeholder="Contoh: Addendum pasal 4 alokasi anggaran termin kedua telah disetujui..."
                          value={editDocNotes}
                          onChange={(e) => setEditDocNotes(e.target.value)}
                          required
                        ></textarea>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '0.35rem', fontSize: '0.71rem', color: 'var(--color-muted-gray)' }}>
                          <i className="fa-solid fa-clock-rotate-left" style={{ color: 'var(--color-primary-green)' }}></i>
                          <span>Versi lama dokumen akan diarsipkan secara otomatis ke dalam riwayat penelusuran.</span>
                        </div>
                      </div>
                    </form>
                  </div>

                  {/* Footer Buttons Modal */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '0.65rem',
                      padding: '0.85rem 1.5rem 1.15rem',
                      borderTop: '1px solid #F1F5F9',
                      background: '#FAFAFA',
                      borderBottomLeftRadius: '20px',
                      borderBottomRightRadius: '20px',
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{
                        padding: '0.45rem 1rem',
                        borderRadius: '9999px',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        color: '#475569',
                        cursor: 'pointer',
                      }}
                      onClick={() => setEditingDoc(null)}
                      disabled={isUpdatingDoc}
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      form="editDocForm"
                      id="btnSubmitEditDoc"
                      className="btn btn-primary btn-sm"
                      style={{
                        padding: '0.45rem 1.15rem',
                        borderRadius: '9999px',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        background: 'var(--color-primary-green)',
                        borderColor: 'var(--color-primary-green)',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 2px 8px rgba(45, 90, 39, 0.25)',
                        cursor: 'pointer',
                      }}
                      disabled={isUpdatingDoc || !editDocVersion.trim() || !!editDocFileError}
                    >
                      {isUpdatingDoc ? (
                        <>
                          <i className="fa-solid fa-spinner fa-spin mr-1"></i> Menyimpan...
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-check mr-1"></i> Simpan Versi Baru
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </PortalModal>
            )}

            {/* Modal 3: Penelusuran Riwayat Versi & Audit Dokumen (PBI-12 AC-3 & AC-4) */}
            {viewingHistoryDoc && (
              <PortalModal>
                <div
                  className="modal-backdrop open"
                  id="versionHistoryModal"
                  style={{
                    position: 'fixed',
                    inset: 0,
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(16, 23, 27, 0.72)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    zIndex: 99999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1rem',
                  }}
                  onClick={() => setViewingHistoryDoc(null)}
                >
                <div
                  className="modal-box"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    maxWidth: '560px',
                    width: '100%',
                    padding: '1.75rem',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                    maxHeight: '85vh',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #F1F5F9' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '12px',
                          background: 'var(--color-pale-green)',
                          color: 'var(--color-primary-green)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.15rem',
                          flexShrink: 0,
                        }}
                      >
                        <i className="fa-solid fa-clock-rotate-left"></i>
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className="badge-pbi" style={{ fontSize: '0.65rem', padding: '0.12rem 0.45rem' }}>Audit Trail</span>
                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                            Riwayat Versi & Audit Dokumen
                          </h4>
                        </div>
                        <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: 'var(--color-muted-gray)' }}>
                          {viewingHistoryDoc.name} • <span style={{ fontFamily: 'monospace' }}>{viewingHistoryDoc.docNumber || '-'}</span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="modal-close"
                      onClick={() => setViewingHistoryDoc(null)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.1rem',
                        color: '#64748B',
                        cursor: 'pointer',
                        lineHeight: 1,
                      }}
                      aria-label="Tutup"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Tab Selector Segmented Control */}
                  <div style={{ display: 'flex', gap: '4px', background: '#F1F5F9', padding: '4px', borderRadius: '9999px', marginBottom: '1rem' }}>
                    <button
                      type="button"
                      style={{
                        flex: 1,
                        padding: '0.4rem 0.8rem',
                        fontSize: '0.78rem',
                        fontWeight: historyActiveTab === 'versions' ? 700 : 500,
                        borderRadius: '9999px',
                        background: historyActiveTab === 'versions' ? '#FFFFFF' : 'transparent',
                        color: historyActiveTab === 'versions' ? 'var(--color-primary-green)' : '#64748B',
                        boxShadow: historyActiveTab === 'versions' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onClick={() => setHistoryActiveTab('versions')}
                    >
                      <i className="fa-solid fa-code-compare mr-1"></i> Timeline Versi ({(viewingHistoryDoc.versionHistory || []).length || 1})
                    </button>
                    <button
                      type="button"
                      style={{
                        flex: 1,
                        padding: '0.4rem 0.8rem',
                        fontSize: '0.78rem',
                        fontWeight: historyActiveTab === 'audit' ? 700 : 500,
                        borderRadius: '9999px',
                        background: historyActiveTab === 'audit' ? '#FFFFFF' : 'transparent',
                        color: historyActiveTab === 'audit' ? 'var(--color-primary-green)' : '#64748B',
                        boxShadow: historyActiveTab === 'audit' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onClick={() => setHistoryActiveTab('audit')}
                    >
                      <i className="fa-solid fa-shield-halved mr-1"></i> Jejak Audit ({(viewingHistoryDoc.auditTrail || []).length || 1})
                    </button>
                  </div>

                  {/* Tab Body */}
                  <div style={{ overflowY: 'auto', flex: 1, paddingRight: '0.25rem' }}>
                    {historyActiveTab === 'versions' ? (
                      <div>
                        {/* Current Active Version */}
                        <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '14px', padding: '0.95rem', marginBottom: '0.85rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.15rem 0.45rem', borderRadius: '4px', background: '#DCFCE7', color: '#166534' }}>
                                Versi Aktif Saat Ini
                              </span>
                              <strong style={{ color: 'var(--color-primary-green)', fontSize: '0.95rem' }}>
                                {viewingHistoryDoc.version || 'v1.0'}
                              </strong>
                            </div>
                            <span style={{ fontSize: '0.72rem', color: 'var(--color-muted-gray)' }}>{viewingHistoryDoc.date}</span>
                          </div>
                          <p style={{ margin: '0.35rem 0', fontSize: '0.78rem', color: 'var(--color-charcoal)', lineHeight: 1.45 }}>
                            {viewingHistoryDoc.lastChangeNotes || 'Dokumen versi aktif yang saat ini berlaku dalam proyek.'}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.65rem', paddingTop: '0.55rem', borderTop: '1px dashed #DCFCE7' }}>
                            <span style={{ fontSize: '0.72rem', color: 'var(--color-muted-gray)' }}>
                              <i className="fa-regular fa-user mr-1"></i> {viewingHistoryDoc.uploadedBy}
                            </span>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '0.22rem 0.6rem', fontSize: '0.72rem', borderRadius: '9999px', background: '#FFFFFF', border: '1px solid #BBF7D0', color: '#166534', fontWeight: 600 }}
                              onClick={() => handleDownloadDoc(viewingHistoryDoc)}
                            >
                              <i className="fa-solid fa-download mr-1"></i> Unduh Berkas
                            </button>
                          </div>
                        </div>

                        {/* Previous Versions Timeline (AC-3: Versi lama dapat ditelusuri) */}
                        <h5 style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-muted-gray)', marginBottom: '0.6rem' }}>
                          Riwayat Versi Terdahulu (Arsip)
                        </h5>
                        {(!viewingHistoryDoc.versionHistory || viewingHistoryDoc.versionHistory.length <= 1) ? (
                          <div style={{ padding: '1.25rem', textAlign: 'center', background: '#F8FAFC', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                            <span style={{ fontSize: '0.78rem', color: 'var(--color-muted-gray)' }}>Belum ada riwayat pergantian versi sebelumnya untuk dokumen ini.</span>
                          </div>
                        ) : (
                          viewingHistoryDoc.versionHistory.slice(1).map((v, idx) => (
                            <div
                              key={idx}
                              style={{
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: '12px',
                                padding: '0.85rem 0.95rem',
                                marginBottom: '0.6rem',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.15rem 0.45rem', borderRadius: '4px', background: '#E2E8F0', color: '#475569' }}>
                                    {v.version} (Arsip)
                                  </span>
                                  <span style={{ fontSize: '0.72rem', color: 'var(--color-muted-gray)' }}>{v.date}</span>
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: '0.18rem 0.5rem', fontSize: '0.7rem', borderRadius: '9999px', background: '#FFFFFF', border: '1px solid #CBD5E1', color: '#334155', fontWeight: 600 }}
                                  onClick={() => handleDownloadDoc({ ...viewingHistoryDoc, name: v.fileName || viewingHistoryDoc.name, version: v.version, lastChangeNotes: v.notes })}
                                >
                                  <i className="fa-solid fa-download mr-1"></i> Unduh
                                </button>
                              </div>
                              <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--color-charcoal)', lineHeight: 1.45 }}>
                                Catatan: {v.notes || 'Versi arsip terdahulu.'}
                              </p>
                              <span style={{ display: 'block', marginTop: '0.35rem', fontSize: '0.7rem', color: 'var(--color-muted-gray)' }}>
                                Pelaku arsip: {v.uploadedBy || 'Pengelola Proyek'}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    ) : (
                      /* Tab Jejak Audit Legalitas (AC-4) */
                      <div>
                        <h5 style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-muted-gray)', marginBottom: '0.6rem' }}>
                          Log Jejak Audit Legalitas Proyek
                        </h5>
                        {(!viewingHistoryDoc.auditTrail || viewingHistoryDoc.auditTrail.length === 0) ? (
                          <div style={{ padding: '1.25rem', textAlign: 'center', background: '#F8FAFC', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                            <span style={{ fontSize: '0.78rem', color: 'var(--color-muted-gray)' }}>Belum ada jejak audit yang dicatat.</span>
                          </div>
                        ) : (
                          viewingHistoryDoc.auditTrail.map((audit, idx) => (
                            <div
                              key={idx}
                              style={{
                                borderLeft: audit.action === 'PENCABUTAN_DOKUMEN' ? '4px solid #DC2626' : '4px solid var(--color-primary-green)',
                                background: audit.action === 'PENCABUTAN_DOKUMEN' ? '#FFF5F5' : '#F8FAFC',
                                borderTop: '1px solid #E2E8F0',
                                borderRight: '1px solid #E2E8F0',
                                borderBottom: '1px solid #E2E8F0',
                                borderRadius: '0 12px 12px 0',
                                padding: '0.75rem 0.95rem',
                                marginBottom: '0.6rem',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                                <strong style={{ fontSize: '0.8rem', color: audit.action === 'PENCABUTAN_DOKUMEN' ? '#DC2626' : 'var(--color-primary-green)' }}>
                                  {audit.action?.replace(/_/g, ' ')}
                                </strong>
                                <span style={{ fontSize: '0.7rem', color: 'var(--color-muted-gray)' }}>
                                  {audit.timestamp ? new Date(audit.timestamp).toLocaleString('id-ID') : '-'}
                                </span>
                              </div>
                              <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--color-charcoal)' }}>
                                <strong>Alasan:</strong> {audit.reason || audit.details || '-'}
                              </p>
                              <span style={{ display: 'block', marginTop: '0.35rem', fontSize: '0.7rem', color: 'var(--color-muted-gray)' }}>
                                Oleh: {audit.actionBy || 'Pengelola Proyek'}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #F1F5F9' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.45rem 1.25rem', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 600, background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#475569' }}
                      onClick={() => setViewingHistoryDoc(null)}
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              </div>
            </PortalModal>
            )}

            {/* Modal 4: Detail / Preview Dokumen Proyek (PBI-12 AC-2) */}
            {previewDoc && (
              <PortalModal>
                <div
                  className="modal-backdrop open"
                  id="previewDocModal"
                  style={{
                    position: 'fixed',
                    inset: 0,
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(16, 23, 27, 0.72)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    zIndex: 99999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1rem',
                  }}
                  onClick={() => setPreviewDoc(null)}
                >
                <div
                  className="modal-box"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    maxWidth: '540px',
                    width: '100%',
                    padding: '1.75rem',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #F1F5F9' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '12px',
                          background: 'var(--color-pale-green)',
                          color: 'var(--color-primary-green)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.15rem',
                          flexShrink: 0,
                        }}
                      >
                        <i className="fa-regular fa-file-lines"></i>
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className="badge-pbi" style={{ fontSize: '0.65rem', padding: '0.12rem 0.45rem' }}>Detail Berkas</span>
                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                            Informasi Dokumen Legal
                          </h4>
                        </div>
                        <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: 'var(--color-muted-gray)' }}>
                          Metadata resmi dan bukti legalitas kemitraan CSR proyek.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="modal-close"
                      onClick={() => setPreviewDoc(null)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.1rem',
                        color: '#64748B',
                        cursor: 'pointer',
                        lineHeight: 1,
                      }}
                      aria-label="Tutup"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Document Hero Card */}
                  <div
                    style={{
                      background: '#F8FAFC',
                      padding: '1.1rem',
                      borderRadius: '14px',
                      border: '1px solid #E2E8F0',
                      marginBottom: '1rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: previewDoc.name?.endsWith('.docx') ? '#DBEAFE' : '#FEE2E2',
                          border: `1px solid ${previewDoc.name?.endsWith('.docx') ? '#BFDBFE' : '#FECACA'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.35rem',
                          color: previewDoc.name?.endsWith('.docx') ? '#2563EB' : '#DC2626',
                          flexShrink: 0,
                        }}
                      >
                        <i className={`fa-solid ${previewDoc.name?.endsWith('.docx') ? 'fa-file-word' : 'fa-file-pdf'}`}></i>
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <h4 style={{ margin: '0 0 4px', fontSize: '0.96rem', fontWeight: 700, color: 'var(--color-charcoal)', wordBreak: 'break-word' }}>
                          {previewDoc.name}
                        </h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--color-deep-green)', background: 'var(--color-pale-green)', border: '1px solid var(--color-soft-green)', padding: '0.12rem 0.45rem', borderRadius: '4px' }}>
                            Versi Aktif: {previewDoc.version || 'v1.0'}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--color-muted-gray)' }}>
                            {previewDoc.size || '2.4 MB'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 2x2 Information Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.78rem' }}>
                      <div style={{ background: '#FFFFFF', padding: '0.65rem 0.75rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                        <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--color-muted-gray)', marginBottom: '3px', fontWeight: 600 }}>Nomor Dokumen:</span>
                        <span
                          style={{
                            display: 'inline-block',
                            fontFamily: 'SFMono-Regular, Consolas, Menlo, monospace',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            color: '#1E293B',
                          }}
                        >
                          {previewDoc.docNumber || '-'}
                        </span>
                      </div>

                      <div style={{ background: '#FFFFFF', padding: '0.65rem 0.75rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                        <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--color-muted-gray)', marginBottom: '3px', fontWeight: 600 }}>Kategori Dokumen:</span>
                        <span style={{ fontWeight: 600, color: 'var(--color-primary-green)' }}>
                          {previewDoc.category || previewDoc.type || '-'}
                        </span>
                      </div>

                      <div style={{ background: '#FFFFFF', padding: '0.65rem 0.75rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                        <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--color-muted-gray)', marginBottom: '3px', fontWeight: 600 }}>Tanggal Unggah:</span>
                        <span style={{ fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#334155' }}>
                          <i className="fa-regular fa-calendar text-muted" style={{ fontSize: '0.72rem' }}></i> {previewDoc.date || '-'}
                        </span>
                      </div>

                      <div style={{ background: '#FFFFFF', padding: '0.65rem 0.75rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                        <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--color-muted-gray)', marginBottom: '3px', fontWeight: 600 }}>Status Legalitas:</span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            color: previewDoc.status?.includes('Dicabut') ? '#B91C1C' : '#15803D',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <i className={`fa-solid ${previewDoc.status?.includes('Dicabut') ? 'fa-ban' : 'fa-circle-check'}`}></i>
                          {previewDoc.status || 'Aktif (E-Signed)'}
                        </span>
                      </div>
                    </div>

                    <div style={{ marginTop: '0.75rem', paddingTop: '0.65rem', borderTop: '1px solid #E2E8F0', fontSize: '0.78rem' }}>
                      <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--color-muted-gray)', marginBottom: '2px', fontWeight: 600 }}>Pengunggah Resmi:</span>
                      <span style={{ fontWeight: 600, color: 'var(--color-charcoal)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <i className="fa-regular fa-user text-muted" style={{ fontSize: '0.72rem' }}></i> {previewDoc.uploadedBy || 'Pengelola Proyek'}
                      </span>
                    </div>

                    {previewDoc.description && (
                      <div style={{ marginTop: '0.65rem', paddingTop: '0.65rem', borderTop: '1px solid #E2E8F0', fontSize: '0.78rem' }}>
                        <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--color-muted-gray)', marginBottom: '3px', fontWeight: 600 }}>Deskripsi Substansi:</span>
                        <p style={{ margin: 0, color: 'var(--color-charcoal)', lineHeight: 1.45, background: '#FFFFFF', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                          {previewDoc.description}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Footer Buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.65rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{
                        padding: '0.45rem 1rem',
                        borderRadius: '9999px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        background: '#F1F5F9',
                        border: '1px solid #E2E8F0',
                        color: '#475569',
                        cursor: 'pointer',
                      }}
                      onClick={() => setPreviewDoc(null)}
                    >
                      Tutup
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{
                        padding: '0.45rem 1.25rem',
                        borderRadius: '9999px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        background: 'var(--color-primary-green)',
                        border: 'none',
                        color: '#FFFFFF',
                        boxShadow: '0 2px 8px rgba(45, 90, 39, 0.25)',
                        cursor: 'pointer',
                      }}
                      onClick={() => {
                        handleDownloadDoc(previewDoc);
                        setPreviewDoc(null);
                      }}
                    >
                      <i className="fa-solid fa-download mr-1"></i> Unduh Berkas
                    </button>
                  </div>
                </div>
              </div>
            </PortalModal>
            )}

            {/* Modal 5: Tandai Tidak Berlaku / Cabut Dokumen (PBI-12 AC-4 Audit Trail) */}
            {confirmDeleteDoc && (
              <PortalModal>
                <div
                  className="modal-backdrop open"
                  id="deleteDocModal"
                  style={{
                    position: 'fixed',
                    inset: 0,
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(16, 23, 27, 0.72)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    zIndex: 99999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1rem',
                  }}
                  onClick={() => !isDeletingDoc && setConfirmDeleteDoc(null)}
                >
                <div
                  className="modal-box"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    maxWidth: '510px',
                    width: '100%',
                    padding: '1.75rem',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                    border: '1px solid #FECACA',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #FEE2E2' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '12px',
                          background: '#FEE2E2',
                          color: '#DC2626',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.2rem',
                          flexShrink: 0,
                        }}
                      >
                        <i className="fa-solid fa-triangle-exclamation"></i>
                      </div>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#DC2626' }}>
                          Cabut / Hapus Dokumen Proyek
                        </h4>
                        <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: 'var(--color-muted-gray)' }}>
                          Mohon cantumkan keterangan alasan resmi pembatalan berkas.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="modal-close"
                      disabled={isDeletingDoc}
                      onClick={() => setConfirmDeleteDoc(null)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#FFF1F2',
                        border: '1px solid #FECACA',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.1rem',
                        color: '#E11D48',
                        cursor: 'pointer',
                        lineHeight: 1,
                      }}
                      aria-label="Tutup"
                    >
                      &times;
                    </button>
                  </div>

                  <p style={{ fontSize: '0.82rem', color: 'var(--color-charcoal)', lineHeight: 1.5, marginBottom: '0.85rem' }}>
                    Apakah Anda yakin ingin mencabut dokumen <strong style={{ color: '#0F172A' }}>{confirmDeleteDoc.name}</strong>? Tindakan ini akan dicatat secara permanen ke dalam audit trail legalitas proyek.
                  </p>

                  {/* Mode Selector */}
                  <div style={{ background: '#FFF8F8', border: '1px solid #FEE2E2', borderRadius: '12px', padding: '0.85rem', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block', color: '#991B1B', marginBottom: '0.45rem' }}>
                      Pilih Jenis Tindakan:
                    </span>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', cursor: 'pointer', marginBottom: '0.45rem' }}>
                      <input
                        type="radio"
                        name="deleteMode"
                        value="revoke"
                        checked={deleteMode === 'revoke'}
                        onChange={() => setDeleteMode('revoke')}
                      />
                      <span>
                        <strong style={{ color: '#0F172A' }}>Tandai Tidak Berlaku (Dicabut)</strong> — <span style={{ color: '#64748B' }}>Diarsipkan untuk audit legalitas (Rekomendasi).</span>
                      </span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="deleteMode"
                        value="permanent"
                        checked={deleteMode === 'permanent'}
                        onChange={() => setDeleteMode('permanent')}
                      />
                      <span>
                        <strong style={{ color: '#0F172A' }}>Hapus Permanen</strong> — <span style={{ color: '#64748B' }}>Dihapus seluruhnya dari ruang kerja.</span>
                      </span>
                    </label>
                  </div>

                  <div className="form-group mb-3">
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)', marginBottom: '0.35rem' }} htmlFor="deleteDocReasonInput">
                      Alasan Pencabutan / Penghapusan <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <textarea
                      id="deleteDocReasonInput"
                      className="input-text w-full"
                      rows={3}
                      style={{
                        borderRadius: '10px',
                        border: '1px solid #CBD5E1',
                        padding: '0.55rem 0.85rem',
                        fontSize: '0.82rem',
                        color: 'var(--color-charcoal)',
                        background: '#FFFFFF',
                        resize: 'vertical',
                      }}
                      placeholder="Contoh: Dokumen digantikan oleh Addendum Kerja Sama Versi 2.0 per tanggal rapat evaluasi..."
                      value={deleteDocReason}
                      onChange={(e) => setDeleteDocReason(e.target.value)}
                    ></textarea>
                    {!deleteDocReason.trim() ? (
                      <div
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.65rem 0.85rem',
                          background: '#FEF2F2',
                          border: '1px solid #FECACA',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                        }}
                      >
                        <i className="fa-solid fa-circle-exclamation" style={{ color: '#DC2626', fontSize: '0.85rem', marginTop: '2px', flexShrink: 0 }}></i>
                        <div>
                          <p style={{ margin: 0, fontSize: '0.74rem', color: '#B91C1C', fontWeight: 600 }}>
                            * Alasan resmi wajib diisi sebelum konfirmasi pencabutan dokumen.
                          </p>
                          <p style={{ margin: '2px 0 0', fontSize: '0.7rem', color: '#7F1D1D' }}>
                            Sistem menolak tindakan tanpa alasan untuk menjaga integritas jejak audit (Audit Trail PBI-12).
                          </p>
                        </div>
                      </div>
                    ) : deleteDocReason.trim().length < 5 ? (
                      <div
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.65rem 0.85rem',
                          background: '#FFFBEB',
                          border: '1px solid #FDE68A',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                        }}
                      >
                        <i className="fa-solid fa-triangle-exclamation" style={{ color: '#D97706', fontSize: '0.85rem', marginTop: '2px', flexShrink: 0 }}></i>
                        <div>
                          <p style={{ margin: 0, fontSize: '0.74rem', color: '#92400E', fontWeight: 600 }}>
                            * Mohon sertakan keterangan alasan yang memadai (minimal 5 karakter).
                          </p>
                          <p style={{ margin: '2px 0 0', fontSize: '0.7rem', color: '#78350F' }}>
                            Jumlah karakter saat ini: {deleteDocReason.trim().length} / 5 karakter.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div style={{ marginTop: '0.45rem', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: '#166534' }}>
                        <i className="fa-solid fa-circle-check"></i> Alasan terverifikasi dan memenuhi syarat jejak audit ({deleteDocReason.trim().length} karakter).
                      </div>
                    )}
                  </div>

                  {/* Footer Buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem', paddingTop: '0.85rem', borderTop: '1px solid #F1F5F9' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{
                        padding: '0.45rem 1rem',
                        borderRadius: '9999px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        background: '#F1F5F9',
                        border: '1px solid #E2E8F0',
                        color: '#475569',
                        cursor: 'pointer',
                      }}
                      disabled={isDeletingDoc}
                      onClick={() => setConfirmDeleteDoc(null)}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      id="btnConfirmDeleteDoc"
                      className="btn btn-danger btn-sm"
                      style={{
                        padding: '0.45rem 1.25rem',
                        borderRadius: '9999px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        background: '#DC2626',
                        border: 'none',
                        color: '#FFFFFF',
                        boxShadow: '0 2px 8px rgba(220, 38, 38, 0.25)',
                        cursor: isDeletingDoc || !deleteDocReason.trim() || deleteDocReason.trim().length < 5 ? 'not-allowed' : 'pointer',
                      }}
                      disabled={isDeletingDoc || !deleteDocReason.trim() || deleteDocReason.trim().length < 5}
                      onClick={async () => {
                        setIsDeletingDoc(true);
                        const res = await removeWorkspaceDocument(
                          confirmDeleteDoc.id,
                          deleteDocReason.trim(),
                          deleteMode === 'permanent'
                        );
                        setIsDeletingDoc(false);
                        if (res.success) {
                          setConfirmDeleteDoc(null);
                        }
                      }}
                    >
                      {isDeletingDoc ? (
                        <>
                          <i className="fa-solid fa-spinner fa-spin mr-1"></i> Memproses...
                        </>
                      ) : (
                        'Ya, Cabut Dokumen'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </PortalModal>
            )}
          </div>
        )}
        {/* TAB 4: JADWAL PERTEMUAN (PBI-13) */}
        {activeTab === 'ws-jadwal' && (
          <div className="ws-tab-content active" id="ws-jadwal">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-base">Jadwal Rapat Koordinasi Kolaborasi</h3>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => showToast('Modal buat jadwal meeting baru dibuka!')}
                >
                  <i className="fa-solid fa-calendar-plus"></i> Buat Jadwal Pertemuan
                </button>
              </div>
              {isInitialWorkspace ? (
                <table className="editorial-table">
                  <thead>
                    <tr>
                      <th>Agenda Pertemuan</th>
                      <th>Waktu Pelaksanaan</th>
                      <th>Penyelenggara</th>
                      <th>Tautan Virtual</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>Kick-off Meeting Koordinasi Lapangan Tahap II</strong></td>
                      <td>18 Okt 2026, 14:00 WIB</td>
                      <td>Siti Rahmawati (Mitra)</td>
                      <td>meet.google.com/cocare-csr-demak</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-green btn-sm"
                          onClick={() => showToast('Membuka video call...')}
                        >
                          Gabung
                        </button>
                      </td>
                    </tr>
                    <tr>
                      <td><strong>Review Progres Triwulan II & Audit Anggaran</strong></td>
                      <td>25 Okt 2026, 10:00 WIB</td>
                      <td>Bambang Sudiro (Perusahaan)</td>
                      <td>meet.google.com/cocare-csr-review</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => showToast('Kirim pengingat email kalender')}
                        >
                          Ingatkan
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-10" style={{ background: '#FAF7F0', borderRadius: '12px', border: '1px dashed #DDD5CB' }}>
                  <i className="fa-regular fa-calendar-plus text-3xl mb-2" style={{ color: '#8C9A8E' }}></i>
                  <h4 className="font-bold text-sm mb-1">Belum Ada Jadwal Koordinasi</h4>
                  <p className="text-xs text-muted mb-3">Belum ada agenda rapat atau pertemuan lapangan yang dijadwalkan.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => showToast('Modal buat jadwal meeting baru dibuka!')}
                  >
                    <i className="fa-solid fa-plus"></i> Buat Jadwal Rapat
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: PESAN & LAMPIRAN (PBI-14) */}
        {activeTab === 'ws-pesan' && (
          <div className="ws-tab-content active" id="ws-pesan">
            <div className="chat-container">
              <div className="chat-messages" id="wsChatMessages">
                {messages.length === 0 ? (
                  <div className="text-center py-12 text-muted">
                    <i className="fa-regular fa-comments text-4xl mb-2" style={{ color: '#8C9A8E' }}></i>
                    <p className="text-sm font-semibold">Belum Ada Pesan di Ruang Kolaborasi Ini</p>
                    <p className="text-xs">Kirim pesan pertama kepada tim mitra untuk memulai koordinasi proyek.</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`chat-bubble ${msg.senderRole === 'perusahaan' || msg.mine ? 'me' : 'them'}`}
                    >
                      <div className="chat-bubble-sender">
                        {msg.senderName || msg.sender} {msg.senderOrg ? `(${msg.senderOrg})` : ''}
                      </div>
                      <div>{msg.text}</div>
                      <div className="chat-bubble-time">{msg.time}</div>
                    </div>
                  ))
                )}
              </div>
              <div className="chat-input-bar">
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={() => showToast('Simulasi lampiran file (PDF/Foto) siap dilampirkan.')}
                  title="Lampirkan File"
                >
                  <i className="fa-solid fa-paperclip"></i>
                </button>
                <input
                  type="text"
                  id="wsChatInput"
                  className="form-input"
                  placeholder="Tulis pesan atau koordinasi kolaborasi..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendMessage();
                  }}
                />
                <button type="button" className="btn btn-primary" onClick={handleSendMessage}>
                  Kirim <i className="fa-solid fa-paper-plane text-xs"></i>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: MILESTONE & TUGAS (PBI-15) */}
        {activeTab === 'ws-milestone' && (
          <div className="ws-tab-content active" id="ws-milestone">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-3">
                <div>
                  <h3 className="font-bold text-base">Manajemen Milestone & Tugas Proyek</h3>
                  <p className="text-xs text-muted mt-1">
                    Pantau progres pelaksanaan, PIC (anggota PBI-11), tenggat, dan status setiap milestone & tugas.
                  </p>
                </div>
                {canManageTasks && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      id="btnOpenAddTask"
                      onClick={() => openModal('taskForm', { mode: 'create', defaultType: 'task' })}
                    >
                      <i className="fa-solid fa-plus"></i> Tambah Tugas
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      id="btnOpenAddMilestone"
                      onClick={() =>
                        openModal('taskForm', { mode: 'create', defaultType: 'milestone' })
                      }
                    >
                      <i className="fa-solid fa-flag-checkered"></i> Tambah Milestone
                    </button>
                  </div>
                )}
              </div>
              {/* Progress Summary Banner */}
              <div
                style={{
                  background: 'var(--color-pale-green)',
                  border: '1px solid var(--color-soft-green)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.9rem 1.1rem',
                  marginBottom: '1rem',
                }}
              >
                <div className="flex justify-between items-center mb-2 flex-wrap gap-2">
                  <span className="text-xs font-bold" style={{ color: 'var(--color-deep-green)' }}>
                    PROGRES PELAKSANAAN KESELURUHAN
                  </span>
                  <span className="text-xs font-bold" style={{ color: 'var(--color-deep-green)' }}>
                    {completedTasks} / {activeTasks.length} Item Aktif Selesai ({workspaceData.progressPercent}%)
                  </span>
                </div>
                <div className="dash-stat-progress" style={{ height: '8px', background: '#FFFFFF' }}>
                  <div
                    className="dash-stat-bar"
                    style={{
                      width: `${workspaceData.progressPercent}%`,
                      background: 'var(--color-primary-green)',
                    }}
                  ></div>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <div className="flex gap-2 flex-wrap">
                  {[
                    { id: 'aktif', label: `Semua Aktif (${tasks.filter((t) => !t.archived && t.status !== 'Diarsipkan').length})` },
                    { id: 'milestone', label: 'Milestone' },
                    { id: 'task', label: 'Tugas' },
                    { id: 'Dibatalkan', label: 'Dibatalkan' },
                    { id: 'archived', label: `Diarsipkan (${archivedTasks.length})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`btn btn-sm ${taskFilter === f.id ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setTaskFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="filterPicSelect" className="text-xs text-muted font-semibold">
                    Filter PIC:
                  </label>
                  <select
                    id="filterPicSelect"
                    className="form-select form-select-sm"
                    style={{ width: 'auto', minWidth: '180px' }}
                    value={picFilter}
                    onChange={(e) => setPicFilter(e.target.value)}
                  >
                    <option value="all">Semua PIC</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Task & Milestone List */}
              <div className="flex flex-col gap-3" id="wsMilestonesList">
                {filteredTasks.length === 0 ? (
                  <div
                    className="text-center text-muted"
                    style={{
                      padding: '2.5rem 1rem',
                      background: 'var(--bg-surface)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px dashed var(--border-color)',
                    }}
                  >
                    Tidak ada tugas atau milestone pada kategori filter ini.
                  </div>
                ) : (
                  filteredTasks.map((t) => {
                    const isArchived = Boolean(t.archived || t.status === 'Diarsipkan');
                    const isCancelled = t.status === 'Dibatalkan';
                    const isReferenced =
                      Boolean(t.isReferencedInReport) || referencedTaskIds.has(String(t.id));
                    const isDone = t.status === 'Selesai' || t.completed;
                    const borderColor = isDone
                      ? 'var(--accent-green)'
                      : isCancelled || isArchived
                        ? '#9CA3AF'
                        : 'var(--color-primary-green)';

                    return (
                      <div
                        key={t.id}
                        style={{
                          background: isArchived ? '#F9FAFB' : 'var(--bg-surface)',
                          padding: '1.15rem 1.25rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-color)',
                          borderLeft: `4px solid ${borderColor}`,
                          opacity: isArchived ? 0.85 : 1,
                        }}
                      >
                        <div className="flex justify-between items-start flex-wrap gap-2">
                          <div style={{ flex: '1 1 320px' }}>
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span
                                className={`badge ${t.type === 'milestone' ? 'badge-green' : 'badge-sand'}`}
                                style={{ fontSize: '0.7rem' }}
                              >
                                {t.type === 'milestone' ? 'Milestone' : 'Tugas'}
                              </span>
                              {t.milestone && (
                                <span className="text-xs text-muted font-semibold">
                                  {t.milestone}
                                </span>
                              )}
                              {isReferenced && (
                                <span
                                  className="badge badge-sand"
                                  style={{ fontSize: '0.7rem' }}
                                  title="Item ini direferensikan dalam Laporan Progres sehingga akan diarsipkan (bukan dihapus permanen)."
                                >
                                  <i className="fa-solid fa-file-lines"></i> Direferensikan di Laporan
                                </span>
                              )}
                            </div>
                            <h4
                              className="font-bold text-sm"
                              style={{
                                textDecoration: isCancelled ? 'line-through' : 'none',
                                color: 'var(--color-charcoal)',
                              }}
                            >
                              {t.title || t.text}
                            </h4>
                            {t.description && (
                              <p className="text-xs text-muted mt-1">{t.description}</p>
                            )}
                            <div className="flex items-center gap-4 flex-wrap mt-2 text-xs text-muted">
                              <span>
                                <i className="fa-solid fa-user-check"></i> PIC:{' '}
                                <strong style={{ color: 'var(--color-charcoal)' }}>
                                  {t.picName || 'Belum ditentukan'}
                                </strong>
                              </span>
                              <span>
                                <i className="fa-regular fa-calendar"></i> Tenggat:{' '}
                                <strong style={{ color: 'var(--color-charcoal)' }}>
                                  {t.dueDate || '-'}
                                </strong>
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <span className={`badge ${getStatusBadgeClass(t.status, t.completed)}`}>
                              {t.status || (t.completed ? 'Selesai' : 'Belum Dimulai')}
                            </span>

                            {canManageTasks && !isArchived && (
                              <div className="flex items-center gap-2 flex-wrap">
                                <select
                                  aria-label={`Ubah status ${t.title || t.text}`}
                                  className="form-select form-select-sm"
                                  style={{ width: 'auto', fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
                                  value={t.status || (t.completed ? 'Selesai' : 'Belum Dimulai')}
                                  onChange={(e) =>
                                    updateWorkspaceTask(t.id, { status: e.target.value })
                                  }
                                >
                                  <option value="Belum Dimulai">Belum Dimulai</option>
                                  <option value="Sedang Berjalan">Sedang Berjalan</option>
                                  <option value="Selesai">Selesai</option>
                                  <option value="Dibatalkan">Dibatalkan</option>
                                </select>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() =>
                                    openModal('taskForm', { mode: 'edit', task: t })
                                  }
                                >
                                  <i className="fa-solid fa-pen"></i> Edit
                                </button>
                                {!isCancelled && (
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => cancelWorkspaceTask(t.id)}
                                  >
                                    Batalkan
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  style={{
                                    color: isReferenced ? 'var(--color-deep-green)' : '#DC2626',
                                  }}
                                  onClick={() => deleteOrArchiveWorkspaceTask(t.id)}
                                >
                                  <i
                                    className={`fa-solid ${isReferenced ? 'fa-box-archive' : 'fa-trash'}`}
                                  ></i>{' '}
                                  {isReferenced ? 'Arsipkan' : 'Hapus'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: ANGGARAN (PBI-16) */}
        {activeTab === 'ws-anggaran' && (
          <div className="ws-tab-content active" id="ws-anggaran">
            <div className="dash-panel">
              <div className="flex justify-between items-start flex-wrap gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Rencana dan Realisasi Anggaran CSR
                    </h3>
                    <span className="badge-pbi">PBI-16</span>
                  </div>
                  <p className="text-xs text-muted">
                    Periode berlaku:{' '}
                    <strong style={{ color: 'var(--color-charcoal)' }}>
                      {budgetPeriods.length > 0 ? budgetPeriods.join(', ') : 'Jan - Des 2026'}
                    </strong>
                  </p>
                </div>

                {canManageTasks && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openModal('budgetForm', { mode: 'create' })}
                  >
                    <i className="fa-solid fa-plus"></i> Tetapkan Pos Anggaran
                  </button>
                )}
              </div>

              {/* Ringkasan Anggaran, Realisasi, Sisa Dana, & Termin Rencana */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '0.85rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div
                  style={{
                    background: 'var(--color-pale-green)',
                    border: '1px solid var(--color-soft-green)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div className="text-xs text-muted font-semibold">Total Anggaran Disepakati</div>
                  <div className="font-bold text-base mt-1" style={{ color: 'var(--color-charcoal)' }}>
                    {formatRp(totalBudgetPlan)}
                  </div>
                </div>
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div className="text-xs text-muted font-semibold">Total Realisasi Terpakai</div>
                  <div className="font-bold text-base text-green mt-1">
                    {formatRp(totalBudgetRealized)}
                  </div>
                </div>
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div className="text-xs text-muted font-semibold">Sisa Dana Anggaran</div>
                  <div
                    className="font-bold text-base mt-1"
                    style={{ color: totalBudgetRemaining < 0 ? '#DC2626' : 'var(--color-deep-green)' }}
                  >
                    {formatRp(totalBudgetRemaining)}
                  </div>
                </div>
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div className="text-xs text-muted font-semibold">Total Termin Rencana</div>
                  <div className="font-bold text-base mt-1" style={{ color: 'var(--color-charcoal)' }}>
                    {formatRp(totalDisbursementPlan)}
                  </div>
                </div>
              </div>

              {/* Filter Kategori & Status */}
              <div className="flex items-center gap-3 flex-wrap mb-4">
                <select
                  aria-label="Filter kategori anggaran"
                  className="form-select form-select-sm"
                  style={{ width: 'auto', fontSize: '0.8rem' }}
                  value={budgetCategoryFilter}
                  onChange={(e) => setBudgetCategoryFilter(e.target.value)}
                >
                  <option value="all">Semua Kategori</option>
                  {budgetCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter status persetujuan anggaran"
                  className="form-select form-select-sm"
                  style={{ width: 'auto', fontSize: '0.8rem' }}
                  value={budgetStatusFilter}
                  onChange={(e) => setBudgetStatusFilter(e.target.value)}
                >
                  <option value="all">Semua Status</option>
                  <option value="Disetujui">Disetujui</option>
                  <option value="Draft">Draft</option>
                  <option value="Direvisi">Direvisi</option>
                </select>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="editorial-table">
                  <thead>
                    <tr>
                      <th>Pos Alokasi & Kategori</th>
                      <th>Periode Berlaku</th>
                      <th>Rencana Anggaran</th>
                      <th>Realisasi</th>
                      <th>Sisa Dana</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBudgetItems.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center text-muted" style={{ padding: '2rem' }}>
                          Belum ada pos anggaran pada filter ini.
                        </td>
                      </tr>
                    ) : (
                      filteredBudgetItems.map((b) => (
                        <tr key={b.id}>
                          <td>
                            <div className="font-bold text-sm" style={{ color: 'var(--color-charcoal)' }}>
                              {b.pos}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap mt-1">
                              <span className="text-xs text-muted">{b.category}</span>
                              {b.isReferencedInTransaction && (
                                <span
                                  className="badge badge-sand"
                                  style={{ fontSize: '0.68rem' }}
                                  title="Pos ini direferensikan oleh transaksi bukti pengeluaran/termin sehingga tidak dapat dihapus permanen."
                                >
                                  <i className="fa-solid fa-link"></i> Tereferensi Transaksi
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="text-xs">{b.period}</td>
                          <td className="font-semibold">{formatRp(b.plan)}</td>
                          <td className="font-bold text-green">{formatRp(b.realized)}</td>
                          <td
                            className="font-semibold"
                            style={{ color: b.remaining < 0 ? '#DC2626' : 'var(--color-charcoal)' }}
                          >
                            {formatRp(b.remaining)}
                          </td>
                          <td>
                            <div className="flex flex-col gap-1 items-start">
                              <span
                                className={`badge ${
                                  b.approvalStatus === 'Disetujui'
                                    ? 'badge-green'
                                    : 'badge-sand'
                                }`}
                                style={{ fontSize: '0.7rem' }}
                              >
                                {b.approvalStatus}
                              </span>
                              <span className="text-xs text-muted">{b.status}</span>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-1 flex-wrap">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openModal('budgetForm', { mode: 'history', item: b })}
                                title="Lihat riwayat & jejak audit"
                              >
                                <i className="fa-solid fa-clock-rotate-left"></i> Riwayat
                              </button>
                              {canManageTasks && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => openModal('budgetForm', { mode: 'edit', item: b })}
                                  >
                                    <i className="fa-solid fa-pen"></i> Ubah
                                  </button>
                                  {b.approvalStatus === 'Draft' && (
                                    <button
                                      type="button"
                                      className="btn btn-green btn-sm"
                                      onClick={() =>
                                        approveWorkspaceBudgetItem(
                                          b.id,
                                          'Persetujuan anggaran oleh pengelola proyek',
                                        )
                                      }
                                    >
                                      <i className="fa-solid fa-check"></i> Setujui
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{
                                      color: b.canDeletePermanently
                                        ? '#DC2626'
                                        : 'var(--color-deep-green)',
                                    }}
                                    onClick={() =>
                                      deleteOrReviseWorkspaceBudgetItem(
                                        b.id,
                                        b.canDeletePermanently
                                          ? 'Hapus draft anggaran belum disetujui'
                                          : 'Revisi anggaran dengan jejak audit',
                                      )
                                    }
                                    title={
                                      b.canDeletePermanently
                                        ? 'Hapus permanen draft anggaran'
                                        : 'Catat revisi dengan jejak audit (tidak dihapus permanen)'
                                    }
                                  >
                                    <i
                                      className={`fa-solid ${
                                        b.canDeletePermanently ? 'fa-trash' : 'fa-file-shield'
                                      }`}
                                    ></i>{' '}
                                    {b.canDeletePermanently ? 'Hapus Draft' : 'Revisi Audit'}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: TERMIN PENCAIRAN DANA (PBI-17) */}
        {activeTab === 'ws-termin' && (
          <div className="ws-tab-content active" id="ws-termin">
            <div className="dash-panel financial-panel">
              <div className="financial-section-header">
                <div>
                  <h3>Termin Pencairan Dana Program</h3>
                  <p>Kelola tahapan pencairan dan pantau alokasi terhadap anggaran proyek.</p>
                </div>
                <button
                  type="button"
                  className="financial-cta-button"
                  data-testid="termin-add-button"
                  onClick={() => {
                    setEditingTerminId(null);
                    setTerminForm({ termin: '', amount: '', plannedDate: '', note: '', status: 'Draft', project: '' });
                    setTerminError('');
                    setShowTerminForm((visible) => !visible);
                  }}
                >
                  <i className="fa-solid fa-plus" aria-hidden="true"></i> Tambah Termin
                </button>
              </div>

              <div
                className="disbursement-summary-grid financial-summary-grid"
              >
                <div className="disbursement-summary-card financial-summary-card" data-testid="summary-approved-budget">
                  <span className="financial-summary-icon"><i className="fa-solid fa-wallet" aria-hidden="true"></i></span>
                  <div className="financial-summary-label">Total Anggaran Disetujui</div>
                  <div className="disbursement-summary-value">{formatRupiah(approvedBudget)}</div>
                  <span className="financial-summary-note">Pagu alokasi PBI-16</span>
                </div>
                <div className="disbursement-summary-card financial-summary-card" data-testid="summary-allocated">
                  <span className="financial-summary-icon"><i className="fa-solid fa-layer-group" aria-hidden="true"></i></span>
                  <div className="financial-summary-label">Total Termin Dialokasikan</div>
                  <div className="disbursement-summary-value">{formatRupiah(allocatedBudget)}</div>
                  <span className="financial-summary-note">Seluruh termin aktif</span>
                </div>
                <div
                  className={`disbursement-summary-card financial-summary-card disbursement-summary-remaining ${remainingBudget > 0 ? 'is-available' : remainingBudget < 0 ? 'is-overdrawn' : 'is-empty'}`}
                  data-testid="summary-remaining"
                >
                  <span className="financial-summary-icon"><i className="fa-solid fa-circle-check" aria-hidden="true"></i></span>
                  <div className="financial-summary-label">Sisa Anggaran Tersedia</div>
                  <div className="disbursement-summary-value">{formatRupiah(remainingBudget)}</div>
                  <span className="disbursement-availability-badge">
                    {remainingBudget > 0 ? 'Tersedia' : remainingBudget < 0 ? 'Melebihi anggaran' : 'Anggaran habis'}
                  </span>
                </div>
              </div>

              <div className="financial-filter-bar" data-testid="termin-filter-bar">
                <label className="financial-filter-control">
                  <span>Filter status</span>
                  <select data-testid="filter-status" value={terminFilterStatus} onChange={(event) => setTerminFilterStatus(event.target.value)}>
                    <option value="Semua">Semua Status</option>
                    {['Draft', 'Diajukan', 'Disetujui', 'Dicairkan', 'Dibatalkan'].map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </label>
                <label className="financial-filter-control">
                  <span>Periode</span>
                  <input
                    data-testid="termin-filter-period"
                    type="month"
                    value={terminFilterPeriod}
                    onChange={(event) => setTerminFilterPeriod(event.target.value)}
                  />
                </label>
                <label className="financial-search-control">
                  <span className="sr-only">Cari termin</span>
                  <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                  <input
                    data-testid="termin-search"
                    type="search"
                    value={terminFilterSearch}
                    onChange={(event) => setTerminFilterSearch(event.target.value)}
                    placeholder="Cari tahap, proyek, atau status"
                  />
                </label>
              </div>

              {showTerminForm && (
                <PortalModal>
                  <div className="modal-backdrop open disbursement-modal-backdrop">
                    <section className="modal-dialog disbursement-dialog financial-dialog" role="dialog" aria-modal="true" aria-labelledby="termin-form-title" data-testid="termin-form">
                      <header className="modal-header">
                        <h4 className="modal-title" id="termin-form-title">{editingTerminId ? 'Edit Termin Draft' : 'Tambah Termin'}</h4>
                        <button
                          type="button"
                          className="modal-close-btn"
                          aria-label="Tutup"
                          onClick={() => {
                            setShowTerminForm(false);
                            setEditingTerminId(null);
                            setTerminError('');
                          }}
                        >×</button>
                      </header>
                      <div className="modal-body">
                        <div className="disbursement-form-grid">
                          <label className="disbursement-field">
                            <span>Nama/Tahap Termin</span>
                            <input data-testid="termin-name-input" placeholder="Contoh: Termin 1" value={terminForm.termin} onChange={(event) => setTerminForm({ ...terminForm, termin: event.target.value })} />
                          </label>
                          <label className="disbursement-field">
                            <span>Nominal (Rp)</span>
                            <input data-testid="termin-amount-input" type="number" min="1" step="1" max={Math.max(formAvailableBudget, 0)} placeholder="Masukkan nominal" value={terminForm.amount} onChange={(event) => setTerminForm({ ...terminForm, amount: event.target.value })} />
                          </label>
                          <label className="disbursement-field">
                            <span>Tanggal Rencana Pencairan</span>
                            <input data-testid="termin-date-input" type="date" value={terminForm.plannedDate} onChange={(event) => setTerminForm({ ...terminForm, plannedDate: event.target.value })} />
                          </label>
                          <label className="disbursement-field">
                            <span>Keterangan</span>
                            <input data-testid="termin-note-input" placeholder="Keterangan (opsional)" value={terminForm.note} onChange={(event) => setTerminForm({ ...terminForm, note: event.target.value })} />
                          </label>
                        </div>
                        <div className="disbursement-form-hint" data-testid="termin-form-remaining">
                          Sisa anggaran untuk termin ini: <strong>{formatRupiah(formAvailableBudget)}</strong>
                        </div>
                        {terminError && <div data-testid="error-message" className="expense-error-message" role="alert">{terminError}</div>}
                      </div>
                      <footer className="modal-footer">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
                          setShowTerminForm(false);
                          setEditingTerminId(null);
                          setTerminError('');
                        }}>Batal</button>
                        <button type="button" data-testid="termin-save-button" className="btn btn-primary btn-sm financial-cta-button" disabled={isSavingTermin} onClick={saveTermin}>
                          {isSavingTermin ? 'Menyimpan…' : 'Simpan Termin'}
                        </button>
                      </footer>
                    </section>
                  </div>
                </PortalModal>
              )}

              <div className="financial-table-card disbursement-table-wrap">
                <table className="editorial-table" data-testid="termin-table">
                  <thead>
                    <tr>
                      <th>Proyek Terkait</th>
                      <th>Tahap/Nama Termin</th>
                      <th>Nominal</th>
                      <th>Tanggal Rencana</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDisbursements.length === 0 ? (
                      <tr><td colSpan="6" className="text-center py-8 text-muted">Belum ada termin.</td></tr>
                    ) : (
                      filteredDisbursements.map((d) => (
                        <tr key={d.id}>
                          <td>{d.project || (isInitialWorkspace ? workspaceData.projectName : customWsData.projectName) || '-'}</td>
                          <td><strong>{d.termin}</strong></td>
                          <td className="font-bold text-green">{formatRupiah(getTerminAmount(d))}</td>
                          <td>{d.plannedDate || d.date}</td>
                          <td><span className={`financial-status-badge ${d.status === 'Dicairkan' || d.status === 'Disetujui' ? 'is-approved' : d.status === 'Dibatalkan' ? 'is-cancelled' : d.status === 'Draft' ? 'is-draft' : 'is-pending'}`}>{d.status}</span></td>
                          <td>
                            <div className="disbursement-row-actions financial-row-actions">
                              {d.status === 'Draft' && (
                                <>
                                  <button type="button" data-testid={`termin-edit-${d.id}`} className="btn btn-secondary btn-sm financial-action-button is-secondary" onClick={() => {
                                    setEditingTerminId(d.id);
                                    setTerminForm({ termin: d.termin, amount: getTerminAmount(d), plannedDate: d.plannedDate || d.date || '', note: d.note || d.keterangan || '', status: 'Draft', project: d.project || '' });
                                    setTerminError('');
                                    setShowTerminForm(true);
                                  }}>Edit</button>
                                  <button type="button" data-testid={`termin-delete-${d.id}`} className="btn btn-danger btn-sm financial-action-button is-danger" onClick={() => openTerminAction('delete', d)}>Hapus Permanen</button>
                                </>
                              )}
                              {(d.status === 'Disetujui' || d.status === 'Dicairkan') && (
                                <>
                                  <button type="button" data-testid={`termin-cancel-${d.id}`} className="btn btn-secondary btn-sm financial-action-button is-danger" onClick={() => openTerminAction('cancel', d)}>Batalkan</button>
                                  <button type="button" data-testid={`termin-correct-${d.id}`} className="btn btn-secondary btn-sm financial-action-button is-secondary" onClick={() => openTerminAction('correct', d)}>Koreksi</button>
                                </>
                              )}
                              <button type="button" data-testid={`termin-audit-${d.id}`} className="btn btn-secondary btn-sm financial-action-button is-audit" onClick={() => openTerminAudit(d)}>Riwayat Audit</button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {terminAction && (
                <PortalModal>
                  <div className="modal-backdrop open disbursement-modal-backdrop">
                    <section className="modal-dialog disbursement-dialog financial-dialog" role="dialog" aria-modal="true" aria-labelledby="termin-action-title">
                      <header className="modal-header">
                        <h4 className="modal-title" id="termin-action-title">
                          {terminAction.type === 'delete' ? 'Hapus Permanen Termin Draft' : terminAction.type === 'cancel' ? 'Batalkan Termin' : 'Koreksi Nominal Termin'}
                        </h4>
                        <button type="button" className="modal-close-btn" aria-label="Tutup" onClick={() => setTerminAction(null)}>×</button>
                      </header>
                      <div className="modal-body">
                        <p className="text-sm mb-3">
                          <strong>{terminAction.termin.termin}</strong> · {formatRupiah(getTerminAmount(terminAction.termin))}
                        </p>
                        {terminAction.type === 'delete' ? (
                          <p className="text-sm">Termin Draft akan dihapus permanen dan tidak dapat dipulihkan.</p>
                        ) : (
                          <>
                            {terminAction.type === 'correct' && (
                              <label className="disbursement-field mb-3">
                                <span>Nominal baru (Rp)</span>
                                <input data-testid="termin-correction-amount" type="number" min="1" step="1" value={terminActionAmount} onChange={(event) => setTerminActionAmount(event.target.value)} />
                                <small>Sisa anggaran untuk koreksi: {formatRupiah(approvedBudget - sourceDisbursements.filter((item) => item.status !== 'Dibatalkan' && String(item.id) !== String(terminAction.termin.id)).reduce((sum, item) => sum + getTerminAmount(item), 0))}</small>
                              </label>
                            )}
                            <label className="disbursement-field">
                              <span>Alasan wajib</span>
                              <textarea data-testid="termin-action-reason" rows="4" value={terminActionReason} onChange={(event) => setTerminActionReason(event.target.value)} placeholder="Tuliskan alasan untuk jejak audit" />
                            </label>
                          </>
                        )}
                        {terminActionError && <div className="text-red mt-3" role="alert">{terminActionError}</div>}
                      </div>
                      <footer className="modal-footer">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTerminAction(null)}>Kembali</button>
                        <button type="button" className={terminAction.type === 'delete' ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'} disabled={isProcessingTerminAction} onClick={processTerminAction}>
                          {isProcessingTerminAction ? 'Memproses…' : terminAction.type === 'delete' ? 'Hapus Permanen' : terminAction.type === 'cancel' ? 'Batalkan Termin' : 'Simpan Koreksi'}
                        </button>
                      </footer>
                    </section>
                  </div>
                </PortalModal>
              )}

              {showAudit && (
                <PortalModal>
                  <div className="modal-backdrop open disbursement-modal-backdrop">
                    <section className="modal-dialog disbursement-dialog disbursement-audit-dialog financial-dialog" role="dialog" aria-modal="true" aria-labelledby="termin-audit-title">
                      <header className="modal-header">
                        <h4 className="modal-title" id="termin-audit-title">Riwayat Audit Termin {activeTerminId}</h4>
                        <button type="button" className="modal-close-btn" aria-label="Tutup" onClick={() => setShowAudit(false)}>×</button>
                      </header>
                      <div className="modal-body">
                        {auditLogs.length === 0 ? (
                          <p className="text-muted">Belum ada riwayat perubahan untuk termin ini.</p>
                        ) : (
                          <div className="disbursement-audit-table-wrap">
                            <table className="editorial-table disbursement-audit-table">
                              <thead>
                                <tr><th>Waktu</th><th>Pelaku / Peran</th><th>Jenis Perubahan</th><th>Nominal Lama → Baru</th><th>Alasan</th></tr>
                              </thead>
                              <tbody>
                                {auditLogs.map((log, index) => (
                                  <tr key={`${log.timestamp}-${log.action}-${index}`}>
                                    <td>{log.timestamp ? new Date(log.timestamp).toLocaleString('id-ID') : '-'}</td>
                                    <td>{log.actorName || '-'}<small>{log.actorRole || 'Pengelola Proyek'}</small></td>
                                    <td>{({ CREATE: 'Pembuatan', UPDATE: 'Pembaruan', STATUS_CHANGE: 'Perubahan status', CORRECTION: 'Koreksi', CANCEL: 'Pembatalan' })[log.action] || log.action || '-'}</td>
                                    <td>{log.oldValues?.amount === undefined ? '—' : formatRupiah(log.oldValues.amount)} → {log.newValues?.amount === undefined ? '—' : formatRupiah(log.newValues.amount)}</td>
                                    <td>{log.reason || '-'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                      <footer className="modal-footer">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAudit(false)}>Tutup</button>
                      </footer>
                    </section>
                  </div>
                </PortalModal>
              )}
            </div>
          </div>
        )}


        {/* TAB 9: BUKTI PENGELUARAN (PBI-18) */}
        {activeTab === 'ws-bukti' && (
          <div className="ws-tab-content active" id="ws-bukti">
            <div className="dash-panel expense-panel">
              <div className="financial-section-header">
                <div>
                  <h3>Bukti Pengeluaran PBI-18</h3>
                  <p>Dokumentasikan penggunaan dana dan pantau status verifikasi bukti.</p>
                </div>
                <div className="financial-header-actions">
                  <button
                    type="button"
                    data-testid="expense-global-audit-button"
                    className="financial-global-audit-button"
                    onClick={openGlobalExpenseAudit}
                  >
                    Riwayat Audit
                  </button>
                  <button
                    type="button"
                    data-testid="expense-upload-button"
                    className="financial-cta-button"
                    onClick={() => openExpenseForm()}
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true"></i> Unggah Bukti Pengeluaran
                  </button>
                </div>
              </div>

              <div className="expense-summary-grid financial-summary-grid" data-testid="expense-summary">
                <div className="expense-summary-card financial-summary-card">
                  <span className="financial-summary-icon"><i className="fa-solid fa-money-bill-transfer" aria-hidden="true"></i></span>
                  <span className="financial-summary-label">Total Dana Termin Dicairkan</span>
                  <strong className="financial-summary-value" data-testid="expense-summary-disbursed">{formatRupiah(disbursedFunds)}</strong>
                  <span className="financial-summary-note">Pencairan PBI-17</span>
                </div>
                <div className="expense-summary-card financial-summary-card">
                  <span className="financial-summary-icon"><i className="fa-solid fa-receipt" aria-hidden="true"></i></span>
                  <span className="financial-summary-label">Total Bukti Pengeluaran (Aktif / Disahkan)</span>
                  <strong className="financial-summary-value" data-testid="expense-summary-active">{formatRupiah(totalActiveExpenses)}</strong>
                  <span className="financial-summary-note">Disahkan: {formatRupiah(totalApprovedExpenses)}</span>
                </div>
                <div className={`expense-summary-card financial-summary-card expense-summary-remaining ${remainingExpenseFunds === 0 ? 'is-empty' : 'is-available'}`}>
                  <span className="financial-summary-icon"><i className="fa-solid fa-chart-pie" aria-hidden="true"></i></span>
                  <span className="financial-summary-label">Sisa Dana Belum Dipertanggungjawabkan</span>
                  <strong className="financial-summary-value" data-testid="expense-summary-remaining">{formatRupiah(remainingExpenseFunds)}</strong>
                  <span className="expense-availability-badge">{remainingExpenseFunds === 0 ? 'Tidak ada sisa' : 'Dana tersedia'}</span>
                </div>
              </div>

              <div className="financial-filter-bar expense-filter-bar" data-testid="expense-filter-bar">
                <label className="financial-filter-control">
                  <span>Filter status</span>
                  <select
                    data-testid="expense-filter-status"
                    value={expenseStatusFilter}
                    onChange={(event) => setExpenseStatusFilter(event.target.value)}
                  >
                    <option value="Semua">Semua Status</option>
                    {['Menunggu Verifikasi', 'Ditolak', 'Disahkan', 'Dibatalkan'].map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </label>
                <label className="financial-filter-control">
                  <span>Periode</span>
                  <input
                    data-testid="expense-filter-period"
                    type="month"
                    value={expensePeriodFilter}
                    onChange={(event) => setExpensePeriodFilter(event.target.value)}
                  />
                </label>
                <label className="financial-search-control">
                  <span className="sr-only">Cari bukti pengeluaran</span>
                  <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                  <input
                    data-testid="expense-search"
                    type="search"
                    value={expenseSearchQuery}
                    onChange={(event) => setExpenseSearchQuery(event.target.value)}
                    placeholder="Cari uraian, kategori, termin, atau file"
                  />
                </label>
              </div>

              <div className="financial-table-card expense-table-wrap">
                <table className="editorial-table" data-testid="expense-table">
                  <thead>
                    <tr>
                      <th>Tanggal / Periode</th>
                      <th>Kategori & Uraian</th>
                      <th>Nominal</th>
                      <th>File Bukti</th>
                      <th>Status Verifikasi</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center py-8 text-muted">
                          Belum ada bukti pengeluaran untuk filter ini.
                        </td>
                      </tr>
                    ) : filteredExpenses.map((expense) => (
                      <tr key={expense.id} data-testid={`expense-row-${expense.id}`}>
                        <td>{expense.date ? new Date(`${expense.date}T00:00:00`).toLocaleDateString('id-ID') : '-'}</td>
                        <td>
                          <strong>{expense.category || '-'}</strong>
                          <small className="expense-description">{expense.description || '-'}</small>
                          <small className="text-muted">Termin: {expense.disbursementName || '-'}</small>
                        </td>
                        <td className="font-bold">{formatRupiah(parseAmount(expense.amount))}</td>
                        <td>
                          {expense.file?.url ? (
                            <a
                              className="btn btn-secondary btn-sm expense-file-link financial-file-link"
                              data-testid={`expense-file-${expense.id}`}
                              href={expense.file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <i className="fa-regular fa-file-lines" aria-hidden="true"></i> Lihat File
                            </a>
                          ) : <span className="text-muted">Tidak ada file</span>}
                          {expense.file?.name && <small className="expense-file-name">{expense.file.name}</small>}
                        </td>
                        <td>
                          <span className={`financial-status-badge expense-status-badge ${expense.status === 'Disahkan' ? 'is-approved' : expense.status === 'Dibatalkan' ? 'is-cancelled' : expense.status === 'Ditolak' ? 'is-rejected' : 'is-pending'}`}>
                            {expense.status}
                          </span>
                        </td>
                        <td>
                          <div className="expense-row-actions financial-row-actions">
                            {expense.status === 'Menunggu Verifikasi' && (
                              <>
                                <button
                                  type="button"
                                  data-testid={`expense-verify-${expense.id}`}
                                  className="btn btn-green btn-sm financial-action-button is-primary"
                                  onClick={() => verifyExpense(expense)}
                                >Sahkan</button>
                                <button
                                  type="button"
                                  data-testid={`expense-reject-${expense.id}`}
                                  className="btn btn-danger btn-sm financial-action-button is-danger"
                                  onClick={() => openExpenseAction('reject', expense)}
                                >Tolak</button>
                                <button
                                  type="button"
                                  data-testid={`expense-edit-${expense.id}`}
                                  className="btn btn-secondary btn-sm financial-action-button is-secondary"
                                  onClick={() => openExpenseForm(expense)}
                                >Edit</button>
                                <button
                                  type="button"
                                  data-testid={`expense-delete-${expense.id}`}
                                  className="btn btn-danger btn-sm financial-action-button is-danger"
                                  onClick={() => openExpenseAction('delete', expense)}
                                >Hapus</button>
                              </>
                            )}
                            {expense.status === 'Ditolak' && (
                              <>
                                <button
                                  type="button"
                                  data-testid={`expense-edit-${expense.id}`}
                                  className="btn btn-secondary btn-sm financial-action-button is-secondary"
                                  onClick={() => openExpenseForm(expense)}
                                >Edit</button>
                                <button
                                  type="button"
                                  data-testid={`expense-resubmit-${expense.id}`}
                                  className="btn btn-green btn-sm financial-action-button is-primary"
                                  onClick={() => resubmitExpense(expense)}
                                >Ajukan Ulang</button>
                                <button
                                  type="button"
                                  data-testid={`expense-delete-${expense.id}`}
                                  className="btn btn-danger btn-sm financial-action-button is-danger"
                                  onClick={() => openExpenseAction('delete', expense)}
                                >Hapus</button>
                              </>
                            )}
                            {expense.status === 'Disahkan' && (
                              <>
                                <button
                                  type="button"
                                  data-testid={`expense-correct-${expense.id}`}
                                  className="btn btn-secondary btn-sm financial-action-button is-secondary"
                                  onClick={() => openExpenseAction('correct', expense)}
                                >Koreksi</button>
                                <button
                                  type="button"
                                  data-testid={`expense-cancel-${expense.id}`}
                                  className="btn btn-secondary btn-sm financial-action-button is-danger"
                                  onClick={() => openExpenseAction('cancel', expense)}
                                >Tandai Batal</button>
                              </>
                            )}
                            <button
                              type="button"
                              data-testid={`expense-audit-${expense.id}`}
                              className="btn btn-secondary btn-sm financial-action-button is-audit"
                              onClick={() => openExpenseAudit(expense)}
                            >Riwayat Audit</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {showExpenseForm && (
              <PortalModal>
                <div className="modal-backdrop open disbursement-modal-backdrop">
                  <section className="modal-dialog disbursement-dialog expense-dialog financial-dialog" role="dialog" aria-modal="true" aria-labelledby="expense-form-title">
                    <header className="modal-header">
                      <h4 className="modal-title" id="expense-form-title">
                        {editingExpenseId ? 'Edit Bukti Pengeluaran' : 'Unggah Bukti Pengeluaran'}
                      </h4>
                      <button type="button" className="modal-close-btn" aria-label="Tutup" onClick={closeExpenseForm}>×</button>
                    </header>
                    <form noValidate onSubmit={saveExpense}>
                      <div className="modal-body">
                        <label className="disbursement-field expense-form-full-width">
                          <span>Uraian / Keterangan</span>
                          <textarea
                            data-testid="expense-input-description"
                            rows="3"
                            value={expenseForm.description}
                            onChange={(event) => setExpenseForm((form) => ({ ...form, description: event.target.value }))}
                            required
                          />
                        </label>
                        <div className="expense-form-columns">
                          <label className="disbursement-field">
                            <span>Kategori Pos Anggaran (PBI-16)</span>
                            <select
                              data-testid="expense-input-category"
                              value={expenseForm.budgetItemId}
                              onChange={(event) => setExpenseForm((form) => ({ ...form, budgetItemId: event.target.value }))}
                              required
                            >
                              <option value="">Pilih pos anggaran</option>
                              {budgetItems.map((item) => <option key={item.id} value={item.id}>{item.pos}</option>)}
                            </select>
                          </label>
                          <label className="disbursement-field">
                            <span>Termin Terkait (PBI-17)</span>
                            <select
                              data-testid="expense-input-disbursement"
                              value={expenseForm.disbursementId}
                              onChange={(event) => setExpenseForm((form) => ({ ...form, disbursementId: event.target.value }))}
                              required
                            >
                              <option value="">Pilih termin yang dicairkan</option>
                              {sourceDisbursements.filter((item) => item.status === 'Dicairkan').map((item) => (
                                <option key={item.id} value={item.id}>{item.termin} · {formatRupiah(getTerminAmount(item))}</option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <div className="expense-form-columns">
                          <label className="disbursement-field">
                            <span>Nominal Pengeluaran (Rp)</span>
                            <input
                              data-testid="expense-input-amount"
                              type="number"
                              min="1"
                              step="1"
                              value={expenseForm.amount}
                              onChange={(event) => setExpenseForm((form) => ({ ...form, amount: event.target.value }))}
                              required
                            />
                          </label>
                          <label className="disbursement-field">
                            <span>Tanggal Pengeluaran</span>
                            <input
                              data-testid="expense-input-date"
                              type="date"
                              value={expenseForm.date}
                              onChange={(event) => setExpenseForm((form) => ({ ...form, date: event.target.value }))}
                              required
                            />
                          </label>
                        </div>
                        <div className="expense-available-funds expense-form-full-width" data-testid="expense-available-funds">
                          Sisa dana yang dapat dipertanggungjawabkan: <strong>{formatRupiah(availableExpenseFunds)}</strong>
                        </div>
                        <div className="disbursement-field expense-form-full-width expense-file-field">
                          <span>File Bukti</span>
                          <label className="expense-dropzone" htmlFor="expense-proof-file">
                            <i className="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i>
                            <strong>
                              {expenseForm.file?.name ||
                                (sourceExpenses.find((item) => String(item.id) === String(editingExpenseId))?.file?.name) ||
                                'Pilih file bukti'}
                            </strong>
                            <span>PDF, JPG, JPEG, PNG • Maks. 5 MB</span>
                            <input
                              id="expense-proof-file"
                              data-testid="expense-input-file"
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(event) => setExpenseForm((form) => ({ ...form, file: event.target.files?.[0] || null }))}
                            />
                          </label>
                          {editingExpenseId && <small>File saat ini tetap digunakan jika file baru tidak dipilih.</small>}
                        </div>
                        {expenseError && <div className="expense-error-message expense-form-full-width" data-testid="expense-error-message" role="alert">{expenseError}</div>}
                      </div>
                      <footer className="modal-footer">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={closeExpenseForm}>Batal</button>
                        <button type="submit" data-testid="expense-save-button" className="btn btn-primary btn-sm" disabled={isSavingExpense}>
                          {isSavingExpense ? 'Menyimpan…' : editingExpenseId ? 'Simpan Perubahan' : 'Unggah Bukti'}
                        </button>
                      </footer>
                    </form>
                  </section>
                </div>
              </PortalModal>
            )}

            {expenseAction && (
              <PortalModal>
                <div className="modal-backdrop open disbursement-modal-backdrop">
                  <section className="modal-dialog disbursement-dialog expense-dialog financial-dialog" role="dialog" aria-modal="true" aria-labelledby="expense-action-title">
                    <header className="modal-header">
                      <h4 className="modal-title" id="expense-action-title">
                        {expenseAction.type === 'delete'
                          ? 'Hapus Bukti Pengeluaran'
                          : expenseAction.type === 'correct'
                            ? 'Koreksi Bukti Pengeluaran'
                            : expenseAction.type === 'reject'
                              ? 'Tolak Bukti Pengeluaran'
                              : 'Tandai Bukti Dibatalkan'}
                      </h4>
                      <button type="button" className="modal-close-btn" aria-label="Tutup" onClick={() => setExpenseAction(null)}>×</button>
                    </header>
                    <div className="modal-body">
                      <p className="text-sm mb-3"><strong>{expenseAction.expense.description}</strong></p>
                      {expenseAction.type === 'correct' && (
                        <label className="disbursement-field">
                          <span>Nominal baru (Rp)</span>
                          <input
                            data-testid="expense-action-amount"
                            type="number"
                            min="1"
                            step="1"
                            value={expenseActionAmount}
                            onChange={(event) => setExpenseActionAmount(event.target.value)}
                          />
                        </label>
                      )}
                      <label className="disbursement-field">
                        <span>Alasan wajib</span>
                        <textarea
                          data-testid="expense-action-reason"
                          rows="4"
                          value={expenseActionReason}
                          onChange={(event) => setExpenseActionReason(event.target.value)}
                          placeholder="Tuliskan alasan untuk jejak audit"
                        />
                      </label>
                      {expenseActionError && <div className="expense-error-message" data-testid="expense-action-error-message" role="alert">{expenseActionError}</div>}
                    </div>
                    <footer className="modal-footer">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setExpenseAction(null)}>Kembali</button>
                      <button
                        type="button"
                        data-testid="expense-action-confirm"
                        className={expenseAction.type === 'delete' ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                        disabled={isProcessingExpenseAction}
                        onClick={processExpenseAction}
                      >
                        {isProcessingExpenseAction
                          ? 'Memproses…'
                          : expenseAction.type === 'delete'
                            ? 'Hapus Bukti'
                            : expenseAction.type === 'correct'
                              ? 'Simpan Koreksi'
                              : expenseAction.type === 'reject'
                                ? 'Tolak Bukti'
                                : 'Tandai Batal'}
                      </button>
                    </footer>
                  </section>
                </div>
              </PortalModal>
            )}

            {showExpenseAudit && (
              <PortalModal>
                <div className="modal-backdrop open disbursement-modal-backdrop">
                  <section className="modal-dialog disbursement-dialog disbursement-audit-dialog financial-dialog" role="dialog" aria-modal="true" aria-labelledby="expense-audit-title" data-testid="expense-audit-modal">
                    <header className="modal-header">
                      <h4 className="modal-title" id="expense-audit-title">
                        {activeExpenseId === 'global' ? 'Riwayat Audit Bukti Pengeluaran' : `Riwayat Audit Bukti #${activeExpenseId}`}
                      </h4>
                      <button type="button" className="modal-close-btn" aria-label="Tutup" onClick={() => setShowExpenseAudit(false)}>×</button>
                    </header>
                    <div className="modal-body">
                      {expenseAuditLogs.length === 0 ? (
                        <p className="text-muted">
                          {activeExpenseId === 'global' ? 'Belum ada riwayat audit bukti pengeluaran.' : 'Belum ada riwayat perubahan untuk bukti ini.'}
                        </p>
                      ) : (
                        <div className="disbursement-audit-table-wrap">
                          <table className="editorial-table">
                            <thead>
                              <tr>
                                {activeExpenseId === 'global' && <th>Bukti / Proyek</th>}
                                <th>Waktu</th>
                                <th>Pelaku / Peran</th>
                                <th>Jenis Perubahan</th>
                                <th>Nominal Lama → Baru</th>
                                <th>Alasan</th>
                              </tr>
                            </thead>
                            <tbody>
                              {expenseAuditLogs.map((log, index) => (
                                <tr key={`${log.timestamp}-${log.action}-${index}`}>
                                  {activeExpenseId === 'global' && (
                                    <td>
                                      <strong>#{log.expenseId}</strong>
                                      <small>{log.expenseDescription || log.projectName || '-'}</small>
                                    </td>
                                  )}
                                  <td>{log.timestamp ? new Date(log.timestamp).toLocaleString('id-ID') : '-'}</td>
                                  <td>{log.actorName || '-'}<small>{log.actorRole || '-'}</small></td>
                                  <td>{({
                                    CREATE: 'Unggah',
                                    UPDATE: 'Pembaruan',
                                    VERIFY: 'Pengesahan',
                                    REJECT: 'Penolakan',
                                    RESUBMIT: 'Pengajuan ulang',
                                    CORRECTION: 'Koreksi',
                                    CANCEL: 'Pembatalan',
                                    DELETE: 'Penghapusan',
                                  })[log.action] || log.action}</td>
                                  <td>{log.oldValues?.amount === undefined ? '—' : formatRupiah(log.oldValues.amount)} → {log.newValues?.amount === undefined ? '—' : formatRupiah(log.newValues.amount)}</td>
                                  <td>{log.reason || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                    <footer className="modal-footer">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowExpenseAudit(false)}>Tutup</button>
                    </footer>
                  </section>
                </div>
              </PortalModal>
            )}
          </div>
        )}

        {/* TAB 10: LAPORAN PROGRES (PBI-19 & 21) */}
        {activeTab === 'ws-laporan' && (
          <div className="ws-tab-content active" id="ws-laporan">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-base">Laporan Kemajuan Program CSR</h3>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => showToast('Form serah terima laporan progres dibuka!')}
                >
                  <i className="fa-solid fa-file-circle-check"></i> Unggah Laporan Progres
                </button>
              </div>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Judul Laporan</th>
                    <th>Tanggal Unggah</th>
                    <th>Status Review</th>
                    <th>Catatan Verifikator</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {isInitialWorkspace ? (
                    <>
                      <tr>
                        <td><strong>Laporan Kemajuan Triwulan I (Jan - Mar 2026)</strong></td>
                        <td>05 Apr 2026</td>
                        <td><span className="badge badge-green">Disetujui Perusahaan</span></td>
                        <td className="text-xs text-muted">Target penanaman kloter 1 tercapai sesuai KAK.</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => showToast('Mengunduh laporan...')}
                          >
                            Unduh
                          </button>
                        </td>
                      </tr>
                      <tr>
                        <td><strong>Laporan Kemajuan Triwulan II (Apr - Jun 2026)</strong></td>
                        <td>10 Jul 2026</td>
                        <td><span className="badge badge-green">Disetujui Perusahaan</span></td>
                        <td className="text-xs text-muted">Pelatihan silvofishery terlaksana dengan baik.</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => showToast('Mengunduh laporan...')}
                          >
                            Unduh
                          </button>
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td colSpan="5" className="text-center py-8 text-muted">
                        Belum ada laporan kemajuan program yang diunggah.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 11: INDIKATOR DAMPAK ESG (PBI-20 & 22) */}
        {activeTab === 'ws-dampak' && (
          <div className="ws-tab-content active" id="ws-dampak">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="font-bold text-base">Pengukuran Dampak Sosial & Lingkungan (ESG)</h3>
                  <p className="text-xs text-muted">
                    Indikator terverifikasi berbasis sains dan metodologi lapangan
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => showToast('Ringkasan dampak ESG berhasil diekspor!')}
                >
                  <i className="fa-solid fa-file-pdf"></i> Ekspor Ringkasan Dampak
                </button>
              </div>

              {isInitialWorkspace ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.25rem' }}>
                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                    }}
                  >
                    <span className="text-xs text-muted font-bold">BIBIT MANGROVE TERTANAM</span>
                    <p className="text-2xl font-bold text-green mt-1">10.000 / 15.000 Pohon</p>
                    <span className="badge badge-green text-xs mt-2">
                      66.7% Tercapai (Survival Rate 89%)
                    </span>
                  </div>

                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                    }}
                  >
                    <span className="text-xs text-muted font-bold">ESTIMASI PENYERAPAN KARBON</span>
                    <p className="text-2xl font-bold text-primary mt-1">128 Ton CO2 eq/th</p>
                    <span className="badge badge-sand text-xs mt-2">Metrik IPCC Sesuai Target</span>
                  </div>

                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                    }}
                  >
                    <span className="text-xs text-muted font-bold">KELOMPOK NELAYAN TERBINA</span>
                    <p className="text-2xl font-bold text-primary mt-1">4 Kelompok (60 Nelayan)</p>
                    <span className="badge badge-green text-xs mt-2">Kenaikan Pendapatan +32%</span>
                  </div>

                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                    }}
                  >
                    <span className="text-xs text-muted font-bold">PANJANG PANTAI TERLINDUNGI</span>
                    <p className="text-2xl font-bold text-primary mt-1">400 Meter</p>
                    <span className="badge badge-green text-xs mt-2">Erosi Pantai Turun 95%</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12" style={{ background: '#FAF7F0', borderRadius: '12px', border: '1px dashed #DDD5CB' }}>
                  <i className="fa-solid fa-chart-line text-4xl mb-3" style={{ color: '#8C9A8E' }}></i>
                  <h4 className="font-bold text-base mb-1">Pengukuran Dampak Belum Dimulai</h4>
                  <p className="text-xs text-muted max-w-md mx-auto">
                    Metrik capaian dampak sosial & lingkungan (ESG) akan tercatat dan dihitung secara otomatis seiring dengan pelaksanaan aktivitas lapangan dan verifikasi berkala.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

