import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { COMPANY_INFO } from '../types/production';

export function CompanyView() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {COMPANY_INFO.name}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {COMPANY_INFO.tagline} · Serving South India for {COMPANY_INFO.experienceYears} years
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="h-64 overflow-hidden">
            <img
              src="/src/assets/images/ssbs_peb_warehouse_1798124907954.jpg"
              alt="Completed Pre-Engineered Steel Building warehouse by SSBS"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
              Turnkey Pre-Engineered Steel Buildings
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
              Established in {COMPANY_INFO.established}, Starlit Steel Building Solutions (SSBS)
              designs, fabricates, and erects heavy industrial sheds, textile knitting and printing
              units, commercial complexes, warehouses, and institutional steel structures across
              South India.
            </p>
          </div>
        </div>

        <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="h-64 overflow-hidden">
            <img
              src="/src/assets/images/ssbs_factory_bay_1798124908496.jpg"
              alt="SSBS heavy steel fabrication plant interior"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
              Head Office & Plant Contact
            </h2>
            <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                <span>{COMPANY_INFO.address}</span>
              </div>
              <div className="flex items-center gap-2.5 font-mono text-xs">
                <Phone className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                <span>{COMPANY_INFO.phones.join(' · ')}</span>
              </div>
              <div className="flex items-center gap-2.5 font-mono text-xs">
                <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                <span>{COMPANY_INFO.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs">
                <Clock className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                <span>{COMPANY_INFO.workingHours}</span>
              </div>
            </div>
            <a
              href={COMPANY_INFO.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline pt-1"
            >
              Visit starlitsteel.com <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100 mb-3">
            Core Products
          </h3>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm text-slate-700 dark:text-slate-300">
            {COMPANY_INFO.products.map((p, i) => (
              <li key={p} className="py-2 flex items-center gap-3">
                <span className="font-mono text-xs text-slate-400">0{i + 1}.</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100 mb-3">
            Engineering & Construction Services
          </h3>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm text-slate-700 dark:text-slate-300">
            {COMPANY_INFO.services.map((s, i) => (
              <li key={s} className="py-2 flex items-center gap-3">
                <span className="font-mono text-xs text-slate-400">0{i + 1}.</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
