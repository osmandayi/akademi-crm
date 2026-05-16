import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  AssignStudentDto,
  CreateStudentDto,
  ListParams,
  UpdateStudentDto,
} from '@/domain'
import { apiClient } from '@/api/clientInstance'
import { useAuthStore } from '@/store/authStore'

const studentKeys = {
  all: ['students'] as const,
  list: (userId: string, params: ListParams) =>
    ['students', 'list', userId, params] as const,
  detail: (id: string) => ['students', 'detail', id] as const,
  timeline: (id: string) => ['students', 'timeline', id] as const,
}

export function useStudents(params: ListParams) {
  // Liste RBAC scope'una göre değişiyor — cache user-aware olmalı.
  const userId = useAuthStore((s) => s.user?.id ?? 'anon')
  return useQuery({
    queryKey: studentKeys.list(userId, params),
    queryFn: () => apiClient.students.list(params),
    placeholderData: (prev) => prev,
    enabled: userId !== 'anon',
  })
}

export function useStudent(id: string | undefined) {
  return useQuery({
    queryKey: id ? studentKeys.detail(id) : ['students', 'detail', 'none'],
    queryFn: () => apiClient.students.get(id!),
    enabled: !!id,
  })
}

export function useStudentTimeline(id: string | undefined) {
  return useQuery({
    queryKey: id ? studentKeys.timeline(id) : ['students', 'timeline', 'none'],
    queryFn: () => apiClient.students.timeline(id!),
    enabled: !!id,
  })
}

export function useCreateStudent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateStudentDto) => apiClient.students.create(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: studentKeys.all })
    },
  })
}

export function useUpdateStudent(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: UpdateStudentDto) => apiClient.students.update(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: studentKeys.all })
    },
  })
}

export function useAssignStudent(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: AssignStudentDto) => apiClient.students.assign(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: studentKeys.all })
    },
  })
}

export { studentKeys }
