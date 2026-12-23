interface SteelLogoProps {
  size?: number;
  className?: string;
  animated?: boolean;
}

/**
 * Original geometric metallic S emblem for Steel Client V4.
 * Sharp angled bevels evoking forged titanium and molten amber trim with optional light sweep.
 */
export function SteelLogo({ size = 32, className = '', animated = false }: SteelLogoProps) {
  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden ${animated ? 'steel-logo-animated' : ''} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="steel-metal-hi" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5F7FA" />
            <stop offset="48%" stopColor="#CBD2DC" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <linearGradient id="steel-metal-dark" x1="8" y1="6" x2="32" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1A1F28" />
          </linearGradient>
          <linearGradient id="steel-amber" x1="10" y1="18" x2="30" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF7818" />
            <stop offset="100%" stopColor="#FFB067" />
          </linearGradient>
        </defs>
        <path
          d="M20 2L35 10.5V29.5L20 38L5 29.5V10.5L20 2Z"
          fill="#0B0D11"
          stroke="url(#steel-metal-hi)"
          strokeWidth="1.4"
          strokeOpacity="0.52"
        />
        <path
          d="M12.5 11.5L20 7.5L28 12L25 15.2L20 12.4L15.8 14.8L18.5 17.5L12.5 19.5V11.5Z"
          fill="url(#steel-metal-hi)"
        />
        <path
          d="M27.5 28.5L20 32.5L12 28L15 24.8L20 27.6L24.2 25.2L21.5 22.5L27.5 20.5V28.5Z"
          fill="url(#steel-metal-dark)"
          stroke="#CBD2DC"
          strokeWidth="0.6"
          strokeOpacity="0.4"
        />
        <path
          d="M12.5 19.5L27.5 15.2V20.5L12.5 24.8V19.5Z"
          fill="url(#steel-amber)"
        />
      </svg>
    </span>
  );
}
