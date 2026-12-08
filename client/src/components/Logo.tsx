export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      <path d="M8 30 32 10l24 20v24a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#A99BF0" stroke="#17142B" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="24" cy="38" r="5" fill="#fff" stroke="#17142B" strokeWidth="3" />
      <circle cx="40" cy="38" r="5" fill="#fff" stroke="#17142B" strokeWidth="3" />
      <circle className="pupil" cx="25" cy="38" r="2" fill="#17142B" />
      <circle className="pupil" cx="41" cy="38" r="2" fill="#17142B" />
      <path d="M26 48q6 5 12 0" fill="none" stroke="#17142B" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
