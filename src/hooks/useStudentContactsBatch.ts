import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/clientInstance'
import type { Contact } from '@/domain'

/**
 * Liste sayfasında her satır için birincil telefon + nextCallDate göstermek istiyoruz.
 * Mock client'ta toplu bir endpoint olmadığı için liste sayfası gösterilen
 * öğrencilerin id'lerini verir, biz de paralel `contacts.listByStudent`'leri
 * tetikleriz. Backend'de bu tek bir RPC olabilir.
 *
 * Şimdilik basit ve "iyi yeterince" — sayfa başına ~50 contact fetch eder.
 */
export function useStudentContactsBatch(studentIds: string[]) {
  const sortedKey = [...studentIds].sort().join('|')
  return useQuery({
    queryKey: ['contacts', 'batch', sortedKey],
    queryFn: async () => {
      const results = await Promise.all(
        studentIds.map(async (id) => {
          const contacts = await apiClient.contacts.listByStudent(id)
          return [id, contacts] as const
        }),
      )
      const map = new Map<string, Contact[]>()
      for (const [id, contacts] of results) map.set(id, contacts)
      return map
    },
    enabled: studentIds.length > 0,
    staleTime: 15_000,
  })
}
