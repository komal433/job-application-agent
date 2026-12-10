// Small shared pieces: icons, score rings and rating marks.
const PATHS = {
  home: 'M3 11 12 4l9 7M5 10v10h14V10',
  file: 'M6 3h8l4 4v14H6zM14 3v5h5M9 13h6M9 17h6',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  pen: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  chat: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  upload: 'M12 16V4M7 9l5-5 5 5M4 17v3h16v-3',
  check: 'M5 12.5 10 17 19 7',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  shield: 'M12 3 5 6v6c0 5 3.5 7.5 7 9 3.500-1.500 7-4 7-9V6zM9 12l2 2 4-4',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM5 11a7 7 0 0 0 14 0M12 18v3',
};

export function Icon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#141E38" />
        <rect x="6" y="7" width="20" height="4" rx="1" fill="#fff" />
        <rect x="5" y="14" width="22" height="6" rx="2" fill="#B8EF86" />
        <rect x="6" y="23" width="12" height="4" rx="1" fill="#fff" />
      </svg>
      Callback
    </span>
  );
}

const tone = (v) => (v >= 70 ? '#2E8B3D' : v >= 45 ? '#B77900' : '#C2255C');

export function Ring({ value, label, size = 112 }) {
  const r = 44;
  const len = 2 * Math.PI * r;
  return (
    <svg className="ring" width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${label}: ${value} out of 100`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="#E6E9F0" strokeWidth="9" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={tone(value)} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(len * value) / 100} ${len}`} transform="rotate(-90 50 50)" />
      <text x="50" y="50" dominantBaseline="central" textAnchor="middle">{value}</text>
    </svg>
  );
}

export function Marks({ n }) {
  return (
    <span className="marks" role="img" aria-label={`${n} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}
    </span>
  );
}
