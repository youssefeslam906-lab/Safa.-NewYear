interface LetterCardProps {
  recipientName: string;
  senderName: string;
  lines: string[];
}

export function LetterCard({ recipientName, senderName, lines }: LetterCardProps) {
  return (
    <section className="section-isolate relative z-10 w-full px-6 pt-16 pb-10 sm:pt-24 sm:pb-14 flex flex-col items-center">
      <p className="text-xs sm:text-sm text-[#e8d9c4]/70 tracking-wide mb-5">
        جواب
      </p>

      <article className="relative w-full max-w-[520px] parchment-card rounded-2xl px-8 py-12 sm:px-12 sm:py-16 text-center overflow-hidden">
        {/* Diagonal burgundy satin ribbon & bow on the top-right corner */}
        <svg
          viewBox="0 0 180 180"
          className="absolute top-0 right-0 w-32 h-32 sm:w-40 sm:h-40 pointer-events-none select-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ribbonGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#942347" />
              <stop offset="50%" stopColor="#6f1632" />
              <stop offset="100%" stopColor="#4c0d21" />
            </linearGradient>
          </defs>
          {/* Ribbon strips wrapping corner */}
          <path d="M52,0 L180,128 L180,104 L76,0 Z" fill="url(#ribbonGrad)" opacity="0.96" />
          {/* Bow loops */}
          <ellipse
            cx="116"
            cy="52"
            rx="19"
            ry="11"
            transform="rotate(-28 116 52)"
            fill="url(#ribbonGrad)"
            stroke="#5a1028"
            strokeWidth="0.8"
          />
          <ellipse
            cx="144"
            cy="82"
            rx="19"
            ry="11"
            transform="rotate(62 144 82)"
            fill="url(#ribbonGrad)"
            stroke="#5a1028"
            strokeWidth="0.8"
          />
          {/* Ribbon tails */}
          <path d="M126,64 Q102,88 86,112 L97,108 Q112,88 131,68 Z" fill="#6f1632" />
          <path d="M132,68 Q112,96 106,120 L116,114 Q124,94 137,72 Z" fill="#591028" />
          {/* Center knot */}
          <circle cx="131" cy="66" r="8" fill="#821e3e" stroke="#450a1d" strokeWidth="1" />
        </svg>

        <h2 className="relative z-10 font-serif-ar text-3xl sm:text-4xl font-bold text-[#6e1632] mb-7">
          {recipientName}،
        </h2>

        <div className="relative z-10 space-y-5 font-serif-ar text-xl sm:text-2xl leading-[1.85] text-[#351720]">
          {lines.map((line, index) => (
            <p key={`${index}-${line.slice(0, 12)}`}>{line}</p>
          ))}
        </div>

        <div className="relative z-10 mt-10 pt-4">
          <p className="font-serif-ar text-3xl sm:text-4xl font-bold text-[#7a1938]">
            {senderName}
          </p>
        </div>
      </article>
    </section>
  );
}
