const iconProps = {
  viewBox: "0 0 48 48",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

export function AiSearchIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <rect x="10" y="9" width="20" height="26" rx="3" />
      <path d="M16 15h8M16 21h10M16 27h6" />
      <path d="M30 30l7 7" />
      <circle cx="28" cy="28" r="7" />
      <path d="M35 12l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5 1.5-3z" />
    </svg>
  );
}

export function TasteIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M10 14c0-4 4-7 10-7s10 3 10 7-4 7-10 7h-5l-5 4v-11z" />
      <path d="M29 26c5 0 9 3 9 7s-4 7-9 7h-4l-5 3v-10c0-4 4-7 9-7z" />
      <path d="M20 14c2-4 8-1.5 4 3.5L20 22l-4-4.5c-4-4.5 2-7.5 4-3.5z" />
    </svg>
  );
}

export function MatchScoreIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <circle cx="24" cy="24" r="15" />
      <circle cx="24" cy="24" r="9" />
      <circle cx="24" cy="24" r="3" />
      <path d="M24 5v6M24 37v6M5 24h6M37 24h6" />
      <path d="M31 16l3 3 6-7" />
    </svg>
  );
}

export function TrialReadIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M8 12h13c3 0 5 2 5 5v22c0-3-2-5-5-5H8V12z" />
      <path d="M40 12H27c-3 0-5 2-5 5v22c0-3 2-5 5-5h13V12z" />
      <path d="M31 21h8v8" />
      <path d="M39 21l-10 10" />
    </svg>
  );
}

export function CompletedIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M10 11h13c3 0 5 2 5 5v23c0-3-2-5-5-5H10V11z" />
      <path d="M28 16c0-3 2-5 5-5h5v20" />
      <path d="M30 35l4 4 8-10" />
    </svg>
  );
}

export function ShortReadIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M10 11h13c3 0 5 2 5 5v22c0-3-2-5-5-5H10V11z" />
      <circle cx="34" cy="31" r="9" />
      <path d="M34 26v6l4 2" />
    </svg>
  );
}

export function DarkFantasyIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M24 7c-5 3-7 8-5 13 2 6 8 9 14 7-3 5-9 8-16 6-7-2-11-9-9-16 2-7 8-11 16-10z" />
      <path d="M18 38V26l5-4 5 4v12" />
      <path d="M13 38h22" />
      <path d="M16 30h4M28 30h4" />
      <path d="M23 38v-7h5v7" />
    </svg>
  );
}

export function RomanceIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M10 16c0-4 4-7 10-7s10 3 10 7-4 7-10 7h-5l-5 4V16z" />
      <path d="M29 25c5 0 9 3 9 7s-4 7-9 7h-4l-5 3v-10c0-4 4-7 9-7z" />
      <path d="M24 16c2-4 8-1.5 4 3.5L24 24l-4-4.5c-4-4.5 2-7.5 4-3.5z" />
    </svg>
  );
}

export function BattleIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M24 8l2 12 10-7-7 10 12 2-12 2 7 10-10-7-2 12-2-12-10 7 7-10-12-2 12-2-7-10 10 7 2-12z" />
      <path d="M6 10l6 5M42 10l-6 5M6 38l6-5M42 38l-6-5" />
    </svg>
  );
}

export function AnimeIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <rect x="9" y="11" width="30" height="26" rx="3" />
      <path d="M15 11v26M33 11v26" />
      <path d="M9 18h6M9 30h6M33 18h6M33 30h6" />
      <path d="M22 19l8 5-8 5v-10z" />
    </svg>
  );
}

export function ProfileIcon({ className }) {
  return (
    <svg {...iconProps} className={className}>
      <rect x="11" y="8" width="24" height="32" rx="4" />
      <path d="M17 16h12M17 22h10M17 28h7" />
      <path d="M32 31c2-4 8-1.5 4 3.5L32 39l-4-4.5c-4-4.5 2-7.5 4-3.5z" />
    </svg>
  );
}

const MANGA_HOME_ICONS = {
  ai: AiSearchIcon,
  heart: TasteIcon,
  target: MatchScoreIcon,
  book: CompletedIcon,
  clock: ShortReadIcon,
  cat: DarkFantasyIcon,
  heart_filled: RomanceIcon,
  swords: BattleIcon,
  tv: AnimeIcon,
  clipboard: ProfileIcon,
  aiSearch: AiSearchIcon,
  taste: TasteIcon,
  matchScore: MatchScoreIcon,
  trialRead: TrialReadIcon,
  completed: CompletedIcon,
  shortRead: ShortReadIcon,
  darkFantasy: DarkFantasyIcon,
  romance: RomanceIcon,
  battle: BattleIcon,
  anime: AnimeIcon,
  profile: ProfileIcon,
};

export function MangaHomeIcon({ type, className }) {
  const Icon = MANGA_HOME_ICONS[type];
  return Icon ? <Icon className={className} /> : null;
}
