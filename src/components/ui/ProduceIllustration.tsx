import React, { useState } from 'react';
import type { ProduceIconKey, TimeOfDayMode } from '../../types/domain';

export const PRODUCE_PHOTO_MAP: Record<ProduceIconKey, string> = {
  kangkung: '/images/produk/kangkung.jpg',
  bayam: '/images/produk/bayam.jpg',
  sawi: '/images/produk/sawi.jpg',
  wortel: '/images/produk/wortel.jpg',
  tomat: '/images/produk/tomat.jpg',
  cabai: '/images/produk/cabai.jpg',
  bawang_merah: '/images/produk/bawang_merah.jpg',
  bawang_putih: '/images/produk/bawang_putih.jpg',
  kunyit: '/images/produk/kunyit.jpg',
  jahe: '/images/produk/jahe.jpg',
  pisang: '/images/produk/pisang.jpg',
  pepaya: '/images/produk/pepaya.jpg',
  jeruk: '/images/produk/jeruk.jpg',
  tempe: '/images/produk/tempe.jpg',
  tahu: '/images/produk/tahu.jpg',
  telur: '/images/produk/telur.jpg',
};

interface ProductPhotoProps {
  iconKey: ProduceIconKey;
  fotoUrl?: string;
  alt: string;
  className?: string;
}

