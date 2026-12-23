import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';
import type { MemoryItem, MemoryThemeVariant } from '../lib/defaults';

interface MemoriesGalleryProps {
  memories: MemoryItem[];
}

function PolaroidArt({ variant }: { variant: MemoryThemeVariant }) {
  const palettes: Record<MemoryThemeVariant, { bg: string; glow: string; stroke: string }> = {
    rose: {
      bg: 'from-[#4f162b] via-[#2b0b18] to-[#17060d]',
      glow: 'rgba(232, 165, 178, 0.32)',
      stroke: '#f0cad0',
    },
    gold: {
      bg: 'from-[#462916] via-[#24130b] to-[#140905]',
      glow: 'rgba(234, 198, 122, 0.32)',
      stroke: '#efd294',
    },
    twilight: {
      bg: 'from-[#281534] via-[#1c0c24] to-[#110616]',
      glow: 'rgba(218, 190, 224, 0.28)',
      stroke: '#ead8e7',
    },
    crimson: {
      bg: 'from-[#5a1126] via-[#340917] to-[#18040b]',
      glow: 'rgba(238, 152, 166, 0.28)',
      stroke: '#f3ccd3',
    },
    moon: {
      bg: 'from-[#1e152c] via-[#140d1d] to-[#0c0712]',
      glow: 'rgba(244, 226, 180, 0.32)',
      stroke: '#f4e0b4',
    },
    spark: {
      bg: 'from-[#3c1423] via-[#250b16] to-[#12050a]',
      glow: 'rgba(236, 199, 118, 0.32)',
      stroke: '#f2d99d',
    },
  };

  const p = palettes[variant] ?? palettes.rose;

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br ${p.bg} flex items-center justify-center p-5 overflow-hidden`}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${p.glow} 0%, transparent 65%)`,
        }}
      />
      <svg
        viewBox="0 0 120 120"
        className="relative z-10 w-24 h-24 opacity-90"
        fill="none"
        aria-hidden="true"
      >
        {variant === 'moon' ? (
          <>
            <path
              d="M68 24 A34 34 0 1 0 92 78 A26 26 0 1 1 68 24 Z"
              stroke={p.stroke}
              strokeWidth="1.6"
              fill="rgba(244,224,180,0.12)"
            />
            <circle cx="84" cy="36" r="2" fill={p.stroke} />
            <circle cx="96" cy="52" r="1.4" fill={p.stroke} />
            <circle cx="30" cy="40" r="1.5" fill={p.stroke} />
          </>
        ) : variant === 'rose' || variant === 'crimson' ? (
          <>
            <path
              d="M60 92 C60 92 22 69 22 44 C22 30 33 21 45 21 C52 21 57 25 60 31 C63 25 68 21 75 21 C87 21 98 30 98 44 C98 69 60 92 60 92 Z"
              stroke={p.stroke}
              strokeWidth="1.6"
              fill="rgba(240,202,208,0.1)"
            />
            <circle cx="60" cy="54" r="3" fill={p.stroke} opacity="0.6" />
          </>
        ) : variant === 'gold' || variant === 'spark' ? (
          <>
            <path
              d="M60 16 L65 50 L98 55 L65 60 L60 94 L55 60 L22 55 L55 50 Z"
              stroke={p.stroke}
              strokeWidth="1.5"
              fill="rgba(242,217,157,0.12)"
            />
            <circle cx="86" cy="30" r="2" fill={p.stroke} />
            <circle cx="34" cy="82" r="1.8" fill={p.stroke} />
          </>
        ) : (
          <>
            <circle cx="60" cy="60" r="30" stroke={p.stroke} strokeWidth="1.2" strokeDasharray="3 4" />
            <path
              d="M60 22 L62 56 L92 60 L62 64 L60 98 L58 64 L28 60 L58 56 Z"
              stroke={p.stroke}
              strokeWidth="1.4"
              fill="rgba(234,216,231,0.12)"
            />
          </>
        )}
      </svg>
    </div>
  );
}

