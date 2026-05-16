import { Monitor, Moon, Sun } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { useThemePreference } from '@/hooks/useTheme'
import { cn } from '@/lib/cn'

export function ThemeToggle() {
  const { preference, resolved, setPreference } = useThemePreference()
  const Icon = resolved === 'dark' ? Moon : Sun

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Tema seçimi">
          <Icon className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem
          onClick={() => setPreference('light')}
          className={cn('gap-2', preference === 'light' && 'bg-accent')}
        >
          <Sun className="h-4 w-4" />
          Açık
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setPreference('dark')}
          className={cn('gap-2', preference === 'dark' && 'bg-accent')}
        >
          <Moon className="h-4 w-4" />
          Koyu
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setPreference('system')}
          className={cn('gap-2', preference === 'system' && 'bg-accent')}
        >
          <Monitor className="h-4 w-4" />
          Sistem
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
