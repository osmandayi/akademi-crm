import { useState } from 'react'
import { toast } from 'sonner'
import { Pencil, Plus, ShieldCheck } from 'lucide-react'
import type { User } from '@/domain'
import { useUsers } from '@/hooks/useUsers'
import { useUpdateUser } from '@/hooks/useUserMutations'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RoleBadge } from '@/components/RoleBadge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { UserFormDialog } from './UserFormDialog'
import { formatRelative } from '@/lib/date'

export default function UsersPage() {
  const { user: me } = useAuth()
  const { data: users, isLoading } = useUsers()
  const updateMut = useUpdateUser()
  const [createOpen, setCreateOpen] = useState(false)
  const [editUser, setEditUser] = useState<User | null>(null)

  const toggleActive = async (target: User) => {
    if (target.id === me?.id) {
      toast.error('Kendi hesabınızı devre dışı bırakamazsınız.')
      return
    }
    try {
      await updateMut.mutateAsync({ id: target.id, dto: { isActive: !target.isActive } })
      toast.success(target.isActive ? 'Hesap pasifleştirildi.' : 'Hesap aktifleştirildi.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'İşlem başarısız')
    }
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Kullanıcılar</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading ? 'Yükleniyor…' : `${users?.length ?? 0} kayıtlı kullanıcı`}
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus />
          Yeni Kullanıcı
        </Button>
      </header>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>Ad Soyad</TableHead>
              <TableHead>E-posta</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Durum</TableHead>
              <TableHead>Oluşturuldu</TableHead>
              <TableHead className="text-right">Aksiyon</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <TableCell key={j}>
                      <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            {!isLoading && (users ?? []).length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="h-20 text-center text-sm text-muted-foreground">
                  Kullanıcı yok.
                </TableCell>
              </TableRow>
            )}
            {(users ?? []).map((u) => {
              const isMe = u.id === me?.id
              return (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">
                    {u.name}
                    {isMe && (
                      <Badge variant="outline" className="ml-2 gap-1 text-xs">
                        <ShieldCheck className="h-3 w-3" />
                        siz
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">{u.email}</TableCell>
                  <TableCell>
                    <RoleBadge role={u.role} />
                  </TableCell>
                  <TableCell>
                    {u.isActive ? (
                      <Badge variant="success">Aktif</Badge>
                    ) : (
                      <Badge variant="secondary">Pasif</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatRelative(u.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setEditUser(u)}>
                        <Pencil />
                        Düzenle
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isMe || updateMut.isPending}
                        onClick={() => toggleActive(u)}
                      >
                        {u.isActive ? 'Pasifleştir' : 'Aktifleştir'}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <UserFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      {editUser && (
        <UserFormDialog
          open={!!editUser}
          onOpenChange={(o) => !o && setEditUser(null)}
          user={editUser}
        />
      )}
    </div>
  )
}
