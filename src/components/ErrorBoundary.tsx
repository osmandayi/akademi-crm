import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertOctagon, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Production'da Sentry vs. buraya bağlanır
    console.error('[ErrorBoundary]', error, info)
  }

  reset = () => {
    this.setState({ error: null })
  }

  reload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <div className="w-full max-w-md space-y-4 rounded-lg border bg-card p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10">
              <AlertOctagon className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Bir şeyler ters gitti</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Beklenmedik bir hata oluştu. Sorun devam ederse sayfayı yenileyin.
              </p>
            </div>
          </div>

          <pre className="max-h-40 overflow-auto rounded-md border bg-muted/40 p-3 text-xs">
            {this.state.error.message}
          </pre>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={this.reset}>
              Yeniden dene
            </Button>
            <Button onClick={this.reload}>
              <RotateCw />
              Sayfayı yenile
            </Button>
          </div>
        </div>
      </div>
    )
  }
}