export const ProductPhoto: React.FC<ProductPhotoProps> = ({
  iconKey,
  fotoUrl,
  alt,
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);
  const src = fotoUrl || PRODUCE_PHOTO_MAP[iconKey];

  if (!src || failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-krem/90 p-2">
        <ProduceIllustration iconKey={iconKey} className="w-4/5 h-4/5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

interface ProduceIllustrationProps {
  iconKey: ProduceIconKey;
  className?: string;
}

export const ProduceIllustration: React.FC<ProduceIllustrationProps> = ({
  iconKey,
  className = 'w-16 h-16',
}) => {
  switch (iconKey) {
    case 'kangkung':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#DFF5E6" />
          <path d="M34 62 L38 30 M40 62 L40 24 M46 62 L42 30" stroke="#227C46" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="30" cy="30" rx="8" ry="12" transform="rotate(-24 30 30)" fill="#2E9E5B" />
          <ellipse cx="40" cy="23" rx="7.5" ry="13" fill="#3BB86D" />
          <ellipse cx="50" cy="30" rx="8" ry="12" transform="rotate(24 50 30)" fill="#2E9E5B" />
          <rect x="31" y="51" width="18" height="5" rx="2.5" fill="#F5B700" />
        </svg>
      );
    case 'bayam':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#DFF5E6" />
          <path d="M40 62 V34" stroke="#227C46" strokeWidth="4" strokeLinecap="round" />
          <circle cx="29" cy="35" r="11" fill="#2E9E5B" />
          <circle cx="51" cy="35" r="11" fill="#2E9E5B" />
          <circle cx="40" cy="24" r="12" fill="#3BB86D" />
          <path d="M40 16 V32 M26 35 H34 M46 35 H54" stroke="#DFF5E6" strokeWidth="2" strokeLinecap="round" />
          <rect x="33" y="52" width="14" height="4.5" rx="2" fill="#E0452B" />
        </svg>
      );
    case 'sawi':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#E9F9EE" />
          <path d="M28 58 C24 38 26 20 40 16 C54 20 56 38 52 58 Z" fill="#2E9E5B" />
          <path d="M34 60 C32 42 34 26 40 22 C46 26 48 42 46 60 Z" fill="#DFF5E6" />
          <path d="M40 22 V60" stroke="#227C46" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'wortel':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#FFF0E5" />
          <path d="M35 24 C32 14 25 14 27 22 M40 23 C40 12 45 12 44 23 M45 25 C52 15 56 18 49 26" stroke="#2E9E5B" strokeWidth="4" strokeLinecap="round" />
          <path d="M29 27 C34 22 46 22 51 27 L42 63 C41 66 39 66 38 63 L29 27 Z" fill="#FF8A3D" />
          <path d="M34 36 H42 M36 45 H44 M38 53 H42" stroke="#D9651E" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'tomat':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#FDE8E4" />
          <circle cx="40" cy="44" r="20" fill="#E0452B" />
          <ellipse cx="33" cy="38" rx="4" ry="7" transform="rotate(-20 33 38)" fill="#FF8A75" opacity="0.6" />
          <path d="M40 24 L33 20 L37 27 L31 28 L40 29 L49 28 L43 27 L47 20 Z" fill="#2E9E5B" />
        </svg>
      );
    case 'cabai':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#FDE8E4" />
          <path d="M29 24 C29 18 35 16 38 20" stroke="#2E9E5B" strokeWidth="4" strokeLinecap="round" />
          <path d="M31 25 C22 36 26 57 48 61 C54 62 56 58 51 54 C42 47 41 35 42 26 C42 22 34 21 31 25 Z" fill="#E0452B" />
          <path d="M33 31 C30 38 32 46 39 51" stroke="#FF8A75" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
    case 'bawang_merah':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#F9E8F2" />
          <path d="M40 18 C43 26 56 32 56 46 C56 55 49 62 40 62 C31 62 24 55 24 46 C24 32 37 26 40 18 Z" fill="#A63464" />
          <path d="M40 20 C35 30 33 44 36 60 M40 20 C45 30 47 44 44 60" stroke="#D96B99" strokeWidth="2" />
          <path d="M38 14 L40 20 L43 15" stroke="#2E9E5B" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'bawang_putih':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#F5EAD6" />
          <path d="M40 18 C44 27 57 33 57 46 C57 55 50 61 40 61 C30 61 23 55 23 46 C23 33 36 27 40 18 Z" fill="#FFFDF8" stroke="#D9C6AE" strokeWidth="2.5" />
          <path d="M40 22 C34 32 33 47 36 60 M40 22 C46 32 47 47 44 60" stroke="#E5D5BE" strokeWidth="2" />
          <path d="M37 61 L40 64 L43 61" stroke="#B69F86" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'kunyit':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#FEF6D8" />
          <rect x="20" y="34" width="38" height="16" rx="8" transform="rotate(-18 39 42)" fill="#D98B14" />
          <circle cx="54" cy="36" r="7" fill="#F5B700" stroke="#D98B14" strokeWidth="2.5" />
          <path d="M29 44 L31 48 M38 40 L40 44" stroke="#9C5D05" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'jahe':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#F7EEDB" />
          <path d="M24 46 C22 39 28 35 34 37 C36 27 46 26 48 34 C54 32 60 39 55 46 C58 53 50 58 43 54 C36 58 26 54 24 46 Z" fill="#D5A66A" />
          <path d="M33 43 C36 42 40 43 42 45 M45 40 C48 40 50 42 51 44" stroke="#A6783F" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'pisang':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#FEF6D8" />
          <path d="M24 49 C34 58 54 50 58 28 C58 24 53 23 51 27 C46 40 34 45 25 43 C21 43 21 47 24 49 Z" fill="#F5B700" />
          <path d="M27 54 C39 62 58 53 60 33" stroke="#E09D00" strokeWidth="4" strokeLinecap="round" />
          <circle cx="55" cy="25" r="3" fill="#6E5D55" />
        </svg>
      );
    case 'pepaya':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#FFF0E5" />
          <ellipse cx="40" cy="42" rx="17" ry="23" fill="#2E9E5B" />
          <ellipse cx="40" cy="43" rx="13" ry="18" fill="#FF8A3D" />
          <circle cx="38" cy="39" r="2.2" fill="#3B2F2A" />
          <circle cx="43" cy="42" r="2.2" fill="#3B2F2A" />
          <circle cx="39" cy="47" r="2.2" fill="#3B2F2A" />
          <circle cx="43" cy="49" r="2" fill="#3B2F2A" />
        </svg>
      );
    case 'jeruk':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#FFF0E5" />
          <circle cx="40" cy="44" r="19" fill="#FF8A3D" />
          <circle cx="34" cy="39" r="2" fill="#FFF0E5" opacity="0.7" />
          <path d="M40 25 C43 18 51 17 53 22 C49 26 43 27 40 25 Z" fill="#2E9E5B" />
        </svg>
      );
    case 'tempe':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#DFF5E6" />
          <rect x="20" y="27" width="40" height="28" rx="6" fill="#2E9E5B" />
          <rect x="24" y="31" width="32" height="20" rx="4" fill="#FFF3D6" />
          <circle cx="31" cy="38" r="2.5" fill="#D5A66A" />
          <circle cx="40" cy="37" r="2.5" fill="#D5A66A" />
          <circle cx="49" cy="39" r="2.5" fill="#D5A66A" />
          <circle cx="35" cy="45" r="2.5" fill="#D5A66A" />
          <circle cx="45" cy="45" r="2.5" fill="#D5A66A" />
        </svg>
      );
    case 'tahu':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#F5EAD6" />
          <rect x="22" y="28" width="24" height="24" rx="5" fill="#FFFFFF" stroke="#E2D3BC" strokeWidth="2.5" />
          <rect x="35" y="35" width="24" height="24" rx="5" fill="#FFFDF6" stroke="#D9C5A8" strokeWidth="2.5" />
        </svg>
      );
    case 'telur':
    default:
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#FEF6D8" />
          <ellipse cx="32" cy="44" rx="12" ry="16" fill="#D59A6A" />
          <ellipse cx="48" cy="42" rx="12" ry="16" fill="#E3AE82" />
          <ellipse cx="44" cy="36" rx="3" ry="5" transform="rotate(-18 44 36)" fill="#FFF8EC" opacity="0.55" />
        </svg>
      );
  }
};

