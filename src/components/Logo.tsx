type Props = {
  className?: string
  size?: number
}

export function TomatoMark({ className, size = 28 }: Props) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16 7c2.8-3 7-3.2 8.4-1.6 1 1.1-.2 2.6-2.6 3.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M16 7c-1.2-2.6-4.4-3.8-6.2-2.4-1.2 1-.6 2.8 1.6 3.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M16 8.2c5.8 0 10.4 4.4 10.4 10.4C26.4 25.4 21.8 29 16 29S5.6 25.4 5.6 18.6C5.6 12.6 10.2 8.2 16 8.2Z"
        fill="#E03C28"
      />
      <path
        d="M16 8.2c2.1 3.2 1.2 6.4-1.8 8.2 3.8.2 6.6-1.6 8-4.6 2.8 2.2 4.2 5.2 4.2 8.8 0 6.8-4.6 10.4-10.4 10.4"
        fill="#C42718"
        opacity=".55"
      />
      <path
        d="M16 6.5c.2 2.4.2 4.2 0 6.2"
        stroke="#2F6B3A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className ?? 'inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight text-ink'}>
      <TomatoMark size={22} />
      Tomato
    </span>
  )
}
