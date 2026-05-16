import { History } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CallStatusBadge } from '@/components/CallStatusBadge'
import { useCallLogsByContact } from '@/hooks/useCallLogs'
import { useUsers } from '@/hooks/useUsers'
import { formatDateTime, formatRelative } from '@/lib/date'
import { formatPhone } from '@/lib/phone'

interface CallLogHistoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contactId: string
  contactName: string
  phoneNormalized: string
}

export function CallLogHistoryDialog({
  open,
  onOpenChange,
  contactId,
  contactName,
  phoneNormalized,
}: CallLogHistoryDialogProps) {
  const { data: logs, isLoading } = useCallLogsByContact(open ? contactId : undefined)
  const { data: users } = useUsers()
  const userById = new Map((users ?? []).map((u) => [u.id, u]))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <History className="h-5 w-5" />
          </div>
          <DialogTitle>Arama Geçmişi</DialogTitle>
          <DialogDescription>
            <strong>{contactName}</strong> · {formatPhone(phoneNormalized)}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
          {isLoading && <p className="text-sm text-muted-foreground">Yükleniyor…</p>}
          {!isLoading && (!logs || logs.length === 0) && (
            <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              Bu numara için kayıtlı arama yok.
            </p>
          )}
          {logs?.map((log) => (
            <div key={log.id} className="rounded-md border p-3">
              <div className="flex items-center justify-between gap-2">
                <CallStatusBadge status={log.status} />
                <span
                  className="text-xs text-muted-foreground"
                  title={formatDateTime(log.calledAt)}
                >
                  {formatRelative(log.calledAt)}
                </span>
              </div>
              {log.note && (
                <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{log.note}</p>
              )}
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>{userById.get(log.userId)?.name ?? 'Bilinmeyen kullanıcı'}</span>
                <span>Sıradaki: {formatRelative(log.nextCallDate)}</span>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
