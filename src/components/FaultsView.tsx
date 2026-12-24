import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  DEPARTMENT_MAP,
  DEPARTMENTS,
  DepartmentId,
  FaultLog,
  FaultSeverity,
  FaultStatus,
} from '../types/production';
import { formatDDMMYYYY, generateId } from '../lib/utils';

interface FaultsViewProps {
  faults: FaultLog[];
  defaultDate: string;
  onSaveFault: (fault: FaultLog, isCreate: boolean) => void;
  onDeleteFault: (id: string) => void;
}

export function FaultsView({
  faults,
  defaultDate,
  onSaveFault,
  onDeleteFault,
}: FaultsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | FaultStatus>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<FaultLog | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [date, setDate] = useState(defaultDate);
  const [department, setDepartment] = useState<DepartmentId>('cnc');
  const [machineName, setMachineName] = useState('');
  const [issueTitle, setIssueTitle] = useState('');
  const [downtimeMinutes, setDowntimeMinutes] = useState('30');
  const [severity, setSeverity] = useState<FaultSeverity>('High');
  const [status, setStatus] = useState<FaultStatus>('Open');
  const [assignedTo, setAssignedTo] = useState('');
  const [resolution, setResolution] = useState('');

  const filtered = useMemo(() => {
    return faults
      .filter((f) => (statusFilter === 'ALL' ? true : f.status === statusFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [faults, statusFilter]);

  const stats = useMemo(() => {
    const totalMin = faults.reduce((s, f) => s + (f.downtimeMinutes || 0), 0);
    const openCount = faults.filter((f) => f.status === 'Open').length;
    const invCount = faults.filter((f) => f.status === 'Investigating').length;
    const resCount = faults.filter((f) => f.status === 'Resolved').length;
    return { totalMin, openCount, invCount, resCount };
  }, [faults]);

  const openNew = () => {
    setEditing(null);
    setDate(defaultDate || '2026-12-16');
    setDepartment('cnc');
    setMachineName('');
    setIssueTitle('');
    setDowntimeMinutes('30');
    setSeverity('High');
    setStatus('Open');
    setAssignedTo('');
    setResolution('');
    setShowModal(true);
  };

  const openEdit = (f: FaultLog) => {
    setEditing(f);
    setDate(f.date);
    setDepartment(f.department);
    setMachineName(f.machineName);
    setIssueTitle(f.issueTitle);
    setDowntimeMinutes(String(f.downtimeMinutes));
    setSeverity(f.severity);
    setStatus(f.status);
    setAssignedTo(f.assignedTo || '');
    setResolution(f.resolution || '');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isCreate = !editing;
    const rec: FaultLog = {
      id: editing ? editing.id : generateId('fault'),
      ownerId: editing ? editing.ownerId : 'local',
      date,
      department,
      machineName: machineName.trim(),
      issueTitle: issueTitle.trim(),
      downtimeMinutes: Math.max(0, Number(downtimeMinutes) || 0),
      severity,
      status,
      assignedTo: assignedTo.trim() || undefined,
      resolution: resolution.trim() || undefined,
    };
    onSaveFault(rec, isCreate);
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Machines, Faults & Downtime
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track CNC breakdowns, PTW liner snags, power cuts & maintenance logs
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" /> Log Incident
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Total Downtime</p>
          <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {(stats.totalMin / 60).toFixed(1)} h
          </p>
          <p className="text-[11px] font-mono text-slate-400 tabular-nums">
            {stats.totalMin} minutes
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Open Incidents</p>
          <p className="font-mono text-xl font-bold text-red-700 dark:text-red-400 mt-1 tabular-nums">
            {stats.openCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Investigating</p>
          <p className="font-mono text-xl font-bold text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
            {stats.invCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Resolved</p>
          <p className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {stats.resCount}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-md w-fit">
        {(['ALL', 'Open', 'Investigating', 'Resolved'] as const).map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              statusFilter === st
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {st === 'ALL' ? 'All Incidents' : st}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-3">Department / Machine</th>
                <th className="py-2.5 px-3">Issue & Resolution</th>
                <th className="py-2.5 px-3">Severity</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Downtime</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-xs whitespace-nowrap tabular-nums">
                    {formatDDMMYYYY(f.date)}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                      {f.machineName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {DEPARTMENT_MAP[f.department].label}
                      {f.assignedTo ? ` · ${f.assignedTo}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-3 max-w-md">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                      {f.issueTitle}
                    </div>
                    {f.resolution && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {f.resolution}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 text-xs font-semibold">
                    <span
                      className={
                        f.severity === 'Critical'
                          ? 'text-red-700 dark:text-red-400'
                          : f.severity === 'High'
                            ? 'text-orange-700 dark:text-orange-400'
                            : 'text-slate-600 dark:text-slate-400'
                      }
                    >
                      {f.severity}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs font-semibold">
                    <span
                      className={
                        f.status === 'Resolved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : f.status === 'Investigating'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-red-700 dark:text-red-400'
                      }
                    >
                      {f.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                    {f.downtimeMinutes} min
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {confirmDeleteId === f.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            onDeleteFault(f.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 text-[11px] font-semibold text-white bg-red-700 rounded cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        {f.status !== 'Resolved' && (
                          <button
                            onClick={() => openEdit(f)}
                            className="p-1.5 text-slate-500 hover:text-blue-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Edit / Resolve"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => setConfirmDeleteId(f.id)}
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
                {editing ? 'Update Fault Incident' : 'Log Machine Fault / Downtime'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as DepartmentId)}
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Machine / Equipment Name</label>
                <input
                  value={machineName}
                  onChange={(e) => setMachineName(e.target.value)}
                  required
                  placeholder="e.g. CNC Plasma Cutter, PTW Built-Up Line"
                  className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Issue Description</label>
                <input
                  value={issueTitle}
                  onChange={(e) => setIssueTitle(e.target.value)}
                  required
                  placeholder="e.g. Torch height controller fault"
                  className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Downtime (min)</label>
                  <input
                    type="number"
                    min="0"
                    value={downtimeMinutes}
                    onChange={(e) => setDowntimeMinutes(e.target.value)}
                    className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as FaultSeverity)}
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as FaultStatus)}
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  >
                    <option value="Open">Open</option>
                    <option value="Investigating">Investigating</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Operator / Technician</label>
                <input
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Notes / Resolution</label>
                <textarea
                  rows={2}
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                >
                  Save Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
