import { Link } from 'react-router-dom';

type LogoProps = {
  /** Show wordmark next to the mark */
  withText?: boolean;
  /** Link to home (default true) */
  link?: boolean;
  className?: string;
  /** Icon size in px */
  size?: number;
};

/** Brand mark: shield + circuit node (emerald). */
export function Logo({ withText = true, link = true, className = '', size = 32 }: LogoProps) {
  const mark = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden={withText ? true : undefined}
        role={withText ? undefined : 'img'}
        aria-label={withText ? undefined : 'CyberQuest 365'}
      >
        <defs>
          <linearGradient id="cq-logo-g" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop stopColor="#34d399" />
            <stop offset="1" stopColor="#059669" />
          </linearGradient>
        </defs>
        <path
          d="M32 4L54 14v18c0 14.5-9.2 24.8-22 28.8C19.2 56.8 10 46.5 10 32V14L32 4z"
          stroke="url(#cq-logo-g)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="30" r="7" stroke="url(#cq-logo-g)" strokeWidth="2.5" />
        <path
          d="M32 23v-5M32 37v5M25 30h-5M39 30h5"
          stroke="url(#cq-logo-g)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M24 44h16" stroke="url(#cq-logo-g)" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      </svg>
      {withText && (
        <span className="font-display text-xl font-bold tracking-tight text-emerald-400">
          CyberQuest <span className="text-emerald-300/90">365</span>
        </span>
      )}
    </span>
  );

  if (!link) return mark;
  return (
    <Link to="/" className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
      {mark}
    </Link>
  );
}
