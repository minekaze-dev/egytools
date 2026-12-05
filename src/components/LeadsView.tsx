import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Lead, LeadSurveyStatus, LeadSource, FollowUpType, FollowUpSchedule } from '../types/crm';
import { MASTER_PACKAGES } from '../data/packages';
import { BillingPeriod } from '../types/customer';
import { 
  Users, 
  Search, 
  Plus, 
  MessageSquare, 
  Clock, 
  Trash2, 
  X, 
  MapPin, 
  Calendar,
  Sparkles,
  Phone,
  UserCheck,
  Edit3,
  Check,
  FileSpreadsheet,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Download,
  Info,
  ImagePlus,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  ZoomIn
} from 'lucide-react';

export const INDONESIA_PROVINCES = [
  '-',
  'Aceh',
  'Sumatera Utara',
  'Sumatera Barat',
  'Riau',
  'Kepulauan Riau',
  'Jambi',
  'Sumatera Selatan',
  'Bangka Belitung',
  'Bengkulu',
  'Lampung',
  'DKI Jakarta',
  'Jawa Barat',
  'Banten',
  'Jawa Tengah',
  'DI Yogyakarta',
  'Jawa Timur',
  'Bali',
  'Nusa Tenggara Barat',
  'Nusa Tenggara Timur',
  'Kalimantan Barat',
  'Kalimantan Tengah',
  'Kalimantan Selatan',
  'Kalimantan Timur',
  'Kalimantan Utara',
  'Sulawesi Utara',
  'Gorontalo',
  'Sulawesi Tengah',
  'Sulawesi Barat',
  'Sulawesi Selatan',
  'Sulawesi Tenggara',
  'Maluku',
  'Maluku Utara',
  'Papua',
  'Papua Barat',
  'Papua Selatan',
  'Papua Tengah',
  'Papua Pegunungan',
  'Papua Barat Daya'
];

export const LEAD_SOURCES: LeadSource[] = [
  'MGM',
  'Qiscus FB',
  'Qiscus Live Chat',
  'Qiscus WebChat',
  'Qiscus Website',
  'Ads Personal',
  'Webcover',
  'Tiktok',
  'Whatsapp',
  'Tipsani',
  'Internal',
  'Lainnya',
];

// Status list for NEW Lead creation
export const ADD_LEAD_STATUSES: LeadSurveyStatus[] = [
  'New Customer',
  'NBP',
  'Interest',
  'Not Interest',
  'Thinking',
  'Uncover',
  'Already Active',
  'Area Full',
  'Ghosting',
];

// Status list for Table & Edit (includes Pemasangan, Refund, Aktif - NO survey statuses)
export const TABLE_EDIT_STATUSES: LeadSurveyStatus[] = [
  'New Customer',
  'NBP',
  'Interest',
  'Not Interest',
  'Thinking',
  'Uncover',
  'Already Active',
  'Area Full',
  'Pemasangan',
  'Refund',
  'Aktif',
  'Ghosting',
  'Batal',
];

interface LeadsViewProps {
  leads: Lead[];
  schedules?: FollowUpSchedule[];
  currentUserName?: string;
  onAddLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => void;
  onBulkAddLeads?: (leads: Omit<Lead, 'id' | 'createdAt'>[]) => void;
  onUpdateLead: (id: string, lead: Partial<Lead>) => void;
  onDeleteLead: (id: string) => void;
  onBulkDeleteLeads?: (ids: string[]) => void;
  onConvertToClosing: (leadData: Lead, convertDetails: {
    packageId: string;
    packageName: string;
    packagePrice: number;
    periode: BillingPeriod;
    tanggalPasang: string;
    nomorInternet: string;
    catatan?: string;
  }) => void;
  onScheduleFollowUp: (schedule: {
    namaCustomer: string;
    nomorHP: string;
    tipeFollowUp: any;
    tanggalFollowUp: string;
    waktuFollowUp: string;
    assignedCS: string;
    customerType: 'Prospek / Lead';
    referenceId: string;
    catatanHasil?: string;
  }) => void;
}

// Helpers for Excel / CSV import parsing
const parseExcelDate = (val: any): string => {
  if (val === null || val === undefined || val === '') {
    return new Date().toISOString().split('T')[0];
  }
  if (typeof val === 'number') {
    try {
      const dateObj = XLSX.SSF.parse_date_code(val);
      if (dateObj) {
        const y = dateObj.y;
        const m = String(dateObj.m).padStart(2, '0');
        const d = String(dateObj.d).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
    } catch (e) {
      // fallback
    }
  }
  const str = String(val).trim();
  if (!str) return new Date().toISOString().split('T')[0];

  if (str.includes('/')) {
    const parts = str.split('/');
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
      }
      let m = parseInt(parts[0], 10);
      let d = parseInt(parts[1], 10);
      let y = parseInt(parts[2], 10);
      if (y < 100) y += 2000;
      if (!isNaN(m) && !isNaN(d) && !isNaN(y)) {
        if (m > 12 && d <= 12) {
          const temp = m;
          m = d;
          d = temp;
        }
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }
  }

  if (str.includes('-')) {
    const parts = str.split('-');
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
      }
      let d = parseInt(parts[0], 10);
      let m = parseInt(parts[1], 10);
      let y = parseInt(parts[2], 10);
      if (y < 100) y += 2000;
      if (!isNaN(m) && !isNaN(d) && !isNaN(y)) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }
  }
  return new Date().toISOString().split('T')[0];
};

const parseLeadSource = (srcVal: any): LeadSource => {
  if (!srcVal) return 'Lainnya';
  const clean = String(srcVal).trim().toLowerCase();
  if (clean.includes('marcom') || clean.includes('fb') || clean.includes('facebook') || clean.includes('ads marcom')) {
    return 'Qiscus FB';
  }
  if (clean.includes('webchat') || clean.includes('web chat')) {
    return 'Qiscus WebChat';
  }
  if (clean.includes('live chat') || clean.includes('livechat')) {
    return 'Qiscus Live Chat';
  }
  if (clean === 'web' || clean.includes('website')) {
    return 'Qiscus Website';
  }
  if (clean.includes('tipsani')) return 'Tipsani';
  if (clean.includes('internal')) return 'Internal';
  if (clean.includes('mgm')) return 'MGM';
  if (clean.includes('tiktok')) return 'Tiktok';
  if (clean.includes('wa') || clean.includes('whatsapp')) return 'Whatsapp';
  if (clean.includes('webcover')) return 'Webcover';
  if (clean.includes('ads personal')) return 'Ads Personal';
  return 'Lainnya';
};

