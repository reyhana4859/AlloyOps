import React, { useEffect, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import {
  DEPARTMENT_MAP,
  DEPARTMENTS,
  DepartmentId,
  ProductionLog,
  SHIFT_LABELS,
  ShiftType,
} from '../types/production';
import {
  calcPlateWeightKg,
  detectFaultInRemarks,
  generateId,
  getDayName,
  normalizeProjectName,
  normalizeWorkerName,
  parseShiftHours,
} from '../lib/utils';

interface EntryModalProps {
  open: boolean;
  initialDepartment: DepartmentId;
  editingEntry: ProductionLog | null;
  prefill?: Partial<ProductionLog> | null;
  knownProjects: string[];
  knownWorkers: string[];
  defaultDate: string;
  onClose: () => void;
  onSave: (entry: ProductionLog, isCreate: boolean) => void;
}

export function EntryModal({
  open,
  initialDepartment,
  editingEntry,
  prefill,
  knownProjects,
  knownWorkers,
  defaultDate,
  onClose,
  onSave,
}: EntryModalProps) {
  const [department, setDepartment] = useState<DepartmentId>(initialDepartment);
  const [date, setDate] = useState(defaultDate);
  const [shift, setShift] = useState<ShiftType>('DAY');
  const [subType, setSubType] = useState('');
  const [workerName, setWorkerName] = useState('');
  const [project, setProject] = useState('CHROMA PRINT');
  const [description, setDescription] = useState('');
  const [drawingNo, setDrawingNo] = useState('');
  const [pageNo, setPageNo] = useState('');
  const [partMarkNo, setPartMarkNo] = useState('');
  const [plateSize, setPlateSize] = useState('');
  const [siteName, setSiteName] = useState('');
  const [lengthMm, setLengthMm] = useState<string>('');
  const [widthMm, setWidthMm] = useState<string>('');
  const [thickMm, setThickMm] = useState<string>('');
  const [plateNos, setPlateNos] = useState<string>('1');
  const [plateWeightKg, setPlateWeightKg] = useState<string>('');
  const [jobWeightKg, setJobWeightKg] = useState<string>('');
  const [runningTime, setRunningTime] = useState('');
  const [qty, setQty] = useState<string>('1');
  const [weightKg, setWeightKg] = useState<string>('');
  const [rmt, setRmt] = useState<string>('');
  const [holesPerPlate, setHolesPerPlate] = useState<string>('');
  const [holesQty, setHolesQty] = useState<string>('');
  const [shiftTiming, setShiftTiming] = useState('9.00AM-6.00PM');
  const [hours, setHours] = useState<string>('8');
  const [remarks, setRemarks] = useState('');
  const [isNoWork, setIsNoWork] = useState(false);

  useEffect(() => {
    if (!open) return;
    const src = editingEntry || prefill;
    const dept = (src?.department || initialDepartment) as DepartmentId;
    setDepartment(dept);
    setDate(src?.date || defaultDate || '2026-12-16');
    setShift(src?.shift || 'DAY');
    setSubType(src?.subType || DEPARTMENT_MAP[dept].subTypes?.[0] || '');
    setWorkerName(src?.workerName || '');
    setProject(src?.project || 'CHROMA PRINT');
    setDescription(src?.description || '');
    setDrawingNo(src?.drawingNo || '');
    setPageNo(src?.pageNo || '');
    setPartMarkNo(src?.partMarkNo || '');
    setPlateSize(src?.plateSize || '');
    setSiteName(src?.siteName || '');
    setLengthMm(src?.lengthMm ? String(src.lengthMm) : '');
    setWidthMm(src?.widthMm ? String(src.widthMm) : '');
    setThickMm(src?.thickMm ? String(src.thickMm) : '');
    setPlateNos(src?.plateNos !== undefined ? String(src.plateNos) : '1');
    setPlateWeightKg(src?.plateWeightKg ? String(src.plateWeightKg) : '');
    setJobWeightKg(src?.jobWeightKg ? String(src.jobWeightKg) : '');
    setRunningTime(src?.runningTime || '');
    setQty(src?.qty !== undefined ? String(src.qty) : '1');
    setWeightKg(src?.weightKg ? String(src.weightKg) : '');
    setRmt(src?.rmt ? String(src.rmt) : '');
    setHolesPerPlate(src?.holesPerPlate !== undefined ? String(src.holesPerPlate) : '');
    setHolesQty(src?.holesQty !== undefined ? String(src.holesQty) : '');
    setShiftTiming(src?.shiftTiming ?? '9.00AM-6.00PM');
    setHours(src?.hours !== undefined ? String(src.hours) : '8');
    setRemarks(src?.remarks || '');
    setIsNoWork(Boolean(src?.isNoWork));
  }, [open, editingEntry, prefill, initialDepartment, defaultDate]);

  if (!open) return null;

  const meta = DEPARTMENT_MAP[department];

  const handleAutoCalcCncWeight = () => {
    const wt = calcPlateWeightKg(
      Number(lengthMm) || 0,
      Number(widthMm) || 0,
      Number(thickMm) || 0,
      Number(plateNos) || 1
    );
    if (wt > 0) setPlateWeightKg(String(wt));
  };

  const handleAutoCalcHoles = () => {
    const q = Number(qty) || 0;
    const h = Number(holesPerPlate) || 0;
    setHolesQty(String(Math.round(q * h)));
  };

  const handleAutoCalcHours = () => {
    const parsed = parseShiftHours(shiftTiming, true);
    if (parsed !== null) setHours(String(parsed));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isCreate = !editingEntry;
    const normalizedRemarks = isNoWork && !remarks.trim() ? 'NO WORK' : remarks.trim();
    const entry: ProductionLog = {
      id: editingEntry ? editingEntry.id : generateId(department),
      ownerId: editingEntry ? editingEntry.ownerId : 'local',
      date,
      dayName: getDayName(date),
      shift,
      department,
      subType: subType || meta.subTypes?.[0] || meta.label,
      workerName: isNoWork ? '' : normalizeWorkerName(workerName) || 'TEAM (SHARED)',
      project: isNoWork ? '' : normalizeProjectName(project),
      hours: isNoWork ? 0 : Math.max(0, Math.min(24, Number(hours) || 0)),
      remarks: normalizedRemarks,
      isNoWork,
      hasFault: !isNoWork && detectFaultInRemarks(normalizedRemarks),
      shiftTiming: isNoWork ? '' : shiftTiming.trim(),
    };

    if (description.trim()) entry.description = description.trim();
    if (drawingNo.trim()) entry.drawingNo = drawingNo.trim();
    if (department === 'cnc') {
      if (pageNo.trim()) entry.pageNo = pageNo.trim();
      if (runningTime.trim()) entry.runningTime = runningTime.trim();
      entry.lengthMm = Number(lengthMm) || 0;
      entry.widthMm = Number(widthMm) || 0;
      entry.thickMm = Number(thickMm) || 0;
      entry.plateNos = Number(plateNos) || 0;
      entry.plateWeightKg = Number(plateWeightKg) || 0;
      entry.jobWeightKg = Number(jobWeightKg) || 0;
    } else if (department === 'drilling') {
      if (partMarkNo.trim()) entry.partMarkNo = partMarkNo.trim();
      if (plateSize.trim()) entry.plateSize = plateSize.trim();
      entry.qty = Number(qty) || 0;
      entry.holesPerPlate = Number(holesPerPlate) || 0;
      entry.holesQty =
        holesQty !== ''
          ? Number(holesQty) || 0
          : (Number(qty) || 0) * (Number(holesPerPlate) || 0);
      entry.weightKg = Number(weightKg) || 0;
    } else if (department === 'welding') {
      entry.qty = Number(qty) || 0;
      entry.weightKg = Number(weightKg) || 0;
      entry.rmt = Number(rmt) || 0;
    } else if (department === 'maintenance' || department === 'site') {
      entry.siteName = (siteName || project).trim();
    } else if (department !== 'patta') {
      entry.qty = Number(qty) || 0;
      if (department !== 'lathe') {
        entry.weightKg = Number(weightKg) || 0;
      }
    }

    onSave(entry, isCreate);
    onClose();
  };

  const plateScrap =
    department === 'cnc' && Number(plateWeightKg) > 0 && Number(jobWeightKg) > 0
      ? Math.max(0, Number(plateWeightKg) - Number(jobWeightKg))
      : 0;
  const plateYield =
    department === 'cnc' && Number(plateWeightKg) > 0 && Number(jobWeightKg) > 0
      ? (Number(jobWeightKg) / Number(plateWeightKg)) * 100
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingEntry ? `Edit ${meta.label} Entry` : `New ${meta.label} Entry`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {meta.reportTitle} · Exact calculations & cloud sync ready
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {/* Core Meta Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => {
                  const next = e.target.value as DepartmentId;
                  setDepartment(next);
                  setSubType(DEPARTMENT_MAP[next].subTypes?.[0] || '');
                }}
                className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Shift
              </label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as ShiftType)}
                className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {(Object.keys(SHIFT_LABELS) as ShiftType[]).map((s) => (
                  <option key={s} value={s}>
                    {SHIFT_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between py-2 px-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isNoWork}
                onChange={(e) => setIsNoWork(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              Mark as NO WORK shift log
            </label>
            {meta.subTypes && meta.subTypes.length > 1 && (
              <select
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
                className="h-7 px-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              >
                {meta.subTypes.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            )}
          </div>

          {!isNoWork && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {department === 'cnc'
                      ? 'Operator & Helper Name'
                      : department === 'fitup'
                        ? 'Fitter Name'
                        : department === 'welding'
                          ? 'Welder Name'
                          : 'Worker Name'}
                  </label>
                  <input
                    list="ssbs-workers"
                    value={workerName}
                    onChange={(e) => setWorkerName(e.target.value)}
                    placeholder="e.g. SANGEETH or TEAM (SHARED)"
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <datalist id="ssbs-workers">
                    {knownWorkers.map((w) => (
                      <option key={w} value={w} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Project Name / Code
                  </label>
                  <input
                    list="ssbs-projects"
                    value={project}
                    onChange={(e) => setProject(e.target.value)}
                    placeholder="e.g. CHROMA PRINT, 1001B, 1007"
                    required={!isNoWork}
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <datalist id="ssbs-projects">
                    {knownProjects.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Department-Specific Fields */}
              {department === 'cnc' && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Page / Mark
                      </label>
                      <input
                        value={pageNo}
                        onChange={(e) => setPageNo(e.target.value)}
                        placeholder="M6, P5..."
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Length (mm)
                      </label>
                      <input
                        type="number"
                        value={lengthMm}
                        onChange={(e) => setLengthMm(e.target.value)}
                        placeholder="6300"
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Width (mm)
                      </label>
                      <input
                        type="number"
                        value={widthMm}
                        onChange={(e) => setWidthMm(e.target.value)}
                        placeholder="1500"
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Thick (mm)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={thickMm}
                        onChange={(e) => setThickMm(e.target.value)}
                        placeholder="8"
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Plate Nos
                      </label>
                      <input
                        type="number"
                        value={plateNos}
                        onChange={(e) => setPlateNos(e.target.value)}
                        min="0"
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          Plate Wt (kg)
                        </label>
                        <button
                          type="button"
                          onClick={handleAutoCalcCncWeight}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          <Calculator className="w-3 h-3" /> Auto
                        </button>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        value={plateWeightKg}
                        onChange={(e) => setPlateWeightKg(e.target.value)}
                        placeholder="593"
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Job Cutting Wt (kg)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={jobWeightKg}
                        onChange={(e) => setJobWeightKg(e.target.value)}
                        placeholder="527"
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Cutting Running Time
                      </label>
                      <input
                        value={runningTime}
                        onChange={(e) => setRunningTime(e.target.value)}
                        placeholder="9.15AM-11.15AM"
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                  </div>
                  {plateYield > 0 && (
                    <div className="text-xs font-mono text-slate-600 dark:text-slate-300 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md tabular-nums">
                      Yield: <strong>{plateYield.toFixed(1)}%</strong> · Scrap:{' '}
                      <strong>{plateScrap.toFixed(1)} kg</strong>
                    </div>
                  )}
                </div>
              )}

              {department === 'drilling' && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Plate Part Mark Number
                      </label>
                      <input
                        value={partMarkNo}
                        onChange={(e) => setPartMarkNo(e.target.value)}
                        placeholder="e.g. PL118, EP22, JP5"
                        className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Plate Size
                      </label>
                      <input
                        value={plateSize}
                        onChange={(e) => setPlateSize(e.target.value)}
                        placeholder="e.g. 20X308X138 or FLANGE"
                        className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Plate Qty
                      </label>
                      <input
                        type="number"
                        value={qty}
                        onChange={(e) => setQty(e.target.value)}
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Holes / Plate
                      </label>
                      <input
                        type="number"
                        value={holesPerPlate}
                        onChange={(e) => setHolesPerPlate(e.target.value)}
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          Holes Qty
                        </label>
                        <button
                          type="button"
                          onClick={handleAutoCalcHoles}
                          className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          Calc
                        </button>
                      </div>
                      <input
                        type="number"
                        value={holesQty}
                        onChange={(e) => setHolesQty(e.target.value)}
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Weight (kg)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={weightKg}
                        onChange={(e) => setWeightKg(e.target.value)}
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                  </div>
                </div>
              )}

              {(department === 'maintenance' || department === 'site') && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Site Name / Location
                  </label>
                  <input
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    placeholder="e.g. SSBS, EVEREADY, CHROMA PRINT"
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
              )}

              {department !== 'cnc' &&
                department !== 'drilling' &&
                department !== 'maintenance' &&
                department !== 'site' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Description
                        </label>
                        <input
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="e.g. BEAM, COLUMN, ISMB125, MB"
                          className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                        />
                      </div>
                      {department !== 'patta' && (
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                            Drawing Number
                          </label>
                          <input
                            value={drawingNo}
                            onChange={(e) => setDrawingNo(e.target.value)}
                            placeholder="e.g. B62, C25, MB49"
                            className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                          />
                        </div>
                      )}
                    </div>
                    {department !== 'patta' && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                            Qty
                          </label>
                          <input
                            type="number"
                            value={qty}
                            onChange={(e) => setQty(e.target.value)}
                            className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                          />
                        </div>
                        {department !== 'lathe' && (
                          <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                              Weight (kg)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={weightKg}
                              onChange={(e) => setWeightKg(e.target.value)}
                              className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                            />
                          </div>
                        )}
                        {department === 'welding' && (
                          <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                              RMT (Meters)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={rmt}
                              onChange={(e) => setRmt(e.target.value)}
                              className="w-full h-9 px-2.5 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Shift Timing
                  </label>
                  <input
                    value={shiftTiming}
                    onChange={(e) => setShiftTiming(e.target.value)}
                    placeholder="9.00AM-6.00PM"
                    className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      Total Hours
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoCalcHours}
                      className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Parse from timing
                    </button>
                  </div>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Remarks / Fault Notes
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. MACHINE FAULT 10.10AM-3.00PM, POWER CUT, JOINT PIECES..."
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {detectFaultInRemarks(remarks) && (
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                Fault/downtime keyword detected — this entry will automatically be flagged in the Fault Tracker.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
            >
              {editingEntry ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
