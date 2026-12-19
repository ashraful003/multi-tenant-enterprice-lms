type IconProps = { className?: string };

export function ShieldArrowIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2 L 20 5 V 11 C 20 16.5 16.6 20.6 12 22 C 7.4 20.6 4 16.5 4 11 V 5 Z" fill="currentColor" />
      <path d="M12 7.5 V 14.5 M 8.8 11.6 L 12 14.8 L 15.2 11.6" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BoltIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M13.5 2 L 5 13.5 H 11 L 10 22 L 19 10 H 13 Z" fill="currentColor" />
    </svg>
  );
}

export function EnvelopeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2" y="4.5" width="20" height="15" rx="2.5" fill="currentColor" />
      <path d="M3.5 7 L 12 13 L 20.5 7" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M7.5 10 V 7.5 a 4.5 4.5 0 0 1 9 0 V 10" stroke="currentColor" strokeWidth="2.4" fill="none" />
      <rect x="4.5" y="10" width="15" height="12" rx="2.5" fill="currentColor" />
      <circle cx="12" cy="15" r="1.7" fill="#fff" />
      <rect x="11.1" y="15.5" width="1.8" height="3.4" rx="0.9" fill="#fff" />
    </svg>
  );
}

export function PeopleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <circle cx="12" cy="7.5" r="3.3" />
      <path d="M5.8 19 C 5.8 14.8 8.6 12.6 12 12.6 C 15.4 12.6 18.2 14.8 18.2 19 Z" />
      <circle cx="5.3" cy="9.3" r="2.4" />
      <path d="M1 18 C 1 15 2.8 13.4 5.2 13.4 C 5.9 13.4 6.5 13.5 7 13.8 C 5.6 15 4.9 16.4 4.8 18 Z" />
      <circle cx="18.7" cy="9.3" r="2.4" />
      <path d="M23 18 C 23 15 21.2 13.4 18.8 13.4 C 18.1 13.4 17.5 13.5 17 13.8 C 18.4 15 19.1 16.4 19.2 18 Z" />
    </svg>
  );
}

export function OpenBookIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M11.2 6.2 C 9 4.8 5.6 4.3 2.5 4.8 V 18.6 C 5.6 18.1 9 18.6 11.2 20 Z" />
      <path d="M12.8 6.2 C 15 4.8 18.4 4.3 21.5 4.8 V 18.6 C 18.4 18.1 15 18.6 12.8 20 Z" />
    </svg>
  );
}

export function RisingBarsIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <rect x="3.5" y="13" width="4.4" height="8" rx="1.2" />
      <rect x="9.8" y="8.5" width="4.4" height="12.5" rx="1.2" />
      <rect x="16.1" y="3.5" width="4.4" height="17.5" rx="1.2" />
    </svg>
  );
}

export function OutlineEnvelopeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="currentColor" strokeWidth="2" fill="none" />
      <path d="M3.5 6.5 L 12 12.8 L 20.5 6.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />
    </svg>
  );
}
