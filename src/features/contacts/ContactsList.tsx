import { useState } from 'react'
import { differenceInDays } from 'date-fns'
import { Ban, History, Pencil, Phone, PhoneCall, Plus, ShieldX, Star } from 'lucide-react'
import type { AlertLevel, Contact } from '@/domain'
import { CONTACT_RELATION_LABELS } from '@/domain'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AlertBadge } from '@/components/AlertBadge'
import { CallStatusBadge } from '@/components/CallStatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPhone } from '@/lib/phone'
import { getAlertLevel } from '@/lib/scheduling'
import { useConfigSnapshot } from '@/hooks/useConfig'
import { formatDate, formatRelative } from '@/lib/date'
import { ContactFormDialog } from './ContactFormDialog'
import { MoveToBlacklistDialog } from './MoveToBlacklistDialog'
import { CallLogFormDialog } from '@/features/call-logs/CallLogFormDialog'
import { CallLogHistoryDialog } from '@/features/call-logs/CallLogHistoryDialog'

function alertText(level: AlertLevel, nextCallDate: string | undefined): string | undefined {
  if (!nextCallDate || level === 'none') return undefined
  const diff = differenceInDays(new Date(nextCallDate), new Date())
  if (level === 'overdue') return `${Math.abs(diff)} gün gecikti`
  if (level === 'soon') return diff === 0 ? 'bugün aranacak' : `${diff} gün sonra`
  return 'uygun periyot'
}

interface ContactsListProps {
  studentId: string
  contacts: Contact[]
}

type ActiveDialog =
  | { type: 'create' }
  | { type: 'edit'; contact: Contact }
  | { type: 'blacklist'; contact: Contact }
  | { type: 'call'; contact: Contact }
  | { type: 'history'; contact: Contact }
  | null

export function ContactsList({ studentId, contacts }: ContactsListProps) {
  const config = useConfigSnapshot()
  const [dialog, setDialog] = useState<ActiveDialog>(null)

  const activeContacts = contacts.filter((c) => c.isActive)
  const inactiveContacts = contacts.filter((c) => !c.isActive)

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-base">İletişim Bilgileri</CardTitle>
          <Button size="sm" onClick={() => setDialog({ type: 'create' })}>
            <Plus />
            Kontak Ekle
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {activeContacts.length === 0 && (
            <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
              Henüz kontak eklenmemiş. "Kontak Ekle" ile başlayın.
            </p>
          )}
          {activeContacts.map((contact) => {
            const level = getAlertLevel(contact.nextCallDate, config.threshold_days)
            return (
              <div key={contact.id} className="rounded-md border p-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{contact.contactName}</span>
                      <Badge variant="outline" className="text-xs">
                        {CONTACT_RELATION_LABELS[contact.relation]}
                      </Badge>
                      {contact.isPrimary && (
                        <Badge variant="default" className="gap-1 text-xs">
                          <Star className="h-3 w-3" />
                          Birincil
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" />
                      <span className="font-mono">{formatPhone(contact.phoneNormalized)}</span>
                    </div>
                    <div className="grid gap-1 text-xs sm:grid-cols-2">
                      <div>
                        <span className="text-muted-foreground">Son durum: </span>
                        {contact.currentStatus ? (
                          <CallStatusBadge status={contact.currentStatus} className="text-xs" />
                        ) : (
                          <span className="text-muted-foreground">henüz aranmadı</span>
                        )}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Son aktivite: </span>
                        <span
                          className="text-foreground"
                          title={contact.lastActionDate ?? ''}
                        >
                          {formatRelative(contact.lastActionDate)}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Sıradaki arama: </span>
                        <span className="text-foreground">{formatDate(contact.nextCallDate)}</span>
                      </div>
                      <div>
                        <AlertBadge
                          level={level}
                          daysLabel={alertText(level, contact.nextCallDate)}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1.5 sm:flex-col sm:items-stretch">
                    <Button size="sm" onClick={() => setDialog({ type: 'call', contact })}>
                      <PhoneCall />
                      Aradım
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDialog({ type: 'history', contact })}
                    >
                      <History />
                      Geçmiş
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDialog({ type: 'edit', contact })}
                    >
                      <Pencil />
                      Düzenle
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDialog({ type: 'blacklist', contact })}
                    >
                      <Ban />
                      Kara liste
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}

          {inactiveContacts.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <ShieldX className="h-3.5 w-3.5" />
                Kara listeye alınmış ({inactiveContacts.length})
              </div>
              {inactiveContacts.map((contact) => (
                <div
                  key={contact.id}
                  className="flex items-center justify-between rounded-md border border-dashed bg-muted/30 p-2 text-sm"
                >
                  <div>
                    <span className="line-through text-muted-foreground">{contact.contactName}</span>
                    <span className="ml-2 font-mono text-xs text-muted-foreground">
                      {formatPhone(contact.phoneNormalized)}
                    </span>
                  </div>
                  <Badge variant="destructive" className="text-xs">
                    {CONTACT_RELATION_LABELS[contact.relation]}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ContactFormDialog
        open={dialog?.type === 'create'}
        onOpenChange={(o) => !o && setDialog(null)}
        studentId={studentId}
      />
      {dialog?.type === 'edit' && (
        <ContactFormDialog
          open
          onOpenChange={(o) => !o && setDialog(null)}
          studentId={studentId}
          contact={dialog.contact}
        />
      )}
      {dialog?.type === 'blacklist' && (
        <MoveToBlacklistDialog
          open
          onOpenChange={(o) => !o && setDialog(null)}
          studentId={studentId}
          contact={dialog.contact}
        />
      )}
      {dialog?.type === 'call' && (
        <CallLogFormDialog
          open
          onOpenChange={(o) => !o && setDialog(null)}
          studentId={studentId}
          contactId={dialog.contact.id}
          contactName={dialog.contact.contactName}
          phoneNormalized={dialog.contact.phoneNormalized}
        />
      )}
      {dialog?.type === 'history' && (
        <CallLogHistoryDialog
          open
          onOpenChange={(o) => !o && setDialog(null)}
          contactId={dialog.contact.id}
          contactName={dialog.contact.contactName}
          phoneNormalized={dialog.contact.phoneNormalized}
        />
      )}
    </>
  )
}
