import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { INITIAL_PERMISSIONS, INITIAL_AUDIT_EVENTS } from '../../data/mockData'
import { formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import {
  ShieldCheck,
  FolderLock,
  Users,
  Settings,
  CheckCircle2,
  AlertTriangle,
  Building2,
  FileText,
  LayoutDashboard,
  KeyRound,
  Lock,
  Check,
  Search,
  RefreshCw,
} from 'lucide-react'
import { Role } from '../../types'

export const SuperAdminPages: React.FC = () => {
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  // Derive view from pathname: /super-admin/dashboard, /super-admin/roles, /super-admin/privileged-users, /super-admin/settings, /super-admin/audit
  const getViewFromPath = (path: string): 'dashboard' | 'roles' | 'privileged' | 'settings' | 'audit' => {
    if (path.includes('/super-admin/roles')) return 'roles'
    if (path.includes('/super-admin/privileged-users')) return 'privileged'
    if (path.includes('/super-admin/settings')) return 'settings'
    if (path.includes('/super-admin/audit')) return 'audit'
    return 'dashboard'
  }

  const [activeTab, setActiveTab] = useState<'dashboard' | 'roles' | 'privileged' | 'settings' | 'audit'>(() =>
    getViewFromPath(location.pathname)
  )

  useEffect(() => {
    setActiveTab(getViewFromPath(location.pathname))
  }, [location.pathname])

  const handleTabChange = (tab: 'dashboard' | 'roles' | 'privileged' | 'settings' | 'audit') => {
    setActiveTab(tab)
    const routeMap = {
      dashboard: '/super-admin/dashboard',
      roles: '/super-admin/roles',
      privileged: '/super-admin/privileged-users',
      settings: '/super-admin/settings',
      audit: '/super-admin/audit',
    }
    navigate(routeMap[tab])
  }

  const [permissions, setPermissions] = useState(INITIAL_PERMISSIONS)
  const [saveNotice, setSaveNotice] = useState(false)

  const rolesList: Role[] = ['customer', 'field_officer', 'staff', 'manager', 'admin', 'super_admin']

  const togglePermission = (permId: string, role: Role) => {
    const updated = permissions.map((p) => {
      if (p.id === permId) {
        const hasRole = p.roles.includes(role)
        return {
          ...p,
          roles: hasRole ? p.roles.filter((r) => r !== role) : [...p.roles, role],
        }
      }
      return p
    })
    setPermissions(updated)
    setSaveNotice(true)
    toast.success('RBAC Matrix Updated', `Role permissions updated and recorded to immutable audit log.`)
    setTimeout(() => setSaveNotice(false), 2000)
  }

  // Privileged users demo data
  const privilegedAccounts = [
    {
      id: 'priv-001',
      name: 'Dr. Joseph E. Otus',
      email: 'governance@otus.com.gh',
      role: 'Super Admin',
      mfaStatus: 'Hardware Key (FIDO2)',
      lastLogin: '2026-11-25 09:42 UTC',
      status: 'Active',
    },
    {
      id: 'priv-002',
      name: 'Grace Naa Korkoi',
      email: 'admin.ops@otus.com.gh',
      role: 'Operations Admin',
      mfaStatus: 'Authenticator App (TOTP)',
      lastLogin: '2026-11-25 08:30 UTC',
      status: 'Active',
    },
    {
      id: 'priv-003',
      name: 'David K. Annan',
      email: 'manager.accra@otus.com.gh',
      role: 'Branch Manager',
      mfaStatus: 'Authenticator App (TOTP)',
      lastLogin: '2026-11-25 08:15 UTC',
      status: 'Active',
    },
  ]

  return (
    <div className="space-y-6">
      {/* 1. Header with Tab Switcher */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#14251B]">
              Governance & Institution Oversight
            </h1>
            <span className="text-xs bg-[#F0FAF3] text-[#075B38] border border-[#B7EBC6] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> BoG Regulatory Tier 2
            </span>
          </div>
          <p className="text-xs text-[#526458] mt-1">
            Super Admin: <strong>Dr. Joseph E. Otus</strong> &bull; RBAC Governance & Security Audit Trail
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-1 bg-[#F8FAF9] p-1 rounded-xl border border-[#DDE7DF] overflow-x-auto">
          {[
            { id: 'dashboard', label: 'System Overview', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
            { id: 'roles', label: 'Roles & RBAC', icon: <FolderLock className="w-3.5 h-3.5" /> },
            { id: 'privileged', label: 'Privileged Accounts', icon: <Users className="w-3.5 h-3.5" /> },
            { id: 'settings', label: 'Institution Settings', icon: <Settings className="w-3.5 h-3.5" /> },
            { id: 'audit', label: 'Audit Log', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#075B38] text-white shadow-xs'
                  : 'text-[#526458] hover:text-[#14251B]'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {saveNotice && (
        <div className="p-3 bg-[#DCF5E2] text-[#075B38] border border-[#B7EBC6] rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Permission matrix change recorded in security audit trail.
        </div>
      )}

      {/* 2. View: System Overview */}
      {activeTab === 'dashboard' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-[#DDE7DF] shadow-xs">
              <span className="text-xs font-semibold text-[#526458] uppercase">System Health &amp; Uptime</span>
              <div className="text-2xl font-extrabold text-[#075B38] tabular-nums mt-1">99.98%</div>
              <span className="text-[11px] text-[#075B38] mt-2 block font-medium flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#169C58] animate-pulse" />
                All microservices operational
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#DDE7DF] shadow-xs">
              <span className="text-xs font-semibold text-[#526458] uppercase">Regulatory Compliance</span>
              <div className="text-2xl font-extrabold text-[#14251B] tabular-nums mt-1">Tier 2 Susu</div>
              <span className="text-[11px] text-[#526458] mt-2 block">Bank of Ghana License ACC-0418</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#DDE7DF] shadow-xs">
              <span className="text-xs font-semibold text-[#526458] uppercase">Phase 1 Branch Topology</span>
              <div className="text-2xl font-extrabold text-[#075B38] tabular-nums mt-1">Single Branch</div>
              <span className="text-[11px] text-[#526458] mt-2 block">Accra Central (Inter-branch locked)</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#DDE7DF] shadow-xs">
              <span className="text-xs font-semibold text-[#526458] uppercase">Security Audit Trails</span>
              <div className="text-2xl font-extrabold text-[#14251B] tabular-nums mt-1">Immutable</div>
              <span className="text-[11px] text-[#526458] mt-2 block">Append-only SQLite &amp; UUID hashes</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-[#14251B]">Governance &amp; Controls Enforcement</h3>
              <div className="space-y-2 text-xs">
                <div className="p-3 bg-[#F8FAF9] rounded-xl border flex items-center justify-between">
                  <span>Maker-Checker Credit Approval Enforcement</span>
                  <span className="px-2 py-0.5 rounded bg-[#DCF5E2] text-[#075B38] font-bold">Enforced</span>
                </div>
                <div className="p-3 bg-[#F8FAF9] rounded-xl border flex items-center justify-between">
                  <span>Field Cash Collection Handover Reconciliation</span>
                  <span className="px-2 py-0.5 rounded bg-[#DCF5E2] text-[#075B38] font-bold">Mandatory</span>
                </div>
                <div className="p-3 bg-[#F8FAF9] rounded-xl border flex items-center justify-between">
                  <span>General Ledger Double-Entry Balance Check</span>
                  <span className="px-2 py-0.5 rounded bg-[#DCF5E2] text-[#075B38] font-bold">Automated</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-[#14251B]">Institutional Security Architecture</h3>
              <div className="p-4 rounded-xl bg-[#F0FAF3] border border-[#B7EBC6] text-xs text-[#075B38] space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <KeyRound className="w-4 h-4 text-[#075B38]" />
                  Cryptographic UUID Key Generation
                </div>
                <p className="text-[11px] text-[#526458]">
                  All entities (Users, Customers, Accounts, Collections, Journal Entries, Audit Events) use
                  v4 UUID primary keys, preventing sequence enumeration attacks.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. View: Roles & Permissions Matrix */}
      {activeTab === 'roles' && (
        <div className="bg-white rounded-2xl border border-[#DDE7DF] shadow-xs overflow-hidden p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
                Role-Based Access Control (RBAC) Matrix
              </h2>
              <p className="text-xs text-[#526458]">
                Enforced server-side. Segregation of duties prevents self-approval.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-b border-[#DDE7DF]">
                <tr>
                  <th className="py-2.5 px-3">Module &amp; Permission</th>
                  {rolesList.map((r) => (
                    <th key={r} className="py-2.5 px-2 text-center capitalize">
                      {r.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7DF]">
                {permissions.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAF9]/80">
                    <td className="py-3 px-3">
                      <span className="font-bold text-[#14251B] block font-mono text-[11px]">
                        {p.name}
                      </span>
                      <span className="text-[#526458] text-[11px]">{p.description}</span>
                    </td>
                    {rolesList.map((r) => {
                      const isGranted = p.roles.includes(r)
                      return (
                        <td key={r} className="py-3 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={isGranted}
                            onChange={() => togglePermission(p.id, r)}
                            className="w-4 h-4 rounded border-[#DDE7DF] text-[#075B38] focus:ring-[#075B38] cursor-pointer"
                          />
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. View: Privileged Accounts */}
      {activeTab === 'privileged' && (
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#14251B]">Privileged Management &amp; Admin Accounts</h2>
              <p className="text-xs text-[#526458]">Accounts with elevated financial, approval, and administrative privileges</p>
            </div>
            <span className="text-xs bg-[#FEF3C7]/60 text-[#8A5100] border border-[#FDE68A] px-2.5 py-1 rounded-lg font-bold">
              3 Privileged Users
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#EFF4F0]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-b">
                <tr>
                  <th className="py-2.5 px-3">Full Name</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Email Identifier</th>
                  <th className="py-2.5 px-3">MFA Enforced</th>
                  <th className="py-2.5 px-3">Last Login</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF4F0]">
                {privilegedAccounts.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F8FAF9]">
                    <td className="py-3 px-3 font-bold text-[#14251B]">{u.name}</td>
                    <td className="py-3 px-3 font-semibold text-[#075B38]">{u.role}</td>
                    <td className="py-3 px-3 font-mono text-[#526458]">{u.email}</td>
                    <td className="py-3 px-3 font-medium text-[#14251B]">{u.mfaStatus}</td>
                    <td className="py-3 px-3 text-[#526458]">{u.lastLogin}</td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded bg-[#DCF5E2] text-[#075B38] font-bold text-[10px]">
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() =>
                          toast.info(
                            'MFA Verification Dispatched',
                            `FIDO2 hardware authentication challenge dispatched to ${u.email}.`
                          )
                        }
                        className="px-2.5 py-1 bg-[#F0FAF3] hover:bg-[#DCF5E2] text-[#075B38] border border-[#B7EBC6] rounded-md font-semibold text-[11px] cursor-pointer"
                      >
                        Challenge MFA
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. View: Institution Settings */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
              Phase 1 Single-Branch Operational Settings
            </h2>
            <button
              onClick={() =>
                toast.success(
                  'Governance Thresholds Saved',
                  'Branch operational settings and approval thresholds verified with database.'
                )
              }
              className="px-4 py-2 bg-[#075B38] hover:bg-[#06472F] text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
            >
              Save Governance Parameters
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-[#14251B] block">Institution Legal Name</label>
              <input
                type="text"
                readOnly
                value="OTUS Micro Finance Limited (Ghana)"
                className="w-full p-2.5 bg-[#F8FAF9] border rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#14251B] block">Configured Branch</label>
              <input
                type="text"
                readOnly
                value="Accra Central Branch (Fixed Single Branch MVP)"
                className="w-full p-2.5 bg-[#F8FAF9] border rounded-lg font-bold text-[#075B38]"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#14251B] block">Receipt Number Prefix</label>
              <input
                type="text"
                readOnly
                value="COL-2026-ACC"
                className="w-full p-2.5 bg-[#F8FAF9] border rounded-lg font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#14251B] block">Manager Approval Threshold</label>
              <input
                type="text"
                readOnly
                value="GH₵ 15,000.00"
                className="w-full p-2.5 bg-[#F8FAF9] border rounded-lg font-bold"
              />
            </div>
          </div>

          <div className="p-3 bg-[#F0FAF3] rounded-xl border border-[#B7EBC6] text-xs text-[#075B38]">
            <Building2 className="w-4 h-4 inline mr-1" />
            Branch creation and inter-branch transfers are disabled in Phase 1 per Bank of Ghana sandbox guidelines.
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={() => toast.success('Governance Policies Saved', 'Single-branch institutional parameters and regulatory thresholds updated.')}
              className="px-5 py-2.5 bg-[#075B38] hover:bg-[#06472F] text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs transition-colors"
            >
              Save Governance Parameters
            </button>
          </div>
        </div>
      )}

      {/* 6. View: Immutable Audit Log */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-[#DDE7DF] shadow-xs overflow-hidden p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
                Immutable Activity &amp; Security Audit Explorer
              </h2>
              <p className="text-xs text-[#526458]">Cryptographic correlation ID tracing across all operations</p>
            </div>
            <span className="text-xs font-mono bg-[#F0FAF3] text-[#075B38] px-2.5 py-1 rounded-md border border-[#B7EBC6]">
              Correlation ID Trace Active
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-b border-[#DDE7DF]">
                <tr>
                  <th className="py-2.5 px-3">Timestamp (UTC / Accra)</th>
                  <th className="py-2.5 px-3">Actor &amp; Role</th>
                  <th className="py-2.5 px-3">Event Action</th>
                  <th className="py-2.5 px-3">Details</th>
                  <th className="py-2.5 px-3 font-mono">Correlation ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7DF]">
                {INITIAL_AUDIT_EVENTS.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F8FAF9]/80">
                    <td className="py-3 px-3 whitespace-nowrap text-[#526458]">
                      {formatDate(a.timestamp, true)}
                    </td>
                    <td className="py-3 px-3">
                      <strong className="text-[#14251B] block">{a.actorName}</strong>
                      <span className="text-[10px] text-[#075B38] capitalize font-medium">
                        {a.actorRole.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F1F5F2] text-[#14251B] border border-[#DDE7DF]">
                        {a.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#14251B] max-w-sm">{a.details}</td>
                    <td className="py-3 px-3 font-mono text-[10px] text-[#526458] whitespace-nowrap">
                      {a.correlationId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
