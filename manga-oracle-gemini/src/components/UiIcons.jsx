const baseProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

function Icon({ className = "h-5 w-5", children }) {
  return <svg {...baseProps} className={className}>{children}</svg>;
}

export function HomeIcon(props) {
  return <Icon {...props}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z" /></Icon>;
}

export function DiagnosisIcon(props) {
  return <Icon {...props}><path d="M7 3h10v4H7z" /><path d="M5 5h14v16H5z" /><path d="m8 13 2.2 2.2L16 9.5" /></Icon>;
}

export function SearchIcon(props) {
  return <Icon {...props}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></Icon>;
}

export function LibraryIcon(props) {
  return <Icon {...props}><path d="M4 4h5v16H4zM10 4h5v16h-5zM16.5 5.5l3.5-1 3.5 14-3.5 1z" /></Icon>;
}

export function ThemeIcon(props) {
  return <Icon {...props}><path d="M12 3a9 9 0 1 0 0 18h1.4a2 2 0 0 0 1.4-3.4l-.6-.6a1.5 1.5 0 0 1 1.1-2.6H18a3 3 0 0 0 3-3A8.4 8.4 0 0 0 12 3Z" /><circle cx="7.5" cy="10" r=".8" fill="currentColor" /><circle cx="10" cy="6.8" r=".8" fill="currentColor" /><circle cx="14" cy="6.8" r=".8" fill="currentColor" /></Icon>;
}

export function RankingIcon(props) {
  return <Icon {...props}><path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7" /></Icon>;
}

export function BookmarkIcon(props) {
  return <Icon {...props}><path d="M6 3h12v18l-6-4-6 4V3Z" /></Icon>;
}

export function UserIcon(props) {
  return <Icon {...props}><circle cx="12" cy="8" r="4" /><path d="M4.5 21c1.5-4 4-6 7.5-6s6 2 7.5 6" /></Icon>;
}

export function MenuIcon(props) {
  return <Icon {...props}><path d="M4 7h16M4 12h16M4 17h16" /></Icon>;
}

export function CloseIcon(props) {
  return <Icon {...props}><path d="m6 6 12 12M18 6 6 18" /></Icon>;
}

export function ChevronRightIcon(props) {
  return <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>;
}

export function ArrowRightIcon(props) {
  return <Icon {...props}><path d="M5 12h14M14 7l5 5-5 5" /></Icon>;
}

export function FilterIcon(props) {
  return <Icon {...props}><path d="M4 6h16M7 12h10M10 18h4" /></Icon>;
}

export function GridIcon(props) {
  return <Icon {...props}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></Icon>;
}

export function CheckIcon(props) {
  return <Icon {...props}><path d="m5 12 4 4L19 6" /></Icon>;
}

export function BookOpenIcon(props) {
  return <Icon {...props}><path d="M3 5h6a3 3 0 0 1 3 3v12a3 3 0 0 0-3-3H3V5ZM21 5h-6a3 3 0 0 0-3 3v12a3 3 0 0 1 3-3h6V5Z" /></Icon>;
}

export function SparklesIcon(props) {
  return <Icon {...props}><path d="m12 3 1.4 3.6L17 8l-3.6 1.4L12 13l-1.4-3.6L7 8l3.6-1.4L12 3ZM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8L18 14ZM5 13l.8 2.2L8 16l-2.2.8L5 19l-.8-2.2L2 16l2.2-.8L5 13Z" /></Icon>;
}

export function ClockIcon(props) {
  return <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>;
}

export function ExternalLinkIcon(props) {
  return <Icon {...props}><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" /></Icon>;
}
