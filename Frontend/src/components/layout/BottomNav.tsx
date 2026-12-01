import React from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  LayoutDashboard,
  PiggyBank,
  Banknote,
  ReceiptText,
  User,
  Briefcase,
  ClipboardList,
} from 'lucide-react'

export const BottomNav: React.FC = () => {
  const { currentRole } = useAuth()

  // Only display mobile bottom nav for customer and field officer
  if (currentRole !== 'customer' && currentRole !== 'field_officer') {
    return null
  }

  const items =
    currentRole === 'customer'
      ? [
          { to: '/customer/dashboard', label: 'Home', icon: <LayoutDashboard className="w-5 h-5" /> },
          { to: '/customer/savings', label: 'Savings', icon: <PiggyBank className="w-5 h-5" /> },
          { to: '/customer/loans', label: 'Loans', icon: <Banknote className="w-5 h-5" /> },
          { to: '/customer/transactions', label: 'History', icon: <ReceiptText className="w-5 h-5" /> },
          { to: '/customer/profile', label: 'Profile', icon: <User className="w-5 h-5" /> },
        ]
      : [
          { to: '/field/dashboard', label: 'Overview', icon: <LayoutDashboard className="w-5 h-5" /> },
          { to: '/field/customers', label: 'Customers', icon: <Briefcase className="w-5 h-5" /> },
          { to: '/field/collections/new', label: 'Collect', icon: <PiggyBank className="w-5 h-5" /> },
          { to: '/field/repayments/new', label: 'Repay', icon: <Banknote className="w-5 h-5" /> },
          { to: '/field/daily-summary', label: 'Handover', icon: <ClipboardList className="w-5 h-5" /> },
        ]

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#FFFFFF] border-t border-[#DDE7DF] z-40 px-2 py-1 flex items-center justify-around shadow-lg">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 px-2 rounded-lg text-[10px] font-medium transition-colors ${
              isActive ? 'text-[#075B38] font-bold' : 'text-[#526458] hover:text-[#14251B]'
            }`
          }
        >
          {item.icon}
          <span className="mt-0.5">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
