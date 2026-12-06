import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface KayanatLogoProps {
  className?: string;
  alt?: string;
}

export const KAYANAT_LOGO_SRC = '/assets/aistudio/kayanat_logo_444a430c.png';

export function KayanatLogo({
  className = 'h-16 w-auto object-contain',
  alt = 'KAYANAT — كيانات الأولى للمشاريع',
}: KayanatLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="inline-flex items-center gap-2.5 text-[#231F20]">
        <div className="w-9 h-9 rounded-[6px] bg-[#0068B3] text-white flex items-center justify-center shrink-0">
          <Building2 className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="leading-tight text-start">
          <div className="text-sm font-bold tracking-tight">KAYANAT</div>
          <div className="text-[11px] text-[#5E466E]">كيانات الأولى للمشاريع</div>
        </div>
      </div>
    );
  }

  return (
    <img
      src={KAYANAT_LOGO_SRC}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
