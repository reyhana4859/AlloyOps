interface SsbsLogoProps {
  className?: string;
  showSubtext?: boolean;
}

export function SsbsLogo({ className = 'w-9 h-9', showSubtext = false }: SsbsLogoProps) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        viewBox="0 0 64 40"
        className={className}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="SSBS Logo"
      >
        <path
          d="M4 31L18 11L28 24L38 9L52 27L60 17"
          stroke="#1D4ED8"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 31L23 17L32 28L44 13L56 31"
          stroke="#EA580C"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4 36H60"
          stroke="#15803D"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span className="font-display font-extrabold tracking-tight text-slate-900 dark:text-slate-100 text-[15px] whitespace-nowrap">
          SSBS Hub
        </span>
        {showSubtext && (
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
            Starlit Steel Building Solutions
          </span>
        )}
      </div>
    </div>
  );
}
