import { Compass } from 'lucide-react'
import { Link } from 'react-router'
import { buttonClass } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/progress'

export default function NotFoundPage() {
  return (
    <div className="card mx-auto mt-10 max-w-lg">
      <EmptyState
        icon={<Compass />}
        title="Página não encontrada"
        description="Esse endereço não existe por aqui. Que tal voltar para as metas de hoje?"
        action={
          <Link to="/" className={buttonClass('primary')}>
            Ir para Hoje
          </Link>
        }
      />
    </div>
  )
}
