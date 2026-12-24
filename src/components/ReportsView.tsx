import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Printer, RotateCcw, Upload } from 'lucide-react';
import {
  COMPANY_INFO,
  DEPARTMENTS,
  FaultLog,
  ProductionLog,
  ProjectRecord,
  SHIFT_LABELS,
} from '../types/production';
import {
  formatDDMMYYYY,
  formatNumber,
  formatShortDate,
  getDayName,
} from '../lib/utils';
import { exportFullExcelWorkbook, exportJsonBackup } from '../lib/exportUtils';

interface ReportsViewProps {
  logs: ProductionLog[];
  projects: ProjectRecord[];
  faults: FaultLog[];
  availableDates: string[];
  onImportBackup: (data: {
    productionLogs: ProductionLog[];
    projects: ProjectRecord[];
    faultLogs: FaultLog[];
  }) => void;
  onResetToSeed: () => void;
}

export function ReportsView({
  logs,
  projects,
  faults,
  availableDates,
  onImportBackup,
  onResetToSeed,
}: ReportsViewProps) {
  const [printDate, setPrintDate] = useState(availableDates[availableDates.length - 1] || '2026-12-16');
  const [importMessage, setImportMessage] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const dayLogs = logs.filter((l) => l.date === printDate);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.productionLogs)) {
          setImportMessage('Invalid backup JSON file: missing productionLogs array.');
          return;
        }
        onImportBackup({
          productionLogs: parsed.productionLogs,
          projects: Array.isArray(parsed.projects) ? parsed.projects : projects,
          faultLogs: Array.isArray(parsed.faultLogs) ? parsed.faultLogs : faults,
        });
        setImportMessage(`Successfully imported ${parsed.productionLogs.length} production logs.`);
      } catch {
        setImportMessage('Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Reports, Excel Export & Print
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Download official 11-sheet Excel workbooks, printable PDF daily sheets & JSON backups
          </p>
        </div>
      </div>

      {/* Export Action Grid */}
      <div className="no-print grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between gap-4">
          <div>
            <FileSpreadsheet className="w-5 h-5 text-emerald-700 dark:text-emerald-400 mb-2" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              11-Sheet Excel Workbook
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Exports Summary + all 11 department sheets + Projects + Fault Logs in native `.xlsx` format.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => exportFullExcelWorkbook(logs, projects, faults, 'SSBS_All_Production_Reports')}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer"
            >
              Export All Days (.xlsx)
            </button>
            <button
              onClick={() =>
                exportFullExcelWorkbook(
                  dayLogs,
                  projects,
                  faults.filter((f) => f.date === printDate),
                  `SSBS_Daily_${printDate}`
                )
              }
              className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md cursor-pointer"
            >
              Selected Day Only
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between gap-4">
          <div>
            <Printer className="w-5 h-5 text-blue-700 dark:text-blue-400 mb-2" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              Printable Daily PDF Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Landscape A4 report matching SSBS factory sign-off layout with Prepared By & MD signatures.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={printDate}
              onChange={(e) => setPrintDate(e.target.value)}
              className="h-9 px-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md flex-1"
            >
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {formatShortDate(d)}
                </option>
              ))}
            </select>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer whitespace-nowrap"
            >
              Print / Save PDF
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between gap-4">
          <div>
            <Download className="w-5 h-5 text-slate-700 dark:text-slate-300 mb-2" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              Backup & Restore Data
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Save a complete JSON snapshot or restore logs from another PC.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => exportJsonBackup(logs, projects, faults)}
              className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md cursor-pointer"
            >
              Backup JSON
            </button>
            <input ref={fileRef} type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Restore
            </button>
            {confirmReset ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    onResetToSeed();
                    setConfirmReset(false);
                    setImportMessage('Reset complete: restored Dec 14–16 PDF seed data.');
                  }}
                  className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-red-700 rounded cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1.5 text-[11px] text-slate-500 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md cursor-pointer"
                title="Reset to original Dec 14–16 PDF dataset"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Seed
              </button>
            )}
          </div>
          {importMessage && (
            <p className="text-xs text-blue-700 dark:text-blue-400">{importMessage}</p>
          )}
        </div>
      </div>

      {/* Live Print Preview Sheet */}
      <div className="bg-white text-slate-900 border border-slate-300 rounded-lg p-6 shadow-sm">
        <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900">
              {COMPANY_INFO.name.toUpperCase()} ({COMPANY_INFO.shortName})
            </h2>
            <p className="text-xs text-slate-600">{COMPANY_INFO.address}</p>
          </div>
          <div className="text-right font-mono">
            <div className="text-sm font-bold">
              DAILY PRODUCTION REPORT · {formatDDMMYYYY(printDate)}
            </div>
            <div className="text-xs text-slate-600">{getDayName(printDate)}</div>
          </div>
        </div>

        <div className="space-y-4">
          {DEPARTMENTS.map((dept) => {
            const rows = dayLogs.filter((l) => l.department === dept.id);
            const active = rows.filter((r) => !r.isNoWork);
            const totalHrs = active.reduce((s, r) => s + (r.hours || 0), 0);
            const totalWt = active.reduce(
              (s, r) => s + (dept.id === 'cnc' ? r.jobWeightKg || 0 : r.weightKg || 0),
              0
            );
            return (
              <div key={dept.id} className="print-avoid-break">
                <div className="flex items-center justify-between bg-slate-100 border border-slate-400 px-3 py-1 text-xs font-bold">
                  <span>{dept.reportTitle}</span>
                  <span className="font-mono">
                    {active.length === 0
                      ? 'NO WORK'
                      : `${active.length} entries · ${totalWt > 0 ? `${formatNumber(totalWt, 1)} kg · ` : ''}${formatNumber(totalHrs, 1)} hrs`}
                  </span>
                </div>
                {active.length > 0 && (
                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-left">
                        <th className="border border-slate-300 px-2 py-1 w-8">#</th>
                        <th className="border border-slate-300 px-2 py-1">Shift</th>
                        <th className="border border-slate-300 px-2 py-1">Name</th>
                        <th className="border border-slate-300 px-2 py-1">Item / Drawing / Size</th>
                        <th className="border border-slate-300 px-2 py-1 text-right">Qty</th>
                        <th className="border border-slate-300 px-2 py-1 text-right">Weight (kg)</th>
                        <th className="border border-slate-300 px-2 py-1">Project</th>
                        <th className="border border-slate-300 px-2 py-1 text-right">Hrs</th>
                        <th className="border border-slate-300 px-2 py-1">Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {active.map((r, i) => (
                        <tr key={r.id}>
                          <td className="border border-slate-300 px-2 py-1 font-mono">{i + 1}</td>
                          <td className="border border-slate-300 px-2 py-1 whitespace-nowrap">
                            {SHIFT_LABELS[r.shift]}
                          </td>
                          <td className="border border-slate-300 px-2 py-1 font-medium">
                            {r.workerName}
                          </td>
                          <td className="border border-slate-300 px-2 py-1 font-mono">
                            {dept.id === 'cnc'
                              ? `${r.pageNo || ''} ${r.lengthMm}×${r.widthMm}×${r.thickMm}`
                              : dept.id === 'drilling'
                                ? `${r.partMarkNo || ''} (${r.plateSize || ''}) · ${r.holesQty || 0} holes`
                                : `${r.description || r.siteName || ''} ${r.drawingNo || ''}`.trim()}
                          </td>
                          <td className="border border-slate-300 px-2 py-1 text-right font-mono">
                            {dept.id === 'cnc' ? r.plateNos || 0 : r.qty || 0}
                          </td>
                          <td className="border border-slate-300 px-2 py-1 text-right font-mono">
                            {formatNumber(
                              dept.id === 'cnc' ? r.jobWeightKg || 0 : r.weightKg || 0,
                              1
                            )}
                          </td>
                          <td className="border border-slate-300 px-2 py-1">{r.project}</td>
                          <td className="border border-slate-300 px-2 py-1 text-right font-mono">
                            {formatNumber(r.hours, 1)}
                          </td>
                          <td className="border border-slate-300 px-2 py-1">{r.remarks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </div>

        {/* Sign-off Block */}
        <div className="grid grid-cols-3 gap-8 pt-10 mt-8 border-t border-slate-300 text-xs text-center">
          <div>
            <div className="border-b border-slate-500 h-8 mb-1.5" />
            <div className="font-semibold">Prepared By (Shift Supervisor)</div>
          </div>
          <div>
            <div className="border-b border-slate-500 h-8 mb-1.5" />
            <div className="font-semibold">Production Manager</div>
          </div>
          <div>
            <div className="border-b border-slate-500 h-8 mb-1.5" />
            <div className="font-semibold">Managing Director — SSBS</div>
          </div>
        </div>
      </div>
    </div>
  );
}
