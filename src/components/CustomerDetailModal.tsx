import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CustomerWithCalculations } from '../types/customer';
import { StatusBadge } from './StatusBadge';
import { formatRupiah } from '../helpers/currency';
import { X, FileText, Calendar, MapPin, User, ShieldCheck, Phone, Tag } from 'lucide-react';

interface CustomerDetailModalProps {
  customer: CustomerWithCalculations | null;
  onClose: () => void;
}

export const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({
  customer,
  onClose,
}) => {
  if (!customer) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          className="bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden space-y-4 p-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b pb-3.5 border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/70">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100">
                  Rincian Detail Pelanggan
                </h3>
                <p className="text-[11px] text-slate-400 font-mono">
                  ID: {customer.nomorInternet}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border border-slate-200/80 dark:border-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Customer Overview Card */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                {customer.namaPelanggan}
              </span>
              <StatusBadge status={customer.status} />
            </div>

            <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-400 text-[11px]">
              <div className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-mono">{customer.nomorHP}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{customer.area}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>Sales: {customer.sales}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-mono">Pasang: {customer.tanggalPasang}</span>
              </div>
            </div>
          </div>

          {/* Subscription & Calculations breakdown */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-blue-500" />
              Rincian Paket &amp; Perhitungan Financial Revenue
            </h4>

            <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2.5 text-xs">
              <div className="flex justify-between items-center border-b pb-2 border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">Paket ISP:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
                  {customer.packageName} ({formatRupiah(customer.packagePrice)}/bln)
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">Periode Kontrak:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {customer.periode}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">Gross Contract:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                  {formatRupiah(customer.grossContract)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">PPN (11%):</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 font-mono">
                  - {formatRupiah(customer.ppn)}
                </span>
              </div>

              <div className="flex justify-between items-center p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-900/70 font-bold text-blue-700 dark:text-blue-300">
                <span>Net Revenue:</span>
                <span className="text-[13px] font-mono">{formatRupiah(customer.monthlyNetRevenue)}</span>
              </div>
            </div>
          </div>

          {/* Tier & Commission Status */}
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/70 text-xs flex justify-between items-center">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[11px] font-semibold">
                Tier &amp; Persentase Komisi
              </span>
              <span className="font-bold text-emerald-800 dark:text-emerald-300">
                {customer.tierName === 'Tier 0' ? 'Belum Mencapai Tier' : customer.tierName} ({customer.inc1Percent}%)
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px] font-semibold">
                Estimasi Komisi Row Ini
              </span>
              <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400 block font-mono">
                {formatRupiah(customer.estimasiKomisi)}
              </span>
              {customer.status === 'Aktif' && customer.periode === 'Tahunan' && (
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 block">
                  +200.000 (Komisi Tahunan)
                </span>
              )}
            </div>
          </div>

          {customer.catatan && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
              <strong className="block text-slate-700 dark:text-slate-300 mb-0.5">Catatan:</strong>
              {customer.catatan}
            </div>
          )}

          <div className="flex justify-end pt-2 border-t border-slate-200/80 dark:border-slate-800">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
