import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  icon: LucideIcon
  title: string
  text: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, text, action }: Props) {
  return (
    <div className="flex flex-col items-start rounded-card bg-card p-7">
      <div className="mb-4 grid size-14 place-items-center rounded-full bg-fill text-ink-2">
        <Icon size={26} aria-hidden />
      </div>
      <h3 className="text-title3 font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-[60ch] text-subhead text-ink-2">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
