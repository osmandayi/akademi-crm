import { toast } from 'sonner'
import { AlertTriangle } from 'lucide-react'
import type { BlacklistEntry } from '@/domain'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useRemoveBlacklist } from '@/hooks/useBlacklist'
import { formatPhone } from '@/lib/phone'

interface RemoveBlacklistDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  entry: BlacklistEntry
}

export function RemoveBlacklistDialog({ open, onOpenChange, entry }: RemoveBlacklistDialogProps) {
  const mutation = useRemoveBlacklist()

  const onConfirm = async () => {
    try {
      await mutation.mutateAsync(entry.id)
      toast.success('Kara liste kaydı silindi.')
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Silme başarısız')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-warning/15">
            <AlertTriangle className="h-5 w-5 text-warning-foreground" />
          </div>
          <DialogTitle>Kara listeden çıkar?</DialogTitle>
          <DialogDescription className="space-y-2">
            <span className="block">
              <strong>{formatPhone(entry.phoneNormalized)}</strong> kara listeden çıkarılacak.
            </span>
            <span className="block text-foreground">
              Bu numara tekrar yeni bir kontak olarak eklenebilir hale gelir. İşlem denetim
              kayıtlarına yazılır.
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-md border bg-muted/30 p-3 text-xs">
          <div className="text-muted-foreground">Mevcut sebep:</div>
          <div className="mt-0.5 font-medium">{entry.reason}</div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            İptal
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={mutation.isPending}>
            {mutation.isPending ? 'Siliniyor…' : 'Kara listeden çıkar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
