import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteUnit, fetchUnits, saveUnit, sortUnitsByRecent } from './service'
import type { Unit } from './types'

export const unitsQueryKey = ['units'] as const

export function useUnits(enabled = true) {
  return useQuery({
    queryKey: unitsQueryKey,
    queryFn: fetchUnits,
    enabled,
    retry: false,
  })
}

export function useSaveUnit() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: saveUnit,
    retry: false,
    onSuccess: (savedUnit) => {
      queryClient.setQueryData<Unit[]>(unitsQueryKey, (current = []) =>
        sortUnitsByRecent([...current.filter((unit) => unit.id !== savedUnit.id), savedUnit]),
      )
    },
  })
}

export function useDeleteUnit() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteUnit,
    retry: false,
    onSuccess: (deletedId) => {
      queryClient.setQueryData<Unit[]>(unitsQueryKey, (current = []) =>
        current.filter((unit) => unit.id !== deletedId),
      )
    },
  })
}
