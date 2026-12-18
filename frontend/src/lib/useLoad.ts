import { useCallback, useEffect, useState } from 'react'
import { getApiError } from './api'

/** Runs an async loader on mount (and when `deps` change), tracking its state. */
export function useLoad<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; error: string; loading: boolean }>({
    data: null,
    error: '',
    loading: true,
  })

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps)

  const reload = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }))
    try {
      const data = await run()
      setState({ data, error: '', loading: false })
    } catch (error) {
      setState((current) => ({ ...current, error: getApiError(error), loading: false }))
    }
  }, [run])

  useEffect(() => {
    reload()
  }, [reload])

  return { ...state, reload }
}
