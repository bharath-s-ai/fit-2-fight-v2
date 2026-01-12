'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { 
  Search, 
  Plus, 
  Filter, 
  Download, 
  MoreVertical,
  Edit,
  Archive,
  Eye,
  AlertCircle,
  Users,
  Calendar,
  Phone,
  Mail
} from 'lucide-react'

interface Member {
  id: string
  name: string
  mobile: string
  email: string | null
  plan: string
  due_till: string
  amount_paid: number
  created_at: string
}

type FilterStatus = 'all' | 'active' | 'expiring' | 'expired'
type FilterPlan = 'all' | 'monthly' | 'quarterly' | 'half-yearly' | 'yearly'

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [filteredMembers, setFilteredMembers] = useState<Member[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterPlan, setFilterPlan] = useState<FilterPlan>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [gymId, setGymId] = useState<string>('')
  const [showFilters, setShowFilters] = useState(false)
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    fetchGymId()
  }, [])

  useEffect(() => {
    if (gymId) {
      fetchMembers()
    }
  }, [gymId])

  useEffect(() => {
    applyFilters()
  }, [members, searchTerm, filterStatus, filterPlan])

  const fetchGymId = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data } = await supabase
        .from('user_gym_roles')
        .select('gym_id')
        .eq('user_id', user.id)
        .single()
      
      if (data) setGymId(data.gym_id)
    }
  }

  const fetchMembers = async () => {
    setIsLoading(true)
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .eq('gym_id', gymId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })

    if (!error && data) {
      setMembers(data)
    }
    setIsLoading(false)
  }

  const applyFilters = () => {
    let filtered = [...members]
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(m => 
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.mobile.includes(searchTerm) ||
        (m.email && m.email.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    }

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(m => {
        const dueDate = new Date(m.due_till)
        const daysUntilExpiry = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        
        if (filterStatus === 'active') return daysUntilExpiry > 7
        if (filterStatus === 'expiring') return daysUntilExpiry >= 0 && daysUntilExpiry <= 7
        if (filterStatus === 'expired') return daysUntilExpiry < 0
        return true
      })
    }

    // Plan filter
    if (filterPlan !== 'all') {
      filtered = filtered.filter(m => m.plan === filterPlan)
    }

    setFilteredMembers(filtered)
  }

  const getMemberStatus = (dueTill: string) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const dueDate = new Date(dueTill)
    const daysUntilExpiry = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

    if (daysUntilExpiry < 0) {
      return { label: 'Expired', color: 'bg-red-500/20 text-red-400 border-red-500/30', icon: AlertCircle }
    } else if (daysUntilExpiry <= 7) {
      return { label: `${daysUntilExpiry}d left`, color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', icon: AlertCircle }
    } else {
      return { label: 'Active', color: 'bg-green-500/20 text-green-400 border-green-500/30', icon: null }
    }
  }

  const handleArchiveMember = async (memberId: string) => {
    if (!confirm('Archive this member? They will no longer appear in the active list.')) return

    const { error } = await supabase
      .from('members')
      .update({ is_deleted: true })
      .eq('id', memberId)

    if (!error) {
      fetchMembers()
      setActiveMenu(null)
    }
  }

  const exportToCSV = () => {
    const headers = ['Name', 'Mobile', 'Email', 'Plan', 'Due Till', 'Amount Paid']
    const rows = filteredMembers.map(m => [
      m.name,
      m.mobile,
      m.email || '',
      m.plan,
      m.due_till,
      m.amount_paid
    ])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `members-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const activeCount = members.filter(m => {
    const daysLeft = Math.ceil((new Date(m.due_till).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    return daysLeft > 7
  }).length

  const expiringCount = members.filter(m => {
    const daysLeft = Math.ceil((new Date(m.due_till).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    return daysLeft >= 0 && daysLeft <= 7
  }).length

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-400">Loading members...</div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-white">Members</h1>
          <p className="text-gray-400 mt-1">
            {filteredMembers.length} of {members.length} members
            {expiringCount > 0 && (
              <span className="ml-2 text-yellow-400">• {expiringCount} expiring soon</span>
            )}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white transition-all"
          >
            <Download className="w-5 h-5" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            onClick={() => router.push('/dashboard/members/add')}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 rounded-xl text-white transition-all shadow-lg shadow-orange-500/30"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Add Member</span>
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500/10 to-blue-500/5 border border-blue-500/20 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Total</p>
          <p className="text-2xl font-bold text-white">{members.length}</p>
        </div>
        <div className="bg-gradient-to-br from-green-500/10 to-green-500/5 border border-green-500/20 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Active</p>
          <p className="text-2xl font-bold text-white">{activeCount}</p>
        </div>
        <div className="bg-gradient-to-br from-yellow-500/10 to-yellow-500/5 border border-yellow-500/20 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Expiring Soon</p>
          <p className="text-2xl font-bold text-white">{expiringCount}</p>
        </div>
        <div className="bg-gradient-to-br from-red-500/10 to-red-500/5 border border-red-500/20 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Expired</p>
          <p className="text-2xl font-bold text-white">{members.length - activeCount - expiringCount}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, mobile, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all ${
              showFilters 
                ? 'bg-orange-500 text-white' 
                : 'bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400'
            }`}
          >
            <Filter className="w-5 h-5" />
            <span>Filters</span>
            {(filterStatus !== 'all' || filterPlan !== 'all') && (
              <span className="w-2 h-2 bg-orange-500 rounded-full" />
            )}
          </button>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-white/10">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="expiring">Expiring Soon (≤7 days)</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Plan</label>
              <select
                value={filterPlan}
                onChange={(e) => setFilterPlan(e.target.value as FilterPlan)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="all">All Plans</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="half-yearly">Half-Yearly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Members Table */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
        {filteredMembers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Member
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">
                    Contact
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Plan
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider hidden lg:table-cell">
                    Due Date
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredMembers.map((member) => {
                  const status = getMemberStatus(member.due_till)
                  const StatusIcon = status.icon

                  return (
                    <tr 
                      key={member.id}
                      className="hover:bg-white/5 transition-colors"
                    >
                      {/* Member Info */}
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-semibold">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-white">{member.name}</p>
                            <p className="text-xs text-gray-400 md:hidden">{member.mobile}</p>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-4 py-4 hidden md:table-cell">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-sm text-gray-300">
                            <Phone className="w-4 h-4 text-gray-400" />
                            {member.mobile}
                          </div>
                          {member.email && (
                            <div className="flex items-center gap-2 text-xs text-gray-400">
                              <Mail className="w-3 h-3" />
                              {member.email}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Plan */}
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium capitalize">
                          {member.plan}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${status.color}`}>
                          {StatusIcon && <StatusIcon className="w-3 h-3" />}
                          {status.label}
                        </span>
                      </td>

                      {/* Due Date */}
                      <td className="px-4 py-4 hidden lg:table-cell">
                        <div className="flex items-center gap-2 text-sm text-gray-300">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          {new Date(member.due_till).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-4 text-right">
                        <div className="relative inline-block">
                          <button
                            onClick={() => setActiveMenu(activeMenu === member.id ? null : member.id)}
                            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                          >
                            <MoreVertical className="w-5 h-5 text-gray-400" />
                          </button>

                          {activeMenu === member.id && (
                            <>
                              <div 
                                className="fixed inset-0 z-40" 
                                onClick={() => setActiveMenu(null)}
                              />
                              <div className="absolute right-0 mt-2 w-48 bg-gray-900 border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
                                <button
                                  onClick={() => {
                                    router.push(`/dashboard/members/${member.id}`)
                                    setActiveMenu(null)
                                  }}
                                  className="flex items-center gap-3 w-full px-4 py-3 text-left text-gray-300 hover:bg-white/5 transition-colors"
                                >
                                  <Eye className="w-4 h-4" />
                                  <span className="text-sm">View Details</span>
                                </button>
                                <button
                                  onClick={() => {
                                    router.push(`/dashboard/members/edit/${member.id}`)
                                    setActiveMenu(null)
                                  }}
                                  className="flex items-center gap-3 w-full px-4 py-3 text-left text-gray-300 hover:bg-white/5 transition-colors"
                                >
                                  <Edit className="w-4 h-4" />
                                  <span className="text-sm">Edit Member</span>
                                </button>
                                <button
                                  onClick={() => handleArchiveMember(member.id)}
                                  className="flex items-center gap-3 w-full px-4 py-3 text-left text-red-400 hover:bg-red-500/10 transition-colors"
                                >
                                  <Archive className="w-4 h-4" />
                                  <span className="text-sm">Archive</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          // Empty State
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="w-20 h-20 bg-gradient-to-br from-orange-500/20 to-orange-600/10 rounded-full flex items-center justify-center mb-4">
              <Users className="w-10 h-10 text-orange-500" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">
              {searchTerm || filterStatus !== 'all' || filterPlan !== 'all' 
                ? 'No members found' 
                : 'No members yet'}
            </h3>
            <p className="text-gray-400 text-center mb-6 max-w-md">
              {searchTerm || filterStatus !== 'all' || filterPlan !== 'all'
                ? 'Try adjusting your filters or search term'
                : 'Get started by adding your first gym member'}
            </p>
            {!(searchTerm || filterStatus !== 'all' || filterPlan !== 'all') && (
              <button
                onClick={() => router.push('/dashboard/members/add')}
                className="flex items-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-600 rounded-xl text-white transition-all shadow-lg shadow-orange-500/30"
              >
                <Plus className="w-5 h-5" />
                Add Your First Member
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}