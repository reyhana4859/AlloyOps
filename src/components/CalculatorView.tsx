import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  INDIAN_STEEL_SECTIONS,
  ProductionLog,
} from '../types/production';
import { calcPlateWeightKg, formatNumber } from '../lib/utils';

interface CalculatorViewProps {
  onSendToLog: (prefill: Partial<ProductionLog>) => void;
}

export function CalculatorView({ onSendToLog }: CalculatorViewProps) {
  // Plate & CNC Yield Calculator
  const [lengthMm, setLengthMm] = useState('6300');
  const [widthMm, setWidthMm] = useState('1500');
  const [thickMm, setThickMm] = useState('8');
  const [plateQty, setPlateQty] = useState('1');
  const [density, setDensity] = useState('7.85');
  const [jobCutWt, setJobCutWt] = useState('527');
  const [ratePerKg, setRatePerKg] = useState('68');
  const [scrapRate, setScrapRate] = useState('32');

  // Structural Section Lookup Calculator
  const [selectedSection, setSelectedSection] = useState('ISMB 125');
  const [sectionLengthM, setSectionLengthM] = useState('7.05');
  const [sectionQty, setSectionQty] = useState('14');

  // Welding Estimator
  const [weldRmt, setWeldRmt] = useState('88');
  const [filletMm, setFilletMm] = useState('6');
  const [passes, setPasses] = useState('1');

  const plateCalc = useMemo(() => {
    const L = Number(lengthMm) || 0;
    const W = Number(widthMm) || 0;
    const T = Number(thickMm) || 0;
    const Q = Number(plateQty) || 1;
    const D = Number(density) || 7.85;
    const rawKg = calcPlateWeightKg(L, W, T, Q, D);
    const singleKg = calcPlateWeightKg(L, W, T, 1, D);
    const surfaceM2 = ((L * W * 2) / 1_000_000) * Q;
    const perimeterM = (((L + W) * 2) / 1000) * Q;
    const jobKg = Number(jobCutWt) || 0;
    const scrapKg = rawKg > 0 && jobKg > 0 ? Math.max(0, rawKg - jobKg) : 0;
    const yieldPct = rawKg > 0 && jobKg > 0 ? (jobKg / rawKg) * 100 : 0;
    const materialCost = rawKg * (Number(ratePerKg) || 0);
    const scrapRecovery = scrapKg * (Number(scrapRate) || 0);
    return {
      rawKg,
      singleKg,
      surfaceM2,
      perimeterM,
      scrapKg,
      yieldPct,
      materialCost,
      scrapRecovery,
      netCost: Math.max(0, materialCost - scrapRecovery),
    };
  }, [lengthMm, widthMm, thickMm, plateQty, density, jobCutWt, ratePerKg, scrapRate]);

  const sectionCalc = useMemo(() => {
    const sec = INDIAN_STEEL_SECTIONS.find((s) => s.name === selectedSection) || INDIAN_STEEL_SECTIONS[1];
    const len = Number(sectionLengthM) || 0;
    const qty = Number(sectionQty) || 0;
    const singleWt = sec.weightKgPerM * len;
    const totalWt = singleWt * qty;
    return { sec, singleWt, totalWt, totalMt: totalWt / 1000, totalLenM: len * qty };
  }, [selectedSection, sectionLengthM, sectionQty]);

  const weldCalc = useMemo(() => {
    const rmt = Number(weldRmt) || 0;
    const a = Number(filletMm) || 6;
    const p = Number(passes) || 1;
    // Cross-sectional area of fillet weld = 0.5 * a^2 (mm²), steel density 7.85 g/cm³
    // Over-weld reinforcement factor ~ 1.15
    const weldMetalKg = ((0.5 * a * a * 1.15 * 7.85) / 1000) * rmt * p;
    const migWireKg = weldMetalKg / 0.92; // 92% deposition efficiency
    const smawElectrodesKg = weldMetalKg / 0.65; // 65% deposition efficiency
    return { weldMetalKg, migWireKg, smawElectrodesKg };
  }, [weldRmt, filletMm, passes]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Steel Engineering Calculator
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Shop-floor weight, CNC scrap yield, Indian Standard structural sections & welding consumables
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Plate Weight & CNC Scrap */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                1. Steel Plate & CNC Yield Calculator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Formula: L × W × T × Density ÷ 1,000,000 × Qty
              </p>
            </div>
            <button
              onClick={() =>
                onSendToLog({
                  department: 'cnc',
                  lengthMm: Number(lengthMm) || 0,
                  widthMm: Number(widthMm) || 0,
                  thickMm: Number(thickMm) || 0,
                  plateNos: Number(plateQty) || 1,
                  plateWeightKg: Math.round(plateCalc.rawKg),
                  jobWeightKg: Number(jobCutWt) || Math.round(plateCalc.rawKg),
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md cursor-pointer whitespace-nowrap"
            >
              Send to CNC Log <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Length (mm)
              </label>
              <input
                type="number"
                value={lengthMm}
                onChange={(e) => setLengthMm(e.target.value)}
                className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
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
                className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Thick (mm)
              </label>
              <input
                type="number"
                step="0.5"
                value={thickMm}
                onChange={(e) => setThickMm(e.target.value)}
                className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Plate Qty
              </label>
              <input
                type="number"
                value={plateQty}
                onChange={(e) => setPlateQty(e.target.value)}
                className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Job Cut Wt (kg)
              </label>
              <input
                type="number"
                value={jobCutWt}
                onChange={(e) => setJobCutWt(e.target.value)}
                className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Density (g/cm³)
              </label>
              <input
                type="number"
                step="0.01"
                value={density}
                onChange={(e) => setDensity(e.target.value)}
                className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Plate Rate (₹/kg)
              </label>
              <input
                type="number"
                value={ratePerKg}
                onChange={(e) => setRatePerKg(e.target.value)}
                className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Scrap Rate (₹/kg)
              </label>
              <input
                type="number"
                value={scrapRate}
                onChange={(e) => setScrapRate(e.target.value)}
                className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-[11px] text-slate-500">Raw Plate Weight</p>
              <p className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatNumber(plateCalc.rawKg, 2)} kg
              </p>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                {formatNumber(plateCalc.singleKg, 1)} kg/plate
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Yield / Scrap</p>
              <p className="font-mono text-lg font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                {plateCalc.yieldPct.toFixed(1)}%
              </p>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                {formatNumber(plateCalc.scrapKg, 1)} kg scrap
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Net Material Cost</p>
              <p className="font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                ₹{formatNumber(plateCalc.netCost, 0)}
              </p>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                Surface: {formatNumber(plateCalc.surfaceM2, 1)} m²
              </p>
            </div>
          </div>
        </div>

        {/* Indian Standard Structural Section Lookup */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                  2. Indian Standard Section Lookup
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ISMB, ISMC, ISA, SHS/RHS & Round Bars (Sag Rods / Bed Bolts)
                </p>
              </div>
              <button
                onClick={() =>
                  onSendToLog({
                    department: 'fitup',
                    description: sectionCalc.sec.name,
                    drawingNo: `${sectionCalc.sec.name} ${Math.round(Number(sectionLengthM) * 1000)}MM`,
                    qty: Number(sectionQty) || 1,
                    weightKg: Math.round(sectionCalc.totalWt * 100) / 100,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md cursor-pointer whitespace-nowrap"
              >
                Send to Fitup <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Section
                </label>
                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="w-full h-9 px-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                >
                  {INDIAN_STEEL_SECTIONS.map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name} ({s.weightKgPerM} kg/m)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Length (meters)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={sectionLengthM}
                  onChange={(e) => setSectionLengthM(e.target.value)}
                  className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Piece Qty
                </label>
                <input
                  type="number"
                  value={sectionQty}
                  onChange={(e) => setSectionQty(e.target.value)}
                  className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-[11px] text-slate-500">Unit Weight</p>
                <p className="font-mono font-bold text-base tabular-nums">
                  {formatNumber(sectionCalc.sec.weightKgPerM, 2)} kg/m
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Per Piece</p>
                <p className="font-mono font-bold text-base tabular-nums">
                  {formatNumber(sectionCalc.singleWt, 2)} kg
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Total Weight</p>
                <p className="font-mono font-bold text-base text-blue-700 dark:text-blue-400 tabular-nums">
                  {formatNumber(sectionCalc.totalWt, 1)} kg
                </p>
              </div>
            </div>
          </div>

          {/* Welding Consumables Estimator */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                3. Welding RMT & Consumable Estimator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Estimate MIG wire & SMAW electrode consumption from daily RMT
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Weld Length (RMT)
                </label>
                <input
                  type="number"
                  value={weldRmt}
                  onChange={(e) => setWeldRmt(e.target.value)}
                  className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Fillet Size (mm)
                </label>
                <input
                  type="number"
                  value={filletMm}
                  onChange={(e) => setFilletMm(e.target.value)}
                  className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Weld Passes
                </label>
                <input
                  type="number"
                  min="1"
                  value={passes}
                  onChange={(e) => setPasses(e.target.value)}
                  className="w-full h-9 px-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-[11px] text-slate-500">Weld Metal</p>
                <p className="font-mono font-bold text-base tabular-nums">
                  {formatNumber(weldCalc.weldMetalKg, 2)} kg
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">MIG Wire (~92%)</p>
                <p className="font-mono font-bold text-base text-orange-700 dark:text-orange-400 tabular-nums">
                  {formatNumber(weldCalc.migWireKg, 2)} kg
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">SMAW Rods (~65%)</p>
                <p className="font-mono font-bold text-base tabular-nums">
                  {formatNumber(weldCalc.smawElectrodesKg, 2)} kg
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reference Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
            Quick Reference: Common SSBS Structural Sections
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-left font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2 px-4">Category</th>
                <th className="py-2 px-4">Section</th>
                <th className="py-2 px-4">Dimensions</th>
                <th className="py-2 px-4 text-right">Weight (kg/m)</th>
                <th className="py-2 px-4 text-right">6m Standard Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {INDIAN_STEEL_SECTIONS.slice(0, 14).map((s) => (
                <tr
                  key={s.name}
                  onClick={() => setSelectedSection(s.name)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                >
                  <td className="py-2 px-4 text-slate-500">{s.category}</td>
                  <td className="py-2 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {s.name}
                  </td>
                  <td className="py-2 px-4 font-mono text-slate-600 dark:text-slate-400">
                    {s.dimensions}
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums">
                    {s.weightKgPerM.toFixed(2)}
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {(s.weightKgPerM * 6).toFixed(1)} kg
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
