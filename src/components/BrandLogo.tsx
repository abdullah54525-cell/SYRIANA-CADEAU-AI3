import { useId } from 'react';

interface BrandLogoProps {
  className?: string;
}

export function BrandEmblem({ className = 'w-9 h-9' }: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const boxGradId = `goldBox_${uid}`;
  const lidGradId = `goldLid_${uid}`;
  const ribbonGradId = `goldRibbon_${uid}`;
  const bowGradId = `goldBow_${uid}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={boxGradId} x1="8" y1="18" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBE8A6" />
          <stop offset="45%" stopColor="#D8A742" />
          <stop offset="100%" stopColor="#8F6516" />
        </linearGradient>
        <linearGradient id={lidGradId} x1="6" y1="14" x2="42" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF2C2" />
          <stop offset="50%" stopColor="#E4B852" />
          <stop offset="100%" stopColor="#A6771E" />
        </linearGradient>
        <linearGradient id={ribbonGradId} x1="21" y1="14" x2="27" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#177858" />
          <stop offset="55%" stopColor="#0D5D43" />
          <stop offset="100%" stopColor="#073A29" />
        </linearGradient>
        <linearGradient id={bowGradId} x1="12" y1="6" x2="36" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF1BE" />
          <stop offset="50%" stopColor="#DFB048" />
          <stop offset="100%" stopColor="#9C6E19" />
        </linearGradient>
      </defs>

      {/* Subtle gold luxury sparkle stars */}
      <path
        d="M38.5 7.5L39.4 9.6L41.5 10.5L39.4 11.4L38.5 13.5L37.6 11.4L35.5 10.5L37.6 9.6L38.5 7.5Z"
        fill="#D8A742"
      />
      <circle cx="10.5" cy="10.5" r="1.2" fill="#E4B852" />

      {/* Gift Box Body with Faceted Gold Gradient */}
      <rect
        x="9"
        y="20.5"
        width="30"
        height="20.5"
        rx="3.5"
        fill={`url(#${boxGradId})`}
        stroke="#855D12"
        strokeWidth="1.2"
      />

      {/* Soft specular highlight along box left bevel */}
      <path
        d="M11.5 22.5V38.5"
        stroke="#FFF6D6"
        strokeOpacity="0.65"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Vertical Silk Emerald Ribbon on Box */}
      <rect x="21" y="20.5" width="6" height="20.5" fill={`url(#${ribbonGradId})`} />
      <path
        d="M21 20.5V41M27 20.5V41"
        stroke="#FBE8A6"
        strokeOpacity="0.7"
        strokeWidth="0.7"
      />

      {/* Box Shadow Under Lid */}
      <rect x="9.5" y="20.5" width="29" height="2.2" fill="#5D400A" fillOpacity="0.24" />

      {/* Sculpted Golden Gift Lid */}
      <rect
        x="6.5"
        y="14.5"
        width="35"
        height="6.5"
        rx="2.4"
        fill={`url(#${lidGradId})`}
        stroke="#855D12"
        strokeWidth="1.2"
      />

      {/* Ribbon Wrap Across Lid */}
      <rect x="20.8" y="14.5" width="6.4" height="6.5" fill={`url(#${ribbonGradId})`} />

      {/* Double-Loop Metallic Gold Ribbon Bow */}
      <path
        d="M24 14.8C20.4 7.8 11.8 7.5 13.2 12.2C14.1 15 20.8 15 24 14.8Z"
        fill={`url(#${bowGradId})`}
        stroke="#855D12"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M24 14.8C27.6 7.8 36.2 7.5 34.8 12.2C33.9 15 27.2 15 24 14.8Z"
        fill={`url(#${bowGradId})`}
        stroke="#855D12"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />

      {/* Inner Bow Folds */}
      <path
        d="M22.2 14.2C19.6 10.7 15.8 10.8 16 12.7"
        stroke="#FFF7D6"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M25.8 14.2C28.4 10.7 32.2 10.8 32 12.7"
        stroke="#FFF7D6"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Emerald & Gold Center Clasp Knot */}
      <circle
        cx="24"
        cy="14.6"
        r="2.9"
        fill="#0D5D43"
        stroke="#FBE8A6"
        strokeWidth="1.25"
      />
      <circle cx="24" cy="14.6" r="1.1" fill="#FBE8A6" />
    </svg>
  );
}