import { useRef, useState } from 'react'
import { toast } from 'sonner'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
} from 'lucide-react'
import type { ContactRelation, CsvImportReport, CsvStudentRow } from '@/domain'
import { CONTACT_RELATION_LABELS } from '@/domain'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  applyMapping,
  buildSampleCsv,
  downloadAsCsv,
  parseCsvFile,
  validatePreview,
  type ColumnMapping,
  type CsvFieldName,
  type ParsedCsv,
} from '@/lib/csv'
import { useImportCsv } from '@/hooks/useCsv'
import { tryNormalizePhone, formatPhone } from '@/lib/phone'
import { cn } from '@/lib/cn'

type Step = 'select' | 'map' | 'result'

const NONE = '__none__'

const FIELD_LABELS: Record<CsvFieldName, string> = {
  fullName: 'Ad Soyad',
  grade: 'Sınıf',
  school: 'Okul',
  source: 'Kaynak',
  contactName: 'Kontak Adı',
  relation: 'Yakınlık',
  phone: 'Telefon',
  tags: 'Etiketler',
}

const FIELDS: CsvFieldName[] = [
  'fullName',
  'grade',
  'school',
  'source',
  'contactName',
  'relation',
  'phone',
  'tags',
]

const REQUIRED: Set<CsvFieldName> = new Set(['fullName', 'phone'])

