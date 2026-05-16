import { FileSpreadsheet } from 'lucide-react'
import { CsvImportCard } from './CsvImportCard'
import { CsvExportCard } from './CsvExportCard'

export default function CsvPage() {
  return (
    <div className="space-y-4">
      <header className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          <FileSpreadsheet className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">CSV İçe / Dışa Aktarım</h1>
          <p className="text-sm text-muted-foreground">
            Toplu öğrenci yükleme ve mevcut listeyi dışa aktarma. Kara liste, duplicate ve geçersiz
            telefon kayıtları otomatik atlanır.
          </p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CsvImportCard />
        </div>
        <CsvExportCard />
      </div>
    </div>
  )
}
