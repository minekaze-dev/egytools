import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { CustomerWithCalculations } from '../types/customer';
import { formatRupiah } from '../helpers/currency';
import { parseTanggalPasang } from '../helpers/dateFormatter';
import { TrendingUp } from 'lucide-react';

interface RevenueChartProps {
  customers: CustomerWithCalculations[];
}

export const RevenueChart: React.FC<RevenueChartProps> = ({ customers }) => {
  // Group data by Month for Revenue & Commission Trend
  const monthlyData = useMemo(() => {
    const monthNamesIndo = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
    ];

    const currentYear = new Date().getFullYear();
    const yearSet = new Set<number>([currentYear]);
    customers.forEach((c) => {
      const parsed = parseTanggalPasang(c.tanggalPasang);
      if (parsed) {
        yearSet.add(parsed.year);
      }
    });

    const monthMap: Record<
      string,
      { monthName: string; yearNum: number; monthNum: number; gross: number; netRevenue: number; komisi: number; closing: number }
    > = {};

    // Initialize all 12 months for all active years in dataset + current year
    Array.from(yearSet).forEach((y) => {
      for (let m = 0; m < 12; m++) {
        const key = `${monthNamesIndo[m]} ${y}`;
        monthMap[key] = {
          monthName: key,
          yearNum: y,
          monthNum: m,
          gross: 0,
          netRevenue: 0,
          komisi: 0,
          closing: 0,
        };
      }
    });

    customers.forEach((c) => {
      const parsed = parseTanggalPasang(c.tanggalPasang);
      if (!parsed) return;
      const key = `${monthNamesIndo[parsed.monthIndex]} ${parsed.year}`;

      if (!monthMap[key]) {
        monthMap[key] = {
          monthName: key,
          yearNum: parsed.year,
          monthNum: parsed.monthIndex,
          gross: 0,
          netRevenue: 0,
          komisi: 0,
          closing: 0,
        };
      }

      if (c.status === 'Aktif') {
        monthMap[key].gross += c.grossContract;
        monthMap[key].netRevenue += c.monthlyNetRevenue;
        monthMap[key].komisi += c.estimasiKomisi;
        monthMap[key].closing += 1;
      }
    });

    return Object.values(monthMap).sort((a, b) => {
      if (a.yearNum !== b.yearNum) return a.yearNum - b.yearNum;
      return a.monthNum - b.monthNum;
    });
  }, [customers]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs h-full flex flex-col justify-between"
    >
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/70">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Tren Net Revenue &amp; Komisi
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Perkembangan Net Revenue &amp; Komisi per Bulan
            </p>
          </div>
        </div>
      </div>

      <div className="h-[280px] sm:h-[325px] w-full pt-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: 15, bottom: 0 }}>
            <defs>
              <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorKomisi" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="monthName"
              tick={{ fontSize: 12, fontWeight: 600 }}
              stroke="#94A3B8"
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fontWeight: 600 }}
              stroke="#94A3B8"
              tickLine={false}
              tickFormatter={(v) => `Rp${(v / 1000000).toFixed(1)}M`}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-slate-900/95 text-white text-xs p-3 rounded-xl shadow-2xl border border-slate-700/80 space-y-1 font-mono backdrop-blur-xs">
                      <div className="font-bold border-b border-slate-700 pb-1">{label}</div>
                      <div className="text-emerald-400 font-semibold">
                        Net Revenue: {formatRupiah(payload[0].value as number)}
                      </div>
                      <div className="text-indigo-400 font-semibold">
                        Komisi: {formatRupiah(payload[1].value as number)}
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="netRevenue"
              name="Net Revenue"
              stroke="#10B981"
              fillOpacity={1}
              fill="url(#colorNet)"
              strokeWidth={2.5}
            />
            <Area
              type="monotone"
              dataKey="komisi"
              name="Komisi Sales"
              stroke="#6366F1"
              fillOpacity={1}
              fill="url(#colorKomisi)"
              strokeWidth={2.5}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};
