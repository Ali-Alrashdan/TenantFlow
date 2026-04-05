'use client'

import { useState, useCallback } from 'react'

export interface AsyncState<T> {
  data: T | null
  isLoading: boolean
  error: string | null
}

export interface UseAsyncReturn<T, Args extends any[]> extends AsyncState<T> {
  execute: (...args: Args) => Promise<T | null>
  reset: () => void
  setData: (data: T | null) => void
}

export function useAsync<T, Args extends any[] = []>(
  asyncFunction: (...args: Args) => Promise<T>
): UseAsyncReturn<T, Args> {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    isLoading: false,
    error: null,
  })

  const execute = useCallback(
    async (...args: Args): Promise<T | null> => {
      setState({ data: null, isLoading: true, error: null })
      try {
        const result = await asyncFunction(...args)
        setState({ data: result, isLoading: false, error: null })
        return result
      } catch (err: any) {
        const errorMessage = err.message || 'An error occurred'
        setState({ data: null, isLoading: false, error: errorMessage })
        return null
      }
    },
    [asyncFunction]
  )

  const reset = useCallback(() => {
    setState({ data: null, isLoading: false, error: null })
  }, [])

  const setData = useCallback((data: T | null) => {
    setState((prev) => ({ ...prev, data }))
  }, [])

  return {
    ...state,
    execute,
    reset,
    setData,
  }
}

export function useAsyncCallback<T, Args extends any[] = []>(
  asyncFunction: (...args: Args) => Promise<T>,
  deps: React.DependencyList = []
): UseAsyncReturn<T, Args> {
  const memoizedFn = useCallback(asyncFunction, deps)
  return useAsync(memoizedFn)
}
