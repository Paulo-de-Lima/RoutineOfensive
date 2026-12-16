import { RotateCcw } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Button, buttonClass } from '@/components/ui/Button'
import { LogoMark } from '@/components/layout/Logo'

export default function ErrorPage() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  return (
    <div className="grid min-h-dvh place-items-center bg-bg p-6">
      <div className="card w-full max-w-md p-6 text-center">
        <LogoMark size={40} className="mx-auto" />
        <h1 className="mt-4 text-xl font-extrabold tracking-tight">{notFound ? 'Página não encontrada' : 'Algo deu errado'}</h1>
        <p className="mt-2 text-sm text-muted">
          {notFound
            ? 'O endereço não existe. Volte para o início.'
            : 'Um erro inesperado aconteceu. Seus dados continuam salvos neste navegador.'}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <a href="/" className={buttonClass('outline')}>
            Ir para o início
          </a>
          {!notFound ? (
            <Button onClick={() => window.location.reload()}>
              <RotateCcw className="size-4" aria-hidden /> Recarregar
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
