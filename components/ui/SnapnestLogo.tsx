import React from "react";

interface SnapnestLogoProps {
  showTagline?: boolean;
  size?: "sm" | "md";
}

export function SnapnestLogo({
  showTagline = false,
  size = "md",
}: SnapnestLogoProps) {
  const iconDimensions = size === "sm" ? 26 : 32;

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <svg
        width={iconDimensions}
        height={iconDimensions}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Back layered screenshot frame */}
        <rect x="7" y="4" width="20" height="16" rx="4" fill="#CBD9EE" />
        {/* Middle layered screenshot frame */}
        <rect x="5" y="8" width="20" height="16" rx="4" fill="#8FB0DE" />
        {/* Front primary screenshot frame */}
        <rect x="3" y="12" width="20" height="16" rx="4" fill="#3B6CB7" />
        {/* Minimal landscape glyph inside front frame */}
        <circle cx="9.5" cy="17.5" r="1.75" fill="#F8F8F6" />
        <path
          d="M5.5 25.2L10.3 20.6C10.9 20 11.85 20 12.45 20.6L14.5 22.6L16.3 20.9C16.9 20.35 17.85 20.35 18.45 20.9L20.5 23V25.5C20.5 25.8 20.25 26 19.95 26H6C5.6 26 5.25 25.5 5.5 25.2Z"
          fill="#F8F8F6"
        />
      </svg>

      <div className="min-w-0">
        <span
          className={`block font-semibold tracking-tight text-ink leading-tight ${
            size === "sm" ? "text-base" : "text-[17px]"
          }`}
        >
          Snapnest
        </span>
        {showTagline && (
          <span className="block text-[11px] text-ink-muted leading-snug truncate">
            Every screenshot has a place.
          </span>
        )}
      </div>
    </div>
  );
}
