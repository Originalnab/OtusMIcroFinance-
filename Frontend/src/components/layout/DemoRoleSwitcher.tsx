import React from 'react'
import { useAuth } from '../../context/AuthContext'
import { Role } from '../../types'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  Briefcase,
  ShieldCheck,
  Building2,
  UserCheck,
  LogOut,
  Sparkles,
} from 'lucide-react'

export const DemoRoleSwitcher: React.FC = () => {
  const { currentRole, currentUser, loginAs, logout } = useAuth()
  const navigate = useNavigate()

  const roles: { role: Role; label: string; icon: React.ReactNode; targetRoute: string }[] = [
    {
      role: 'customer',
      label: 'Customer',
      icon: <Users className="w-3 h-3" />,
      targetRoute: '/customer/dashboard',
    },
    {
      role: 'field_officer',
      label: 'Field Officer',
      icon: <Briefcase className="w-3 h-3" />,
      targetRoute: '/field/dashboard',
    },
    {
      role: 'staff',
      label: 'Branch Staff',
      icon: <UserCheck className="w-3 h-3" />,
      targetRoute: '/staff/dashboard',
    },
    {
      role: 'manager',
      label: 'Manager',
      icon: <Building2 className="w-3 h-3" />,
      targetRoute: '/manager/dashboard',
    },
    {
      role: 'admin',
      label: 'Admin',
      icon: <Users className="w-3 h-3" />,
      targetRoute: '/admin/customers',
    },
    {
      role: 'super_admin',
      label: 'Super Admin',
      icon: <ShieldCheck className="w-3 h-3" />,
      targetRoute: '/super-admin/roles',
    },
  ]

  const handleSelectRole = (role: Role, route: string) => {
    loginAs(role)
    navigate(route)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="bg-[#053524] text-white px-4 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-[#087C45]/60 shadow-xs z-50 sticky top-0 font-sans">
      <div className="flex items-center gap-2">
        <span className="bg-[#169C58] text-white px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase flex items-center gap-1">
          <Sparkles className="w-2.5 h-2.5 text-[#73C91B]" /> Demo Persona
        </span>
        <span className="text-[#B7EBC6] text-[11px] hidden sm:inline">
          Active: <strong className="text-white font-semibold">{currentUser?.fullName || 'Guest'}</strong> (
          <span className="text-[#73C91B] capitalize">{currentRole || 'Public'}</span>)
        </span>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto py-0.5 scrollbar-none">
        {roles.map((r) => {
          const isActive = currentRole === r.role
          return (
            <button
              key={r.role}
              onClick={() => handleSelectRole(r.role, r.targetRoute)}
              className={`flex items-center gap-1 px-2.5 py-0.5 rounded-md transition-all whitespace-nowrap text-[11px] font-medium cursor-pointer ${
                isActive
                  ? 'bg-[#169C58] text-white ring-1 ring-[#73C91B] font-semibold'
                  : 'text-[#DCF5E2] hover:bg-[#06472F] hover:text-white'
              }`}
            >
              {r.icon}
              {r.label}
            </button>
          )
        })}

        <button
          onClick={handleLogout}
          title="Sign Out to Public View"
          className="flex items-center gap-1 px-2 py-0.5 rounded text-[#FFA69E] hover:bg-[#B42318]/40 hover:text-white transition-colors cursor-pointer ml-1 text-[11px]"
        >
          <LogOut className="w-3 h-3" />
          <span className="hidden md:inline">Sign Out</span>
        </button>
      </div>
    </div>
  )
}
