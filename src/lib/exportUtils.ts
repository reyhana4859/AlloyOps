import * as XLSX from 'xlsx';
import {
  DEPARTMENT_MAP,
  DEPARTMENTS,
  FaultLog,
  ProductionLog,
  ProjectRecord,
  SHIFT_LABELS,
} from '../types/production';
import { formatDDMMYYYY, getEntryEffectiveWeightKg } from './utils';

export function exportFullExcelWorkbook(
  logs: ProductionLog[],
  projects: ProjectRecord[],
  faults: FaultLog[],
  label = 'SSBS_All_Days'
) {
  const wb = XLSX.utils.book_new();

  // Summary sheet
  const summaryRows = DEPARTMENTS.map((dept) => {
    const deptLogs = logs.filter((l) => l.department === dept.id && !l.isNoWork);
    const totalHours = deptLogs.reduce((s, l) => s + (l.hours || 0), 0);
    const totalWeightKg = deptLogs.reduce((s, l) => s + getEntryEffectiveWeightKg(l), 0);
    const totalPlateWeight = deptLogs.reduce((s, l) => s + (l.plateWeightKg || 0), 0);
    const totalRmt = deptLogs.reduce((s, l) => s + (l.rmt || 0), 0);
    const totalHoles = deptLogs.reduce((s, l) => s + (l.holesQty || 0), 0);
    const totalQty = deptLogs.reduce((s, l) => s + (l.qty || l.plateNos || 0), 0);
    const faultCount = deptLogs.filter((l) => l.hasFault).length;
    return {
      Department: dept.label,
      'Report Title': dept.reportTitle,
      Entries: deptLogs.length,
      'Total Qty / Plates': totalQty,
      'Raw Plate Wt (kg)': Math.round(totalPlateWeight * 100) / 100,
      'Output / Job Wt (kg)': Math.round(totalWeightKg * 100) / 100,
      'Output (MT)': Math.round((totalWeightKg / 1000) * 1000) / 1000,
      'Welding RMT': Math.round(totalRmt * 1000) / 1000,
      'Total Holes': totalHoles,
      'Man-Hours': Math.round(totalHours * 100) / 100,
      'Fault Remarks': faultCount,
    };
  });
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  // 11 Department sheets matching SSBS Excel format
  for (const dept of DEPARTMENTS) {
    const deptLogs = logs.filter((l) => l.department === dept.id);
    const rows = deptLogs.map((l, idx) => {
      if (dept.id === 'cnc') {
        const scrap =
          l.plateWeightKg && l.jobWeightKg
            ? Math.max(0, Math.round((l.plateWeightKg - l.jobWeightKg) * 100) / 100)
            : 0;
        const utilPct =
          l.plateWeightKg && l.jobWeightKg && l.plateWeightKg > 0
            ? Math.round((l.jobWeightKg / l.plateWeightKg) * 1000) / 10
            : 0;
        return {
          'SL.NO': idx + 1,
          DATE: formatDDMMYYYY(l.date),
          SHIFT: SHIFT_LABELS[l.shift],
          'OPERATOR & HELPER': l.workerName,
          'PAGE NO': l.pageNo || '',
          LENGTH: l.lengthMm || '',
          WIDTH: l.widthMm || '',
          THICK: l.thickMm || '',
          "PLATE NO'S": l.plateNos || 0,
          'PLATE WEIGHT (KG)': l.plateWeightKg || 0,
          'JOB CUTTING WEIGHT (KG)': l.jobWeightKg || 0,
          'SCRAP (KG)': scrap,
          'YIELD %': utilPct,
          'CUTTING TIME': l.runningTime || '',
          PROJECT: l.project,
          'SHIFT TIMING': l.shiftTiming || '',
          'TOTAL HOURS': l.hours,
          REMARKS: l.remarks,
        };
      }
      if (dept.id === 'drilling') {
        return {
          'SL.NO': idx + 1,
          DATE: formatDDMMYYYY(l.date),
          SHIFT: SHIFT_LABELS[l.shift],
          NAME: l.workerName,
          'PART MARK NO': l.partMarkNo || '',
          'PLATE SIZE': l.plateSize || '',
          'PLATE QTY': l.qty || 0,
          'HOLES / PLATE': l.holesPerPlate || 0,
          'HOLES QTY': l.holesQty || 0,
          'WEIGHT (KG)': l.weightKg || 0,
          PROJECT: l.project,
          'SHIFT TIMING': l.shiftTiming || '',
          'TOTAL HOURS': l.hours,
          REMARKS: l.remarks,
        };
      }
      if (dept.id === 'welding') {
        return {
          'SL.NO': idx + 1,
          DATE: formatDDMMYYYY(l.date),
          SHIFT: SHIFT_LABELS[l.shift],
          'WELDER NAME': l.workerName,
          DESCRIPTION: l.description || '',
          'DRAWING NO': l.drawingNo || '',
          QTY: l.qty || 0,
          'WEIGHT (KG)': l.weightKg || 0,
          RMT: l.rmt || 0,
          PROJECT: l.project,
          'SHIFT TIMING': l.shiftTiming || '',
          'TOTAL HOURS': l.hours,
          REMARKS: l.remarks,
        };
      }
      if (dept.id === 'maintenance' || dept.id === 'site') {
        return {
          'SL.NO': idx + 1,
          DATE: formatDDMMYYYY(l.date),
          SHIFT: SHIFT_LABELS[l.shift],
          NAME: l.workerName,
          'SITE NAME': l.siteName || l.project,
          'SHIFT TIMING': l.shiftTiming || '',
          'TOTAL HOURS': l.hours,
          REMARKS: l.remarks,
        };
      }
      return {
        'SL.NO': idx + 1,
        DATE: formatDDMMYYYY(l.date),
        SHIFT: SHIFT_LABELS[l.shift],
        SECTION: l.subType || dept.label,
        NAME: l.workerName,
        DESCRIPTION: l.description || '',
        'DRAWING NO': l.drawingNo || '',
        QTY: l.qty || 0,
        'WEIGHT (KG)': l.weightKg || 0,
        PROJECT: l.project,
        'SHIFT TIMING': l.shiftTiming || '',
        'TOTAL HOURS': l.hours,
        REMARKS: l.remarks,
      };
    });

    const sheet = XLSX.utils.json_to_sheet(
      rows.length > 0 ? rows : [{ DATE: '-', STATUS: 'NO WORK RECORDED' }]
    );
    XLSX.utils.book_append_sheet(wb, sheet, dept.shortLabel.slice(0, 31));
  }

  // Projects sheet
  if (projects.length > 0) {
    const pRows = projects.map((p) => ({
      CODE: p.code,
      NAME: p.name,
      CLIENT: p.clientName || '',
      LOCATION: p.location || '',
      'TARGET (MT)': p.targetWeightMt || 0,
      'DELIVERY DATE': p.deliveryDate || '',
      STATUS: p.status,
      NOTES: p.notes || '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pRows), 'Projects');
  }

  // Faults sheet
  if (faults.length > 0) {
    const fRows = faults.map((f) => ({
      DATE: formatDDMMYYYY(f.date),
      DEPARTMENT: DEPARTMENT_MAP[f.department].label,
      MACHINE: f.machineName,
      ISSUE: f.issueTitle,
      'DOWNTIME (MIN)': f.downtimeMinutes,
      SEVERITY: f.severity,
      STATUS: f.status,
      'ASSIGNED TO': f.assignedTo || '',
      RESOLUTION: f.resolution || '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(fRows), 'Fault_Logs');
  }

  XLSX.writeFile(wb, `${label}.xlsx`);
}

export function exportRowsToCSV(rows: Record<string, string | number | boolean>[], filename: string) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (v: string | number | boolean) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportJsonBackup(
  logs: ProductionLog[],
  projects: ProjectRecord[],
  faults: FaultLog[]
) {
  const payload = {
    company: 'Starlit Steel Building Solutions (SSBS)',
    exportedAt: new Date().toISOString(),
    version: '1.0',
    productionLogs: logs,
    projects,
    faultLogs: faults,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SSBS_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
