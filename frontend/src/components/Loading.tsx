/** Grey bars where the content will be. */
export function Loading({ rows = 6 }: { rows?: number }) {
  return (
    <div className="panel grid gap-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-6 animate-pulse rounded-md bg-page" />
      ))}
    </div>
  )
}

export function LoadError({ message }: { message: string }) {
  return (
    <p className="panel" role="alert">
      {message}
    </p>
  )
}
