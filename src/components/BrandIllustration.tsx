export default function BrandIllustration() {
  return (
    <div className="relative h-full min-h-[220px] w-full rounded-xl bg-[#EEF2F7] border border-[#DCE2EC] overflow-hidden flex items-center justify-center p-6">
      <svg
        viewBox="0 0 420 260"
        className="w-full h-full max-w-[400px]"
        role="img"
        aria-label="青山帆影与书卷印章插图"
      >
        {/* Soft sun */}
        <circle cx="316" cy="64" r="34" fill="#FDE68A" opacity="0.7" />
        <circle cx="316" cy="64" r="24" fill="#F59E0B" opacity="0.22" />

        {/* Distant layered mountains (echoing 望天门山 & 望洞庭) */}
        <path
          d="M0 198 Q85 112 162 162 Q232 96 318 156 Q372 118 420 148 L420 260 L0 260 Z"
          fill="#CBD5E1"
          opacity="0.75"
        />
        <path
          d="M0 210 Q74 146 146 184 Q244 128 332 186 Q380 162 420 176 L420 260 L0 260 Z"
          fill="#64748B"
          opacity="0.32"
        />
        <path
          d="M0 222 Q115 190 214 218 Q316 244 420 202 L420 260 L0 260 Z"
          fill="#1D4ED8"
          opacity="0.16"
        />

        {/* Water ripples */}
        <path d="M52 222 Q112 216 172 222" stroke="#1D4ED8" strokeWidth="1.5" strokeLinecap="round" opacity="0.32" fill="none" />
        <path d="M210 232 Q278 226 346 232" stroke="#1D4ED8" strokeWidth="1.5" strokeLinecap="round" opacity="0.28" fill="none" />
        <path d="M108 242 Q168 238 228 242" stroke="#1D4ED8" strokeWidth="1.5" strokeLinecap="round" opacity="0.22" fill="none" />

        {/* Small wooden boat (轻舟已过万重山 / 孤帆一片日边来) */}
        <g transform="translate(232 178)">
          <path d="M-24 14 Q0 24 28 12 L22 10 L-20 11 Z" fill="#18202B" opacity="0.78" />
          <line x1="2" y1="11" x2="2" y2="-28" stroke="#18202B" strokeWidth="2" opacity="0.7" />
          <path d="M2 -26 L22 -2 L2 6 Z" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.4" opacity="0.95" />
        </g>

        {/* Classical scroll / tianzige emblem */}
        <g transform="translate(46 42)">
          <rect x="0" y="0" width="96" height="96" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <line x1="48" y1="8" x2="48" y2="88" stroke="#B91C1C" strokeWidth="1" strokeDasharray="4 4" opacity="0.35" />
          <line x1="8" y1="48" x2="88" y2="48" stroke="#B91C1C" strokeWidth="1" strokeDasharray="4 4" opacity="0.35" />
          <text
            x="48"
            y="64"
            textAnchor="middle"
            fontFamily="Noto Serif SC, serif"
            fontSize="50"
            fontWeight="700"
            fill="#18202B"
          >
            学
          </text>
        </g>

        {/* Subtle red seal stamp */}
        <g transform="translate(154 44)">
          <rect x="0" y="0" width="28" height="28" rx="4" fill="#B91C1C" opacity="0.9" />
          <text
            x="14"
            y="19"
            textAnchor="middle"
            fontFamily="Noto Serif SC, serif"
            fontSize="14"
            fontWeight="700"
            fill="#FFFFFF"
          >
            三
          </text>
        </g>
        <text
          x="154"
          y="96"
          fontFamily="Noto Serif SC, serif"
          fontSize="13"
          fill="#526071"
        >
          温故而知新
        </text>
        <text
          x="154"
          y="116"
          fontFamily="Noto Sans SC, sans-serif"
          fontSize="11"
          fill="#64748B"
        >
          三年级上册期末复习
        </text>
      </svg>
    </div>
  );
}