/**
 * Empty state waving carrot in basket (PRD Section 10.5)
 */
export const EmptyBasketCarrot: React.FC<{ className?: string }> = ({
  className = 'w-36 h-36',
}) => (
  <svg viewBox="0 0 140 140" className={className} fill="none" aria-hidden="true">
    <circle cx="70" cy="70" r="62" fill="#DFF5E6" opacity="0.6" />
    {/* Waving carrot peeking out */}
    <g className="origin-bottom">
      <path d="M64 36 C59 22 52 24 57 35 M70 35 C70 20 77 21 75 35 M76 37 C84 25 89 29 80 40" stroke="#2E9E5B" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M56 40 C62 34 78 34 84 40 L76 86 C75 90 65 90 64 86 L56 40 Z" fill="#FF8A3D" />
      <circle cx="65" cy="54" r="2.5" fill="#3B2F2A" />
      <circle cx="75" cy="54" r="2.5" fill="#3B2F2A" />
      <path d="M66 61 C69 64 73 64 75 61" stroke="#3B2F2A" strokeWidth="2.5" strokeLinecap="round" />
      {/* Little waving arm */}
      <path d="M82 54 C92 50 96 42 94 37" stroke="#FF8A3D" strokeWidth="4" strokeLinecap="round" />
    </g>
    {/* Woven basket */}
    <path d="M32 76 H108 L100 112 C99 117 94 120 89 120 H51 C46 120 41 117 40 112 L32 76 Z" fill="#D59A6A" stroke="#8C5B32" strokeWidth="3" />
    <path d="M28 76 H112" stroke="#8C5B32" strokeWidth="6" strokeLinecap="round" />
    <path d="M40 90 H100 M43 104 H97 M56 78 V118 M70 78 V118 M84 78 V118" stroke="#A67042" strokeWidth="2.2" />
  </svg>
);

export function resolveTimeSlot(mode: TimeOfDayMode): 'subuh' | 'pagi' | 'sore' {
  if (mode !== 'auto') return mode;
  const h = new Date().getHours();
  if (h < 6) return 'subuh';
  if (h < 14) return 'pagi';
  return 'sore';
}

interface StallHeroProps {
  timeMode: TimeOfDayMode;
  lapakNama: string;
  jamBuka: string;
  jamTutup: string;
  alamat: string;
}

