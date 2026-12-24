import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, X } from 'lucide-react';
import {
  DEPARTMENT_MAP,
  ProductionLog,
  ProjectRecord,
  ProjectStatus,
} from '../types/production';
import {
  formatDDMMYYYY,
  formatMT,
  formatNumber,
  generateId,
  getEntryEffectiveWeightKg,
  normalizeProjectName,
} from '../lib/utils';

interface ProjectsViewProps {
  projects: ProjectRecord[];
  logs: ProductionLog[];
  onSaveProject: (project: ProjectRecord, isCreate: boolean) => void;
}

export function ProjectsView({ projects, logs, onSaveProject }: ProjectsViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [editing, setEditing] = useState<ProjectRecord | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [targetWeightMt, setTargetWeightMt] = useState('25');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Active');
  const [notes, setNotes] = useState('');

  const rolledUp = useMemo(() => {
    const map = new Map<string, ProjectRecord>();
    for (const p of projects) {
      map.set(normalizeProjectName(p.code), p);
    }
    // Ensure any project appearing in logs is also shown
    for (const l of logs) {
      if (l.isNoWork || !l.project) continue;
      const key = normalizeProjectName(l.project);
      if (key && !map.has(key)) {
        map.set(key, {
          id: `proj_${key.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          ownerId: 'local',
          code: key,
          name: `Project ${key}`,
          status: 'Active',
        });
      }
    }

    return Array.from(map.values()).map((proj) => {
      const pCode = normalizeProjectName(proj.code);
      const pLogs = logs.filter((l) => !l.isNoWork && normalizeProjectName(l.project) === pCode);
      const totalKg = pLogs.reduce((s, l) => s + getEntryEffectiveWeightKg(l), 0);
      const totalHours = pLogs.reduce((s, l) => s + (l.hours || 0), 0);
      const weldingRmt = pLogs
        .filter((l) => l.department === 'welding')
        .reduce((s, l) => s + (l.rmt || 0), 0);
      const holes = pLogs
        .filter((l) => l.department === 'drilling')
        .reduce((s, l) => s + (l.holesQty || 0), 0);
      const cncPlates = pLogs
        .filter((l) => l.department === 'cnc')
        .reduce((s, l) => s + (l.plateNos || 0), 0);
      const faults = pLogs.filter((l) => l.hasFault).length;
      const depts = Array.from(new Set(pLogs.map((l) => l.department)));

      return {
        ...proj,
        totalKg,
        totalHours,
        weldingRmt,
        holes,
        cncPlates,
        faults,
        depts,
        entryCount: pLogs.length,
        pLogs,
      };
    });
  }, [projects, logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rolledUp
      .filter((p) => {
        if (!q) return true;
        return `${p.code} ${p.name} ${p.clientName || ''} ${p.location || ''}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => b.totalKg - a.totalKg);
  }, [rolledUp, search]);

  const selectedProject = rolledUp.find((p) => p.code === selectedCode) || null;

  const openNew = () => {
    setEditing(null);
    setCode('');
    setName('');
    setClientName('');
    setLocation('Tamil Nadu');
    setTargetWeightMt('25');
    setDeliveryDate('');
    setStatus('Active');
    setNotes('');
    setShowModal(true);
  };

  const openEdit = (p: ProjectRecord) => {
    setEditing(p);
    setCode(p.code);
    setName(p.name);
    setClientName(p.clientName || '');
    setLocation(p.location || '');
    setTargetWeightMt(p.targetWeightMt !== undefined ? String(p.targetWeightMt) : '');
    setDeliveryDate(p.deliveryDate || '');
    setStatus(p.status);
    setNotes(p.notes || '');
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const isCreate = !editing;
    const rec: ProjectRecord = {
      id: editing ? editing.id : generateId('proj'),
      ownerId: editing ? editing.ownerId : 'local',
      code: normalizeProjectName(code),
      name: name.trim(),
      clientName: clientName.trim() || undefined,
      location: location.trim() || undefined,
      targetWeightMt: targetWeightMt ? Number(targetWeightMt) : 0,
      deliveryDate: deliveryDate || undefined,
      status,
      notes: notes.trim() || undefined,
    };
    onSaveProject(rec, isCreate);
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Projects & Work Orders
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {rolledUp.length} steel fabrication packages rolled up across all 11 departments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="h-9 pl-9 pr-3 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md w-56"
            />
          </div>
          <button
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> New Project
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-4">Project Code & Name</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Processed</th>
                <th className="py-2.5 px-3 text-right">Target (MT)</th>
                <th className="py-2.5 px-3 text-right">CNC Plates</th>
                <th className="py-2.5 px-3 text-right">Weld RMT</th>
                <th className="py-2.5 px-3 text-right">Holes</th>
                <th className="py-2.5 px-3 text-right">Hours</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((p) => {
                const pct =
                  p.targetWeightMt && p.targetWeightMt > 0
                    ? Math.min(100, (p.totalKg / 1000 / p.targetWeightMt) * 100)
                    : 0;
                return (
                  <tr
                    key={p.code}
                    onClick={() => setSelectedCode(p.code)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {p.code}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {p.name}
                        {p.location ? ` · ${p.location}` : ''}
                      </div>
                      {p.targetWeightMt ? (
                        <div className="w-40 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                          <div
                            className="h-full bg-blue-700 dark:bg-blue-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      ) : null}
                    </td>
                    <td className="py-3 px-3 text-xs font-medium">
                      <span
                        className={
                          p.status === 'Completed'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : p.status === 'Dispatch'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-blue-700 dark:text-blue-400'
                        }
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatMT(p.totalKg)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {p.targetWeightMt ? `${p.targetWeightMt} MT` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{p.cncPlates}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {p.weldingRmt > 0 ? formatNumber(p.weldingRmt, 1) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {p.holes > 0 ? p.holes : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatNumber(p.totalHours, 1)} h
                    </td>
                    <td
                      className="py-3 px-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Project Stage Detail Drawer */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl">
            <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                  {selectedProject.code}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedProject.name} · {selectedProject.status} ·{' '}
                  {selectedProject.entryCount} production entries
                </p>
              </div>
              <button
                onClick={() => setSelectedCode(null)}
                className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {selectedProject.notes && (
                <p className="text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-md border border-slate-200 dark:border-slate-800">
                  {selectedProject.notes}
                </p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-md">
                  <div className="text-[11px] text-slate-500">Total Output</div>
                  <div className="font-mono font-bold text-sm mt-0.5 tabular-nums">
                    {formatMT(selectedProject.totalKg)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-md">
                  <div className="text-[11px] text-slate-500">Man-Hours</div>
                  <div className="font-mono font-bold text-sm mt-0.5 tabular-nums">
                    {formatNumber(selectedProject.totalHours, 1)} h
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-md">
                  <div className="text-[11px] text-slate-500">Welding RMT</div>
                  <div className="font-mono font-bold text-sm mt-0.5 tabular-nums">
                    {formatNumber(selectedProject.weldingRmt, 1)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-md">
                  <div className="text-[11px] text-slate-500">Drilled Holes</div>
                  <div className="font-mono font-bold text-sm mt-0.5 tabular-nums">
                    {selectedProject.holes}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 mb-3">
                  Production History ({selectedProject.pLogs.length})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                  {selectedProject.pLogs.map((l) => (
                    <div
                      key={l.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {DEPARTMENT_MAP[l.department].label} ·{' '}
                          {l.drawingNo || l.partMarkNo || l.pageNo || l.description || 'Work'}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                          {formatDDMMYYYY(l.date)} · {l.workerName || 'TEAM'}
                          {l.remarks ? ` · ${l.remarks}` : ''}
                        </div>
                      </div>
                      <div className="text-right font-mono shrink-0 tabular-nums">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {getEntryEffectiveWeightKg(l) > 0
                            ? `${formatNumber(getEntryEffectiveWeightKg(l), 1)} kg`
                            : l.holesQty
                              ? `${l.holesQty} holes`
                              : `${l.hours} h`}
                        </div>
                        <div className="text-[11px] text-slate-400">{l.hours} h</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Project Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
                {editing ? 'Edit Project' : 'New Project'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="px-6 py-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Project Code</label>
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                    placeholder="e.g. 1025A"
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  >
                    <option value="Active">Active</option>
                    <option value="Fabrication">Fabrication</option>
                    <option value="Dispatch">Dispatch</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Project Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g. Spinning Mill Warehouse Extension"
                  className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Client Name</label>
                  <input
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Location</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Target Tonnage (MT)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={targetWeightMt}
                    onChange={(e) => setTargetWeightMt(e.target.value)}
                    className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full h-9 px-3 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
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
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
