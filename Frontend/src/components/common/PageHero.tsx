import type { ReactNode } from 'react'

type HeroImage =
  | '01-welcome'
  | '02-proudly-ghanaian'
  | '03-build-savings'
  | '04-business-loans'
  | '05-save-together'
  | '06-field-officer'
  | '07-customer-service'
  | '08-branch-manager'
  | '09-operations'
  | '10-governance'

interface PageHeroProps {
  image: HeroImage
  title: string
  caption: string
  children?: ReactNode
}

export function PageHero({ image, title, caption, children }: PageHeroProps) {
  const path = '/assets/otus-hero'
  const portrait = ['07-customer-service', '08-branch-manager', '09-operations', '10-governance'].includes(image)

  return (
    <header className="relative isolate flex min-h-40 items-center overflow-hidden rounded-2xl bg-[#042B1D] text-white sm:min-h-48">
      <picture aria-hidden="true"
        className={`absolute inset-y-0 right-0 -z-20 w-2/3 ${portrait ? 'sm:w-[42%]' : 'sm:w-3/5'}`}>
        <source media="(max-width: 639px)" srcSet={`${path}/mobile/${image}.webp`} />
        <img src={`${path}/desktop/${image}.webp`} alt="" decoding="async"
          className={`h-full w-full object-cover ${portrait ? 'object-[50%_35%]' : 'object-right'}`} />
      </picture>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[#042B1D] from-[27%] via-[#042B1D]/90 via-[50%] to-[#042B1D]/15" />
      <div className="space-y-2 px-5 py-6 sm:px-8 sm:py-7">
        <h1 className="max-w-xl text-2xl font-semibold leading-tight tracking-tight sm:text-3xl lg:text-4xl">{title}</h1>
        <p className="max-w-[34ch] text-sm leading-relaxed text-emerald-50 sm:max-w-md sm:text-base">{caption}</p>
        {children && <div className="pt-2">{children}</div>}
      </div>
    </header>
  )
}
