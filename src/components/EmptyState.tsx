interface EmptyStateProps {
  variant:
    | 'mistakes_clear'
    | 'search_empty'
    | 'exam_empty'
    | 'report_empty'
    | 'dictation_empty'
    | 'loading';
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

function EmptyIllustration({ variant }: { variant: EmptyStateProps['variant'] }) {
  if (variant === 'mistakes_clear') {
    return (
      <svg viewBox="0 0 120 96" className="w-28 h-22 mx-auto" aria-hidden="true">
        <ellipse cx="60" cy="76" rx="40" ry="10" fill="#ECF7E2" />
        {/* Clean inkstone */}
        <rect x="34" y="54" width="52" height="22" rx="8" fill="#2B3645" />
        <ellipse cx="60" cy="63" rx="16" ry="5.5" fill="#1A222D" />
        {/* Sprouting feather-green bamboo leaves */}
        <path
          d="M60 54 C60 36 62 24 66 16"
          fill="none"
          stroke="#46A302"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M62 38 C48 34 42 24 44 18 C52 20 59 28 62 38 Z"
          fill="#58CC02"
        />
        <path
          d="M64 28 C76 22 84 24 86 30 C78 34 70 33 64 28 Z"
          fill="#7CE02B"
        />
        <circle cx="90" cy="48" r="3" fill="#FF9600" opacity="0.7" />
        <circle cx="28" cy="44" r="2.5" fill="#1CB0F6" opacity="0.7" />
      </svg>
    );
  }

  if (variant === 'search_empty') {
    return (
      <svg viewBox="0 0 120 96" className="w-28 h-22 mx-auto" aria-hidden="true">
        <ellipse cx="60" cy="78" rx="38" ry="8" fill="#EEF4FA" />
        {/* Open scroll */}
        <rect x="26" y="28" width="62" height="44" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
        <line x1="38" y1="42" x2="64" y2="42" stroke="#DCE4EE" strokeWidth="3" strokeLinecap="round" />
        <line x1="38" y1="53" x2="58" y2="53" stroke="#E8ECF2" strokeWidth="3" strokeLinecap="round" />
        {/* Magnifying glass */}
        <circle cx="76" cy="52" r="15" fill="#EBF8FF" stroke="#1CB0F6" strokeWidth="3" />
        <line x1="87" y1="63" x2="97" y2="73" stroke="#1493D1" strokeWidth="4" strokeLinecap="round" />
        <path d="M71 48 Q76 43 81 48" fill="none" stroke="#1CB0F6" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 'exam_empty') {
    return (
      <svg viewBox="0 0 120 96" className="w-28 h-22 mx-auto" aria-hidden="true">
        <ellipse cx="60" cy="78" rx="40" ry="8" fill="#EFF7E8" />
        {/* Paper sheet */}
        <rect x="34" y="18" width="52" height="60" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
        <line x1="46" y1="34" x2="74" y2="34" stroke="#DCE4EE" strokeWidth="3" strokeLinecap="round" />
        <line x1="46" y1="46" x2="68" y2="46" stroke="#E8ECF2" strokeWidth="3" strokeLinecap="round" />
        <line x1="46" y1="58" x2="62" y2="58" stroke="#E8ECF2" strokeWidth="3" strokeLinecap="round" />
        {/* Feather-green seal badge */}
        <circle cx="80" cy="64" r="13" fill="#58CC02" />
        <path
          d="M74 64 L78.5 68.5 L86.5 59.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (variant === 'report_empty') {
    return (
      <svg viewBox="0 0 120 96" className="w-28 h-22 mx-auto" aria-hidden="true">
        <ellipse cx="60" cy="78" rx="38" ry="8" fill="#EEF5FC" />
        {/* Soft octagon radar waiting to grow */}
        <polygon
          points="60,16 84,26 94,50 84,72 60,82 36,72 26,50 36,26"
          fill="#FFFFFF"
          stroke="#DCE4EE"
          strokeWidth="2"
        />
        <polygon
          points="60,30 74,36 80,50 74,64 60,70 46,64 40,50 46,36"
          fill="#F0F9FF"
          stroke="#1CB0F6"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
        <circle cx="60" cy="50" r="6" fill="#58CC02" />
        <circle cx="74" cy="36" r="3" fill="#1CB0F6" />
        <circle cx="46" cy="64" r="3" fill="#FF9600" />
      </svg>
    );
  }

  if (variant === 'dictation_empty') {
    return (
      <svg viewBox="0 0 120 96" className="w-28 h-22 mx-auto" aria-hidden="true">
        <ellipse cx="60" cy="78" rx="36" ry="8" fill="#FFF6E6" />
        <rect x="34" y="24" width="52" height="52" rx="10" fill="#FFFFFF" stroke="#E5E9F0" strokeWidth="2.5" />
        <line x1="60" y1="26" x2="60" y2="74" stroke="#F4D3D3" strokeWidth="1.5" strokeDasharray="3 3" />
        <line x1="36" y1="50" x2="84" y2="50" stroke="#F4D3D3" strokeWidth="1.5" strokeDasharray="3 3" />
        <path
          d="M50 50 L57 57 L71 42"
          fill="none"
          stroke="#58CC02"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // loading
  return (
    <svg viewBox="0 0 120 80" className="w-24 h-16 mx-auto" aria-hidden="true">
      <circle cx="38" cy="40" r="8" fill="#58CC02" opacity="0.9">
        <animate attributeName="opacity" values="0.35;1;0.35" dur="1.1s" repeatCount="indefinite" begin="0s" />
      </circle>
      <circle cx="60" cy="40" r="8" fill="#1CB0F6" opacity="0.9">
        <animate attributeName="opacity" values="0.35;1;0.35" dur="1.1s" repeatCount="indefinite" begin="0.2s" />
      </circle>
      <circle cx="82" cy="40" r="8" fill="#FF9600" opacity="0.9">
        <animate attributeName="opacity" values="0.35;1;0.35" dur="1.1s" repeatCount="indefinite" begin="0.4s" />
      </circle>
    </svg>
  );
}

export default function EmptyState({
  variant,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`text-center mx-auto flex flex-col items-center justify-center ${
        compact ? 'py-7 px-4 max-w-md' : 'py-12 sm:py-16 px-6 max-w-lg'
      }`}
    >
      <EmptyIllustration variant={variant} />
      <h2
        className={`font-display font-bold text-[#1A222D] tracking-wide [text-wrap:balance] ${
          compact ? 'mt-4 text-lg' : 'mt-5 text-xl sm:text-2xl'
        }`}
      >
        {title}
      </h2>
      <p
        className={`mt-2.5 text-[#5B6778] leading-[1.85] tracking-[0.015em] ${
          compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-[15px]'
        }`}
      >
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="duo-btn-green px-6 py-2.5 text-sm whitespace-nowrap"
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="duo-btn-white px-5 py-2.5 text-sm whitespace-nowrap"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
