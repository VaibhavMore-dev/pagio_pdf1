interface PagioMarkProps {
  size?: number;
  className?: string;
}

/**
 * Pagio geometric brand mark — a crisp A4 sheet framed with deep-teal
 * corner crop marks and an inner image fold motif.
 */
export function PagioMark({ size = 26, className = '' }: PagioMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="pagio-mark-grad" x1="3" y1="3" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0B6B70" />
          <stop offset="100%" stopColor="#167D78" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="22"
        height="22"
        rx="6"
        fill="url(#pagio-mark-grad)"
      />
      <path
        d="M9.5 7.5H15.25L18.5 10.75V20.5H9.5V7.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M15 7.5V11H18.5"
        stroke="#0B6B70"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.75 15.5L13.5 13.75L15.75 16L16.5 15.25"
        stroke="#0B6B70"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12.25" cy="12.75" r="0.85" fill="#0B6B70" />
    </svg>
  );
}
