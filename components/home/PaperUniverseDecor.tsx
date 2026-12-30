/**
 * Decorative "Paper Universe" sculptural environment for Pagio's homepage hero.
 * Built strictly with lightweight CSS gradients, subtle layered borders, and tiny
 * inline SVG paper curves — zero WebGL, zero raster assets, zero runtime JS loops.
 * Hidden from assistive technology and never intercepts pointer interaction.
 */

export function PaperUniverseDecor() {
  return (
    <div
      aria-hidden="true"
      className="pagio-universe pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Large sweeping sculptural curved paper ribbon — upper-right & behind hero */}
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pagio-ribbon-desktop absolute inset-0 hidden h-full w-full md:block"
      >
        <defs>
          <linearGradient id="pu-ribbon-a" x1="180" y1="0" x2="1320" y2="780" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
            <stop offset="52%" stopColor="#F5F3EC" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#E8F2F0" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient id="pu-ribbon-b" x1="1280" y1="120" x2="860" y2="860" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="65%" stopColor="#F3F8F7" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#C8DCDA" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="pu-ribbon-edge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0B6B70" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0B6B70" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Sculptural folded arch flowing from top-left across to mid-right */}
        <path
          d="M-80 280 C 120 90, 320 40, 560 120 C 780 192, 960 40, 1260 -40 L 1520 -40 L 1520 340 C 1320 260, 1140 310, 960 400 C 700 530, 320 450, -80 610 Z"
          fill="url(#pu-ribbon-a)"
        />
        <path
          d="M-80 280 C 120 90, 320 40, 560 120 C 780 192, 960 40, 1260 -40"
          stroke="url(#pu-ribbon-edge)"
          strokeWidth="1.2"
        />

        {/* Lower-right layered folded paper plane */}
        <path
          d="M1500 220 C 1360 320, 1240 420, 1280 620 C 1310 770, 1180 860, 980 940 L 1520 940 Z"
          fill="url(#pu-ribbon-b)"
        />
        <path
          d="M1500 220 C 1360 320, 1240 420, 1280 620 C 1310 770, 1180 860, 980 940"
          stroke="#0B6B70"
          strokeOpacity="0.11"
          strokeWidth="1.1"
        />

        {/* Delicate left drafting sweep anchoring workspace */}
        <path
          d="M-40 520 C 110 560, 160 720, 260 920 L -40 920 Z"
          fill="#FFFFFF"
          fillOpacity="0.54"
        />
        <path
          d="M-40 520 C 110 560, 160 720, 260 920"
          stroke="#17191C"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
      </svg>

      {/* Lightweight mobile atmospheric paper curve (soft wash behind header/hero, zero line cutting through text) */}
      <svg
        viewBox="0 0 390 280"
        fill="none"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-x-0 top-0 h-[250px] w-full md:hidden"
      >
        <defs>
          <linearGradient id="pu-mobile-wash" x1="0" y1="0" x2="390" y2="260" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" />
            <stop offset="65%" stopColor="#F5F3EC" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#E8F2F0" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-20 0 H410 V195 C 325 238, 225 215, 130 245 C 65 266, 15 258, -20 242 Z"
          fill="url(#pu-mobile-wash)"
        />
      </svg>

      {/* Floating Object 1: Upper-left miniature photo sheet (desktop xl+) */}
      <div className="pagio-float-slow-a absolute top-[62px] left-[2.2%] hidden xl:block 2xl:left-[4%]">
        <div className="pagio-doc-card w-[104px] -rotate-[9deg] rounded-[5px] p-2.5">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-[#E8F2F0]">
            {/* Minimalist horizon geometry representing a clean photo frame */}
            <svg viewBox="0 0 80 100" fill="none" className="h-full w-full">
              <rect width="80" height="100" fill="#E8F2F0" />
              <circle cx="56" cy="28" r="10" fill="#0B6B70" fillOpacity="0.16" />
              <path d="M0 72 L24 44 L44 64 L58 50 L80 74 L80 100 L0 100 Z" fill="#0B6B70" fillOpacity="0.22" />
              <path d="M0 82 L32 58 L56 78 L80 66 L80 100 L0 100 Z" fill="#0B6B70" fillOpacity="0.34" />
            </svg>
          </div>
          <div className="mt-2 flex items-center justify-between text-[9px] font-semibold tracking-[0.04em] text-ink-subtle tabular-nums">
            <span>IMG</span>
            <span className="text-accent">01</span>
          </div>
        </div>
      </div>

      {/* Floating Object 2: Mid-left tucked folded sheet corner (xl+) */}
      <div className="pagio-float-slow-c absolute bottom-[104px] left-[1.4%] hidden xl:block 2xl:left-[3%]">
        <div className="pagio-doc-card w-[110px] -rotate-[6deg] rounded-[5px] px-3 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-semibold tracking-[0.04em] text-ink-muted tabular-nums">A4</span>
            <span className="text-[9px] font-semibold text-accent tabular-nums">200 KB</span>
          </div>
          <div className="mt-2 h-[5px] w-full overflow-hidden rounded-full bg-teal-soft">
            <div className="h-full w-[68%] rounded-full bg-accent/80" />
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="h-[3px] w-full rounded-full bg-ink/10" />
            <div className="h-[3px] w-[72%] rounded-full bg-ink/8" />
          </div>
        </div>
      </div>

      {/* Floating Object 3: Upper-right hero A4 PDF sculpture pair (lg+) */}
      <div className="absolute top-[52px] right-[2.2%] hidden xl:block 2xl:right-[4.2%]">
        {/* Distant background sheet */}
        <div className="pagio-float-slow-c absolute top-[26px] -left-[34px] opacity-80">
          <div className="pagio-doc-card-soft aspect-[210/297] w-[82px] -rotate-[5deg] rounded-[4px] p-2">
            <div className="aspect-[4/3] w-full rounded-[2px] bg-stone" />
            <div className="mt-2 space-y-1.5">
              <div className="h-[2.5px] w-full rounded-full bg-ink/12" />
              <div className="h-[2.5px] w-4/5 rounded-full bg-ink/8" />
              <div className="h-[2.5px] w-3/5 rounded-full bg-ink/8" />
            </div>
          </div>
        </div>

        {/* Foreground crisp A4 PDF sheet with crop marks */}
        <div className="pagio-float-slow-b relative">
          <div className="pagio-doc-card relative aspect-[210/297] w-[106px] rotate-[7deg] rounded-[4px] p-2.5">
            {/* Fine drafting crop corners */}
            <span className="absolute -top-1.5 -left-1.5 h-3 w-3 border-t border-l border-accent/55" />
            <span className="absolute -top-1.5 -right-1.5 h-3 w-3 border-t border-r border-accent/55" />
            <span className="absolute -bottom-1.5 -left-1.5 h-3 w-3 border-b border-l border-accent/55" />
            <span className="absolute -right-1.5 -bottom-1.5 h-3 w-3 border-r border-b border-accent/55" />

            <div className="flex items-center justify-between text-[8px] font-semibold text-accent">
              <span>PDF</span>
              <span className="tabular-nums text-ink-subtle">02</span>
            </div>
            <div className="mt-1.5 aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-teal-pale">
              <svg viewBox="0 0 80 60" fill="none" className="h-full w-full">
                <rect width="80" height="60" fill="#F3F8F7" />
                <circle cx="23" cy="20" r="6" fill="#0B6B70" fillOpacity="0.35" />
                <path d="M6 50 L28 28 L44 42 L56 32 L74 50 Z" fill="#0B6B70" fillOpacity="0.24" />
              </svg>
            </div>
            <div className="mt-2.5 space-y-1.5">
              <div className="h-[3px] w-full rounded-full bg-ink/15" />
              <div className="h-[3px] w-5/6 rounded-full bg-ink/10" />
              <div className="h-[3px] w-3/4 rounded-full bg-ink/10" />
              <div className="h-[3px] w-1/2 rounded-full bg-accent/35" />
            </div>
            <div className="mt-auto pt-3 text-center text-[7px] font-medium tracking-[0.04em] text-ink-subtle tabular-nums">
              210 × 297
            </div>
          </div>
        </div>
      </div>

      {/* Floating Object 4: Lower-right subtle stacked page markers (xl+) */}
      <div className="pagio-float-slow-a absolute right-[2.8%] bottom-[78px] hidden xl:block 2xl:right-[4.6%]">
        <div className="relative h-[88px] w-[72px]">
          <div className="pagio-doc-card-soft absolute inset-0 rotate-[11deg] rounded-[4px]" />
          <div className="pagio-doc-card absolute inset-0 flex rotate-[4deg] flex-col justify-between rounded-[4px] p-2.5">
            <div className="space-y-1.5">
              <div className="h-[3px] w-3/4 rounded-full bg-ink/14" />
              <div className="h-[3px] w-full rounded-full bg-ink/9" />
              <div className="h-[3px] w-2/3 rounded-full bg-ink/9" />
            </div>
            <div className="flex items-center justify-between text-[8px] font-semibold tabular-nums text-ink-subtle">
              <span>A4</span>
              <span className="text-accent">03</span>
            </div>
          </div>
        </div>
      </div>

      {/* Restrained tablet edge sheet (visible md..xl only) */}
      <div className="absolute top-[42px] -right-4 hidden opacity-70 md:block xl:hidden">
        <div className="pagio-doc-card-soft aspect-[210/297] w-[74px] rotate-[10deg] rounded-[4px] p-2">
          <div className="aspect-[4/3] w-full rounded-[2px] bg-teal-soft" />
          <div className="mt-2 space-y-1.5">
            <div className="h-[2.5px] w-full rounded-full bg-ink/12" />
            <div className="h-[2.5px] w-3/4 rounded-full bg-ink/8" />
          </div>
        </div>
      </div>
    </div>
  );
}
