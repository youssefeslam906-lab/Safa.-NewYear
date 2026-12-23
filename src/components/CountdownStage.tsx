import { useEffect, useState } from 'react';

interface CountdownStageProps {
  targetIso: string;
  subtitle: string;
  allowEarlyOpen: boolean;
  onComplete: () => void;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
}

function computeRemaining(targetIso: string): TimeParts {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 6, reached: false };
  }
  const diff = Math.max(0, targetMs - Date.now());
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, reached: false };
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function CountdownStage({
  targetIso,
  subtitle,
  allowEarlyOpen,
  onComplete,
}: CountdownStageProps) {
  const [remaining, setRemaining] = useState<TimeParts>(() => computeRemaining(targetIso));
  const [dramaticSeconds, setDramaticSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (dramaticSeconds !== null) return;
    const timer = window.setInterval(() => {
      const next = computeRemaining(targetIso);
      setRemaining(next);
      if (next.reached) {
        window.clearInterval(timer);
        onComplete();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetIso, dramaticSeconds, onComplete]);

  useEffect(() => {
    if (dramaticSeconds === null) return;
    if (dramaticSeconds <= 0) {
      const doneTimer = window.setTimeout(() => onComplete(), 450);
      return () => window.clearTimeout(doneTimer);
    }
    const tick = window.setTimeout(() => {
      setDramaticSeconds((prev) => (prev === null ? null : prev - 1));
    }, 850);
    return () => window.clearTimeout(tick);
  }, [dramaticSeconds, onComplete]);

  const displayed =
    dramaticSeconds !== null
      ? { days: 0, hours: 0, minutes: 0, seconds: dramaticSeconds }
      : remaining;

  const boxes = [
    { label: 'ثانية', value: pad2(displayed.seconds) },
    { label: 'دقيقة', value: pad2(displayed.minutes) },
    { label: 'ساعة', value: pad2(displayed.hours) },
    { label: 'يوم', value: pad2(displayed.days) },
  ];

  return (
    <section className="stage-enter relative z-10 min-h-screen w-full flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="max-w-xl w-full flex flex-col items-center">
        <div
          className="font-display text-6xl sm:text-7xl md:text-8xl font-semibold tracking-wider gold-text leading-none"
          style={{ fontFamily: '"Cormorant Garamond", serif' }}
        >
          2027
        </div>
        <p className="mt-2 text-xs sm:text-sm tracking-[0.42em] text-[#e7d6ba]/70 uppercase">
          NEW YEAR
        </p>

        <h1 className="mt-6 font-serif-ar text-4xl sm:text-5xl font-bold text-[#f6eee2] tracking-wide">
          العد التنازلي
        </h1>

        <div
          dir="ltr"
          className="mt-10 grid grid-cols-4 gap-3 sm:gap-4 w-full max-w-md"
          aria-live="polite"
        >
          {[...boxes].reverse().map((box) => (
            <div
              key={box.label}
              className="flex flex-col items-center"
            >
              <div className="w-full aspect-square max-w-[92px] rounded-2xl bg-[#270914]/90 border border-[#e6c67c]/22 shadow-[0_10px_24px_rgba(0,0,0,0.38)] flex items-center justify-center">
                <span
                  className="text-3xl sm:text-4xl md:text-5xl font-medium text-[#f8f0e2] tabular-nums"
                  style={{ fontFamily: '"Cormorant Garamond", serif' }}
                >
                  {box.value}
                </span>
              </div>
              <span className="mt-2.5 text-xs sm:text-sm text-[#e8d9c4]/75">
                {box.label}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-9 text-sm sm:text-base text-[#e8d9c4]/78 leading-relaxed max-w-sm">
          {subtitle}
        </p>

        {(allowEarlyOpen || remaining.reached) && dramaticSeconds === null && (
          <div className="mt-8 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => setDramaticSeconds(5)}
              className="gold-gradient-btn px-7 py-3 rounded-full text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap min-h-[46px]"
            >
              {remaining.reached ? 'افتحي المفاجأة' : 'ابدئي العد التنازلي الآن'}
            </button>
            <button
              type="button"
              onClick={onComplete}
              className="text-xs text-[#e6c67c]/75 hover:text-[#f6e3b5] underline underline-offset-4 transition-colors cursor-pointer py-2"
            >
              تخطي والدخول مباشرة
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