export function CsvImportCard() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<Step>('select')
  const [parsed, setParsed] = useState<ParsedCsv | null>(null)
  const [mapping, setMapping] = useState<ColumnMapping>({})
  const [report, setReport] = useState<CsvImportReport | null>(null)
  const [parsing, setParsing] = useState(false)

  const importMut = useImportCsv()

  const reset = () => {
    setStep('select')
    setParsed(null)
    setMapping({})
    setReport(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const onFile = async (file: File) => {
    setParsing(true)
    try {
      const result = await parseCsvFile(file)
      setParsed(result)
      setMapping(result.detectedMapping)
      setStep('map')
      if (result.errors.length > 0) {
        toast.warning(`${result.errors.length} satırda parse uyarısı var.`)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Dosya okunamadı')
    } finally {
      setParsing(false)
    }
  }

  const onDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  const mappedRows: CsvStudentRow[] = parsed ? applyMapping(parsed.rows, mapping) : []
  const validation = parsed ? validatePreview(mapping, mappedRows) : { errors: [], warnings: [] }
  const canSubmit = parsed && validation.errors.length === 0 && mappedRows.length > 0

  const onSubmit = async () => {
    if (!canSubmit) return
    try {
      const result = await importMut.mutateAsync(mappedRows)
      setReport(result)
      setStep('result')
      toast.success(`${result.inserted} öğrenci eklendi.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'İçe aktarım başarısız')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          CSV İçe Aktar
        </CardTitle>
        <CardDescription>
          Toplu öğrenci ve birincil kontak ekleme. Kara listede olan ve duplicate numaralar atlanır.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {step === 'select' && (
          <SelectStep
            fileInputRef={fileInputRef}
            onFile={onFile}
            onDrop={onDrop}
            parsing={parsing}
          />
        )}

        {step === 'map' && parsed && (
          <MapStep
            parsed={parsed}
            mapping={mapping}
            setMapping={setMapping}
            mappedRows={mappedRows}
            validation={validation}
            onBack={reset}
            onSubmit={onSubmit}
            submitting={importMut.isPending}
            canSubmit={!!canSubmit}
          />
        )}

        {step === 'result' && report && (
          <ResultStep report={report} onReset={reset} mappedRows={mappedRows} />
        )}
      </CardContent>
    </Card>
  )
}

function SelectStep({
  fileInputRef,
  onFile,
  onDrop,
  parsing,
}: {
  fileInputRef: React.RefObject<HTMLInputElement>
  onFile: (file: File) => void
  onDrop: (e: React.DragEvent<HTMLLabelElement>) => void
  parsing: boolean
}) {
  const downloadTemplate = () => {
    downloadAsCsv('akademi-crm-ornek.csv', buildSampleCsv())
  }

  return (
    <div className="space-y-3">
      <label
        htmlFor="csv-file"
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-10 text-center transition-colors',
          'hover:border-primary hover:bg-primary/5 cursor-pointer',
        )}
      >
        <FileSpreadsheet className="h-10 w-10 text-muted-foreground" />
        <div className="text-sm">
          <strong>CSV dosyası seçin</strong> veya sürükleyip bırakın
        </div>
        <div className="text-xs text-muted-foreground">
          Excel'den kaydederken <strong>"CSV UTF-8 (Virgülle ayrılmış) (.csv)"</strong> formatını seçin · Türkçe header'lar otomatik tanınır
        </div>
        <input
          id="csv-file"
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onFile(file)
          }}
        />
        {parsing && <p className="mt-2 text-xs text-muted-foreground">İşleniyor…</p>}
      </label>

      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          Beklenen alanlar: Ad Soyad, Sınıf, Okul, Kaynak, Kontak Adı, Yakınlık, Telefon, Etiketler.
        </span>
        <Button variant="outline" size="sm" onClick={downloadTemplate}>
          <Download />
          Örnek şablonu indir
        </Button>
      </div>
    </div>
  )
}

function MapStep({
  parsed,
  mapping,
  setMapping,
  mappedRows,
  validation,
  onBack,
  onSubmit,
  submitting,
  canSubmit,
}: {
  parsed: ParsedCsv
  mapping: ColumnMapping
  setMapping: (m: ColumnMapping) => void
  mappedRows: CsvStudentRow[]
  validation: { errors: string[]; warnings: string[] }
  onBack: () => void
  onSubmit: () => void
  submitting: boolean
  canSubmit: boolean
}) {
  const setField = (field: CsvFieldName, value: string) => {
    const next = { ...mapping }
    if (value === NONE) delete next[field]
    else next[field] = value
    setMapping(next)
  }

  const preview = mappedRows.slice(0, 10)
  const invalidPhones = mappedRows.filter((r) => r.phone && !tryNormalizePhone(r.phone)).length

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FIELDS.map((field) => (
          <div key={field} className="space-y-1">
            <label className="text-xs font-medium">
              {FIELD_LABELS[field]}
              {REQUIRED.has(field) && <span className="text-destructive"> *</span>}
            </label>
            <Select
              value={mapping[field] ?? NONE}
              onValueChange={(v) => setField(field, v)}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Eşleşmedi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>— atla —</SelectItem>
                {parsed.rawHeaders.map((h) => (
                  <SelectItem key={h} value={h}>
                    {h}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>

      {validation.errors.length > 0 && (
        <Banner variant="destructive" title="Devam edilemez">
          <ul className="ml-4 list-disc">
            {validation.errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </Banner>
      )}
      {validation.warnings.length > 0 && (
        <Banner variant="warning" title="Uyarılar">
          <ul className="ml-4 list-disc">
            {validation.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </Banner>
      )}
      {invalidPhones > 0 && (
        <Banner variant="warning" title="Telefon format uyarısı">
          {invalidPhones} satırdaki telefon Türkiye formatına çevrilemez. Bu satırlar
          "geçersiz" olarak raporlanacak.
        </Banner>
      )}

      <div className="rounded-lg border bg-card">
        <div className="border-b bg-muted/30 px-3 py-2 text-xs font-medium text-muted-foreground">
          İlk 10 satır önizleme · toplam {mappedRows.length.toLocaleString('tr-TR')} kayıt
        </div>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-8">#</TableHead>
              <TableHead>Ad Soyad</TableHead>
              <TableHead>Sınıf</TableHead>
              <TableHead>Kontak</TableHead>
              <TableHead>Yakınlık</TableHead>
              <TableHead>Telefon</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {preview.map((row) => {
              const normalized = tryNormalizePhone(row.phone)
              return (
                <TableRow key={row.rowIndex}>
                  <TableCell className="text-xs text-muted-foreground">{row.rowIndex}</TableCell>
                  <TableCell className={cn('text-sm', !row.fullName && 'text-destructive')}>
                    {row.fullName || '—'}
                  </TableCell>
                  <TableCell className="text-xs">{row.grade ?? '—'}</TableCell>
                  <TableCell className="text-xs">{row.contactName}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {CONTACT_RELATION_LABELS[row.relation as ContactRelation]}
                    </Badge>
                  </TableCell>
                  <TableCell className={cn('font-mono text-xs', !normalized && 'text-destructive')}>
                    {normalized ? formatPhone(normalized) : row.phone || '—'}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onBack} disabled={submitting}>
          <RotateCcw />
          Vazgeç
        </Button>
        <Button onClick={onSubmit} disabled={!canSubmit || submitting}>
          {submitting
            ? 'İçe aktarılıyor…'
            : `${mappedRows.length.toLocaleString('tr-TR')} kaydı içe aktar`}
        </Button>
      </div>
    </div>
  )
}

function ResultStep({
  report,
  onReset,
  mappedRows,
}: {
  report: CsvImportReport
  onReset: () => void
  mappedRows: CsvStudentRow[]
}) {
  const downloadBucket = (
    filename: string,
    rows: { rowIndex: number; phone?: string; reason?: string; error?: string }[],
  ) => {
    const indexSet = new Set(rows.map((r) => r.rowIndex))
    const failed = mappedRows.filter((m) => indexSet.has(m.rowIndex))
    const lines = ['rowIndex,fullName,phone,note']
    for (const r of rows) {
      const m = failed.find((x) => x.rowIndex === r.rowIndex)
      const note = r.reason ?? r.error ?? ''
      lines.push(
        [
          r.rowIndex,
          JSON.stringify(m?.fullName ?? ''),
          JSON.stringify(r.phone ?? m?.phone ?? ''),
          JSON.stringify(note),
        ].join(','),
      )
    }
    downloadAsCsv(filename, lines.join('\n'))
  }

  return (
    <div className="space-y-4">
      <Banner variant="success" title="İçe aktarım tamamlandı">
        <strong>{report.inserted.toLocaleString('tr-TR')}</strong> kayıt başarıyla eklendi.{' '}
        {report.total - report.inserted > 0 && (
          <>
            <strong>{report.total - report.inserted}</strong> kayıt atlandı (aşağıdaki sebeplerle).
          </>
        )}
      </Banner>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Toplam" value={report.total} variant="muted" />
        <Stat label="Eklendi" value={report.inserted} variant="success" />
        <Stat label="Atlandı (dup/blacklist)" value={report.duplicates + report.blacklisted} variant="warning" />
        <Stat label="Hatalı" value={report.invalid} variant="destructive" />
      </div>

      <div className="space-y-2">
        <BucketRow
          label="Duplicate (zaten kayıtlı numara)"
          count={report.duplicates}
          onDownload={() =>
            downloadBucket('duplicate.csv', report.duplicateRows)
          }
        />
        <BucketRow
          label="Kara liste eşleşmesi"
          count={report.blacklisted}
          onDownload={() =>
            downloadBucket('blacklisted.csv', report.blacklistedRows)
          }
        />
        <BucketRow
          label="Geçersiz (telefon/format)"
          count={report.invalid}
          onDownload={() => downloadBucket('invalid.csv', report.invalidRows)}
        />
      </div>

      <div className="flex justify-end">
        <Button onClick={onReset}>
          <Upload />
          Yeni dosya yükle
        </Button>
      </div>
    </div>
  )
}

function Stat({
  label,
  value,
  variant,
}: {
  label: string
  value: number
  variant: 'success' | 'warning' | 'destructive' | 'muted'
}) {
  const colors = {
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/15 text-warning-foreground',
    destructive: 'bg-destructive/10 text-destructive',
    muted: 'bg-muted text-muted-foreground',
  }
  return (
    <div className={cn('rounded-md p-3', colors[variant])}>
      <div className="text-xs font-medium uppercase tracking-wide">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value.toLocaleString('tr-TR')}</div>
    </div>
  )
}

function BucketRow({
  label,
  count,
  onDownload,
}: {
  label: string
  count: number
  onDownload: () => void
}) {
  return (
    <div className="flex items-center justify-between rounded-md border p-3 text-sm">
      <div className="flex items-center gap-2">
        <span>{label}</span>
        <Badge variant="outline">{count}</Badge>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={onDownload}
        disabled={count === 0}
      >
        <Download />
        CSV indir
      </Button>
    </div>
  )
}

function Banner({
  variant,
  title,
  children,
}: {
  variant: 'destructive' | 'warning' | 'success'
  title: string
  children: React.ReactNode
}) {
  const variants = {
    destructive: 'border-destructive/30 bg-destructive/5 text-destructive',
    warning: 'border-warning/40 bg-warning/10 text-warning-foreground',
    success: 'border-success/40 bg-success/10 text-success',
  }
  const Icon = variant === 'success' ? CheckCircle2 : AlertCircle
  return (
    <div className={cn('flex gap-3 rounded-md border p-3 text-sm', variants[variant])}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1 space-y-1">
        <div className="font-medium">{title}</div>
        <div className="text-xs">{children}</div>
      </div>
    </div>
  )
}
