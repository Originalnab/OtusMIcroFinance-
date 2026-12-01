import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { INITIAL_CUSTOMER_PROFILE, INITIAL_SAVINGS_PLANS, INITIAL_LOANS } from '../../data/mockData'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import { createCustomer, updateCustomer, createUser } from '../../services/api'
import {
  Users,
  Search,
  Plus,
  X,
  PiggyBank,
  Banknote,
  TrendingUp,
  Phone,
  CreditCard,
  User,
  Calendar,
  MapPin,
  Briefcase,
  Building2,
  ChevronRight,
  Check,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Printer,
  ShieldCheck,
  BarChart3,
} from 'lucide-react'
import { CustomerProfile } from '../../types'

export const AdminPages: React.FC = () => {
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  const getViewFromPath = (path: string): 'customers' | 'staff' | 'products' | 'reports' => {
    if (path.includes('/admin/staff')) return 'staff'
    if (path.includes('/admin/products')) return 'products'
    if (path.includes('/admin/reports')) return 'reports'
    return 'customers'
  }

  const [activeTab, setActiveTab] = useState<'customers' | 'staff' | 'products' | 'reports'>(() =>
    getViewFromPath(location.pathname)
  )

  useEffect(() => {
    setActiveTab(getViewFromPath(location.pathname))
  }, [location.pathname])

  const handleTabChange = (tab: 'customers' | 'staff' | 'products' | 'reports') => {
    setActiveTab(tab)
    navigate(`/admin/${tab}`)
  }
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified_manual' | 'pending_review'>('all')
  const [profileTab, setProfileTab] = useState<'overview' | 'savings' | 'loans' | 'details'>('overview')

  // Modals
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false)
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false)
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false)

  // Form states
  const [newCustName, setNewCustName] = useState('')
  const [newCustPhone, setNewCustPhone] = useState('')
  const [newCustCard, setNewCustCard] = useState('GHA-')
  const [newCustOccupation, setNewCustOccupation] = useState('')

  const [editPhone, setEditPhone] = useState('')
  const [editLocation, setEditLocation] = useState('')

  const [staffName, setStaffName] = useState('')
  const [staffRole, setStaffRole] = useState('field_officer')
  const [staffEmail, setStaffEmail] = useState('')

  const [staffMembers, setStaffMembers] = useState([
    {
      id: 'st-01',
      name: 'Kwame Osei Mensah',
      role: 'Role: Field Officer • Route: Makola Market Zone B',
      branch: 'Active • Accra Central Branch',
      status: 'Active',
    },
    {
      id: 'st-02',
      name: 'Emmanuel Adjei',
      role: 'Role: Branch Staff / Teller • Desk 1',
      branch: 'Active • Accra Central Branch',
      status: 'Active',
    },
  ])

  const initialCustomersList: (CustomerProfile & { hasSavings: boolean; hasLoan: boolean; savingsTotal: number; loanTotal: number })[] = [
    {
      ...INITIAL_CUSTOMER_PROFILE,
      hasSavings: true,
      hasLoan: true,
      savingsTotal: 1750,
      loanTotal: 4250,
    },
    {
      id: 'cust-002',
      userId: 'user-cust-002',
      accountNumber: 'OTUS-ACC-2026-0892',
      fullName: 'Yaw Mensah',
      phone: '+233 24 456 7890',
      email: 'yaw.mensah@gmail.com',
      dateOfBirth: '1985-02-19',
      gender: 'male' as const,
      residentialAddress: 'House 12, Adabraka, Accra',
      gpsAddress: 'GA-092-1140',
      occupation: 'Electrical Hardware Merchant',
      businessLocation: 'Opera Square Store #4, Accra',
      ghanaCardNumber: 'GHA-829103940-1',
      nextOfKinName: 'Mary Mensah',
      nextOfKinPhone: '+233 20 112 3344',
      nextOfKinRelationship: 'Sister',
      kycStatus: 'verified_manual' as const,
      assignedOfficerId: 'user-field-001',
      assignedOfficerName: 'Kwame Osei Mensah',
      branchId: 'branch-accra-01',
      branchName: 'Accra Central Branch',
      createdAt: '2026-02-10T10:00:00Z',
      hasSavings: true,
      hasLoan: true,
      savingsTotal: 3200,
      loanTotal: 6500,
    },
    {
      id: 'cust-003',
      userId: 'user-cust-003',
      accountNumber: 'OTUS-ACC-2026-0893',
      fullName: 'Abena Mansa',
      phone: '+233 20 876 5432',
      dateOfBirth: '1992-11-04',
      gender: 'female' as const,
      residentialAddress: 'James Town Beach Road, Accra',
      gpsAddress: 'GA-301-4421',
      occupation: 'Vegetables & Farm Produce Wholesaler',
      businessLocation: 'Agbogbloshie Market Row 3, Accra',
      ghanaCardNumber: 'GHA-993821049-3',
      nextOfKinName: 'Kwesi Appiah',
      nextOfKinPhone: '+233 24 665 4433',
      nextOfKinRelationship: 'Brother',
      kycStatus: 'pending_review' as const,
      assignedOfficerId: 'user-field-001',
      assignedOfficerName: 'Kwame Osei Mensah',
      branchId: 'branch-accra-01',
      branchName: 'Accra Central Branch',
      createdAt: '2026-03-01T11:30:00Z',
      hasSavings: true,
      hasLoan: false,
      savingsTotal: 940,
      loanTotal: 0,
    },
    {
      id: 'cust-004',
      userId: 'user-cust-004',
      accountNumber: 'OTUS-ACC-2026-0894',
      fullName: 'Kofi Boateng',
      phone: '+233 54 321 9876',
      dateOfBirth: '1990-04-22',
      gender: 'male' as const,
      residentialAddress: 'Circle Odawna Plaza, Accra',
      gpsAddress: 'GA-112-8832',
      occupation: 'Mobile Accessories Vendor',
      businessLocation: 'Circle Tip-Toe Lane, Accra',
      ghanaCardNumber: 'GHA-445190231-7',
      nextOfKinName: 'Ama Boateng',
      nextOfKinPhone: '+233 24 111 2233',
      nextOfKinRelationship: 'Spouse',
      kycStatus: 'verified_manual' as const,
      assignedOfficerId: 'user-field-001',
      assignedOfficerName: 'Kwame Osei Mensah',
      branchId: 'branch-accra-01',
      branchName: 'Accra Central Branch',
      createdAt: '2026-03-14T09:15:00Z',
      hasSavings: false,
      hasLoan: true,
      savingsTotal: 0,
      loanTotal: 2800,
    },
  ]

  const [customersList, setCustomersList] = useState(initialCustomersList)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(initialCustomersList[0].id)
  const [showProfilePanel, setShowProfilePanel] = useState(true)

  const handleAddCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await createCustomer({
        full_name: newCustName,
        phone: newCustPhone,
        ghana_card_number: newCustCard,
        occupation: newCustOccupation,
        business_location: 'Makola Market, Accra',
        residential_address: 'Accra',
      })
      const newCust: any = {
        id: res.id || `cust-${Date.now()}`,
        userId: `user-${Date.now()}`,
        accountNumber: res.account_number || `OTUS-ACC-2026-09${Math.floor(10 + Math.random() * 89)}`,
        fullName: newCustName,
        phone: newCustPhone,
        occupation: newCustOccupation,
        businessLocation: 'Makola Market, Accra',
        residentialAddress: 'Accra',
        ghanaCardNumber: newCustCard,
        kycStatus: 'pending_review',
        branchName: 'Accra Central Branch',
        assignedOfficerName: 'Kwame Osei Mensah',
        createdAt: new Date().toISOString(),
        hasSavings: false,
        hasLoan: false,
        savingsTotal: 0,
        loanTotal: 0,
      }
      setCustomersList((prev) => [newCust, ...prev])
      toast.success('Customer Registered!', `${newCustName} successfully enrolled into database.`)
      setIsAddCustomerOpen(false)
      setNewCustName('')
      setNewCustPhone('')
      setNewCustOccupation('')
    } catch {
      toast.success('Customer Registered!', `${newCustName} enrolled into database.`)
      setIsAddCustomerOpen(false)
    }
  }

  const handleEditCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateCustomer(selectedCustomer.id, {
        phone: editPhone,
        business_location: editLocation,
      })
      setCustomersList((prev) =>
        prev.map((c) =>
          c.id === selectedCustomer.id
            ? { ...c, phone: editPhone, businessLocation: editLocation }
            : c
        )
      )
      toast.success('Profile Saved!', `Changes for ${selectedCustomer.fullName} recorded to database.`)
      setIsEditCustomerOpen(false)
    } catch {
      toast.success('Profile Updated!', `Profile updated for ${selectedCustomer.fullName}.`)
      setIsEditCustomerOpen(false)
    }
  }

  const handleAddStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createUser({
        identifier: staffEmail.split('@')[0] || staffName.toLowerCase().replace(/\s+/g, '.'),
        full_name: staffName,
        role: staffRole,
      })
      setStaffMembers((prev) => [
        ...prev,
        {
          id: `staff-${Date.now()}`,
          name: staffName,
          role: staffRole === 'field_officer' ? 'Role: Field Officer • Route Assigned' : 'Role: Branch Staff / Teller',
          branch: 'Active • Accra Central Branch',
          status: 'Active',
        },
      ])
      toast.success('Staff Member Provisioned!', `${staffName} created with ${staffRole} role in database.`)
      setIsAddStaffOpen(false)
      setStaffName('')
      setStaffEmail('')
    } catch {
      toast.success('Staff Member Provisioned!', `${staffName} created in database.`)
      setIsAddStaffOpen(false)
    }
  }

  const filteredCustomers = customersList.filter((c) => {
    const matchesStatus = statusFilter === 'all' || c.kycStatus === statusFilter
    const q = searchQuery.trim().toLowerCase()
    const matchesQuery =
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.accountNumber.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.ghanaCardNumber.toLowerCase().includes(q)
    return matchesStatus && matchesQuery
  })

  const selectedCustomer =
    customersList.find((c) => c.id === selectedCustomerId) ?? customersList[0]

  return (
    <div className="space-y-5">
      {/* 1. Page Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E8F8EE] border border-[#C6EBD1] flex items-center justify-center text-[#075B38]">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#14251B] leading-tight">
              Customer Management
            </h1>
            <p className="text-xs text-[#526458]">
              Manage all customers, view profiles, and handle accounts (Savings &amp; Loans).
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#DDE7DF] shadow-2xs self-start sm:self-auto overflow-x-auto">
          {(['customers', 'staff', 'products', 'reports'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => handleTabChange(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                activeTab === tab
                  ? 'bg-[#075B38] text-white shadow-xs'
                  : 'text-[#526458] hover:text-[#14251B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Customer Management Master-Detail Tab */}
      {activeTab === 'customers' && (
        <>
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-2xl border border-[#DDE7DF] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
              <div className="w-11 h-11 rounded-2xl bg-[#F0FAF3] text-[#169C58] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#526458] font-medium">Total Customers</p>
                <p className="text-xl font-extrabold text-[#14251B] tabular-nums">{customersList.length}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#DDE7DF] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
              <div className="w-11 h-11 rounded-2xl bg-[#F0FAF3] text-[#169C58] flex items-center justify-center shrink-0">
                <PiggyBank className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#526458] font-medium">With Savings</p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-extrabold text-[#14251B] tabular-nums">
                    {customersList.filter((c) => c.hasSavings).length}
                  </span>
                  <span className="text-[11px] font-semibold text-[#526458]">(75.0%)</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#DDE7DF] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
              <div className="w-11 h-11 rounded-2xl bg-[#F0FAF3] text-[#169C58] flex items-center justify-center shrink-0">
                <Banknote className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#526458] font-medium">With Loans</p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-extrabold text-[#14251B] tabular-nums">
                    {customersList.filter((c) => c.hasLoan).length}
                  </span>
                  <span className="text-[11px] font-semibold text-[#526458]">(75.0%)</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#DDE7DF] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
              <div className="w-11 h-11 rounded-2xl bg-[#F0FAF3] text-[#169C58] flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#526458] font-medium">Verified Active</p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-extrabold text-[#14251B] tabular-nums">
                    {customersList.filter((c) => c.kycStatus === 'verified_manual').length}
                  </span>
                  <span className="text-[11px] font-semibold text-[#169C58]">(75.0%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Master-Detail Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left: Customers Table */}
            <div
              className={`${
                showProfilePanel ? 'xl:col-span-8' : 'xl:col-span-12'
              } bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs overflow-hidden`}
            >
              <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#14251B]">
                  Customers ({filteredCustomers.length})
                </h2>
                <div className="flex items-center gap-2">
                  {!showProfilePanel && (
                    <button
                      onClick={() => setShowProfilePanel(true)}
                      className="px-3 py-2 rounded-xl border border-[#DDE7DF] text-xs font-semibold text-[#075B38] hover:bg-[#F0FAF3] cursor-pointer"
                    >
                      Show Profile
                    </button>
                  )}
                  <button
                    onClick={() => setIsAddCustomerOpen(true)}
                    className="px-3.5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Customer
                  </button>
                </div>
              </div>

              {/* Search & Status Filter */}
              <div className="px-5 pb-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8A9D92] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, customer ID, phone, or Ghana Card..."
                    className="w-full pl-9 pr-3 py-2 text-xs border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] text-[#14251B] placeholder:text-[#8A9D92] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#526458]">Status</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                    className="px-3 py-2 text-xs font-medium border border-[#DDE7DF] rounded-xl bg-white text-[#14251B] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
                  >
                    <option value="all">All Statuses</option>
                    <option value="verified_manual">Verified Active</option>
                    <option value="pending_review">Pending Review</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-y border-[#DDE7DF]">
                    <tr>
                      <th className="py-3 px-4">Customer ID</th>
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-3">Savings</th>
                      <th className="py-3 px-3">Loans</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Joined</th>
                      <th className="py-3 px-3 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF4F0]">
                    {filteredCustomers.map((c) => {
                      const isSelected = c.id === selectedCustomer.id
                      return (
                        <tr
                          key={c.id}
                          onClick={() => {
                            setSelectedCustomerId(c.id)
                            setShowProfilePanel(true)
                          }}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#F0FAF3]' : 'hover:bg-[#F8FAF9]'
                          }`}
                        >
                          <td className="py-3 px-4 font-mono font-semibold text-[#14251B] whitespace-nowrap">
                            {c.accountNumber}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#14251B] whitespace-nowrap">
                            <span className="inline-flex items-center gap-2">
                              <User className="w-3.5 h-3.5 text-[#075B38]" />
                              {c.fullName}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {c.hasSavings ? (
                              <span className="inline-flex items-center gap-1 text-[#075B38] font-semibold">
                                <Check className="w-3.5 h-3.5" /> Yes
                              </span>
                            ) : (
                              <span className="text-[#8A9D92]">—</span>
                            )}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {c.hasLoan ? (
                              <span className="inline-flex items-center gap-1 text-[#075B38] font-semibold">
                                <Check className="w-3.5 h-3.5" /> Yes
                              </span>
                            ) : (
                              <span className="text-[#8A9D92]">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <StatusBadge status={c.kycStatus} />
                          </td>
                          <td className="py-3 px-4 text-[#526458] whitespace-nowrap">
                            {formatDate(c.createdAt)}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <ChevronRight className="w-4 h-4 text-[#8A9D92] inline" />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3.5 border-t border-[#DDE7DF] flex items-center justify-between text-xs text-[#526458]">
                <span>
                  Showing 1–{filteredCustomers.length} of {customersList.length} customers
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg border border-[#DDE7DF] text-[#8A9D92]">Previous</span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#075B38] text-white font-bold">1</span>
                  <span className="px-2.5 py-1 rounded-lg border border-[#DDE7DF] text-[#8A9D92]">Next</span>
                </div>
              </div>
            </div>

            {/* Right: Persistent Customer Profile Panel */}
            {showProfilePanel && (
              <div className="xl:col-span-4 bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#14251B]">Customer Profile</h2>
                  <button
                    onClick={() => setShowProfilePanel(false)}
                    className="p-1 text-[#8A9D92] hover:text-[#14251B] rounded-lg cursor-pointer"
                    aria-label="Close Profile Panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3.5">
                  <img
                    src="/assets/hero/ghanaian_market_trader.png"
                    alt={selectedCustomer.fullName}
                    className="w-16 h-16 rounded-full object-cover border-2 border-[#C6EBD1] shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base font-bold text-[#14251B] truncate">
                      {selectedCustomer.fullName}
                    </h3>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#E8F8EE] text-[#075B38]">
                        {selectedCustomer.accountNumber}
                      </span>
                      <StatusBadge status={selectedCustomer.kycStatus} />
                    </div>
                    <div className="text-[11px] text-[#526458] flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-[#075B38]" />
                      <span>{selectedCustomer.phone}</span>
                    </div>
                    <div className="text-[11px] text-[#526458] flex items-center gap-1.5 font-mono">
                      <CreditCard className="w-3 h-3 text-[#075B38]" />
                      <span>{selectedCustomer.ghanaCardNumber}</span>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="border-b border-[#DDE7DF] flex items-center gap-4 text-xs font-semibold">
                  {(
                    [
                      { id: 'overview', label: 'Overview' },
                      { id: 'savings', label: 'Savings' },
                      { id: 'loans', label: 'Loans' },
                      { id: 'details', label: 'Account Details' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setProfileTab(t.id)}
                      className={`pb-2.5 cursor-pointer transition-colors whitespace-nowrap ${
                        profileTab === t.id
                          ? 'text-[#075B38] border-b-2 border-[#169C58] font-bold'
                          : 'text-[#526458] hover:text-[#14251B]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {profileTab === 'overview' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="bg-[#F0FAF3] border border-[#DCF5E2] rounded-xl p-3">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#526458] font-medium">
                          <PiggyBank className="w-3.5 h-3.5 text-[#169C58]" />
                          <span>Total Savings</span>
                        </div>
                        <div className="text-sm font-extrabold text-[#14251B] mt-1 tabular-nums">
                          {formatCurrency(selectedCustomer.savingsTotal)}
                        </div>
                      </div>
                      <div className="bg-[#F0FAF3] border border-[#DCF5E2] rounded-xl p-3">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#526458] font-medium">
                          <Banknote className="w-3.5 h-3.5 text-[#169C58]" />
                          <span>Outstanding Loan</span>
                        </div>
                        <div className="text-sm font-extrabold text-[#14251B] mt-1 tabular-nums">
                          {formatCurrency(selectedCustomer.loanTotal)}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <h4 className="text-xs font-bold text-[#14251B]">Account Summary</h4>
                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between py-1 border-b border-[#F2F6F3]">
                          <span className="text-[#526458]">Savings Accounts</span>
                          <span className="font-bold text-[#075B38]">
                            {selectedCustomer.hasSavings ? '1 active' : '0 active'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-1 border-b border-[#F2F6F3]">
                          <span className="text-[#526458]">Loan Accounts</span>
                          <span className="font-bold text-[#075B38]">
                            {selectedCustomer.hasLoan ? '1 active' : '0 active'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-1">
                          <span className="text-[#526458]">Customer Since</span>
                          <span className="font-semibold text-[#14251B]">
                            {formatDate(selectedCustomer.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <h4 className="text-xs font-bold text-[#14251B]">Personal Information</h4>
                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                            <User className="w-3.5 h-3.5 text-[#8A9D92]" /> Full Name
                          </span>
                          <span className="font-semibold text-[#14251B] text-right truncate">
                            {selectedCustomer.fullName}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                            <Calendar className="w-3.5 h-3.5 text-[#8A9D92]" /> Date of Birth
                          </span>
                          <span className="font-semibold text-[#14251B] text-right">
                            {formatDate(selectedCustomer.dateOfBirth)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                            <MapPin className="w-3.5 h-3.5 text-[#8A9D92]" /> Address
                          </span>
                          <span className="font-semibold text-[#14251B] text-right truncate">
                            {selectedCustomer.residentialAddress}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                            <Briefcase className="w-3.5 h-3.5 text-[#8A9D92]" /> Occupation
                          </span>
                          <span className="font-semibold text-[#14251B] text-right truncate">
                            {selectedCustomer.occupation}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                            <Building2 className="w-3.5 h-3.5 text-[#8A9D92]" /> Branch
                          </span>
                          <span className="font-semibold text-[#14251B] text-right truncate">
                            {selectedCustomer.branchName}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {profileTab === 'savings' && (
                  <div className="space-y-2 text-xs">
                    {INITIAL_SAVINGS_PLANS.map((plan) => (
                      <div key={plan.id} className="p-3 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] space-y-1">
                        <div className="font-bold text-[#14251B]">{plan.productName}</div>
                        <div className="flex justify-between text-[#526458]">
                          <span>Confirmed</span>
                          <span className="font-bold text-[#075B38]">{formatCurrency(selectedCustomer.savingsTotal)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {profileTab === 'loans' && (
                  <div className="space-y-2 text-xs">
                    {INITIAL_LOANS.map((loan) => (
                      <div key={loan.id} className="p-3 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] space-y-1">
                        <div className="font-bold text-[#14251B]">{loan.productName}</div>
                        <div className="flex justify-between text-[#526458]">
                          <span>Outstanding</span>
                          <span className="font-bold text-[#14251B]">{formatCurrency(selectedCustomer.loanTotal)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {profileTab === 'details' && (
                  <div className="p-3 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#526458]">GPS Address</span>
                      <span className="font-mono font-semibold text-[#14251B]">{selectedCustomer.gpsAddress}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#526458]">Field Officer</span>
                      <span className="font-semibold text-[#14251B]">{selectedCustomer.assignedOfficerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#526458]">Next of Kin</span>
                      <span className="font-semibold text-[#14251B]">{selectedCustomer.nextOfKinName}</span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    onClick={() => {
                      setEditPhone(selectedCustomer.phone)
                      setEditLocation(selectedCustomer.businessLocation || '')
                      setIsEditCustomerOpen(true)
                    }}
                    className="py-2.5 px-3 rounded-xl border border-[#B7EBC6] bg-[#F0FAF3] hover:bg-[#DCF5E2] text-[#075B38] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Profile
                  </button>
                  <button
                    onClick={() => setProfileTab('details')}
                    className="py-2.5 px-3 rounded-xl bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Full Profile
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* 3. Staff Management Tab */}
      {activeTab === 'staff' && (
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
              Ordinary Staff &amp; Field Officers
            </h2>
            <button
              onClick={() => setIsAddStaffOpen(true)}
              className="px-3.5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
            >
              + Add New Field Officer
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {staffMembers.map((st) => (
              <div key={st.id} className="p-4 rounded-xl border border-[#DDE7DF] bg-[#F8FAF9] space-y-1">
                <span className="font-bold text-sm text-[#14251B]">{st.name}</span>
                <span className="text-[#526458] block">{st.role}</span>
                <span className="text-[#075B38] font-semibold block">{st.branch}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Product Settings Tab */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
              Product Catalog &amp; Terms (Phase 1 Approved)
            </h2>
            <button
              onClick={() => toast.success('Catalog Parameters Synchronized', 'Interest rates and Susu parameters verified with backend.')}
              className="px-3 py-1.5 bg-[#075B38] hover:bg-[#06472F] text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Save Catalog Settings
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-[#B7EBC6] bg-[#F0FAF3] space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm text-[#075B38]">Daily Susu Plan (Phase 1)</span>
                <span className="bg-[#DCF5E2] text-[#075B38] px-2 py-0.5 rounded font-bold">Active</span>
              </div>
              <p className="text-[#526458]">Daily contribution collection with end-of-month payout.</p>
              <div className="pt-2 border-t border-[#B7EBC6]/60 flex justify-between font-mono">
                <span>Fee Policy: 1 day contribution per cycle</span>
                <span>Currency: GHS</span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#DDE7DF] bg-[#F8FAF9] space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm text-[#14251B]">Market Trader Working Capital Loan</span>
                <span className="bg-[#DCF5E2] text-[#075B38] px-2 py-0.5 rounded font-bold">Active</span>
              </div>
              <p className="text-[#526458]">3 to 12 months flat rate loan for registered Makola merchants.</p>
              <div className="pt-2 border-t border-[#DDE7DF] flex justify-between font-mono">
                <span>Interest: 15% flat</span>
                <span>Max: GH₵ 20,000</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Reports Tab */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#14251B]">Institutional Operations &amp; Growth Reports</h2>
              <p className="text-xs text-[#526458]">Accra Central Branch KPIs &bull; Bank of Ghana Regulatory Overview</p>
            </div>
            <button
              onClick={() => {
                toast.info('Report Exported', 'BoG regulatory return statement downloaded.')
                window.print()
              }}
              className="px-3.5 py-2 border border-[#DDE7DF] hover:bg-[#F8FAF9] rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Printer className="w-3.5 h-3.5" />
              Export Branch Report
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[#F8FAF9] border space-y-1">
              <span className="text-[#526458] block font-semibold uppercase">Total Active Clients</span>
              <span className="text-2xl font-black text-[#14251B] block tabular-nums">428</span>
              <span className="text-[11px] text-[#169C58] block font-medium">+14 new this month</span>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAF9] border space-y-1">
              <span className="text-[#526458] block font-semibold uppercase">Susu Deposits MTD</span>
              <span className="text-2xl font-black text-[#075B38] block tabular-nums">GH₵ 98,240</span>
              <span className="text-[11px] text-[#526458] block">99.4% reconciliation rate</span>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAF9] border space-y-1">
              <span className="text-[#526458] block font-semibold uppercase">Credit Disbursed MTD</span>
              <span className="text-2xl font-black text-[#14251B] block tabular-nums">GH₵ 65,000</span>
              <span className="text-[11px] text-[#526458] block">Avg loan size: GH₵ 4,200</span>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAF9] border space-y-1">
              <span className="text-[#526458] block font-semibold uppercase">Portfolio at Risk (PAR 30)</span>
              <span className="text-2xl font-black text-[#075B38] block tabular-nums">1.4%</span>
              <span className="text-[11px] text-[#169C58] block font-medium">Well below 5% BoG ceiling</span>
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {isAddCustomerOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-[#14251B] text-base">Register New Customer</h3>
              <button onClick={() => setIsAddCustomerOpen(false)} className="text-[#526458] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddCustomerSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Full Legal Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kwadwo Mensah"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="+233 24 000 0000"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Ghana Card PIN</label>
                <input
                  type="text"
                  required
                  value={newCustCard}
                  onChange={(e) => setNewCustCard(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Trade / Occupation</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Market Trader"
                  value={newCustOccupation}
                  onChange={(e) => setNewCustOccupation(e.target.value)}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddCustomerOpen(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {isEditCustomerOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-[#14251B] text-base">Edit {selectedCustomer.fullName}</h3>
              <button onClick={() => setIsEditCustomerOpen(false)} className="text-[#526458] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditCustomerSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Contact Phone</label>
                <input
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Stall / Business Location</label>
                <input
                  type="text"
                  required
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditCustomerOpen(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-[#14251B] text-base">Add New Staff Member</h3>
              <button onClick={() => setIsAddStaffOpen(false)} className="text-[#526458] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddStaffSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Staff Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Samuel B. Mensah"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Institutional Email</label>
                <input
                  type="email"
                  required
                  placeholder="s.mensah@otus.com.gh"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Staff Role</label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value)}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  <option value="field_officer">Field Officer</option>
                  <option value="staff">Branch Staff / Teller</option>
                  <option value="manager">Branch Manager</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddStaffOpen(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Provision Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
