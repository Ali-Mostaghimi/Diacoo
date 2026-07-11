import type { ReactNode } from 'react'

type SectionCardProps = {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}

export function SectionCard({ title, description, action, children, className = '' }: SectionCardProps) {
  return (
    <section className={`section-card ${className}`}>
      <div className="section-card-heading">
        <div>
          <h2 className="section-title">{title}</h2>
          {description ? <p className="section-description">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