export const StallHeroBanner: React.FC<StallHeroProps> = ({
  timeMode,
  lapakNama,
  jamBuka,
  jamTutup,
  alamat,
}) => {
  const phase = resolveTimeSlot(timeMode);

  const skyStyles = {
    subuh: {
      gradient: 'from-[#2B3263] via-[#6B5489] to-[#F29F7C]',
      badge: 'Subuh · Petik Segar',
      sunColor: '#FFD17A',
      sunY: 54,
      textClass: 'text-white',
      subTextClass: 'text-white/90',
    },
    pagi: {
      gradient: 'from-[#7FD4F8] via-[#B8EAD8] to-[#FFF4CF]',
      badge: 'Pagi Cerah · Ramai Segar',
      sunColor: '#F5B700',
      sunY: 28,
      textClass: 'text-tanah',
      subTextClass: 'text-tanah/80',
    },
    sore: {
      gradient: 'from-[#FF9955] via-[#FFB973] to-[#FFE4B5]',
      badge: 'Sore Hangat · Belanja Pulang Kerja',
      sunColor: '#FFE066',
      sunY: 42,
      textClass: 'text-tanah',
      subTextClass: 'text-tanah/85',
    },
  }[phase];

  return (
    <div
      className={`relative overflow-hidden rounded-[24px] bg-gradient-to-br ${skyStyles.gradient} p-5 sm:p-6 shadow-daun border border-white/50`}
    >
      {/* Decorative morning sun & clouds SVG */}
      <svg
        viewBox="0 0 360 150"
        className="pointer-events-none absolute right-0 top-0 h-full w-64 sm:w-80 opacity-95"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="290" cy={skyStyles.sunY} r="26" fill={skyStyles.sunColor} opacity="0.92" />
        <circle cx="290" cy={skyStyles.sunY} r="38" fill={skyStyles.sunColor} opacity="0.22" />
        {/* Soft clouds */}
        <path d="M180 34 C180 27 188 22 195 25 C200 18 214 20 216 29 C222 30 224 38 218 40 H184 C180 40 180 36 180 34 Z" fill="#FFFFFF" opacity="0.65" />
        {/* Stylized Vegetable Stall */}
        {/* Awning */}
        <path d="M150 72 L162 52 H324 L336 72 Z" fill="#E0452B" />
        <path d="M174 72 L182 52 H204 L198 72 Z" fill="#FFF8EC" />
        <path d="M222 72 L226 52 H248 L246 72 Z" fill="#FFF8EC" />
        <path d="M270 72 L270 52 H292 L294 72 Z" fill="#FFF8EC" />
        {/* Awning scallops */}
        <circle cx="162" cy="72" r="12" fill="#E0452B" />
        <circle cx="186" cy="72" r="12" fill="#FFF8EC" />
        <circle cx="210" cy="72" r="12" fill="#E0452B" />
        <circle cx="234" cy="72" r="12" fill="#FFF8EC" />
        <circle cx="258" cy="72" r="12" fill="#E0452B" />
        <circle cx="282" cy="72" r="12" fill="#FFF8EC" />
        <circle cx="306" cy="72" r="12" fill="#E0452B" />
        <circle cx="324" cy="72" r="12" fill="#FFF8EC" />
        {/* Stall poles & counter */}
        <rect x="166" y="76" width="8" height="68" fill="#8C5B32" />
        <rect x="312" y="76" width="8" height="68" fill="#8C5B32" />
        <rect x="162" y="106" width="162" height="44" rx="6" fill="#C98A55" />
        <rect x="158" y="102" width="170" height="10" rx="4" fill="#8C5B32" />
        {/* Produce baskets on counter */}
        <circle cx="192" cy="96" r="11" fill="#2E9E5B" />
        <circle cx="204" cy="98" r="9" fill="#3BB86D" />
        <circle cx="234" cy="97" r="10" fill="#E0452B" />
        <circle cx="246" cy="98" r="8" fill="#FF8A3D" />
        <circle cx="276" cy="97" r="10" fill="#F5B700" />
        <circle cx="290" cy="98" r="9" fill="#2E9E5B" />
      </svg>

      <div className="relative z-10 max-w-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-tanah shadow-sm backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-daun" />
          {skyStyles.badge} · Buka {jamBuka}–{jamTutup}
        </span>

        <h1 className={`mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight ${skyStyles.textClass}`}>
          {lapakNama}
        </h1>
        <p className={`mt-1 text-sm sm:text-base font-medium leading-snug ${skyStyles.subTextClass}`}>
          {alamat}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-daun text-white px-3 py-1 text-xs font-bold shadow-sm">
            Pre-order tanpa antre
          </span>
          <span className="rounded-full bg-white/90 text-tanah px-3 py-1 text-xs font-bold shadow-sm">
            Antar gabungan hemat ≥50% vs ojol
          </span>
        </div>
      </div>
    </div>
  );
};
