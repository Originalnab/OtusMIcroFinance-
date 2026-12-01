import React from 'react'

interface StatusBadgeProps {
  status: string
  label?: string
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const normalized = status.toLowerCase()

  // Ultra-clean minimalist pills: soft pastel background, dark readable text, micro dot
  let bgStyle = 'bg-[#F3F6F4] text-[#586B60] border-[#E5EBE6]'
  let dotColor = 'bg-[#8A9D92]'
  let displayLabel = label || status

  if (
    normalized.includes('posted') ||
    normalized.includes('reconciled') ||
    normalized.includes('paid') ||
    normalized.includes('verified') ||
    normalized.includes('active') ||
    normalized.includes('approved')
  ) {
    bgStyle = 'bg-[#E8F8EE] text-[#075B38] border-[#C3ECD0]'
    dotColor = 'bg-[#169C58]'
  } else if (
    normalized.includes('pending') ||
    normalized.includes('under_review') ||
    normalized.includes('draft') ||
    normalized.includes('handed_over') ||
    normalized.includes('warning')
  ) {
    bgStyle = 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]'
    dotColor = 'bg-[#D97706]'
  } else if (
    normalized.includes('overdue') ||
    normalized.includes('rejected') ||
    normalized.includes('suspended') ||
    normalized.includes('failed') ||
    normalized.includes('in_arrears')
  ) {
    bgStyle = 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
    dotColor = 'bg-[#EF4444]'
  } else if (normalized.includes('upcoming') || normalized.includes('info')) {
    bgStyle = 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]'
    dotColor = 'bg-[#0284C7]'
  }

  if (!label) {
    displayLabel = status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${bgStyle} transition-colors`}
    >
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dotColor}`}></span>
      {displayLabel}
    </span>
  )
}
