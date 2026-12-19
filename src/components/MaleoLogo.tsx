interface MaleoLogoProps {
  size?: number;
  animateBeam?: boolean;
  className?: string;
}

/**
 * Brand identity emblem for Camsmaleo:
 * Modern geometric Maleo bird silhouette with orange crest (#F97316)
 * and teal laser scan beam (#14B8A6) inside 4 document crop corners.
 */
export function MaleoLogo({ size = 44, animateBeam = false, className = '' }: MaleoLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Background surface */}
      <rect width="64" height="64" rx="16" fill="#0F172A" />

      {/* 4 Document Crop Corner Brackets */}
      <path
        d="M12 22V14C12 12.8954 12.8954 12 14 12H22"
        stroke="#14B8A6"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M42 12H50C51.1046 12 52 12.8954 52 14V22"
        stroke="#14B8A6"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M12 42V50C12 51.1046 12.8954 52 14 52H22"
        stroke="#14B8A6"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M52 42V50C52 51.1046 51.1046 52 50 52H42"
        stroke="#14B8A6"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Modern Maleo Bird Silhouette */}
      {/* Orange Maleo Crest (Jambul Oranye) */}
      <path
        d="M34 15.5C37.5 14 41.5 15.8 42.5 19.2C39.2 19.4 36.4 20.6 34.4 22.4C33 20.4 32.8 17.5 34 15.5Z"
        fill="#F97316"
      />

      {/* Bird Body & Wing */}
      <path
        d="M21 44C21.8 34.5 27.6 25.4 35.8 22.8C39.4 21.7 43 23.2 44.5 26.2L48 27.6L44.2 30.2C43.1 35.4 39.2 41.2 32.6 44H21Z"
        fill="#F8FAFC"
      />
      {/* Subtle Wing Detail */}
      <path
        d="M25.5 41.2C28 36.2 32.5 32.5 37.8 31.2"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Eye */}
      <circle cx="40" cy="26.3" r="1.4" fill="#0F172A" />

      {/* Teal Laser Scanner Line */}
      <g className={animateBeam ? 'animate-scan-beam' : undefined}>
        <line
          x1="15"
          y1="34"
          x2="49"
          y2="34"
          stroke="#14B8A6"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <rect x="15" y="34" width="34" height="5" fill="#14B8A6" fillOpacity="0.18" />
      </g>
    </svg>
  );
}