const parseLeadStatus = (remarkVal: any): LeadSurveyStatus => {
  if (!remarkVal) return 'New Customer';
  const str = String(remarkVal).trim();
  const lower = str.toLowerCase();
  if (lower.includes('not interest') || lower.includes('tidak minat')) return 'Not Interest';
  if (lower.includes('uncover')) return 'Uncover';
  if (lower.includes('nbp')) return 'NBP';
  if (lower === 'interest' || lower.includes('minat') || lower === 'int') return 'Interest';
  if (lower.includes('thinking') || lower.includes('pikir')) return 'Thinking';
  if (lower.includes('already active') || lower.includes('aktif')) return 'Already Active';
  if (lower.includes('area full') || lower.includes('penuh')) return 'Area Full';
  if (lower.includes('installation') || lower.includes('pasang')) return 'Pemasangan';
  if (lower.includes('closing')) return 'Closing';
  if (lower.includes('batal') || lower.includes('cancel')) return 'Batal';
  if (lower.includes('new') || lower.includes('baru')) return 'New Customer';
  return (str as LeadSurveyStatus) || 'New Customer';
};

const parsePhone = (val: any): string => {
  if (!val) return '';
  let str = String(val).trim();
  if (str.endsWith('.0')) str = str.slice(0, -2);
  let clean = str.replace(/[^0-9]/g, '');
  if (clean.startsWith('08')) {
    clean = '628' + clean.slice(2);
  } else if (clean.startsWith('8')) {
    clean = '628' + clean.slice(1);
  }
  return clean;
};

const MAX_LEAD_MEDIA_IMAGES = 3;

const compressLeadImageFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid atau rusak.'));
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
};

