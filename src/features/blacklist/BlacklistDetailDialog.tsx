import { Ban } from 'lucide-react'
import type { BlacklistEntry } from '@/domain'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useUsers } from '@/hooks/useUsers'
import { formatDateTime, formatRelative } from '@/lib/date'
import { formatPhone } from '@/lib/phone'

interface BlacklistDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  entry: BlacklistEntry
}

export function BlacklistDetailDialog({ open, onOpenChange, entry }: BlacklistDetailDialogProps) {
  const { data: users } = useUsers()
  const addedBy = users?.find((u) => u.id === entry.addedBy)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
            <Ban className="h-5 w-5 text-destructive" />
          </div>
          <DialogTitle>Kara Liste Kaydı</DialogTitle>
          <DialogDescription>Bu numara aktif listeden çıkartılmış durumda.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          <Row label="Telefon">
            <span className="font-mono">{formatPhone(entry.phoneNormalized)}</span>
          </Row>
          {entry.studentName && (
            <Row label="Öğrenci">
              <span>{entry.studentName}</span>
            </Row>
          )}
          <Row label="Sebep">
            <span className="whitespace-pre-wrap">{entry.reason}</span>
          </Row>
          <Row label="Ekleyen">
            <span>{addedBy?.name ?? entry.addedBy}</span>
          </Row>
          <Row label="Tarih">
            <span title={formatDateTime(entry.addedAt)}>
              {formatDateTime(entry.addedAt)} ({formatRelative(entry.addedAt)})
            </span>
          </Row>
          {entry.contactIdAtTimeOfAdd && (
            <Row label="Kontak ID">
              <span className="font-mono text-xs text-muted-foreground">
                {entry.contactIdAtTimeOfAdd}
              </span>
            </Row>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <div className="col-span-2">{children}</div>
    </div>
  )
}
