import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DEPARTMENT_MAP,
  DepartmentId,
  ProductionLog,
  SHIFT_LABELS,
  ShiftType,
} from '../types/production';
import {
  formatDDMMYYYY,
  formatNumber,
  formatShortDate,
} from '../lib/utils';
import { exportRowsToCSV } from '../lib/exportUtils';

interface DepartmentLogViewProps {
  department: DepartmentId;
  logs: ProductionLog[];
  availableDates: string[];
  selectedDate: string;
  onSelectDate: (d: string) => void;
  onAddEntry: (dept: DepartmentId) => void;
  onEditEntry: (entry: ProductionLog) => void;
  onDuplicateEntry: (entry: ProductionLog) => void;
  onDeleteEntry: (id: string) => void;
  onMarkNoWork: (dept: DepartmentId, date: string, shift: ShiftType) => void;
}

export function DepartmentLogView({
  department,
  logs,
  availableDates,
  selectedDate,
  onSelectDate,
  onAddEntry,
  onEditEntry,
  onDuplicateEntry,
  onDeleteEntry,
  onMarkNoWork,
}: DepartmentLogViewProps) {
  const [search, setSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState<'ALL' | ShiftType>('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [onlyFaults, setOnlyFaults] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const meta = DEPARTMENT_MAP[department];

  const deptLogsAll = useMemo(
    () => logs.filter((l) => l.department === department),
    [logs, department]
  );

  const projectsInDept = useMemo(() => {
    const s = new Set<string>();
    for (const l of deptLogsAll) if (l.project) s.add(l.project);
    return Array.from(s).sort();
  }, [deptLogsAll]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deptLogsAll
      .filter((l) => (selectedDate === 'ALL' ? true : l.date === selectedDate))
      .filter((l) => (shiftFilter === 'ALL' ? true : l.shift === shiftFilter))
      .filter((l) => (projectFilter === 'ALL' ? true : l.project === projectFilter))
      .filter((l) => (onlyFaults ? l.hasFault : true))
      .filter((l) => {
        if (!q) return true;
        return [
          l.workerName,
          l.project,
          l.description,
          l.drawingNo,
          l.partMarkNo,
          l.plateSize,
          l.pageNo,
          l.siteName,
          l.remarks,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (a.date === b.date ? 0 : b.date.localeCompare(a.date)));
  }, [deptLogsAll, selectedDate, shiftFilter, projectFilter, onlyFaults, search]);

  const totals = useMemo(() => {
    let qty = 0;
    let weightKg = 0;
    let plateNos = 0;
    let plateWeightKg = 0;
    let jobWeightKg = 0;
    let rmt = 0;
    let holesQty = 0;
    let hours = 0;

    for (const l of filtered) {
      if (l.isNoWork) continue;
      qty += l.qty || 0;
      weightKg += l.weightKg || 0;
      plateNos += l.plateNos || 0;
      plateWeightKg += l.plateWeightKg || 0;
      jobWeightKg += l.jobWeightKg || 0;
      rmt += l.rmt || 0;
      holesQty += l.holesQty || 0;
      hours += l.hours || 0;
    }

    const yieldPct = plateWeightKg > 0 ? (jobWeightKg / plateWeightKg) * 100 : 0;
    const scrapKg = Math.max(0, plateWeightKg - jobWeightKg);

    return { qty, weightKg, plateNos, plateWeightKg, jobWeightKg, rmt, holesQty, hours, yieldPct, scrapKg };
  }, [filtered]);

  const handleExportCsv = () => {
    const rows = filtered.map((l, idx) => ({
      SL: idx + 1,
      Date: formatDDMMYYYY(l.date),
      Shift: SHIFT_LABELS[l.shift],
      Section: l.subType || meta.label,
      Name: l.workerName,
      Project: l.project,
      ...(department === 'cnc'
        ? {
            PageNo: l.pageNo || '',
            LengthMm: l.lengthMm || 0,
            WidthMm: l.widthMm || 0,
            ThickMm: l.thickMm || 0,
            PlateNos: l.plateNos || 0,
            PlateWeightKg: l.plateWeightKg || 0,
            JobWeightKg: l.jobWeightKg || 0,
            RunningTime: l.runningTime || '',
          }
        : department === 'drilling'
          ? {
              PartMark: l.partMarkNo || '',
              PlateSize: l.plateSize || '',
              PlateQty: l.qty || 0,
              HolesPerPlate: l.holesPerPlate || 0,
              HolesQty: l.holesQty || 0,
              WeightKg: l.weightKg || 0,
            }
          : department === 'welding'
            ? {
                Description: l.description || '',
                DrawingNo: l.drawingNo || '',
                Qty: l.qty || 0,
                WeightKg: l.weightKg || 0,
                RMT: l.rmt || 0,
              }
            : {
                Description: l.description || l.siteName || '',
                DrawingNo: l.drawingNo || '',
                Qty: l.qty || 0,
                WeightKg: l.weightKg || 0,
              }),
      ShiftTiming: l.shiftTiming || '',
      Hours: l.hours,
      Remarks: l.remarks,
    }));
    exportRowsToCSV(rows, `SSBS_${meta.code}_${selectedDate}`);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {meta.label}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {meta.reportTitle} · {filtered.length} rows shown
            {department === 'cnc' && totals.plateWeightKg > 0
              ? ` · Yield ${totals.yieldPct.toFixed(1)}% · Scrap ${formatNumber(totals.scrapKg, 0)} kg`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          {selectedDate !== 'ALL' && (
            <button
              onClick={() =>
                onMarkNoWork(department, selectedDate, shiftFilter === 'ALL' ? 'DAY' : shiftFilter)
              }
              className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Mark No Work
            </button>
          )}
          <button
            onClick={() => onAddEntry(department)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add {meta.shortLabel} Row
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search worker, drawing, part mark, project, remarks..."
            className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <select
          value={selectedDate}
          onChange={(e) => onSelectDate(e.target.value)}
          className="h-9 px-3 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
        >
          <option value="ALL">All Dates ({availableDates.length})</option>
          {availableDates.map((d) => (
            <option key={d} value={d}>
              {formatShortDate(d)}
            </option>
          ))}
        </select>

        <select
          value={shiftFilter}
          onChange={(e) => setShiftFilter(e.target.value as 'ALL' | ShiftType)}
          className="h-9 px-3 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
        >
          <option value="ALL">All Shifts</option>
          {(Object.keys(SHIFT_LABELS) as ShiftType[]).map((s) => (
            <option key={s} value={s}>
              {SHIFT_LABELS[s]}
            </option>
          ))}
        </select>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="h-9 px-3 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
        >
          <option value="ALL">All Projects</option>
          {projectsInDept.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setOnlyFaults((v) => !v)}
          className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
            onlyFaults
              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-400'
              : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" /> Faults Only
        </button>
      </div>

      {/* Spreadsheet Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-3 w-10">#</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Date / Shift</th>
                <th className="py-2.5 px-3 whitespace-nowrap">
                  {department === 'cnc' ? 'Operator / Helper' : department === 'welding' ? 'Welder' : department === 'fitup' ? 'Fitter' : 'Name'}
                </th>

                {department === 'cnc' && (
                  <>
                    <th className="py-2.5 px-3">Page</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">L × W × T (mm)</th>
                    <th className="py-2.5 px-3 text-right">Plates</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Plate Wt (kg)</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Job Wt (kg)</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Yield %</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Run Time</th>
                  </>
                )}

                {department === 'drilling' && (
                  <>
                    <th className="py-2.5 px-3 whitespace-nowrap">Part Mark</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Plate Size</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Holes/Pc</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Total Holes</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Wt (kg)</th>
                  </>
                )}

                {(department === 'welding' ||
                  department === 'fitup' ||
                  department === 'ptw' ||
                  department === 'cleaning' ||
                  department === 'purlin') && (
                  <>
                    <th className="py-2.5 px-3">Section / Desc</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Drawing No</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Wt (kg)</th>
                    {department === 'welding' && <th className="py-2.5 px-3 text-right">RMT</th>}
                  </>
                )}

                {department === 'lathe' && (
                  <>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                  </>
                )}

                {(department === 'maintenance' || department === 'site') && (
                  <th className="py-2.5 px-3 whitespace-nowrap">Site Name</th>
                )}

                <th className="py-2.5 px-3 whitespace-nowrap">Project</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Timing</th>
                <th className="py-2.5 px-3 text-right">Hrs</th>
                <th className="py-2.5 px-3 min-w-[160px]">Remarks</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap no-print">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={16} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <p className="font-medium">No entries match your current filter.</p>
                    <button
                      onClick={() => onAddEntry(department)}
                      className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Log First Entry
                    </button>
                  </td>
                </tr>
              ) : (
                filtered.map((l, idx) => {
                  const yieldPct =
                    department === 'cnc' && l.plateWeightKg && l.jobWeightKg
                      ? (l.jobWeightKg / l.plateWeightKg) * 100
                      : 0;
                  return (
                    <tr
                      key={l.id}
                      className={`hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors ${
                        l.isNoWork
                          ? 'bg-slate-50/70 dark:bg-slate-800/25 text-slate-400 italic'
                          : l.hasFault
                            ? 'bg-amber-50/60 dark:bg-amber-950/20'
                            : ''
                      }`}
                    >
                      <td className="py-2 px-3 font-mono text-xs text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <div className="font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatDDMMYYYY(l.date)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {SHIFT_LABELS[l.shift]}
                        </div>
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {l.isNoWork ? '—' : l.workerName || 'TEAM (SHARED)'}
                      </td>

                      {department === 'cnc' && (
                        <>
                          <td className="py-2 px-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                            {l.pageNo || '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap text-slate-700 dark:text-slate-300">
                            {l.lengthMm ? `${l.lengthMm}×${l.widthMm}×${l.thickMm}` : '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {l.plateNos || 0}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatNumber(l.plateWeightKg, 0)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatNumber(l.jobWeightKg, 0)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                            {yieldPct > 0 ? `${yieldPct.toFixed(1)}%` : '—'}
                          </td>
                          <td className="py-2 px-3 font-mono text-xs whitespace-nowrap text-slate-600 dark:text-slate-400">
                            {l.runningTime || '—'}
                          </td>
                        </>
                      )}

                      {department === 'drilling' && (
                        <>
                          <td className="py-2 px-3 font-mono font-medium text-slate-900 dark:text-slate-100">
                            {l.partMarkNo || '—'}
                          </td>
                          <td className="py-2 px-3 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {l.plateSize || '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {l.qty || 0}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {l.holesPerPlate || 0}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {l.holesQty || 0}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {l.weightKg ? formatNumber(l.weightKg, 2) : '—'}
                          </td>
                        </>
                      )}

                      {(department === 'welding' ||
                        department === 'fitup' ||
                        department === 'ptw' ||
                        department === 'cleaning' ||
                        department === 'purlin') && (
                        <>
                          <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                            <div>{l.description || '—'}</div>
                            {l.subType && l.subType !== meta.label && (
                              <div className="text-[11px] text-slate-400">{l.subType}</div>
                            )}
                          </td>
                          <td className="py-2 px-3 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {l.drawingNo || '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {l.qty || 0}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {l.weightKg ? formatNumber(l.weightKg, 2) : '—'}
                          </td>
                          {department === 'welding' && (
                            <td className="py-2 px-3 text-right font-mono font-semibold text-orange-700 dark:text-orange-400 tabular-nums">
                              {l.rmt ? formatNumber(l.rmt, 2) : '—'}
                            </td>
                          )}
                        </>
                      )}

                      {department === 'lathe' && (
                        <>
                          <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                            {l.description || '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {l.qty || 0}
                          </td>
                        </>
                      )}

                      {(department === 'maintenance' || department === 'site') && (
                        <td className="py-2 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {l.siteName || '—'}
                        </td>
                      )}

                      <td className="py-2 px-3 font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap text-xs">
                        {l.project || '—'}
                      </td>
                      <td className="py-2 px-3 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {l.shiftTiming || '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {l.hours ? formatNumber(l.hours, 1) : '0'}
                      </td>
                      <td className="py-2 px-3 text-xs">
                        {l.hasFault ? (
                          <span className="font-semibold text-amber-800 dark:text-amber-300">
                            Fault · {l.remarks}
                          </span>
                        ) : (
                          <span className="text-slate-600 dark:text-slate-400">
                            {l.remarks || '—'}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap no-print">
                        {confirmDeleteId === l.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                onDeleteEntry(l.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-red-700 hover:bg-red-800 rounded cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-0.5">
                            <button
                              onClick={() => onEditEntry(l)}
                              title="Edit entry"
                              className="p-1.5 text-slate-500 hover:text-blue-700 dark:hover:text-blue-400 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDuplicateEntry(l)}
                              title="Duplicate entry"
                              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(l.id)}
                              title="Delete entry"
                              className="p-1.5 text-slate-500 hover:text-red-700 dark:hover:text-red-400 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Auto-Summed Totals Footer */}
            {filtered.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100 dark:bg-slate-800 font-semibold text-xs text-slate-900 dark:text-slate-100 border-t-2 border-slate-300 dark:border-slate-700">
                  <td colSpan={3} className="py-2.5 px-3">
                    TOTAL ({filtered.filter((l) => !l.isNoWork).length} active rows)
                  </td>
                  {department === 'cnc' && (
                    <>
                      <td colSpan={2} className="py-2.5 px-3" />
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {totals.plateNos}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatNumber(totals.plateWeightKg, 0)} kg
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatNumber(totals.jobWeightKg, 0)} kg
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {totals.yieldPct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3" />
                    </>
                  )}
                  {department === 'drilling' && (
                    <>
                      <td colSpan={2} className="py-2.5 px-3" />
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{totals.qty}</td>
                      <td className="py-2.5 px-3" />
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {totals.holesQty}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatNumber(totals.weightKg, 2)} kg
                      </td>
                    </>
                  )}
                  {(department === 'welding' ||
                    department === 'fitup' ||
                    department === 'ptw' ||
                    department === 'cleaning' ||
                    department === 'purlin') && (
                    <>
                      <td colSpan={2} className="py-2.5 px-3" />
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{totals.qty}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatNumber(totals.weightKg, 2)} kg
                      </td>
                      {department === 'welding' && (
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatNumber(totals.rmt, 2)}
                        </td>
                      )}
                    </>
                  )}
                  {department === 'lathe' && (
                    <>
                      <td className="py-2.5 px-3" />
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{totals.qty}</td>
                    </>
                  )}
                  {(department === 'maintenance' || department === 'site') && (
                    <td className="py-2.5 px-3" />
                  )}
                  <td colSpan={2} className="py-2.5 px-3" />
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatNumber(totals.hours, 1)} h
                  </td>
                  <td colSpan={2} className="py-2.5 px-3" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