export const LeadsView: React.FC<LeadsViewProps> = ({
  leads,
  schedules = [],
  currentUserName = 'The Achievers',
  onAddLead,
  onBulkAddLeads,
  onUpdateLead,
  onDeleteLead,
  onBulkDeleteLeads,
  onConvertToClosing,
  onScheduleFollowUp,
}) => {
  const getLeadJumlahFU = (lead: Lead) => {
    if (!schedules || schedules.length === 0) return 0;
    const cleanHP = (num?: string) => (num || '').replace(/\D/g, '');
    const leadHp = cleanHP(lead.nomorHP);

    const matched = schedules.filter(s => {
      if (s.referenceId && s.referenceId === lead.id) return true;
      const sHp = cleanHP(s.noWhatsapp || s.nomorHP);
      if (leadHp && sHp && (leadHp === sHp || leadHp.endsWith(sHp) || sHp.endsWith(leadHp))) {
        return true;
      }
      return false;
    });

    if (matched.length === 0) return 0;

    return Math.max(matched.length, ...matched.map(s => s.jumlahFollowUp || 1));
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [areaFilter, setAreaFilter] = useState<string>('ALL');

  // Bulk Selection States
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isBulkStatusModalOpen, setIsBulkStatusModalOpen] = useState(false);
  const [bulkStatusValue, setBulkStatusValue] = useState<LeadSurveyStatus>('Uncover');

  // Inline Customer Name Edit State
  const [editingCustomerNameId, setEditingCustomerNameId] = useState<string | null>(null);
  const [inlineCustomerName, setInlineCustomerName] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [convertingLead, setConvertingLead] = useState<Lead | null>(null);
  const [schedulingLead, setSchedulingLead] = useState<Lead | null>(null);
  const [deletingLead, setDeletingLead] = useState<Lead | null>(null);

  // Import Modal & States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [parsedImportLeads, setParsedImportLeads] = useState<Omit<Lead, 'id' | 'createdAt'>[]>([]);
  const [importError, setImportError] = useState('');
  const [formError, setFormError] = useState('');

  // Form states for Add / Edit Lead
  const [formNama, setFormNama] = useState('Customer');
  const [formHP, setFormHP] = useState('');
  const [formSource, setFormSource] = useState<LeadSource>('MGM');
  const [formStatus, setFormStatus] = useState<LeadSurveyStatus>('New Customer');
  const [formArea, setFormArea] = useState('-');
  const [formSales, setFormSales] = useState(currentUserName);
  const [formKeterangan, setFormKeterangan] = useState('');
  const [formTanggal, setFormTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [formMediaImages, setFormMediaImages] = useState<string[]>([]);
  const [isProcessingMedia, setIsProcessingMedia] = useState(false);
  const [previewMediaState, setPreviewMediaState] = useState<{
    images: string[];
    activeIndex: number;
    title: string;
  } | null>(null);

  // Form states for Convert to Closing Modal
  const [convertPackageId, setConvertPackageId] = useState(MASTER_PACKAGES[0].id);
  const [convertPeriode, setConvertPeriode] = useState<BillingPeriod>('Bulanan');
  const [convertTanggalPasang, setConvertTanggalPasang] = useState(new Date().toISOString().split('T')[0]);
  const [convertNomorInternet, setConvertNomorInternet] = useState('');
  const [convertCatatan, setConvertCatatan] = useState('');

  // Form states for Schedule Follow Up Modal
  const [fuTanggal, setFuTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [fuWaktu, setFuWaktu] = useState('10:00');
  const [fuTipe, setFuTipe] = useState<FollowUpType>('-');
  const [fuCatatan, setFuCatatan] = useState('');

  // File Upload Logic for XLSX & CSV
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportError('');
    setParsedImportLeads([]);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: 'binary', cellDates: true });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: '' });

        if (!rawData || rawData.length === 0) {
          setImportError('File Excel/CSV kosong atau tidak memiliki data.');
          return;
        }

        const findKey = (row: Record<string, any>, keywords: string[]) => {
          const keys = Object.keys(row);
          for (const kw of keywords) {
            const found = keys.find((k) => k.toLowerCase().trim().includes(kw));
            if (found) return found;
          }
          return null;
        };

        const sampleRow = rawData[0];
        const dateKey = findKey(sampleRow, ['tanggal', 'tgl', 'date']);
        const phoneKey = findKey(sampleRow, ['no hp', 'nohp', 'phone', 'hp', 'wa', 'telepon', 'whatsapp']);
        const remarkKey = findKey(sampleRow, ['remark', 'status']);
        const sourceKey = findKey(sampleRow, ['source', 'sumber']);
        const noteKey = findKey(sampleRow, ['note', 'catatan', 'keterangan']);
        const nameKey = findKey(sampleRow, ['nama', 'customer', 'pelanggan']);
        const areaKey = findKey(sampleRow, ['area', 'lokasi', 'provinsi']);

        const formattedLeads: Omit<Lead, 'id' | 'createdAt'>[] = rawData
          .map((row) => {
            const rawPhone = phoneKey ? row[phoneKey] : '';
            const phone = parsePhone(rawPhone);
            if (!phone) return null;

            const rawDate = dateKey ? row[dateKey] : '';
            const tanggalKontak = parseExcelDate(rawDate);

            const rawRemark = remarkKey ? row[remarkKey] : '';
            const statusSurvei = parseLeadStatus(rawRemark);

            const rawSource = sourceKey ? row[sourceKey] : '';
            const sumberLead = parseLeadSource(rawSource);

            const rawNote = noteKey ? row[noteKey] : '';
            const noteStr = String(rawNote).trim();

            const rawName = nameKey ? row[nameKey] : '';
            const namaCalonPelanggan = String(rawName).trim() || 'Customer';

            const rawArea = areaKey ? row[areaKey] : '';
            const area = String(rawArea).trim() || '-';

            return {
              namaCalonPelanggan,
              nomorHP: phone,
              area,
              statusSurvei,
              assignedSales: currentUserName,
              sumberLead,
              tanggalKontak,
              catatan: noteStr,
              keterangan: noteStr,
            };
          })
          .filter(Boolean) as Omit<Lead, 'id' | 'createdAt'>[];

        if (formattedLeads.length === 0) {
          setImportError('Tidak ada data nomor HP customer valid pada file. Pastikan kolom "No HP Customer" terisi.');
        } else {
          setParsedImportLeads(formattedLeads);
        }
      } catch (err: any) {
        setImportError('Gagal membaca file: ' + (err?.message || 'Format tidak valid'));
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleConfirmImport = () => {
    if (parsedImportLeads.length === 0) return;
    if (onBulkAddLeads) {
      onBulkAddLeads(parsedImportLeads);
    } else {
      parsedImportLeads.forEach((lead) => onAddLead(lead));
    }
    setIsImportModalOpen(false);
    setParsedImportLeads([]);
    setImportFileName('');
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        'Tanggal': '8/1/2026',
        'No HP Customer': '6285262151562',
        'Remark': 'Uncover',
        'Source': 'Live Chat',
        'Note': 'Medan, tidak ada FAT terdekat',
      },
      {
        'Tanggal': '8/2/2026',
        'No HP Customer': '62881026061858',
        'Remark': 'NBP',
        'Source': 'Ads Marcom FB',
        'Note': 'No respon',
      },
      {
        'Tanggal': '8/6/2026',
        'No HP Customer': '6285882804112',
        'Remark': 'Interest',
        'Source': 'Web',
        'Note': 'On Installation',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data Leads');
    XLSX.writeFile(wb, 'Template_Import_Leads_Oxygen.xlsx');
  };

  // Stats calculation
  const stats = useMemo(() => {
    const total = leads.length;
    const newCustomer = leads.filter(l => l.statusSurvei === 'New Customer').length;
    const nbp = leads.filter(l => l.statusSurvei === 'NBP').length;
    const interest = leads.filter(l => l.statusSurvei === 'Interest').length;
    const notInterest = leads.filter(l => l.statusSurvei === 'Not Interest').length;
    const thinking = leads.filter(l => l.statusSurvei === 'Thinking').length;
    const uncover = leads.filter(l => l.statusSurvei === 'Uncover').length;
    const areaFull = leads.filter(l => l.statusSurvei === 'Area Full').length;
    const pemasangan = leads.filter(l => l.statusSurvei === 'Pemasangan').length;
    const aktif = leads.filter(l => l.statusSurvei === 'Aktif').length;
    const refund = leads.filter(l => l.statusSurvei === 'Refund').length;
    const closing = leads.filter(l => l.statusSurvei === 'Closing').length;
    return { total, newCustomer, nbp, interest, notInterest, thinking, uncover, areaFull, pemasangan, aktif, refund, closing };
  }, [leads]);

  // Dynamic list of unique areas for filtering
  const uniqueAreas = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      if (l.area && l.area.trim() && l.area !== '-') {
        set.add(l.area.trim());
      }
    });
    return Array.from(set).sort();
  }, [leads]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchSearch = 
        lead.nomorHP.includes(searchQuery) ||
        (lead.namaCalonPelanggan && lead.namaCalonPelanggan.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (lead.area && lead.area.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (lead.assignedSales && lead.assignedSales.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchStatus = 
        statusFilter === 'ALL' || 
        lead.statusSurvei === statusFilter ||
        (statusFilter === 'Aktif' && lead.statusSurvei === 'Closing');
      const matchSource = sourceFilter === 'ALL' || lead.sumberLead === sourceFilter;
      const matchArea = areaFilter === 'ALL' || lead.area === areaFilter;

      return matchSearch && matchStatus && matchSource && matchArea;
    });
  }, [leads, searchQuery, statusFilter, sourceFilter, areaFilter]);

  // Bulk Selection Helpers
  const isAllSelected = useMemo(() => {
    return filteredLeads.length > 0 && filteredLeads.every((l) => selectedLeadIds.includes(l.id));
  }, [filteredLeads, selectedLeadIds]);

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(filteredLeads.map((l) => l.id));
    }
  };

  const handleToggleSelectLead = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleConfirmBulkDelete = () => {
    if (selectedLeadIds.length === 0) return;
    if (onBulkDeleteLeads) {
      onBulkDeleteLeads(selectedLeadIds);
    } else {
      selectedLeadIds.forEach((id) => onDeleteLead(id));
    }
    setSelectedLeadIds([]);
    setIsBulkDeleteModalOpen(false);
  };

  const handleConfirmBulkStatusChange = () => {
    if (selectedLeadIds.length === 0) return;
    selectedLeadIds.forEach((id) => {
      onUpdateLead(id, { statusSurvei: bulkStatusValue });
    });
    setSelectedLeadIds([]);
    setIsBulkStatusModalOpen(false);
  };

  // Open Add Modal
  const openAddModal = () => {
    setFormHP('');
    setFormSource('MGM');
    setFormStatus('New Customer');
    setFormNama('Customer');
    setFormArea('-');
    setFormSales(currentUserName);
    setFormKeterangan('');
    setFormTanggal(new Date().toISOString().split('T')[0]);
    setFormMediaImages([]);
    setFormError('');
    setEditingLead(null);
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (lead: Lead) => {
    setEditingLead(lead);
    setFormHP(lead.nomorHP);
    setFormSource(lead.sumberLead);
    setFormStatus(lead.statusSurvei);
    setFormNama(lead.namaCalonPelanggan || 'Customer');
    setFormArea(lead.area || 'DKI Jakarta');
    setFormSales(lead.assignedSales || currentUserName);
    setFormKeterangan(lead.keterangan || lead.catatan || '');
    setFormTanggal(lead.tanggalKontak || new Date().toISOString().split('T')[0]);
    setFormMediaImages(Array.isArray(lead.mediaImages) ? lead.mediaImages.slice(0, MAX_LEAD_MEDIA_IMAGES) : []);
    setFormError('');
    setIsAddModalOpen(true);
  };

  const handleMediaImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = MAX_LEAD_MEDIA_IMAGES - formMediaImages.length;
    if (remainingSlots <= 0) {
      setFormError(`Maksimal ${MAX_LEAD_MEDIA_IMAGES} gambar untuk setiap lead.`);
      return;
    }

    const validFiles = files.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      setFormError('Pilih file gambar yang valid (JPG, PNG, WEBP).');
      return;
    }

    if (validFiles.length > remainingSlots) {
      setFormError(`Maksimal ${MAX_LEAD_MEDIA_IMAGES} gambar. Hanya ${remainingSlots} gambar pertama yang ditambahkan.`);
    } else {
      setFormError('');
    }

    const filesToProcess = validFiles.slice(0, remainingSlots);
    setIsProcessingMedia(true);
    try {
      const compressedList = await Promise.all(filesToProcess.map((f) => compressLeadImageFile(f)));
      setFormMediaImages((prev) => [...prev, ...compressedList].slice(0, MAX_LEAD_MEDIA_IMAGES));
    } catch (err: any) {
      setFormError(err?.message || 'Gagal memproses gambar yang dipilih.');
    } finally {
      setIsProcessingMedia(false);
    }
  };

  const handleRemoveFormMedia = (index: number) => {
    setFormMediaImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanHP = formHP.replace(/\D/g, '');
    if (!cleanHP) {
      setFormError('Nomor HP wajib diisi dengan angka valid.');
      return;
    }

    const todayStr = formTanggal || new Date().toISOString().split('T')[0];
    const customerName = formNama.trim() || 'Customer';
    const salesName = formSales.trim() || currentUserName;
    const savedMediaImages = formMediaImages.slice(0, MAX_LEAD_MEDIA_IMAGES);

    if (editingLead) {
      onUpdateLead(editingLead.id, {
        nomorHP: cleanHP,
        sumberLead: formSource,
        statusSurvei: formStatus,
        namaCalonPelanggan: customerName,
        area: formArea,
        assignedSales: salesName,
        keterangan: formKeterangan,
        tanggalKontak: todayStr,
        mediaImages: savedMediaImages,
      });
    } else {
      onAddLead({
        namaCalonPelanggan: customerName,
        nomorHP: cleanHP,
        alamat: formArea,
        area: formArea,
        paketDiminati: 'Stream 30 Mbps',
        statusSurvei: formStatus,
        assignedSales: salesName, // Sales sesuai nama akun user login
        assignedCS: 'Siti Rahma',
        sumberLead: formSource,
        tanggalKontak: todayStr,
        catatan: formKeterangan || `Lead dibuat dari ${formSource} (${formStatus}) oleh ${salesName}`,
        keterangan: formKeterangan,
        mediaImages: savedMediaImages,
      });
    }

    setIsAddModalOpen(false);
  };

  // Save Inline Customer Name Edit
  const handleSaveInlineCustomerName = (id: string) => {
    if (inlineCustomerName.trim()) {
      onUpdateLead(id, { namaCalonPelanggan: inlineCustomerName.trim() });
    }
    setEditingCustomerNameId(null);
  };

  // Open Convert to Closing Modal
  const openConvertModal = (lead: Lead) => {
    setConvertingLead(lead);
    setConvertPackageId(MASTER_PACKAGES[0].id);
    setConvertPeriode('Bulanan');
    setConvertTanggalPasang(new Date().toISOString().split('T')[0]);
    const randomId = '12' + Math.floor(100000 + Math.random() * 900000);
    setConvertNomorInternet(randomId);
    setConvertCatatan(`Konversi dari Lead (${lead.sumberLead})`);
  };

  const handleConfirmConvert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertingLead) return;

    const pkg = MASTER_PACKAGES.find(p => p.id === convertPackageId) || MASTER_PACKAGES[0];

    onConvertToClosing(convertingLead, {
      packageId: pkg.id,
      packageName: pkg.name,
      packagePrice: pkg.price,
      periode: convertPeriode,
      tanggalPasang: convertTanggalPasang,
      nomorInternet: convertNomorInternet || '12888999',
      catatan: convertCatatan,
    });

    setConvertingLead(null);
  };

  // Open Schedule FU Modal
  const openScheduleModal = (lead: Lead) => {
    setSchedulingLead(lead);
    setFuTanggal(new Date().toISOString().split('T')[0]);
    setFuWaktu('10:00');
    setFuTipe('-');
    setFuCatatan(`Follow up lead HP: ${lead.nomorHP}`);
  };

  const handleConfirmSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingLead) return;

    onScheduleFollowUp({
      namaCustomer: schedulingLead.namaCalonPelanggan || 'Customer',
      nomorHP: schedulingLead.nomorHP,
      tipeFollowUp: fuTipe,
      tanggalFollowUp: fuTanggal,
      waktuFollowUp: fuWaktu,
      customerType: schedulingLead.statusSurvei === 'Pemasangan' ? 'Prospek' : 'Lead',
      referenceId: schedulingLead.id,
      catatanHasil: fuCatatan,
      status: 'Menunggu',
      packageName: '-',
      packagePrice: 0,
      packageId: 'none',
    });

    setSchedulingLead(null);
  };

  // Format WhatsApp Link (Direct tanpa text otomatis)
  const getWhatsAppLink = (phone: string) => {
    let cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.slice(1);
    }
    return `https://wa.me/${cleanPhone}`;
  };

  const getStatusBadgeStyle = (status: LeadSurveyStatus) => {
    switch (status) {
      case 'New Customer':
        return 'bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-800';
      case 'NBP':
        return 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700';
      case 'Interest':
        return 'bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800';
      case 'Not Interest':
        return 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800 font-extrabold';
      case 'Thinking':
        return 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800';
      case 'Uncover':
        return 'bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800';
      case 'Already Active':
        return 'bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800';
      case 'Area Full':
        return 'bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800';
      case 'Pemasangan':
        return 'bg-orange-100 dark:bg-orange-950/80 text-orange-800 dark:text-orange-300 border-orange-300 dark:border-orange-800';
      case 'Refund':
        return 'bg-pink-100 dark:bg-pink-950/80 text-pink-800 dark:text-pink-300 border-pink-300 dark:border-pink-800';
      case 'Aktif':
        return 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
      case 'Closing':
        return 'bg-emerald-600 text-white border-emerald-700';
      case 'Ghosting':
        return 'bg-purple-950 text-purple-200 border-purple-800 font-extrabold';
      case 'Batal':
        return 'bg-slate-300 dark:bg-slate-700 text-slate-900 dark:text-slate-100 border-slate-400 dark:border-slate-600';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700';
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#0F172A] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Manajemen Data Customer (Leads)
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
            Akun Sales Aktif: <span className="text-blue-600 dark:text-blue-400 font-semibold">{currentUserName}</span> &bull; Kelola status prospek hingga closing dengan cepat.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setIsImportModalOpen(true);
              setImportError('');
            }}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-xs shrink-0"
            title="Import data customer dari file Excel / CSV"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Import Excel / CSV</span>
          </button>
          <button
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-xs shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Lead Baru</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari No HP, nama customer, area provinsi, sales..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white focus:outline-hidden focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL">Semua Status</option>
            {TABLE_EDIT_STATUSES.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          {/* Source Filter */}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white focus:outline-hidden focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL">Semua Sumber Lead</option>
            {LEAD_SOURCES.map(src => (
              <option key={src} value={src}>{src}</option>
            ))}
          </select>

          {/* Area Filter */}
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white focus:outline-hidden focus:border-blue-500 cursor-pointer max-w-[170px]"
          >
            <option value="ALL">Semua Area / Kota</option>
            {uniqueAreas.length > 0 ? (
              uniqueAreas.map(area => (
                <option key={area} value={area}>{area}</option>
              ))
            ) : (
              INDONESIA_PROVINCES.map(prov => (
                <option key={prov} value={prov}>{prov}</option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Sticky Bulk Action Banner */}
      {selectedLeadIds.length > 0 && (
        <div className="bg-blue-900 text-white p-3.5 rounded-2xl border border-blue-500/60 flex flex-wrap items-center justify-between gap-3 shadow-lg animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2.5 font-semibold text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-xs">
              {selectedLeadIds.length} Lead Terpilih
            </span>
            <span className="text-blue-200 hidden sm:inline">
              dari total {filteredLeads.length} lead
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Ubah Status Massal */}
            <button
              onClick={() => setIsBulkStatusModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-600 border border-blue-500/50 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Ubah Status Massal</span>
            </button>

            {/* Hapus Massal */}
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Terpilih ({selectedLeadIds.length})</span>
            </button>

            {/* Batal Pilihan */}
            <button
              onClick={() => setSelectedLeadIds([])}
              className="px-3 py-1.5 rounded-xl bg-blue-950 hover:bg-blue-800 text-blue-200 font-semibold text-xs cursor-pointer transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Leads Table */}
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-3 py-3 w-10 text-center">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={handleToggleSelectAll}
                  className="w-4 h-4 cursor-pointer accent-blue-600 rounded-md shrink-0"
                  title="Pilih Semua / Batal Pilih"
                />
              </th>
              <th className="px-2 py-3 w-10 text-center">No</th>
              <th className="px-4 py-3">No. HP &amp; Nama Customer</th>
              <th className="px-4 py-3">Area / Kota</th>
              <th className="px-4 py-3 text-center">Status Lead</th>
              <th className="px-4 py-3">Sumber &amp; Tgl</th>
              <th className="px-4 py-3">Keterangan</th>
              <th className="px-4 py-3 text-center min-w-[160px]">Media</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 font-medium">
            {filteredLeads.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                      <Users className="w-6 h-6" />
                    </div>
                    <p className="font-bold text-sm text-slate-700 dark:text-slate-300">Tidak ada data Lead calon pelanggan yang ditemukan.</p>
                    <button
                      onClick={openAddModal}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs mt-2 cursor-pointer shadow-xs transition-colors"
                    >
                      + Tambah Lead Baru
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredLeads.map((lead, idx) => {
                const isSelected = selectedLeadIds.includes(lead.id);
                const isAktifOrClosing = lead.statusSurvei === 'Aktif' || lead.statusSurvei === 'Closing';
                return (
                  <tr
                    key={lead.id}
                    className={`transition-colors ${
                      isAktifOrClosing
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/35 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/55'
                        : isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    {/* Checkbox Row */}
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelectLead(lead.id)}
                        className="w-4 h-4 cursor-pointer accent-blue-600 rounded-md shrink-0"
                      />
                    </td>

                    {/* No. Urut */}
                    <td className="px-2 py-3 text-center font-mono font-semibold text-slate-400 dark:text-slate-500 text-xs">
                      {idx + 1}
                    </td>

                  {/* 2. No HP & Nama Customer (Editable) */}
                  <td className="px-4 py-3">
                    <a
                      href={getWhatsAppLink(lead.nomorHP)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline text-sm flex items-center gap-1.5"
                      title="Klik untuk membuka chat WhatsApp langsung"
                    >
                      <Phone className="w-3.5 h-3.5 text-green-500" />
                      <span>{lead.nomorHP}</span>
                    </a>

                    {/* Inline edit customer name */}
                    {editingCustomerNameId === lead.id ? (
                      <div className="flex items-center gap-1 mt-1">
                        <input
                          type="text"
                          value={inlineCustomerName}
                          onChange={(e) => setInlineCustomerName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveInlineCustomerName(lead.id);
                            if (e.key === 'Escape') setEditingCustomerNameId(null);
                          }}
                          autoFocus
                          className="px-2 py-1 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-blue-500 text-slate-900 dark:text-white font-semibold w-40 focus:outline-hidden"
                          placeholder="Nama Customer..."
                        />
                        <button
                          onClick={() => handleSaveInlineCustomerName(lead.id)}
                          className="p-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                          title="Simpan Nama"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => setEditingCustomerNameId(null)}
                          className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                          title="Batal"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-[11px] text-slate-700 dark:text-slate-300 font-semibold mt-0.5 group">
                        <span>{lead.namaCalonPelanggan || 'Customer'}</span>
                        <button
                          onClick={() => {
                            setEditingCustomerNameId(lead.id);
                            setInlineCustomerName(lead.namaCalonPelanggan || '');
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-blue-600 cursor-pointer transition-opacity"
                          title="Edit nama customer langsung"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </td>

                  {/* 3. Area (Input Kota / Daerah Editable Direct) */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <input
                        type="text"
                        value={lead.area || ''}
                        onChange={(e) => onUpdateLead(lead.id, { area: e.target.value })}
                        placeholder="Nama Kota / Daerah..."
                        className="px-2 py-1 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg cursor-text focus:outline-hidden focus:border-blue-500 w-full"
                        title="Edit nama kota/daerah langsung dari tabel"
                      />
                    </div>
                  </td>

                  {/* 4. Status Lead (Single Interactive Colored Badge) */}
                  <td className="px-4 py-3 text-center">
                    <select
                      value={lead.statusSurvei === 'Closing' ? 'Aktif' : lead.statusSurvei}
                      onChange={(e) => onUpdateLead(lead.id, { statusSurvei: e.target.value as LeadSurveyStatus })}
                      className={`px-2.5 py-1 text-[10px] font-bold border cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 rounded-lg text-center shadow-2xs transition-colors ${getStatusBadgeStyle(lead.statusSurvei)}`}
                      title="Klik untuk mengubah status lead dengan cepat"
                    >
                      {TABLE_EDIT_STATUSES.map((st) => (
                        <option key={st} value={st} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold text-xs text-left">
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* 5. Sumber & Tgl (Tanggal Editable) */}
                  <td className="px-4 py-3 text-[11px]">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold text-[9px] border border-blue-200/80 dark:border-blue-900">
                      {lead.sumberLead}
                    </span>
                    <div className="mt-1.5 flex items-center gap-1 font-medium text-[10px]">
                      <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                      <input
                        type="date"
                        value={lead.tanggalKontak || ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            onUpdateLead(lead.id, { tanggalKontak: e.target.value });
                          }
                        }}
                        className="bg-transparent border border-slate-200 dark:border-slate-800 rounded-lg px-1.5 py-0.5 text-[10px] font-mono text-slate-700 dark:text-slate-300 font-semibold focus:outline-hidden focus:border-blue-500 cursor-pointer"
                        title="Klik untuk mengubah tanggal lead"
                      />
                    </div>
                  </td>

                  {/* 6. Keterangan (Editable) */}
                  <td className="px-4 py-3 text-[11px]">
                    <input
                      type="text"
                      defaultValue={lead.keterangan ?? lead.catatan ?? ''}
                      key={`${lead.id}-${lead.keterangan || lead.catatan}`}
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val !== (lead.keterangan || lead.catatan || '')) {
                          onUpdateLead(lead.id, { keterangan: val, catatan: val });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      placeholder="Input keterangan..."
                      className="w-full min-w-[140px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-hidden focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-white text-xs font-medium"
                      title="Klik untuk edit keterangan langsung"
                    />
                  </td>

                  {/* 7. Media Gambar (All previews visible & clickable for pop up) */}
                  <td className="px-4 py-3">
                    {Array.isArray(lead.mediaImages) && lead.mediaImages.length > 0 ? (
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {lead.mediaImages.slice(0, MAX_LEAD_MEDIA_IMAGES).map((imgSrc, imgIdx) => (
                          <button
                            key={imgIdx}
                            type="button"
                            onClick={() =>
                              setPreviewMediaState({
                                images: lead.mediaImages!.slice(0, MAX_LEAD_MEDIA_IMAGES),
                                activeIndex: imgIdx,
                                title: `${lead.namaCalonPelanggan || 'Customer'} (${lead.nomorHP})`,
                              })
                            }
                            className="relative group w-11 h-11 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20 transition-all shrink-0 cursor-pointer shadow-2xs"
                            title={`Klik untuk perbesar gambar ${imgIdx + 1}`}
                          >
                            <img
                              src={imgSrc}
                              alt={`Media ${imgIdx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <ZoomIn className="w-3.5 h-3.5 text-white" />
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-900/80 text-slate-400 dark:text-slate-500 border border-slate-200/80 dark:border-slate-800 text-[10px] font-semibold">
                          <ImageIcon className="w-3 h-3" />
                          <span>-</span>
                        </span>
                      </div>
                    )}
                  </td>

                  {/* 7. Aksi */}
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Konversi ke Customer / SA Button */}
                      {!isAktifOrClosing && (
                        <button
                          onClick={() => openConvertModal(lead)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                          title="Konversi Lead ini menjadi Customer (SA)"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>SA</span>
                        </button>
                      )}

                      {/* Schedule Follow Up Button */}
                      <button
                        onClick={() => openScheduleModal(lead)}
                        className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer transition-colors"
                        title="Jadwalkan Follow Up CS"
                      >
                        <Clock className="w-3.5 h-3.5" />
                      </button>

                      {/* Edit Button */}
                      <button
                        onClick={() => openEditModal(lead)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer transition-colors"
                        title="Edit Lead Lengkap"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={() => setDeletingLead(lead)}
                        className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 cursor-pointer transition-colors"
                        title="Hapus Lead"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
        </table>
      </div>

      {/* Modal Tambah / Edit Lead */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800 max-w-3xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3 border-slate-200/80 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                  <Users className="w-4 h-4" />
                </div>
                <span>{editingLead ? 'Edit Lead' : 'Tambah Lead Baru'}</span>
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveLead} className="space-y-4 text-xs font-medium">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* 1. NAMA CUSTOMER */}
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Nama Customer (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Budi Santoso"
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                  />
                </div>

                {/* 2. NOMOR WHATSAPP (WAJIB) - HANYA ANGKA */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-slate-700 dark:text-slate-300 font-semibold">
                      Nomor WhatsApp (Wajib)
                    </label>
                    <span className="text-[10px] text-slate-400 font-medium">Hanya Angka</span>
                  </div>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="Contoh: 081234567890"
                      value={formHP}
                      onChange={(e) => setFormHP(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* 3. AREA / KOTA / DAERAH (INPUT BEBAS) */}
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Area / Kota / Daerah
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Input nama kota atau daerah (misal: Jakarta Selatan, Medan)..."
                      value={formArea}
                      onChange={(e) => setFormArea(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* 4. SUMBER LEAD */}
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Sumber Lead
                  </label>
                  <select
                    value={formSource}
                    onChange={(e) => setFormSource(e.target.value as LeadSource)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer focus:border-blue-500 focus:outline-hidden"
                  >
                    {LEAD_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 5. STATUS LEAD (Sesuai mode: Add / Edit) */}
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Status Lead
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as LeadSurveyStatus)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer focus:border-blue-500 focus:outline-hidden"
                  >
                    {(editingLead ? TABLE_EDIT_STATUSES : ADD_LEAD_STATUSES).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 6. SALES (USER AKUN LOGIN) */}
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Sales (Akun User Login)
                  </label>
                  <div className="relative">
                    <UserCheck className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={formSales}
                      onChange={(e) => setFormSales(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* 7. TANGGAL KONTAK / LEAD */}
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Tanggal Lead / Kontak
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="date"
                      required
                      value={formTanggal}
                      onChange={(e) => setFormTanggal(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500 focus:outline-hidden cursor-pointer"
                    />
                  </div>
                </div>

                {/* 8. KETERANGAN */}
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Keterangan
                  </label>
                  <input
                    type="text"
                    placeholder="Input keterangan atau catatan..."
                    value={formKeterangan}
                    onChange={(e) => setFormKeterangan(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* 9. MEDIA GAMBAR (MAKS. 3 GAMBAR) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold">
                    Media Gambar (Opsional)
                  </label>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                      formMediaImages.length >= MAX_LEAD_MEDIA_IMAGES
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {formMediaImages.length}/{MAX_LEAD_MEDIA_IMAGES} Gambar
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                  {formMediaImages.length < MAX_LEAD_MEDIA_IMAGES && (
                    <label
                      className={`flex items-center gap-3 p-3 rounded-xl border-2 border-dashed transition-all cursor-pointer ${
                        formMediaImages.length === 0 ? 'md:col-span-2 justify-center' : ''
                      } ${
                        isProcessingMedia
                          ? 'border-blue-400 bg-blue-50/60 dark:bg-blue-950/30 opacity-75 pointer-events-none'
                          : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/20'
                      }`}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isProcessingMedia}
                        onChange={handleMediaImageUpload}
                        className="hidden"
                      />
                      <ImagePlus className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <div className="text-left">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {isProcessingMedia
                            ? 'Memproses gambar...'
                            : `Pilih / Upload Gambar (${MAX_LEAD_MEDIA_IMAGES - formMediaImages.length} slot tersisa)`}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          JPG, PNG, WEBP &bull; Maksimal {MAX_LEAD_MEDIA_IMAGES} gambar
                        </div>
                      </div>
                    </label>
                  )}

                  {formMediaImages.length > 0 && (
                    <div
                      className={`grid grid-cols-3 gap-2.5 ${
                        formMediaImages.length >= MAX_LEAD_MEDIA_IMAGES ? 'md:col-span-2' : ''
                      }`}
                    >
                      {formMediaImages.map((imgSrc, idx) => (
                        <div
                          key={idx}
                          className="relative group h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900"
                        >
                          <img
                            src={imgSrc}
                            alt={`Media Lead ${idx + 1}`}
                            onClick={() =>
                              setPreviewMediaState({
                                images: formMediaImages,
                                activeIndex: idx,
                                title: formNama || 'Preview Media Lead',
                              })
                            }
                            className="w-full h-full object-cover cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveFormMedia(idx)}
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600/90 hover:bg-rose-700 text-white shadow-xs cursor-pointer transition-colors"
                            title="Hapus gambar"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessingMedia}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold cursor-pointer shadow-xs transition-colors"
                >
                  Simpan Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konversi ke Customer SA */}
      {convertingLead && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-emerald-300/80 dark:border-emerald-800/80 max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3 border-slate-200/80 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span>Konversi Lead ke SA (Aktif)</span>
              </h3>
              <button
                onClick={() => setConvertingLead(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmConvert} className="space-y-3.5 text-xs font-medium">
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-slate-800 dark:text-slate-200">
                <div className="font-bold">Customer: {convertingLead.namaCalonPelanggan || convertingLead.nomorHP}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">HP: {convertingLead.nomorHP} | Sales: {convertingLead.assignedSales || currentUserName}</div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                  Pilih Paket Internet
                </label>
                <select
                  value={convertPackageId}
                  onChange={(e) => setConvertPackageId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer focus:border-blue-500 focus:outline-hidden"
                >
                  {MASTER_PACKAGES.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} ({pkg.speed}) - Rp {pkg.price.toLocaleString('id-ID')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Periode Tagihan
                  </label>
                  <select
                    value={convertPeriode}
                    onChange={(e) => setConvertPeriode(e.target.value as BillingPeriod)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="Bulanan">Bulanan</option>
                    <option value="Tahunan">Tahunan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Tanggal Pasang
                  </label>
                  <input
                    type="date"
                    required
                    value={convertTanggalPasang}
                    onChange={(e) => setConvertTanggalPasang(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                  ID Pelanggan / Nomor Internet
                </label>
                <input
                  type="text"
                  required
                  value={convertNomorInternet}
                  onChange={(e) => setConvertNomorInternet(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setConvertingLead(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Proses SA</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Jadwal Follow Up CS */}
      {schedulingLead && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800 max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3 border-slate-200/80 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                  <Clock className="w-4 h-4" />
                </div>
                <span>Jadwalkan Follow Up CS</span>
              </h3>
              <button
                onClick={() => setSchedulingLead(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSchedule} className="space-y-3.5 text-xs font-medium">
              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/60 text-slate-800 dark:text-slate-200">
                <div className="font-bold font-mono">Follow Up HP: {schedulingLead.nomorHP}</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Tanggal Follow Up
                  </label>
                  <input
                    type="date"
                    required
                    value={fuTanggal}
                    onChange={(e) => setFuTanggal(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                    Jam Follow Up
                  </label>
                  <input
                    type="time"
                    required
                    value={fuWaktu}
                    onChange={(e) => setFuWaktu(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                  Respon FU
                </label>
                <select
                  value={fuTipe}
                  onChange={(e) => setFuTipe(e.target.value as FollowUpType)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer font-semibold focus:border-blue-500 focus:outline-hidden"
                >
                  <option value="-">-</option>
                  <option value="Mikir-mikir">Mikir-mikir</option>
                  <option value="Diskusi">Diskusi</option>
                  <option value="Tidak mau bayar diawal">Tidak mau bayar diawal</option>
                  <option value="Cari yang murah">Cari yang murah</option>
                  <option value="Cari speed kecil">Cari speed kecil</option>
                  <option value="Tidak merespon">Tidak merespon</option>
                  <option value="Awal Bulan">Awal Bulan</option>
                  <option value="Akhir Bulan">Akhir Bulan</option>
                  <option value="Tunggu wifi lama putus">Tunggu wifi lama putus</option>
                  <option value="Menunggu form registrasi">Menunggu form registrasi</option>
                  <option value="Tidak jadi pasang">Tidak jadi pasang</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                  Catatan Follow Up
                </label>
                <textarea
                  rows={2}
                  value={fuCatatan}
                  onChange={(e) => setFuCatatan(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSchedulingLead(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer shadow-xs transition-colors"
                >
                  Simpan Agenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Import Excel / CSV */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-emerald-300/80 dark:border-emerald-800/80 max-w-2xl w-full p-5 space-y-4 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b pb-3 border-slate-200/80 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Import Data Leads (XLSX / CSV)
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setParsedImportLeads([]);
                  setImportFileName('');
                  setImportError('');
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-4 flex-1 pr-1 text-xs">
              {/* Guidance Box */}
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-slate-800 dark:text-slate-200 space-y-1.5">
                <div className="flex items-center justify-between font-bold text-emerald-800 dark:text-emerald-300">
                  <span className="flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-emerald-600" /> Format Kolom Excel / CSV Diterima:
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download Template</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  Header kolom yang otomatis dikenali: <code className="bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.5 rounded font-semibold">Tanggal</code> (Tanggal Kontak), <code className="bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.5 rounded font-semibold">No HP Customer</code> (Nomor Telepon), <code className="bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.5 rounded font-semibold">Remark</code> (Status Lead), <code className="bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.5 rounded font-semibold">Source</code> (Sumber), dan <code className="bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.5 rounded font-semibold">Note</code> (Keterangan).
                </p>
              </div>

              {/* Upload Dropzone */}
              <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl bg-slate-50 dark:bg-slate-900/50 p-6 text-center cursor-pointer transition-all relative">
                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <Upload className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                  {importFileName ? `File Terpilih: ${importFileName}` : 'Klik atau seret file .XLSX / .CSV ke sini'}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  Mendukung format Microsoft Excel (.xlsx, .xls) dan CSV
                </p>
              </div>

              {/* Error Message */}
              {importError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {/* Parsed Preview Table */}
              {parsedImportLeads.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Pratinjau Data ({parsedImportLeads.length} Lead ditemukan):
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 max-h-56 overflow-y-auto">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 font-bold text-slate-700 dark:text-slate-300">
                        <tr>
                          <th className="p-2 border-b border-slate-200 dark:border-slate-700">No</th>
                          <th className="p-2 border-b border-slate-200 dark:border-slate-700">Tanggal</th>
                          <th className="p-2 border-b border-slate-200 dark:border-slate-700">No HP</th>
                          <th className="p-2 border-b border-slate-200 dark:border-slate-700">Status (Remark)</th>
                          <th className="p-2 border-b border-slate-200 dark:border-slate-700">Sumber</th>
                          <th className="p-2 border-b border-slate-200 dark:border-slate-700">Keterangan (Note)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium text-slate-800 dark:text-slate-200">
                        {parsedImportLeads.slice(0, 15).map((lead, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                            <td className="p-2 font-mono">{idx + 1}</td>
                            <td className="p-2 whitespace-nowrap font-mono">{lead.tanggalKontak}</td>
                            <td className="p-2 font-mono font-bold text-blue-600 dark:text-blue-400">{lead.nomorHP}</td>
                            <td className="p-2">
                              <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold border ${getStatusBadgeStyle(lead.statusSurvei)}`}>
                                {lead.statusSurvei}
                              </span>
                            </td>
                            <td className="p-2 whitespace-nowrap text-[10px] font-semibold">{lead.sumberLead}</td>
                            <td className="p-2 max-w-[200px] truncate text-slate-600 dark:text-slate-400" title={lead.keterangan}>
                              {lead.keterangan || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {parsedImportLeads.length > 15 && (
                    <p className="text-[10px] text-slate-500 italic text-center">
                      ...dan {parsedImportLeads.length - 15} baris data leads lainnya.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsImportModalOpen(false);
                  setParsedImportLeads([]);
                  setImportFileName('');
                  setImportError('');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={parsedImportLeads.length === 0}
                onClick={handleConfirmImport}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-semibold text-xs cursor-pointer flex items-center gap-1.5 shadow-xs transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Proses Import ({parsedImportLeads.length} Lead)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Lead */}
      {deletingLead && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-rose-300/80 dark:border-rose-900/60 max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 border-b pb-3 border-slate-200/80 dark:border-slate-800">
              <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-900/60">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Konfirmasi Hapus Lead
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Apakah Anda yakin ingin menghapus data lead ini?
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1 text-xs">
              <div className="font-bold text-slate-800 dark:text-slate-200">
                {deletingLead.namaCalonPelanggan || 'Customer'}
              </div>
              <div className="font-mono text-blue-600 dark:text-blue-400 font-semibold">
                No HP: {deletingLead.nomorHP}
              </div>
              <div className="text-[11px] text-slate-500">
                Status: <span className="font-semibold">{deletingLead.statusSurvei}</span> | Area: {deletingLead.area || '-'}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingLead(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteLead(deletingLead.id);
                  setDeletingLead(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs cursor-pointer shadow-xs transition-all flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus Lead</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Massal Lead */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-rose-300/80 dark:border-rose-900/60 max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 border-b pb-3 border-slate-200/80 dark:border-slate-800">
              <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-900/60">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Hapus {selectedLeadIds.length} Lead sekaligus?
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Tindakan ini akan menghapus semua lead yang Anda centang secara permanen.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 font-semibold">
              Total {selectedLeadIds.length} item data lead terpilih akan dihapus dari sistem.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs cursor-pointer shadow-xs transition-all flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus {selectedLeadIds.length} Lead</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ubah Status Massal Lead */}
      {isBulkStatusModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800 max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 border-b pb-3 border-slate-200/80 dark:border-slate-800">
              <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-900/60">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Ubah Status {selectedLeadIds.length} Lead
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Pilih status baru yang akan diterapkan ke seluruh lead terpilih.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pilih Status Baru:
              </label>
              <select
                value={bulkStatusValue}
                onChange={(e) => setBulkStatusValue(e.target.value as LeadSurveyStatus)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:border-blue-500 focus:outline-hidden cursor-pointer"
              >
                {TABLE_EDIT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsBulkStatusModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkStatusChange}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs cursor-pointer shadow-xs transition-all flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Terapkan ke {selectedLeadIds.length} Lead</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview Media Gambar Lead */}
      {previewMediaState && (
        <div
          onClick={() => setPreviewMediaState(null)}
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800 max-w-2xl w-full p-4 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b pb-2.5 border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <ImageIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {previewMediaState.title}
                </span>
                <span className="text-[11px] font-mono text-slate-500 shrink-0">
                  ({previewMediaState.activeIndex + 1}/{previewMediaState.images.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMediaState(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-slate-100 dark:bg-slate-900 rounded-xl overflow-hidden flex items-center justify-center min-h-[260px] max-h-[65vh]">
              <img
                src={previewMediaState.images[previewMediaState.activeIndex]}
                alt={`Preview ${previewMediaState.activeIndex + 1}`}
                className="max-h-[65vh] w-auto object-contain"
              />
              {previewMediaState.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewMediaState((prev) =>
                        prev
                          ? {
                              ...prev,
                              activeIndex: (prev.activeIndex - 1 + prev.images.length) % prev.images.length,
                            }
                          : null
                      )
                    }
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-slate-950/60 hover:bg-slate-950/85 text-white cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewMediaState((prev) =>
                        prev
                          ? {
                              ...prev,
                              activeIndex: (prev.activeIndex + 1) % prev.images.length,
                            }
                          : null
                      )
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-slate-950/60 hover:bg-slate-950/85 text-white cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {previewMediaState.images.length > 1 && (
              <div className="flex items-center justify-center gap-2 pt-1">
                {previewMediaState.images.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setPreviewMediaState((prev) => (prev ? { ...prev, activeIndex: idx } : null))
                    }
                    className={`w-12 h-12 rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                      idx === previewMediaState.activeIndex
                        ? 'border-blue-600 ring-2 ring-blue-500/30'
                        : 'border-slate-200 dark:border-slate-700 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={src} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
