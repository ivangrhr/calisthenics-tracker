type PagePlaceholderProps = {
  title: string
  description?: string
}

export function PagePlaceholder({ title, description }: PagePlaceholderProps) {
  return (
    <section className="py-8 sm:py-16">
      <p className="text-xs uppercase tracking-[0.2em] text-primary font-semibold mb-2">
        Calisthenics Tracker
      </p>
      <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight leading-none">
        {title}
      </h1>
      <p className="mt-4 text-muted-foreground text-base sm:text-lg">
        {description ?? `${title} coming soon.`}
      </p>
    </section>
  )
}
