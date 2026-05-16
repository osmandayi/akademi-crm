import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Save, Settings, RotateCcw } from 'lucide-react'
import { apiClient } from '@/api/clientInstance'
import { CONFIG_LABELS, DEFAULT_CONFIG, type ConfigKey } from '@/domain/config'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useUsers } from '@/hooks/useUsers'
import { useUpdateConfig } from '@/hooks/useConfigMutation'
import { formatRelative } from '@/lib/date'
import { AppearanceSection } from './AppearanceSection'

const KEY_HINTS: Record<ConfigKey, string> = {
  period_unreachable_days: 'Bir kontak ulaşılamadı olarak işaretlendiğinde X gün sonra tekrar aranır.',
  period_talked_months: 'Görüşüldüğünde X ay sonra tekrar aranır.',
  period_call_later_days: '"Sonra ara" seçildiğinde X gün sonra tekrar aranır.',
  period_busy_days: 'Meşgul → X gün sonra tekrar aranır.',
  period_wrong_number_days: 'Yanlış numara → X gün sonra tekrar aranır (genelde uzun süre).',
  threshold_days: 'Aramaya X gün veya az kalanlar UI’da uyarı rozetiyle gösterilir.',
}

const KEY_UNIT: Record<ConfigKey, 'gün' | 'ay'> = {
  period_unreachable_days: 'gün',
  period_talked_months: 'ay',
  period_call_later_days: 'gün',
  period_busy_days: 'gün',
  period_wrong_number_days: 'gün',
  threshold_days: 'gün',
}

export default function ConfigPage() {
  const { data: configEntries, isLoading } = useQuery({
    queryKey: ['config'],
    queryFn: () => apiClient.config.getAll(),
    staleTime: 60_000,
  })
  const { data: users } = useUsers()
  const usersById = new Map((users ?? []).map((u) => [u.id, u]))

  return (
    <div className="space-y-4">
      <header className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">Periyot Ayarları</h1>
          <p className="text-sm text-muted-foreground">
            Bu ayarlar yeni arama kayıtlarında "sıradaki arama tarihini" hesaplamak için kullanılır.
            Mevcut kayıtların tarihleri snapshot olduğu için değişmez.
          </p>
        </div>
      </header>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-lg border bg-muted/30" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {(configEntries ?? []).map((entry) => (
            <ConfigCard
              key={entry.key}
              configKey={entry.key}
              value={entry.value}
              updatedAt={entry.updatedAt}
              updatedByName={usersById.get(entry.updatedBy)?.name}
            />
          ))}
        </div>
      )}

      <AppearanceSection />
    </div>
  )
}

interface ConfigCardProps {
  configKey: ConfigKey
  value: number
  updatedAt: string
  updatedByName?: string
}

function ConfigCard({ configKey, value, updatedAt, updatedByName }: ConfigCardProps) {
  const [input, setInput] = useState<string>(String(value))
  const [error, setError] = useState<string | null>(null)
  const mutation = useUpdateConfig()

  useEffect(() => {
    setInput(String(value))
  }, [value])

  const parsed = Number(input)
  const dirty = !Number.isNaN(parsed) && parsed !== value
  const invalid = Number.isNaN(parsed) || parsed < 0 || !Number.isInteger(parsed)

  const onSave = async () => {
    if (invalid) {
      setError('Pozitif tam sayı girin.')
      return
    }
    try {
      await mutation.mutateAsync({ key: configKey, value: parsed })
      toast.success(`${CONFIG_LABELS[configKey]} güncellendi.`)
      setError(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Kayıt başarısız')
    }
  }

  const onReset = () => {
    setInput(String(DEFAULT_CONFIG[configKey]))
    setError(null)
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{CONFIG_LABELS[configKey]}</CardTitle>
        <CardDescription className="text-xs">{KEY_HINTS[configKey]}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              if (error) setError(null)
            }}
            className="w-28 tabular-nums"
          />
          <span className="text-sm text-muted-foreground">{KEY_UNIT[configKey]}</span>
          <div className="ml-auto flex items-center gap-1">
            {dirty && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setInput(String(value))}
                disabled={mutation.isPending}
              >
                Geri al
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={onReset}
              disabled={mutation.isPending}
              title="Varsayılana sıfırla"
            >
              <RotateCcw />
            </Button>
            <Button size="sm" onClick={onSave} disabled={!dirty || invalid || mutation.isPending}>
              <Save />
              Kaydet
            </Button>
          </div>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <p className="text-xs text-muted-foreground">
          Son güncelleme: {formatRelative(updatedAt)}
          {updatedByName && <> · {updatedByName}</>}
        </p>
      </CardContent>
    </Card>
  )
}
