import { useId } from "react";

const WAVE = "Q36.25 322 65 350T122.5 350T180 350T237.5 350T295 350T352.5 350";

export function Periscope({
  className,
  rising = false,
}: {
  className: string;
  rising?: boolean;
}) {
  const clipId = useId();
  return (
    <svg
      aria-hidden
      viewBox="-10 0 380 400"
      preserveAspectRatio="xMinYMax"
      className={className}
    >
      <clipPath id={clipId}>
        <path d={`M-10 0V350H7.5${WAVE}H370V0Z`} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <g className={rising ? "motion-safe:animate-rise" : undefined}>
          <path
            fill="currentColor"
            d="M65 400V145C65 79 108 41 176 41H278V170H201C184 170 180 184 180 203V400Z"
          />
          <circle className="fill-sky" cx="273" cy="105" r="85" />
          <circle className="fill-frame" cx="273" cy="105" r="65" />
          <path
            className="stroke-on-frame"
            d="M235 100A42 42 0 0 1 273 65"
            fill="none"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <rect
            className="fill-sky"
            x="53"
            y="232"
            width="139"
            height="42"
            rx="17"
          />
        </g>
      </g>
      <path
        className="stroke-sky"
        d={`M7.5 350${WAVE}`}
        fill="none"
        strokeWidth="14"
        strokeLinecap="round"
      />
    </svg>
  );
}
