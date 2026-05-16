import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Ban } from 'lucide-react'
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
import { useMoveContactToBlacklist } from '@/hooks/useContacts'
import type { Contact } from '@/domain'
import { formatPhone } from '@/lib/phone'

const PRESET_REASONS = [
  'Aranmak istemiyor',
  'Yanlış numara',
  'Telefon kullanılmıyor',
  'Şikayet',
]

interface MoveToBlacklistDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  studentId: string
  contact: Contact
}

export function MoveToBlacklistDialog({
  open,
  onOpenChange,
  studentId,
  contact,
}: MoveToBlacklistDialogProps) {
  const mutation = useMoveContactToBlacklist(studentId)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setReason('')
      setError(null)
    }
  }, [open])

  const onSubmit = async () => {
    const trimmed = reason.trim()
    if (trimmed.length < 3) {
      setError('Lütfen en az 3 karakterlik bir sebep girin.')
      return
    }
    try {
      await mutation.mutateAsync({ id: contact.id, reason: trimmed })
      toast.success('Numara kara listeye eklendi.')
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'İşlem başarısız')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
            <Ban className="h-5 w-5 text-destructive" />
          </div>
          <DialogTitle>Kara listeye taşı</DialogTitle>
          <DialogDescription>
            <span className="block">
              <strong>{contact.contactName}</strong> — {formatPhone(contact.phoneNormalized)}
            </span>
            Bu numara aktif listeden çıkartılacak ve tekrar eklenmesi engellenecek. Sadece admin
            kayıtları yönetebilir.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="reason">Sebep *</Label>
            <Textarea
              id="reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                if (error) setError(null)
              }}
              placeholder="Örn: aranmak istemiyor"
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="text-xs text-muted-foreground">Hızlı seçim:</span>
            {PRESET_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className="rounded-full border px-2 py-0.5 text-xs hover:bg-accent"
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            İptal
          </Button>
          <Button variant="destructive" onClick={onSubmit} disabled={mutation.isPending}>
            {mutation.isPending ? 'Taşınıyor…' : 'Kara listeye taşı'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
