import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CsvStudentRow } from '@/domain'
import { apiClient } from '@/api/clientInstance'

export function useImportCsv() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (rows: CsvStudentRow[]) => apiClient.csv.importStudents(rows),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['students'] })
      qc.invalidateQueries({ queryKey: ['contacts'] })
      qc.invalidateQueries({ queryKey: ['blacklist'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useExportCsv() {
  return useMutation({
    mutationFn: (filter?: Record<string, unknown>) => apiClient.csv.exportStudents(filter),
  })
}
