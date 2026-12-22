import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'

export interface UseApiDataResult<T> {
  data: T
  loading: boolean
  error: Error | null
  reload: () => Promise<void>
  setData: Dispatch<SetStateAction<T>>
}

export function useApiData<T>(
  loader: () => Promise<T>,
  initialData: T,
): UseApiDataResult<T> {
  const [data, setData] = useState<T>(initialData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const requestIdRef = useRef(0)

  const reload = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)
    try {
      const result = await loader()
      if (requestId !== requestIdRef.current) return
      setData(result)
    } catch (caught) {
      if (requestId !== requestIdRef.current) return
      setError(
        caught instanceof Error
          ? caught
          : new Error('Terjadi kesalahan. Silakan coba lagi.'),
      )
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }, [loader])

  useEffect(() => {
    let active = true
    // Beri jeda satu microtask agar setState awal reload tidak berjalan sinkron di dalam effect.
    void Promise.resolve().then(() => {
      if (active) void reload()
    })
    return () => {
      active = false
      requestIdRef.current += 1
    }
  }, [reload])

  return { data, loading, error, reload, setData }
}
