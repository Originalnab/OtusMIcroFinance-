import React from 'react'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  showText?: boolean
  className?: string
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
}) => {
  const heightClasses = {
    sm: 'h-7',
    md: 'h-9',
    lg: 'h-12',
    xl: 'h-16',
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/assets/brand/otus_approved_green_logo.png"
        alt="OTUS Micro Finance Logo"
        className={`${heightClasses[size]} w-auto object-contain shrink-0`}
      />
      {showText && (
        <div className="flex flex-col">
          <span className="font-extrabold text-[#075B38] tracking-tight leading-none text-lg">
            OTUS
          </span>
          <span className="text-[10px] tracking-wider text-[#526458] font-semibold uppercase leading-tight">
            Micro Finance
          </span>
        </div>
      )}
    </div>
  )
}
