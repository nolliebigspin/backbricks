import { cn } from 'cn';

function Brick() {
  return (
    <>
      <path className="stack-edge" d="M-92 46 0 0l168 84v74l-92 46-168-84Z" />
      <path className="stack-face" d="M-92 46 76 130v74l-168-84Z" />
      <path className="stack-top" d="M-92 46 0 0l168 84-92 46Z" />
      <path className="stack-highlight" d="M-91 47 76 130l91-45M76 131v72" fill="none" />
      {[-16, 38, 92].map((x) => (
        <g key={x} transform={`translate(${x} ${46 + x / 2})`}>
          <ellipse className="stack-bore" rx="26" ry="13" />
          <path className="stack-edge" d="M-26 0a26 13 0 0 0 52 0Q0 12-26 0" />
        </g>
      ))}
    </>
  );
}

/** Decorative running bond for the product overview and the website. */
export function BrickStack({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 560 424" className={cn('brick-stack', className)}>
      <g className="stack-grid" stroke="currentColor" fill="none">
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            opacity=".105"
            d={`M0 ${i * 43 - 121}l560 280 M0 ${i * 43 + 145}l560 -280`}
          />
        ))}
        <path
          strokeDasharray="5 5"
          opacity=".55"
          d="M10 123 546 391M13 35l535 267M23 400 540 141M30 308 542 52"
        />
        <path
          strokeWidth="2"
          d="M57 72h14m-7-7v14m438 123h14m-7-7v14M96 311h14m-7-7v14m320-251h14m-7-7v14"
        />
      </g>
      <path fill="currentColor" opacity=".09" d="M22 235 177 158l357 179-155 77Z" />
      <path fill="currentColor" opacity=".14" d="M54 232 155 182l347 173-101 51Z" />
      <g transform="translate(151 98)">
        <g className="stack-left">
          <Brick />
        </g>
      </g>
      <g transform="translate(329 187)">
        <g className="stack-right">
          <Brick />
        </g>
      </g>
      <g transform="translate(240 63)">
        <g className="stack-crown">
          <Brick />
          <g transform="matrix(1 .5 0 1 -33 100)" fill="currentColor">
            <rect width="20" height="13" x="12" rx="2" />
            <rect width="20" height="13" y="16" rx="2" />
            <rect width="20" height="13" x="24" y="16" rx="2" />
          </g>
        </g>
      </g>
    </svg>
  );
}
