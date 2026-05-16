import { useState } from 'react'
import { toast } from 'sonner'
import { Download, FileDown } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useExportCsv } from '@/hooks/useCsv'
import { downloadAsCsv } from '@/lib/csv'

export function CsvExportCard() {
  const exportMut = useExportCsv()
  const [lastExportAt, setLastExportAt] = useState<Date | null>(null)

  const onExport = async () => {
    try {
      const blob = await exportMut.mutateAsync(undefined)
      const filename = `ogrenciler-${new Date().toISOString().slice(0, 10)}.csv`
      downloadAsCsv(filename, blob)
      setLastExportAt(new Date())
      toast.success('Dışa aktarım hazır.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Dışa aktarım başarısız')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileDown className="h-5 w-5" />
          CSV Dışa Aktar
        </CardTitle>
        <CardDescription>
          Tüm öğrenci kayıtlarını CSV olarak indir. (Filtre desteği Faz 9'da eklenecek; şimdi
          admin scope'un tamamı iner.)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button onClick={onExport} disabled={exportMut.isPending}>
          <Download />
          {exportMut.isPending ? 'Hazırlanıyor…' : 'Öğrencileri indir'}
        </Button>
        {lastExportAt && (
          <p className="text-xs text-muted-foreground">
            Son indirme: {lastExportAt.toLocaleString('tr-TR')}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
