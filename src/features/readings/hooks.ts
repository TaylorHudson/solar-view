import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteReading, fetchReadings, saveReading, sortReadingsByRecent } from './service'
import type { Reading, ReadingSaveInput } from './types'

export const readingsQueryKey = ['readings'] as const

export function useReadings(enabled = true) {
  return useQuery({
    queryKey: readingsQueryKey,
    queryFn: fetchReadings,
    enabled,
    retry: false,
  })
}

export function useSaveReading() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: ReadingSaveInput) => saveReading(input),
    retry: false,
    onSuccess: (savedReading) => {
      queryClient.setQueryData<Reading[]>(readingsQueryKey, (current = []) =>
        sortReadingsByRecent([...current.filter((reading) => reading.id !== savedReading.id), savedReading]),
      )
    },
  })
}

export function useDeleteReading() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteReading,
    retry: false,
    onSuccess: (deletedId) => {
      queryClient.setQueryData<Reading[]>(readingsQueryKey, (current = []) =>
        current.filter((reading) => reading.id !== deletedId),
      )
    },
  })
}
