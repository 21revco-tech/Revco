import React from "react";

interface RevcoLogoProps {
  variant?: "dark" | "light";
  className?: string;
  showUnderline?: boolean;
}

/**
 * Faithful vector rendering of the official REVCO brand identity wordmark:
 * Wide italic geometric typography with crisp horizontal underline
 * terminating in the signature slanted Racing Red (#D7192D) accent block.
 */
export function RevcoLogo({
  variant = "dark",
  className = "h-8 w-auto",
  showUnderline = true,
}: RevcoLogoProps) {
  const fill = variant === "light" ? "#FFFFFF" : "#111111";

  return (
    <svg
      viewBox={showUnderline ? "0 0 320 62" : "0 0 320 44"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="REVCO"
      role="img"
    >
      <g transform="skewX(-15) translate(16, 0)">
        {/* R */}
        <path
          d="M6 38V8H40C47.5 8 51.8 11.4 51.8 17.5C51.8 22.8 48.5 26 42.5 26.8L52.5 38H41.8L32.8 27.6H16.2V38H6ZM16.2 21.1H37.8C40.5 21.1 42 19.9 42 17.7C42 15.6 40.5 14.5 37.8 14.5H16.2V21.1Z"
          fill={fill}
        />
        {/* E */}
        <path
          d="M62 38V8H106V14.5H72.2V19.6H102.5V25.9H72.2V31.5H106.8V38H62Z"
          fill={fill}
        />
        {/* V */}
        <path
          d="M114.5 8H125.8L139.2 30.8L152.6 8H163.6L144.2 38H133.9L114.5 8Z"
          fill={fill}
        />
        {/* C */}
        <path
          d="M180 38C171.6 38 167.2 34.4 167.2 27.2V18.8C167.2 11.6 171.6 8 180 8H216V14.8H182.2C178.9 14.8 177.4 16.2 177.4 19.1V26.9C177.4 29.8 178.9 31.2 182.2 31.2H216V38H180Z"
          fill={fill}
        />
        {/* O */}
        <path
          d="M238.5 38C230.1 38 225.7 34.4 225.7 27.2V18.8C225.7 11.6 230.1 8 238.5 8H264.5C272.9 8 277.3 11.6 277.3 18.8V27.2C277.3 34.4 272.9 38 264.5 38H238.5ZM240.5 31.2H262.5C265.8 31.2 267.2 29.8 267.2 26.9V19.1C267.2 16.2 265.8 14.8 262.5 14.8H240.5C237.2 14.8 235.8 16.2 235.8 19.1V26.9C235.8 29.8 237.2 31.2 240.5 31.2Z"
          fill={fill}
        />
      </g>

      {showUnderline && (
        <>
          {/* Crisp metallic/black horizontal underline */}
          <rect x="8" y="51" width="234" height="2.4" fill={fill} />
          {/* Signature slanted Racing Red (#D7192D) parallelogram accent */}
          <polygon points="256,47.5 294,47.5 289.5,57.5 251.5,57.5" fill="#D7192D" />
        </>
      )}
    </svg>
  );
}

/**
 * Faithful vector rendering of the official REVCO "RC" Monogram
 * from the reverse brand identity card with slanted Racing Red wing accent.
 */
export function RevcoMonogram({
  variant = "dark",
  className = "h-8 w-auto",
}: {
  variant?: "dark" | "light";
  className?: string;
}) {
  const fill = variant === "light" ? "#FFFFFF" : "#111111";

  return (
    <svg
      viewBox="0 0 132 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="RC Monogram"
      role="img"
    >
      <g transform="skewX(-16) translate(16, 0)">
        {/* R */}
        <path
          d="M4 40V8H40C47.8 8 52.2 11.4 52.2 17.8C52.2 23.2 48.6 26.6 42.4 27.4L53 40H41.6L32 28.4H14.8V40H4ZM14.8 21.8H37.8C40.6 21.8 42.2 20.4 42.2 18.2C42.2 15.9 40.6 14.7 37.8 14.7H14.8V21.8Z"
          fill={fill}
        />
        {/* C */}
        <path
          d="M72.5 40C63.8 40 59.2 36.2 59.2 28.8V19.2C59.2 11.8 63.8 8 72.5 8H105.5L101.2 15H74.8C71.3 15 69.8 16.5 69.8 19.6V28.4C69.8 31.5 71.3 33 74.8 33H104.5V40H72.5Z"
          fill={fill}
        />
        {/* Signature Racing Red slanted slash wing */}
        <polygon points="109.5,8 117.5,8 106.5,24 101.5,24" fill="#D7192D" />
      </g>
    </svg>
  );
}
