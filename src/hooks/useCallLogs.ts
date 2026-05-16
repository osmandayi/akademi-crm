import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateCallLogDto } from '@/domain'
import { apiClient } from '@/api/clientInstance'
import { contactKeys } from './useContacts'
import { studentKeys } from './useStudents'

const callLogKeys = {
  byContact: (contactId: string) => ['callLogs', 'byContact', contactId] as const,
}

export function useCallLogsByContact(contactId: string | undefined) {
  return useQuery({
    queryKey: contactId ? callLogKeys.byContact(contactId) : ['callLogs', 'byContact', 'none'],
    queryFn: () => apiClient.callLogs.listByContact(contactId!),
    enabled: !!contactId,
  })
}

export function useCreateCallLog(studentId?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateCallLogDto) => apiClient.callLogs.create(dto),
    onSuccess: (_log, dto) => {
      qc.invalidateQueries({ queryKey: callLogKeys.byContact(dto.contactId) })
      // Parent contact (lastActionDate/nextCallDate/currentStatus) güncellendi
      if (studentId) {
        qc.invalidateQueries({ queryKey: contactKeys.byStudent(studentId) })
        qc.invalidateQueries({ queryKey: studentKeys.detail(studentId) })
        qc.invalidateQueries({ queryKey: studentKeys.timeline(studentId) })
      } else {
        qc.invalidateQueries({ queryKey: contactKeys.all })
        qc.invalidateQueries({ queryKey: ['students', 'timeline'] })
      }
      // List sayfasındaki birincil telefonun batch'i de yenile
      qc.invalidateQueries({ queryKey: ['contacts', 'batch'] })
    },
  })
}

export { callLogKeys }
