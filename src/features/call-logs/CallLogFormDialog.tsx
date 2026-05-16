import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { PhoneCall } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CallStatusBadge } from '@/components/CallStatusBadge'
import { CALL_STATUSES, type CallStatus } from '@/domain'
import { useCreateCallLog } from '@/hooks/useCallLogs'
import { useConfigSnapshot } from '@/hooks/useConfig'
import { computeNextCallDate } from '@/lib/scheduling'
import { formatDate } from '@/lib/date'
import { formatPhone } from '@/lib/phone'

interface CallLogFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  studentId: string
  contactId: string
  contactName: string
  phoneNormalized: string
}

export function CallLogFormDialog({
  open,
  onOpenChange,
  studentId,
  contactId,
  contactName,
  phoneNormalized,
}: CallLogFormDialogProps) {
  const config = useConfigSnapshot()
  const mutation = useCreateCallLog(studentId)

  const [status, setStatus] = useState<CallStatus>('talked')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setStatus('talked')
      setNote('')
      setError(null)
    }
  }, [open])

  // "Görüşüldü" için not zorunlu — denetim ve kalite için
  const noteRequired = status === 'talked'
  const previewDate = useMemo(
    () => computeNextCallDate(status, config),
    [status, config],
  )

  const onSubmit = async () => {
    if (noteRequired && note.trim().length < 3) {
      setError('"Görüşüldü" için en az 3 karakterlik bir not girin (konuşmanın özeti).')
      return
    }
    try {
      await mutation.mutateAsync({ contactId, status, note: note.trim() })
      toast.success('Arama kaydedildi.')
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Kayıt başarısız')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <PhoneCall className="h-5 w-5 text-primary" />
          </div>
          <DialogTitle>Arama Kaydı</DialogTitle>
          <DialogDescription>
            <span className="block">
              <strong>{contactName}</strong> · {formatPhone(phoneNormalized)}
            </span>
            Bu çağrının sonucunu kaydedin. Sistem son aktivite ve sıradaki arama tarihini otomatik
            günceller.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Sonuç *</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as CallStatus)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CALL_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    <span className="inline-flex items-center gap-2">
                      <CallStatusBadge status={s} />
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="note">
              Not {noteRequired && <span className="text-destructive">*</span>}
            </Label>
            <Textarea
              id="note"
              rows={4}
              value={note}
              onChange={(e) => {
                setNote(e.target.value)
                if (error) setError(null)
              }}
              placeholder={
                noteRequired
                  ? 'Konuşmanın özetini yazın (örn: kayıt için gelecek hafta randevu, fiyat sordu, vs.)'
                  : 'Serbest not (örn: cevap vermedi, küfür etti, sesli mesaja düştü…)'
              }
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="rounded-md border bg-muted/30 p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Sıradaki arama tarihi</span>
              <span className="font-medium">{formatDate(previewDate.toISOString())}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Otomatik hesaplanır. Adminin ayarladığı periyotlardan türer.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            İptal
          </Button>
          <Button onClick={onSubmit} disabled={mutation.isPending}>
            {mutation.isPending ? 'Kaydediliyor…' : 'Kaydet'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
