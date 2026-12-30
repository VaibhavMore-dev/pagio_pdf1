/**
 * Original geometric line-based illustrations for Pagio's upload workspace
 * and three feature panels. Uses only Pagio's locked palette (#0B6B70, #17191C,
 * #5C6066, #FFFFFF) with fine technical strokes inspired by drafting tables.
 */

export function UploadSheetsIllustration({ active = false }: { active?: boolean }) {
  return (
    <svg
      width="160"
      height="126"
      viewBox="0 0 124 98"
      fill="none"
      aria-hidden="true"
      className={`pagio-upload-art h-auto w-[134px] sm:w-[152px] md:w-[168px] ${active ? '-translate-y-1' : ''}`}
    >
      <defs>
        <linearGradient id="pagio-upload-badge" x1="78" y1="58" x2="99" y2="79" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0B6B70" />
          <stop offset="100%" stopColor="#167D78" />
        </linearGradient>
      </defs>

      {/* Back sheet tilted gently left with subtle offset paper shadow */}
      <g className="pagio-upload-sheet-back" transform="rotate(-7 45 55)">
        <rect
          x="21"
          y="21"
          width="48"
          height="62"
          rx="4"
          fill="#0B6B70"
          fillOpacity="0.06"
        />
        <rect
          x="19"
          y="18"
          width="48"
          height="62"
          rx="4"
          fill="#F5F3EC"
          stroke="#17191C"
          strokeOpacity="0.16"
          strokeWidth="1.25"
        />
        <rect
          x="27"
          y="28"
          width="32"
          height="22"
          rx="2"
          fill="#348D85"
          fillOpacity="0.13"
        />
        <line
          x1="27"
          y1="58"
          x2="55"
          y2="58"
          stroke="#17191C"
          strokeOpacity="0.18"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="27"
          y1="66"
          x2="47"
          y2="66"
          stroke="#17191C"
          strokeOpacity="0.12"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Corner drafting crop marks around primary A4 sheet */}
      <path
        d="M38 17V10H45M84 10H91V17M91 79V86H84M45 86H38V79"
        stroke="#0B6B70"
        strokeOpacity={active ? '0.95' : '0.52'}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Primary upright A4 sheet with layered offset paper shadow */}
      <g className="pagio-upload-sheet-front">
        <rect
          x="45"
          y="19"
          width="44"
          height="65"
          rx="4"
          fill="#0B6B70"
          fillOpacity="0.075"
        />
        <rect
          x="43"
          y="15"
          width="44"
          height="65"
          rx="3.5"
          fill="#FFFFFF"
          stroke={active ? '#0B6B70' : '#17191C'}
          strokeOpacity={active ? '0.88' : '0.24'}
          strokeWidth="1.35"
        />

        {/* Photo preview frame inside A4 sheet */}
        <rect
          x="49"
          y="23"
          width="32"
          height="26"
          rx="2.5"
          fill="#348D85"
          fillOpacity="0.1"
          stroke="#0B6B70"
          strokeOpacity="0.34"
          strokeWidth="1.1"
        />
        <circle cx="57" cy="31" r="2.7" fill="#0B6B70" fillOpacity="0.72" />
        <path
          d="M51 46L60 37L67 44L72 39.5L79 46"
          stroke="#0B6B70"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Crisp document lines below photo */}
        <line
          x1="50"
          y1="57"
          x2="80"
          y2="57"
          stroke="#17191C"
          strokeOpacity="0.22"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="50"
          y1="64"
          x2="72"
          y2="64"
          stroke="#17191C"
          strokeOpacity="0.14"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="50"
          y1="71"
          x2="64"
          y2="71"
          stroke="#0B6B70"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Subtle gradient plus badge anchor indicating multi-photo add */}
        <circle cx="88" cy="70" r="13" fill="#0B6B70" fillOpacity="0.12" />
        <circle cx="88" cy="68.5" r="11" fill="url(#pagio-upload-badge)" />
        <path
          d="M88 64V73M83.5 68.5H92.5"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function FeaturePrivacyIllustration() {
  return (
    <svg width="96" height="84" viewBox="0 0 96 84" fill="none" aria-hidden="true" className="pagio-feature-art">
      {/* Offset paper shadow */}
      <rect x="21" y="15" width="44" height="58" rx="4" fill="#0B6B70" fillOpacity="0.065" />
      {/* Background sheet outline */}
      <rect
        x="18"
        y="12"
        width="44"
        height="58"
        rx="4"
        fill="#FFFFFF"
        stroke="#17191C"
        strokeOpacity="0.72"
        strokeWidth="1.4"
      />
      <line x1="27" y1="26" x2="50" y2="26" stroke="#17191C" strokeOpacity="0.2" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="27" y1="34" x2="46" y2="34" stroke="#17191C" strokeOpacity="0.15" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="27" y1="42" x2="42" y2="42" stroke="#17191C" strokeOpacity="0.15" strokeWidth="1.8" strokeLinecap="round" />

      {/* Technical accent ticks */}
      <path d="M13 18V12H19" stroke="#0B6B70" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="77" cy="21" r="2.2" stroke="#348D85" strokeWidth="1.3" />
      <path d="M17 65L20 68" stroke="#0B6B70" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />

      {/* Shield shadow & badge overlapping right corner */}
      <path
        d="M66 33.5L81 38.7V51C81 60.6 74.6 67.4 66 71C57.4 67.4 51 60.6 51 51V38.7L66 33.5Z"
        fill="#0B6B70"
        fillOpacity="0.08"
      />
      <path
        d="M64 31L79 36.2V48.5C79 58.1 72.6 64.9 64 68.5C55.4 64.9 49 58.1 49 48.5V36.2L64 31Z"
        fill="#FFFFFF"
        stroke="#0B6B70"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M64 36L74.5 39.6V48.2C74.5 55.2 69.9 60.2 64 63.1C58.1 60.2 53.5 55.2 53.5 48.2V39.6L64 36Z"
        fill="#348D85"
        fillOpacity="0.12"
      />
      <path
        d="M58.8 49.5L62.5 53.2L69.5 45.8"
        stroke="#0B6B70"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FeatureLayoutIllustration() {
  return (
    <svg width="104" height="84" viewBox="0 0 104 84" fill="none" aria-hidden="true" className="pagio-feature-art">
      {/* Landscape sheet in back */}
      <rect
        x="34"
        y="30"
        width="52"
        height="38"
        rx="3.5"
        fill="#FFFFFF"
        stroke="#17191C"
        strokeOpacity="0.32"
        strokeWidth="1.35"
        strokeDasharray="3 2.5"
      />
      <rect
        x="48"
        y="38"
        width="30"
        height="22"
        rx="2"
        fill="#348D85"
        fillOpacity="0.1"
      />

      {/* Portrait A4 sheet offset shadow */}
      <rect x="21" y="17" width="40" height="56" rx="3.5" fill="#0B6B70" fillOpacity="0.065" />

      {/* Portrait A4 sheet in front */}
      <rect
        x="18"
        y="14"
        width="40"
        height="56"
        rx="3.5"
        fill="#FFFFFF"
        stroke="#17191C"
        strokeOpacity="0.78"
        strokeWidth="1.45"
      />
      {/* Photo frame inside portrait sheet */}
      <rect
        x="24"
        y="22"
        width="28"
        height="22"
        rx="2"
        fill="#348D85"
        fillOpacity="0.12"
        stroke="#0B6B70"
        strokeOpacity="0.45"
        strokeWidth="1.15"
      />
      <path
        d="M26.5 41L33 34.5L39 40L43 36.2L49.5 41"
        stroke="#0B6B70"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="25" y1="52" x2="51" y2="52" stroke="#17191C" strokeOpacity="0.2" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="25" y1="59" x2="43" y2="59" stroke="#17191C" strokeOpacity="0.14" strokeWidth="1.8" strokeLinecap="round" />

      {/* Corner crop marks emphasizing precision layout */}
      <path
        d="M12 16V9H19M57 9H64V16M64 68V75H57M19 75H12V68"
        stroke="#0B6B70"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Rotation indicator arc */}
      <path
        d="M72 20C76.5 21 80 24.5 81 29"
        stroke="#348D85"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M77.5 26.8L81 29.4L83.4 25.8"
        stroke="#348D85"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FeatureSizeIllustration() {
  return (
    <svg width="104" height="84" viewBox="0 0 104 84" fill="none" aria-hidden="true" className="pagio-feature-art">
      {/* Offset paper shadow */}
      <rect x="21" y="15" width="44" height="56" rx="4" fill="#0B6B70" fillOpacity="0.065" />
      {/* Main document card */}
      <rect
        x="18"
        y="12"
        width="44"
        height="56"
        rx="4"
        fill="#FFFFFF"
        stroke="#17191C"
        strokeOpacity="0.75"
        strokeWidth="1.4"
      />
      <line x1="27" y1="24" x2="53" y2="24" stroke="#17191C" strokeOpacity="0.2" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="27" y1="32" x2="47" y2="32" stroke="#17191C" strokeOpacity="0.14" strokeWidth="1.8" strokeLinecap="round" />

      {/* Optimization track inside document */}
      <rect x="27" y="42" width="26" height="5" rx="2.5" fill="#EEF1F2" />
      <rect x="27" y="42" width="16" height="5" rx="2.5" fill="#0B6B70" />
      <circle cx="43" cy="44.5" r="4" fill="#FFFFFF" stroke="#0B6B70" strokeWidth="1.5" />

      <line x1="27" y1="56" x2="53" y2="56" stroke="#17191C" strokeOpacity="0.14" strokeWidth="1.8" strokeLinecap="round" />

      {/* Compact size readout shadow + box */}
      <rect x="53" y="48.5" width="38" height="24" rx="6" fill="#0B6B70" fillOpacity="0.08" />
      <rect
        x="51"
        y="46"
        width="38"
        height="24"
        rx="6"
        fill="#FFFFFF"
        stroke="#0B6B70"
        strokeWidth="1.5"
      />
      <text
        x="70"
        y="61.5"
        textAnchor="middle"
        fill="#0B6B70"
        fontSize="10"
        fontWeight="600"
        fontFamily="inherit"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        200 KB
      </text>

      {/* Downward compression arrow */}
      <path
        d="M74 16V34M69 29L74 34L79 29"
        stroke="#348D85"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="68" y1="12" x2="80" y2="12" stroke="#17191C" strokeOpacity="0.28" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
