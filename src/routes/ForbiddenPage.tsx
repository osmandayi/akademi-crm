import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6 text-center">
      <ShieldAlert className="h-16 w-16 text-destructive" />
      <h1 className="text-2xl font-semibold">Yetkisiz Erişim</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Bu sayfayı görüntülemek için yetkiniz yok. Yöneticinizle iletişime geçin veya farklı bir
        hesapla giriş yapın.
      </p>
      <Button asChild>
        <Link to="/">Ana sayfaya dön</Link>
      </Button>
    </div>
  )
}
