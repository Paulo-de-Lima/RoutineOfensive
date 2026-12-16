import { useId } from 'react'
import { cn } from '@/lib/utils'

export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  // id único por instância: com um id fixo, o gradiente da cópia escondida
  // (barra lateral em display:none no celular) não é pintado nas outras.
  const gradientId = `logo-bg-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" className={cn('shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8b3d" />
          <stop offset="1" stopColor="#e5461b" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="128" fill={`url(#${gradientId})`} />
      <g
        transform="translate(256 258) scale(13) translate(-12 -12.25)"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />
      </g>
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[15px] font-extrabold leading-none tracking-tight">
        Rotina <span className="text-brand-text">Ofensiva</span>
      </span>
    </span>
  )
}
