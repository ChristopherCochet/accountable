import { useSearchParams } from 'react-router'

/** A filter kept in the address bar, so it can be linked to. Unknown values mean "All". */
export function useUrlFilter(name: string, options: Record<string, string>) {
  const [params, setParams] = useSearchParams()
  const raw = params.get(name) ?? ''
  const value = raw in options ? raw : ''
  const setValue = (next: string) => setParams(next ? { [name]: next } : {}, { replace: true })
  return [value, setValue] as const
}