function PolaroidPhoto({ item }: { item: MemoryItem }) {
  const [failed, setFailed] = useState(false);

  if (item.imageUrl && !failed) {
    return (
      <img
        src={item.imageUrl}
        alt={item.caption || 'ذكرى'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    );
  }

  return <PolaroidArt variant={item.themeVariant} />;
}

export function MemoriesGallery({ memories }: MemoriesGalleryProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const scrollByDir = (dir: 'prev' | 'next') => {
    const el = scrollRef.current;
    if (!el) return;
    const delta = dir === 'next' ? -300 : 300;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  if (memories.length === 0) return null;

  return (
    <section className="section-isolate relative z-10 w-full py-20 sm:py-24 overflow-hidden">
      <div className="max-w-5xl mx-auto px-6 text-center mb-8">
        <h2 className="font-serif-ar text-4xl sm:text-5xl font-bold text-[#f7efe2]">
          ذكرياتنا
        </h2>
      </div>

      {/* Fairy light wire spanning across the gallery */}
      <div className="relative w-full max-w-6xl mx-auto">
        <svg
          viewBox="0 0 1200 54"
          className="w-full h-12 sm:h-14 pointer-events-none select-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,18 Q150,48 300,24 T600,26 T900,22 T1200,28"
            fill="none"
            stroke="rgba(235, 196, 128, 0.42)"
            strokeWidth="1.6"
          />
          {[60, 150, 240, 340, 440, 540, 640, 740, 840, 940, 1040, 1140].map((x, idx) => {
            const y = idx % 2 === 0 ? 31 : 25;
            return (
              <g key={x}>
                <circle cx={x} cy={y} r="8" fill="rgba(255, 206, 118, 0.2)" />
                <circle cx={x} cy={y} r="3.4" fill="#ffe6a8" />
              </g>
            );
          })}
        </svg>

        {/* Smooth horizontal Polaroid row — clean cards with no month labels */}
        <div
          ref={scrollRef}
          className="polaroid-scroller flex gap-6 sm:gap-8 overflow-x-auto no-scrollbar px-8 sm:px-14 pt-3 pb-10 -mt-5"
        >
          {memories.map((item, idx) => {
            const tilt =
              idx % 3 === 0
                ? '-rotate-[1.5deg]'
                : idx % 3 === 1
                ? 'rotate-[1.5deg]'
                : '-rotate-[0.8deg]';
            return (
              <article
                key={item.id}
                className={`relative shrink-0 w-[238px] sm:w-[270px] polaroid-card rounded-[4px] p-3 pb-6 text-center hover:rotate-0 ${tilt}`}
              >
                {/* Wooden clothespin */}
                <div
                  aria-hidden="true"
                  className="absolute -top-5 left-1/2 -translate-x-1/2 w-3.5 h-8 rounded-[2px] bg-gradient-to-b from-[#d8b882] via-[#b88f54] to-[#8f6835] z-20 border border-[#6e4c21]/40"
                />

                <div className="w-full aspect-[4/4.35] overflow-hidden bg-[#1e0811]">
                  <PolaroidPhoto item={item} />
                </div>

                {item.caption && (
                  <p className="mt-4 font-serif-ar text-base text-[#4c1c2c] leading-relaxed line-clamp-2 px-1">
                    {item.caption}
                  </p>
                )}
              </article>
            );
          })}
        </div>

        {/* Desktop navigation buttons + hint */}
        <div className="flex items-center justify-center gap-4 mt-1 px-6">
          <button
            type="button"
            onClick={() => scrollByDir('prev')}
            aria-label="الصورة السابقة"
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full border border-[#e6c67c]/30 text-[#f3e1b8] hover:bg-[#3a0d1d]/70 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <p className="text-xs sm:text-sm text-[#e8d9c4]/70">
            اسحبي وشوفي باقي الصور
          </p>
          <button
            type="button"
            onClick={() => scrollByDir('next')}
            aria-label="الصورة التالية"
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full border border-[#e6c67c]/30 text-[#f3e1b8] hover:bg-[#3a0d1d]/70 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>
    </section>
  );
}
