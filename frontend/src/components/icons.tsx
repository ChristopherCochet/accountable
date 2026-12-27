const PATHS = {
  dashboard: 'M3 17V9m6 8V3m6 14v-6',
  organizations: 'M3 17V4h8v13M11 8h6v9M1.5 17h17M6 7.5h2M6 11h2',
  contacts: 'M13.5 6.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM3 17c.6-4 3.4-5.5 7-5.5s6.4 1.5 7 5.5',
  deals: 'M3 6h14v11H3zM7 6V3h6v3M3 11h14',
  pipeline: 'M3 3h3.5v14H3zM8.3 3h3.5v9H8.3zM13.5 3H17v6h-3.5z',
  call: 'M4 3h3l1.5 4-2 1.5a10 10 0 0 0 5 5l1.5-2 4 1.5v3c0 1-1 1-1.5 1C9 17 3 11 3 4.5 3 4 3 3 4 3z',
  email: 'M2.5 4.5h15v11h-15zM3 5l7 6 7-6',
  note: 'M4 3h12v9l-5 5H4zM11 17v-5h5',
  stage_change: 'M3 10h13M11 5l5 5-5 5',
  status_change: 'M4 10.5l4 4 8-9',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

/** Two sails, from the ship in the Accountable illustration. */
export function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" role="img" aria-label="Accountable">
      <path d="M12 2v18H2C7 15 10.5 9 12 2z" fill="#073B4C" />
      <path d="M15 7c1 6 5 10.5 11 13H15z" fill="#06D6A0" />
      <path d="M3 23h22l-3 4H6z" fill="#073B4C" />
    </svg>
  )
}
