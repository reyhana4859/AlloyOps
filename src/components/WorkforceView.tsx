import { useMemo, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import {
  DEPARTMENT_MAP,
  DEPARTMENTS,
  DepartmentId,
  ProductionLog,
  SHIFT_LABELS,
} from '../types/production';
import {
  formatDDMMYYYY,
  formatNumber,
  getEntryEffectiveWeightKg,
  normalizeWorkerName,
} from '../lib/utils';
import { exportRowsToCSV } from '../lib/exportUtils';

interface WorkforceViewProps {
  logs: ProductionLog[];
}

interface WorkerSummary {
  name: string;
  primaryDept: DepartmentId;
  deptHours: Map<DepartmentId, number>;
  totalHours: number;
  dayHours: number;
  otHours: number;
  totalWeightKg: number;
  weldingRmt: number;
  holesQty: number;
  dates: string[];
  leaveCount: number;
  entries: ProductionLog[];
}

export function WorkforceView({ logs }: WorkforceViewProps) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<'ALL' | DepartmentId>('ALL');
  const [sortBy, setSortBy] = useState<'hours' | 'weight' | 'name'>('hours');
  const [selectedWorker, setSelectedWorker] = useState<string | null>(null);

  const workers = useMemo(() => {
    const map = new Map<string, WorkerSummary>();

    for (const l of logs) {
      if (l.isNoWork) continue;
      const name = normalizeWorkerName(l.workerName);
      if (!name || name === 'TEAM (SHARED)') continue;

      if (!map.has(name)) {
        map.set(name, {
          name,
          primaryDept: l.department,
          deptHours: new Map(),
          totalHours: 0,
          dayHours: 0,
          otHours: 0,
          totalWeightKg: 0,
          weldingRmt: 0,
          holesQty: 0,
          dates: [],
          leaveCount: 0,
          entries: [],
        });
      }
      const w = map.get(name)!;
      w.entries.push(l);
      w.totalHours += l.hours || 0;
      if (l.shift === 'AFTER_6PM' || l.shift === 'NIGHT') w.otHours += l.hours || 0;
      else w.dayHours += l.hours || 0;
      w.deptHours.set(l.department, (w.deptHours.get(l.department) || 0) + (l.hours || 0));
      w.totalWeightKg += getEntryEffectiveWeightKg(l);
      if (l.department === 'welding') w.weldingRmt += l.rmt || 0;
      if (l.department === 'drilling') w.holesQty += l.holesQty || 0;
      if (!w.dates.includes(l.date)) w.dates.push(l.date);
      if ((l.remarks || '').toUpperCase().includes('LEAVE')) w.leaveCount += 1;
    }

    for (const w of map.values()) {
      let topDept: DepartmentId = w.primaryDept;
      let maxH = -1;
      for (const [d, h] of w.deptHours.entries()) {
        if (h > maxH) {
          maxH = h;
          topDept = d;
        }
      }
      w.primaryDept = topDept;
    }

    return Array.from(map.values());
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workers
      .filter((w) => (deptFilter === 'ALL' ? true : w.primaryDept === deptFilter || w.deptHours.has(deptFilter)))
      .filter((w) => (!q ? true : w.name.toLowerCase().includes(q)))
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'weight') return b.totalWeightKg - a.totalWeightKg;
        return b.totalHours - a.totalHours;
      });
  }, [workers, deptFilter, search, sortBy]);

  const activeWorker = workers.find((w) => w.name === selectedWorker) || null;

  const handleExport = () => {
    const rows = filtered.map((w, i) => ({
      SL: i + 1,
      WorkerName: w.name,
      PrimaryDepartment: DEPARTMENT_MAP[w.primaryDept].label,
      DaysActive: w.dates.length,
      RegularHours: Math.round(w.dayHours * 100) / 100,
      OT_NightHours: Math.round(w.otHours * 100) / 100,
      TotalHours: Math.round(w.totalHours * 100) / 100,
      OutputWeightKg: Math.round(w.totalWeightKg * 100) / 100,
      WeldingRMT: Math.round(w.weldingRmt * 100) / 100,
      HolesDrilled: w.holesQty,
      LeaveFlags: w.leaveCount,
    }));
    exportRowsToCSV(rows, `SSBS_Workforce_Timesheet`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Workforce & Attendance
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {workers.length} operators, fitters, welders & helpers aggregated from daily shift logs
          </p>
        </div>
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" /> Export Payroll CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search worker name..."
            className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value as 'ALL' | DepartmentId)}
          className="h-9 px-3 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
        >
          <option value="ALL">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'hours' | 'weight' | 'name')}
          className="h-9 px-3 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
        >
          <option value="hours">Sort: Total Hours</option>
          <option value="weight">Sort: Weight Handled</option>
          <option value="name">Sort: Name (A–Z)</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-4 w-10">#</th>
                <th className="py-2.5 px-3">Worker Name</th>
                <th className="py-2.5 px-3">Primary Dept</th>
                <th className="py-2.5 px-3 text-right">Days</th>
                <th className="py-2.5 px-3 text-right">Day Hrs</th>
                <th className="py-2.5 px-3 text-right">Night / OT</th>
                <th className="py-2.5 px-3 text-right">Total Hrs</th>
                <th className="py-2.5 px-3 text-right">Weight (kg)</th>
                <th className="py-2.5 px-3 text-right">RMT / Holes</th>
                <th className="py-2.5 px-4 text-center">Leave</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((w, i) => (
                <tr
                  key={w.name}
                  onClick={() => setSelectedWorker(w.name)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-400 tabular-nums">
                    {i + 1}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">
                    {w.name}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-400">
                    {DEPARTMENT_MAP[w.primaryDept].label}
                    {w.deptHours.size > 1 ? ` (+${w.deptHours.size - 1})` : ''}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {w.dates.length}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {formatNumber(w.dayHours, 1)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400">
                    {w.otHours > 0 ? formatNumber(w.otHours, 1) : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatNumber(w.totalHours, 1)} h
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {w.totalWeightKg > 0 ? formatNumber(w.totalWeightKg, 1) : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {w.weldingRmt > 0
                      ? `${formatNumber(w.weldingRmt, 1)} RMT`
                      : w.holesQty > 0
                        ? `${w.holesQty} holes`
                        : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-center text-xs">
                    {w.leaveCount > 0 ? (
                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                        {w.leaveCount} flag{w.leaveCount > 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Worker Timesheet Drawer */}
      {activeWorker && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 h-full border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl">
            <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                  {activeWorker.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {DEPARTMENT_MAP[activeWorker.primaryDept].label} ·{' '}
                  {formatNumber(activeWorker.totalHours, 1)} total hrs across{' '}
                  {activeWorker.dates.length} days
                </p>
              </div>
              <button
                onClick={() => setSelectedWorker(null)}
                className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-md">
                  <div className="text-[11px] text-slate-500">Regular Hrs</div>
                  <div className="font-mono font-bold text-sm tabular-nums mt-0.5">
                    {formatNumber(activeWorker.dayHours, 1)} h
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-md">
                  <div className="text-[11px] text-slate-500">Night / OT</div>
                  <div className="font-mono font-bold text-sm text-blue-700 dark:text-blue-400 tabular-nums mt-0.5">
                    {formatNumber(activeWorker.otHours, 1)} h
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-md">
                  <div className="text-[11px] text-slate-500">Weight Output</div>
                  <div className="font-mono font-bold text-sm tabular-nums mt-0.5">
                    {formatNumber(activeWorker.totalWeightKg, 1)} kg
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                {activeWorker.entries.map((l) => (
                  <div
                    key={l.id}
                    className="px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatDDMMYYYY(l.date)} · {SHIFT_LABELS[l.shift]} ·{' '}
                        {DEPARTMENT_MAP[l.department].shortLabel}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                        {l.project || '—'} · {l.drawingNo || l.partMarkNo || l.description || l.pageNo || 'Shift task'}
                        {l.remarks ? ` · ${l.remarks}` : ''}
                      </div>
                    </div>
                    <div className="text-right font-mono shrink-0 tabular-nums">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatNumber(l.hours, 1)} h
                      </div>
                      <div className="text-[11px] text-slate-400">{l.shiftTiming || ''}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
