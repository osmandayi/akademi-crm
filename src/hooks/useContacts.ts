import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateContactDto, UpdateContactDto } from '@/domain'
import { apiClient } from '@/api/clientInstance'
import { studentKeys } from './useStudents'

const contactKeys = {
  all: ['contacts'] as const,
  byStudent: (studentId: string) => ['contacts', 'byStudent', studentId] as const,
}

export function useContactsByStudent(studentId: string | undefined) {
  return useQuery({
    queryKey: studentId ? contactKeys.byStudent(studentId) : ['contacts', 'byStudent', 'none'],
    queryFn: () => apiClient.contacts.listByStudent(studentId!),
    enabled: !!studentId,
  })
}

export function useCreateContact(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: Omit<CreateContactDto, 'studentId'>) =>
      apiClient.contacts.create({ ...dto, studentId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contactKeys.byStudent(studentId) })
      qc.invalidateQueries({ queryKey: studentKeys.detail(studentId) })
    },
  })
}

export function useUpdateContact(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateContactDto }) =>
      apiClient.contacts.update(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contactKeys.byStudent(studentId) })
      qc.invalidateQueries({ queryKey: studentKeys.detail(studentId) })
    },
  })
}

export function useMoveContactToBlacklist(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiClient.contacts.moveToBlacklist(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contactKeys.byStudent(studentId) })
      qc.invalidateQueries({ queryKey: studentKeys.detail(studentId) })
      qc.invalidateQueries({ queryKey: ['blacklist'] })
    },
  })
}

export { contactKeys }
