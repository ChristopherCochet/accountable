/** "All" plus one button for each choice. */
export function FilterBar({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: Record<string, string>
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {Object.entries({ '': 'All', ...options }).map(([key, name]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          className={`rounded-lg px-3 py-1.5 font-semibold ${
            value === key ? 'bg-ink text-white' : 'bg-page text-quiet'
          }`}
          onClick={() => onChange(key)}
        >
          {name}
        </button>
      ))}
    </div>
  )
}
