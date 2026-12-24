import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight, Plus } from 'lucide-react';
import {
  COMPANY_INFO,
  DEPARTMENT_MAP,
  DEPARTMENTS,
  DepartmentId,
  FaultLog,
  ProductionLog,
} from '../types/production';
import {
  formatMT,
  formatNumber,
  formatShortDate,
  getEntryEffectiveWeightKg,
  normalizeProjectName,
} from '../lib/utils';

interface DashboardViewProps {
  logs: ProductionLog[];
  faults: FaultLog[];
  selectedDate: string;
  availableDates: string[];
  onSelectDate: (d: string) => void;
  onOpenDepartment: (dept: DepartmentId) => void;
  onOpenFaults: () => void;
  onAddEntry: (dept: DepartmentId) => void;
  isDark: boolean;
}

const CHART_COLORS = [
  '#1D4ED8',
  '#0F766E',
  '#EA580C',
  '#4338CA',
  '#15803D',
  '#B45309',
  '#64748B',
  '#0284C7',
];

export function DashboardView({
  logs,
  faults,
  selectedDate,
  availableDates,
  onSelectDate,
  onOpenDepartment,
  onOpenFaults,
  onAddEntry,
  isDark,
}: DashboardViewProps) {
  const activeLogs = useMemo(() => logs.filter((l) => !l.isNoWork), [logs]);

  const kpis = useMemo(() => {
    let totalWeightKg = 0;
    let cncPlateKg = 0;
    let cncJobKg = 0;
    let cncPlates = 0;
    let weldingRmt = 0;
    let weldingKg = 0;
    let drillingHoles = 0;
    let drillingPlates = 0;
    let totalHours = 0;
    let otHours = 0;

    for (const l of activeLogs) {
      totalWeightKg += getEntryEffectiveWeightKg(l);
      totalHours += l.hours || 0;
      if (l.shift === 'AFTER_6PM' || l.shift === 'NIGHT') otHours += l.hours || 0;
      if (l.department === 'cnc') {
        cncPlateKg += l.plateWeightKg || 0;
        cncJobKg += l.jobWeightKg || 0;
        cncPlates += l.plateNos || 0;
      }
      if (l.department === 'welding') {
        weldingRmt += l.rmt || 0;
        weldingKg += l.weightKg || 0;
      }
      if (l.department === 'drilling') {
        drillingHoles += l.holesQty || 0;
        drillingPlates += l.qty || 0;
      }
    }

    const cncYield = cncPlateKg > 0 ? (cncJobKg / cncPlateKg) * 100 : 0;
    const cncScrapKg = Math.max(0, cncPlateKg - cncJobKg);
    const activeFaults = faults.filter(
      (f) =>
        f.status !== 'Resolved' &&
        (selectedDate === 'ALL' || f.date === selectedDate)
    ).length;

    const totalDowntimeMin = faults
      .filter((f) => selectedDate === 'ALL' || f.date === selectedDate)
      .reduce((s, f) => s + (f.downtimeMinutes || 0), 0);

    return {
      totalWeightKg,
      cncPlateKg,
      cncJobKg,
      cncPlates,
      cncYield,
      cncScrapKg,
      weldingRmt,
      weldingKg,
      drillingHoles,
      drillingPlates,
      totalHours,
      otHours,
      activeFaults,
      totalDowntimeMin,
    };
  }, [activeLogs, faults, selectedDate]);

  // Daily output chart (uses all dates from filtered logs)
  const dailyData = useMemo(() => {
    const map = new Map<
      string,
      { date: string; cnc: number; fitup: number; ptw: number; welding: number; cleaning: number }
    >();
    for (const d of availableDates) {
      map.set(d, {
        date: formatShortDate(d).replace(/ \d{4}$/, ''),
        cnc: 0,
        fitup: 0,
        ptw: 0,
        welding: 0,
        cleaning: 0,
      });
    }
    for (const l of activeLogs) {
      if (!map.has(l.date)) {
        map.set(l.date, {
          date: formatShortDate(l.date).replace(/ \d{4}$/, ''),
          cnc: 0,
          fitup: 0,
          ptw: 0,
          welding: 0,
          cleaning: 0,
        });
      }
      const row = map.get(l.date)!;
      const wt = getEntryEffectiveWeightKg(l);
      if (l.department === 'cnc') row.cnc += wt;
      if (l.department === 'fitup') row.fitup += wt;
      if (l.department === 'ptw') row.ptw += wt;
      if (l.department === 'welding') row.welding += wt;
      if (l.department === 'cleaning') row.cleaning += wt;
    }
    return Array.from(map.values()).map((r) => ({
      ...r,
      cnc: Math.round(r.cnc),
      fitup: Math.round(r.fitup),
      ptw: Math.round(r.ptw),
      welding: Math.round(r.welding),
      cleaning: Math.round(r.cleaning),
    }));
  }, [activeLogs, availableDates]);

  const deptHoursData = useMemo(() => {
    return DEPARTMENTS.map((d) => {
      const hours = activeLogs
        .filter((l) => l.department === d.id)
        .reduce((s, l) => s + (l.hours || 0), 0);
      return {
        id: d.id,
        name: d.shortLabel,
        hours: Math.round(hours * 10) / 10,
      };
    })
      .filter((x) => x.hours > 0)
      .sort((a, b) => b.hours - a.hours);
  }, [activeLogs]);

  const projectData = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of activeLogs) {
      const proj = normalizeProjectName(l.project);
      if (!proj || proj === 'GENERAL' || proj === 'SETTING WORK') continue;
      const wt = getEntryEffectiveWeightKg(l);
      if (wt <= 0) continue;
      map.set(proj, (map.get(proj) || 0) + wt);
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [activeLogs]);

  const deptSnapshot = useMemo(() => {
    return DEPARTMENTS.map((d) => {
      const rows = activeLogs.filter((l) => l.department === d.id);
      const wt = rows.reduce((s, l) => s + getEntryEffectiveWeightKg(l), 0);
      const hrs = rows.reduce((s, l) => s + (l.hours || 0), 0);
      const faultsInDept = rows.filter((l) => l.hasFault).length;
      return { ...d, rowCount: rows.length, wt, hrs, faultsInDept };
    });
  }, [activeLogs]);

  const axisColor = isDark ? '#94A3B8' : '#475569';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    border: `1px solid ${isDark ? '#334155' : '#CBD5E1'}`,
    borderRadius: '6px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#0F172A',
  };

  const recentFaults = faults
    .filter((f) => selectedDate === 'ALL' || f.date === selectedDate)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Date Strip & Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Production Control Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {selectedDate === 'ALL'
              ? `${availableDates.length} reporting days`
              : formatShortDate(selectedDate)}{' '}
            · {activeLogs.length} active entries across 11 shop-floor departments
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-md">
            <button
              onClick={() => onSelectDate('ALL')}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                selectedDate === 'ALL'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All Days
            </button>
            {availableDates.slice(-4).map((d) => (
              <button
                key={d}
                onClick={() => onSelectDate(d)}
                className={`px-3 py-1.5 text-xs font-semibold rounded font-mono transition-colors cursor-pointer whitespace-nowrap ${
                  selectedDate === d
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {d.slice(8, 10)}/{d.slice(5, 7)}
              </button>
            ))}
          </div>
          <button
            onClick={() => onAddEntry('cnc')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Log Production
          </button>
        </div>
      </div>

      {/* KPI Strip — single clean horizontal row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Output</p>
          <p className="font-mono text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {formatMT(kpis.totalWeightKg)}
          </p>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {formatNumber(kpis.totalWeightKg, 0)} kg gross
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">CNC Yield</p>
          <p className="font-mono text-xl font-semibold text-blue-700 dark:text-blue-400 mt-1 tabular-nums">
            {kpis.cncYield.toFixed(1)}%
          </p>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {kpis.cncPlates} plates · {formatNumber(kpis.cncScrapKg, 0)} kg scrap
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Welding Output</p>
          <p className="font-mono text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {formatNumber(kpis.weldingRmt, 0)} RMT
          </p>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {formatMT(kpis.weldingKg)} fabricated
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Drilling & Punch</p>
          <p className="font-mono text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {formatNumber(kpis.drillingHoles)}
          </p>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            holes · {kpis.drillingPlates} plates
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Man-Hours</p>
          <p className="font-mono text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {formatNumber(kpis.totalHours, 1)} h
          </p>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {formatNumber(kpis.otHours, 1)} h night / OT
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Faults</p>
          <p
            className={`font-mono text-xl font-semibold mt-1 tabular-nums ${
              kpis.activeFaults > 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {kpis.activeFaults}
          </p>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {kpis.totalDowntimeMin} min downtime logged
          </p>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                Daily Tonnage by Stage (kg)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                CNC job weight, PTW, Fitup, Welding & Cleaning output
              </p>
            </div>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="date" tick={{ fill: axisColor, fontSize: 12 }} axisLine={{ stroke: gridColor }} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="cnc" name="CNC Cutting" fill="#1D4ED8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="ptw" name="PTW Machine" fill="#0284C7" radius={[3, 3, 0, 0]} />
                <Bar dataKey="fitup" name="Fitup" fill="#0F766E" radius={[3, 3, 0, 0]} />
                <Bar dataKey="welding" name="Welding" fill="#EA580C" radius={[3, 3, 0, 0]} />
                <Bar dataKey="cleaning" name="Cleaning" fill="#15803D" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              Project Output Share (kg)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Top active steel packages by weight
            </p>
          </div>
          {projectData.length === 0 ? (
            <div className="h-[270px] flex items-center justify-center text-sm text-slate-400">
              No project weight data for this filter.
            </div>
          ) : (
            <div className="h-[270px] w-full flex flex-col">
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={projectData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {projectData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2 text-xs">
                {projectData.slice(0, 6).map((p, i) => (
                  <div key={p.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate text-slate-700 dark:text-slate-300">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                      />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {(p.value / 1000).toFixed(1)}t
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2: Man-Hours & Fault Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              Man-Hours by Department
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Labor allocation across active SSBS shop-floor bays
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={deptHoursData}
                layout="vertical"
                margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fill: axisColor, fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={68}
                  tick={{ fill: axisColor, fontSize: 12 }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="hours" name="Hours" fill="#334155" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fault & Downtime Summary */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Fault & Downtime Log
            </h2>
            <button
              onClick={onOpenFaults}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Manage all
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {recentFaults.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No faults logged for this date.</p>
            ) : (
              recentFaults.map((f) => (
                <div key={f.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {f.issueTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {formatShortDate(f.date)} · {DEPARTMENT_MAP[f.department].shortLabel} ·{' '}
                      <span
                        className={
                          f.status === 'Resolved'
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : f.severity === 'Critical'
                              ? 'text-red-700 dark:text-red-400 font-medium'
                              : 'text-amber-700 dark:text-amber-400 font-medium'
                        }
                      >
                        {f.status}
                      </span>
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0 tabular-nums">
                    {f.downtimeMinutes}m
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* All 11 Department Quick Matrix */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
            Shop-Floor Department Summary (11 Sheets)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click any department to open its full daily log
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-5">Department</th>
                <th className="py-2.5 px-4 text-right">Records</th>
                <th className="py-2.5 px-4 text-right">Output Weight</th>
                <th className="py-2.5 px-4 text-right">Man-Hours</th>
                <th className="py-2.5 px-4 text-center">Flags</th>
                <th className="py-2.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {deptSnapshot.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => onOpenDepartment(d.id)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <td className="py-2.5 px-5">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {d.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {d.description}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {d.rowCount === 0 ? 'No work' : d.rowCount}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {d.wt > 0 ? `${formatNumber(d.wt, 1)} kg` : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {d.hrs > 0 ? `${formatNumber(d.hrs, 1)} h` : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-center text-xs">
                    {d.faultsInDept > 0 ? (
                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                        {d.faultsInDept} fault{d.faultsInDept > 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="text-slate-400">Nominal</span>
                    )}
                  </td>
                  <td className="py-2.5 px-5 text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
                      Open <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subtle Facility Footer Banner */}
      <div className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 h-40">
        <img
          src="/src/assets/images/ssbs_factory_bay_1798124908496.jpg"
          alt="Starlit Steel Building Solutions fabrication bay"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/30 flex items-center justify-between px-6">
          <div className="max-w-xl text-white">
            <p className="text-xs font-medium text-blue-300">
              {COMPANY_INFO.experienceYears} Years of Pre-Engineered Building Expertise · Est.{' '}
              {COMPANY_INFO.established}
            </p>
            <h3 className="font-display text-lg font-bold mt-1">{COMPANY_INFO.name}</h3>
            <p className="text-xs text-slate-300 mt-1">{COMPANY_INFO.address}</p>
          </div>
          <div className="hidden md:block text-right text-xs text-slate-200 font-mono">
            <div>{COMPANY_INFO.phones[0]}</div>
            <div className="text-slate-300 mt-0.5">{COMPANY_INFO.email}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
