const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/** Wine glass: taking a bottle out of the cellar. */
export function GlassIcon({ className = 'size-7' }: { className?: string }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M7 3h10l-.6 5.5a4.4 4.4 0 0 1-8.8 0L7 3z" />
      <path d="M7.5 7.5h9" />
      <path d="M12 13v7M8 21h8" />
    </svg>
  );
}

export function PlusIcon({ className = 'size-7' }: { className?: string }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
