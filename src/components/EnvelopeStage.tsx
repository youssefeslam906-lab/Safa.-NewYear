import { useState } from 'react';

interface EnvelopeStageProps {
  recipientName: string;
  hint: string;
  onOpened: () => void;
}

export function EnvelopeStage({ recipientName, hint, onOpened }: EnvelopeStageProps) {
  const [isOpening, setIsOpening] = useState(false);

  const handleOpen = () => {
    if (isOpening) return;
    setIsOpening(true);
    window.setTimeout(() => {
      onOpened();
    }, 1050);
  };

  return (
    <section className="stage-enter relative z-10 min-h-screen w-full flex flex-col items-center justify-center px-6 py-16 text-center">
      <h2 className="font-serif-ar text-4xl sm:text-5xl md:text-6xl font-bold text-[#f7efe2] mb-12 tracking-wide">
        إلى {recipientName}
      </h2>

      <button
        type="button"
        onClick={handleOpen}
        aria-label={`افتحي الظرف إلى ${recipientName}`}
        className={`group relative w-full max-w-[340px] sm:max-w-[390px] aspect-[1.45/1] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e6c67c] rounded-xl transition-transform duration-300 ${
          isOpening ? 'scale-105' : 'hover:scale-[1.03] active:scale-[0.99]'
        } ${isOpening ? 'envelope-open' : ''}`}
        style={{ perspective: '1200px' }}
      >
        {/* Inner letter peeking up on open */}
        <div
          className={`absolute inset-x-4 top-3 bottom-3 rounded-lg parchment-card z-10 transition-transform duration-700 ease-out flex items-start justify-center pt-5 will-change-transform ${
            isOpening ? '-translate-y-24 opacity-100' : 'translate-y-2 opacity-90'
          }`}
        >
          <span className="font-serif-ar text-xl text-[#6e1632]">
            {recipientName}،
          </span>
        </div>

        {/* Back pocket */}
        <div className="absolute inset-0 rounded-xl envelope-body overflow-hidden z-20">
          {/* Bottom fold triangles for authentic envelope seam */}
          <svg
            viewBox="0 0 400 276"
            className="w-full h-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polygon points="0,0 200,155 0,276" fill="rgba(128, 30, 62, 0.42)" />
            <polygon points="400,0 200,155 400,276" fill="rgba(112, 24, 54, 0.48)" />
            <polygon points="0,276 200,132 400,276" fill="rgba(78, 15, 36, 0.78)" />
            <polyline
              points="0,276 200,132 400,276"
              fill="none"
              stroke="rgba(230, 198, 124, 0.16)"
              strokeWidth="1.2"
            />
          </svg>
        </div>

        {/* Top rotating flap */}
        <div
          className="envelope-flap-inner absolute inset-x-0 top-0 h-[56%] z-30 pointer-events-none"
        >
          <svg
            viewBox="0 0 400 156"
            className="w-full h-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="flapGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7a1b39" />
                <stop offset="100%" stopColor="#561128" />
              </linearGradient>
            </defs>
            <polygon points="0,0 400,0 200,154" fill="url(#flapGrad)" />
            <polyline
              points="0,0 200,154 400,0"
              fill="none"
              stroke="rgba(230, 198, 124, 0.2)"
              strokeWidth="1.4"
            />
          </svg>
        </div>

        {/* Embossed gold wax seal */}
        <div
          className={`absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-40 w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full wax-seal flex items-center justify-center transition-all duration-500 ${
            isOpening ? 'opacity-0 scale-75' : 'opacity-100 scale-100 group-hover:scale-105'
          }`}
        >
          <svg
            viewBox="0 0 32 32"
            className="w-7 h-7 text-[#5e3c0e]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <line x1="16" y1="6" x2="16" y2="26" />
            <line x1="7.3" y1="11" x2="24.7" y2="21" />
            <line x1="24.7" y1="11" x2="7.3" y2="21" />
          </svg>
        </div>
      </button>

      <p className="mt-10 text-sm sm:text-base text-[#e9d8be]/78 tracking-wide">
        {hint}
      </p>
    </section>
  );
}
