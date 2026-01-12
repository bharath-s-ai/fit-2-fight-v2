
'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { 
  Search, 
  Plus, 
  Download, 
  Filter,
  DollarSign,
  TrendingUp,
  Calendar,
  CreditCard,
  Wallet,
  Smartphone,
  Building2,
  Receipt,
  X,
  CheckCircle2
} from 'lucide-react'

interface Payment {
  id: string
  amount: number
  payment_mode: 'cash' | 'upi' | 'card' | 'bank_transfer'
  paid_on: string
  notes: string | null
  created_at: string
  members: {
    id: string
    name: string
    mobile: string
    plan: string
  }
}

interface Member {
  id: string
  name: string
  mobile: string
  plan: string
}

interface MonthlyRevenue {
  month: string
  revenue: number
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [filteredPayments, setFilteredPayments] = useState<Payment[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterMode, setFilterMode] = useState<string>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [gymId, setGymId] = useState<string>('')
  const [monthlyData, setMonthlyData] = useState<MonthlyRevenue[]>([])
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [monthlyRevenue, setMonthlyRevenue] = useState(0)
  const [revenueGrowth, setRevenueGrowth] = useState(0)

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    fetchGymId()
  }, [])

  useEffect(() => {
    if (gymId) {
      fetchPayments()
      fetchMembers()
    }
  }, [gymId])

  useEffect(() => {
    applyFilters()
  }, [payments, searchTerm, filterMode, dateFrom, dateTo])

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

  const fetchPayments = async () => {
    setIsLoading(true)
    
    const { data, error } = await supabase
      .from('payments')
      .select(`
        id,
        amount,
        payment_mode,
        paid_on,
        notes,
        created_at,
        members!inner(id, name, mobile, plan)
      `)
      .eq('gym_id', gymId)
      .eq('is_deleted', false)
      .order('paid_on', { ascending: false })

    if (!error && data) {
      setPayments(data as any)
      calculateRevenueStats(data as any)
    }
    
    setIsLoading(false)
  }

  const fetchMembers = async () => {
    const { data } = await supabase
      .from('members')
      .select('id, name, mobile, plan')
      .eq('gym_id', gymId)
      .eq('is_deleted', false)
      .order('name')

    setMembers(data || [])
  }

  const calculateRevenueStats = (paymentsData: Payment[]) => {
    // Total revenue
    const total = paymentsData.reduce((sum, p) => sum + Number(p.amount), 0)
    setTotalRevenue(total)

    // This month
    const now = new Date()
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const thisMonthPayments = paymentsData.filter(p => 
      new Date(p.paid_on) >= firstDayOfMonth
    )
    const thisMonth = thisMonthPayments.reduce((sum, p) => sum + Number(p.amount), 0)
    setMonthlyRevenue(thisMonth)

    // Last month
    const firstDayOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const lastDayOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0)
    const lastMonthPayments = paymentsData.filter(p => {
      const date = new Date(p.paid_on)
      return date >= firstDayOfLastMonth && date <= lastDayOfLastMonth
    })
    const lastMonth = lastMonthPayments.reduce((sum, p) => sum + Number(p.amount), 0)

    // Growth
    const growth = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0
    setRevenueGrowth(growth)

    // Monthly breakdown (last 6 months)
    const monthlyBreakdown: MonthlyRevenue[] = []
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1)
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0)
      
      const monthPayments = paymentsData.filter(p => {
        const paidDate = new Date(p.paid_on)
        return paidDate >= monthStart && paidDate <= monthEnd
      })
      
      monthlyBreakdown.push({
        month: date.toLocaleDateString('en-US', { month: 'short' }),
        revenue: monthPayments.reduce((sum, p) => sum + Number(p.amount), 0)
      })
    }
    setMonthlyData(monthlyBreakdown)
  }

  const applyFilters = () => {
    let filtered = [...payments]

    // Search
    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.members.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.members.mobile.includes(searchTerm)
      )
    }

    // Payment mode
    if (filterMode !== 'all') {
      filtered = filtered.filter(p => p.payment_mode === filterMode)
    }

    // Date range
    if (dateFrom) {
      filtered = filtered.filter(p => new Date(p.paid_on) >= new Date(dateFrom))
    }
    if (dateTo) {
      filtered = filtered.filter(p => new Date(p.paid_on) <= new Date(dateTo))
    }

    setFilteredPayments(filtered)
  }

  const exportToCSV = () => {
    const headers = ['Date', 'Member', 'Mobile', 'Plan', 'Amount', 'Payment Mode', 'Notes']
    const rows = filteredPayments.map(p => [
      p.paid_on,
      p.members.name,
      p.members.mobile,
      p.members.plan,
      p.amount,
      p.payment_mode,
      p.notes || ''
    ])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `payments-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const getPaymentModeIcon = (mode: string) => {
    switch (mode) {
      case 'cash': return Wallet
      case 'upi': return Smartphone
      case 'card': return CreditCard
      case 'bank_transfer': return Building2
      default: return DollarSign
    }
  }

  const getPaymentModeColor = (mode: string) => {
    switch (mode) {
      case 'cash': return 'bg-green-500/20 text-green-400 border-green-500/30'
      case 'upi': return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
      case 'card': return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      case 'bank_transfer': return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-400">Loading payments...</div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-white">Payments</h1>
          <p className="text-gray-400 mt-1">Track revenue and payment history</p>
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
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 rounded-xl text-white transition-all shadow-lg shadow-orange-500/30"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Add Payment</span>
          </button>
        </div>
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        {/* Total Revenue */}
        <div className="relative overflow-hidden bg-gradient-to-br from-green-500/20 via-green-500/10 to-transparent border border-green-500/30 rounded-2xl p-6 group hover:shadow-xl hover:shadow-green-500/20 transition-all">
          <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform" />
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-500/20 rounded-xl">
                <DollarSign className="w-7 h-7 text-green-400" />
              </div>
              <Receipt className="w-6 h-6 text-green-400/30" />
            </div>
            <p className="text-sm text-gray-400 mb-1">Total Revenue</p>
            <p className="text-3xl md:text-4xl font-bold text-white">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-gray-500 mt-2">{payments.length} transactions</p>
          </div>
        </div>

        {/* This Month */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-500/20 via-blue-500/10 to-transparent border border-blue-500/30 rounded-2xl p-6 group hover:shadow-xl hover:shadow-blue-500/20 transition-all">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform" />
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-500/20 rounded-xl">
                <Calendar className="w-7 h-7 text-blue-400" />
              </div>
              <div className={`flex items-center gap-1 px-2 py-1 rounded-lg ${
                revenueGrowth >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'
              }`}>
                <TrendingUp className={`w-4 h-4 ${
                  revenueGrowth >= 0 ? 'text-green-400' : 'text-red-400 rotate-180'
                }`} />
                <span className={`text-xs font-semibold ${
                  revenueGrowth >= 0 ? 'text-green-400' : 'text-red-400'
                }`}>
                  {Math.abs(revenueGrowth).toFixed(1)}%
                </span>
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">This Month</p>
            <p className="text-3xl md:text-4xl font-bold text-white">
              ₹{monthlyRevenue.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-gray-500 mt-2">
              {revenueGrowth >= 0 ? '↑' : '↓'} vs last month
            </p>
          </div>
        </div>

        {/* Payment Modes Distribution */}
        <div className="bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent border border-purple-500/20 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <CreditCard className="w-7 h-7 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Payment Modes</p>
              <p className="text-xs text-gray-500">This month</p>
            </div>
          </div>
          <div className="space-y-2">
            {['cash', 'upi', 'card', 'bank_transfer'].map(mode => {
              const count = payments.filter(p => 
                p.payment_mode === mode && 
                new Date(p.paid_on).getMonth() === new Date().getMonth()
              ).length
              const total = payments.filter(p => 
                new Date(p.paid_on).getMonth() === new Date().getMonth()
              ).length
              const percentage = total > 0 ? (count / total) * 100 : 0

              if (count === 0) return null

              const Icon = getPaymentModeIcon(mode)
              
              return (
                <div key={mode} className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-gray-400" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-gray-400 capitalize">{mode.replace('_', ' ')}</span>
                      <span className="text-white font-medium">{count}</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-purple-500 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Monthly Revenue Chart */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-6">
        <h2 className="text-xl font-bold text-white mb-6">Revenue Trend</h2>
        <div className="grid grid-cols-6 gap-2 md:gap-4">
          {monthlyData.map((month, index) => {
            const maxRevenue = Math.max(...monthlyData.map(m => m.revenue))
            const height = maxRevenue > 0 ? (month.revenue / maxRevenue) * 100 : 0

            return (
              <div key={index} className="flex flex-col items-center gap-2">
                <div className="w-full h-32 flex items-end">
                  <div 
                    className="w-full bg-gradient-to-t from-orange-500 to-orange-600 rounded-t-lg transition-all hover:from-orange-400 hover:to-orange-500 relative group"
                    style={{ height: `${height}%`, minHeight: month.revenue > 0 ? '8px' : '0' }}
                  >
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 px-2 py-1 rounded text-xs text-white whitespace-nowrap">
                      ₹{month.revenue.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-gray-400 font-medium">{month.month}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by member name or mobile..."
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
            {(filterMode !== 'all' || dateFrom || dateTo) && (
              <span className="w-2 h-2 bg-orange-500 rounded-full" />
            )}
          </button>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-white/10">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Payment Mode</label>
              <select
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="all">All Modes</option>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">From Date</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Payment History */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-xl font-bold text-white">Payment History</h2>
          <p className="text-sm text-gray-400 mt-1">
            {filteredPayments.length} of {payments.length} payments
          </p>
        </div>

        {filteredPayments.length > 0 ? (
          <div className="divide-y divide-white/5">
            {filteredPayments.map((payment) => {
              const ModeIcon = getPaymentModeIcon(payment.payment_mode)
              
              return (
                <div 
                  key={payment.id} 
                  className="p-4 md:p-6 hover:bg-white/5 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    {/* Payment Info */}
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center flex-shrink-0">
                        <DollarSign className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold text-white">{payment.members.name}</p>
                          <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded border border-blue-500/30 capitalize">
                            {payment.members.plan}
                          </span>
                        </div>
                        <p className="text-sm text-gray-400">{payment.members.mobile}</p>
                        {payment.notes && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-1">{payment.notes}</p>
                        )}
                      </div>
                    </div>

                    {/* Payment Details */}
                    <div className="flex items-center gap-6 md:gap-8">
                      {/* Amount */}
                      <div className="text-right">
                        <p className="text-xs text-gray-400 mb-0.5">Amount</p>
                        <p className="text-xl font-bold text-green-400">
                          ₹{Number(payment.amount).toLocaleString('en-IN')}
                        </p>
                      </div>

                      {/* Date */}
                      <div className="text-right hidden md:block">
                        <p className="text-xs text-gray-400 mb-0.5">Date</p>
                        <p className="text-sm font-medium text-white">
                          {new Date(payment.paid_on).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </p>
                      </div>

                      {/* Payment Mode */}
                      <div>
                        <span className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium ${getPaymentModeColor(payment.payment_mode)}`}>
                          <ModeIcon className="w-4 h-4" />
                          <span className="capitalize hidden md:inline">
                            {payment.payment_mode.replace('_', ' ')}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mobile Date */}
                  <div className="md:hidden mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
                    <span>
                      {new Date(payment.paid_on).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                    <span>
                      {new Date(payment.created_at).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="w-20 h-20 bg-gradient-to-br from-gray-500/20 to-gray-600/10 rounded-full flex items-center justify-center mb-4">
              <Receipt className="w-10 h-10 text-gray-500" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No Payments Found</h3>
            <p className="text-gray-400 text-center">
              {searchTerm || filterMode !== 'all' || dateFrom || dateTo
                ? 'Try adjusting your filters'
                : 'No payment records yet'}
            </p>
          </div>
        )}
      </div>

      {/* Add Payment Modal */}
      {showAddModal && (
        <AddPaymentModal
          gymId={gymId}
          members={members}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false)
            fetchPayments()
          }}
        />
      )}
    </div>
  )
}

// Add Payment Modal Component
interface AddPaymentModalProps {
  gymId: string
  members: Member[]
  onClose: () => void
  onSuccess: () => void
}

function AddPaymentModal({ gymId, members, onClose, onSuccess }: AddPaymentModalProps) {
  const [selectedMember, setSelectedMember] = useState<string>('')
  const [amount, setAmount] = useState('')
  const [paymentMode, setPaymentMode] = useState<string>('cash')
  const [paidOn, setPaidOn] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const supabase = createClient()

  const filteredMembers = members.filter(m =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.mobile.includes(searchTerm)
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMember || !amount) return

    setIsLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase
      .from('payments')
      .insert({
        gym_id: gymId,
        member_id: selectedMember,
        amount: parseFloat(amount),
        payment_mode: paymentMode,
        paid_on: paidOn,
        notes: notes || null,
        received_by: user?.id
      })

    if (error) {
      setMessage({ type: 'error', text: 'Failed to add payment' })
    } else {
      setMessage({ type: 'success', text: 'Payment added successfully!' })
      setTimeout(() => {
        onSuccess()
      }, 1000)
    }

    setIsLoading(false)
  }

  const selectedMemberData = members.find(m => m.id === selectedMember)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-gray-900 border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold text-white">Add Payment</h2>
            <p className="text-sm text-gray-400 mt-1">Record a new payment transaction</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-400" />
          </button>
        </div>

        {/* Message */}
        {message && (
          <div className={`m-6 p-4 rounded-xl border ${
            message.type === 'success'
              ? 'bg-green-500/20 border-green-500/30'
              : 'bg-red-500/20 border-red-500/30'
          }`}>
            <div className="flex items-center gap-3">
              {message.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-green-400" />
              ) : (
                <X className="w-5 h-5 text-red-400" />
              )}
              <p className={`font-medium ${
                message.type === 'success' ? 'text-green-400' : 'text-red-400'
              }`}>
                {message.text}
              </p>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Member Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Select Member *
            </label>
            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search member by name or mobile..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="max-h-48 overflow-y-auto space-y-2 p-2 bg-white/5 border border-white/10 rounded-xl">
              {filteredMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setSelectedMember(member.id)
                    setSearchTerm(member.name)
                  }}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-all ${
                    selectedMember === member.id
                      ? 'bg-orange-500 text-white'
                      : 'bg-white/5 hover:bg-white/10 text-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{member.name}</p>
                      <p className="text-sm opacity-75">{member.mobile}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded capitalize ${
                      selectedMember === member.id
                        ? 'bg-white/20'
                        : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {member.plan}
                    </span>
                  </div>
                </button>
              ))}
              {filteredMembers.length === 0 && (
                <p className="text-center text-gray-400 py-4 text-sm">No members found</p>
              )}
            </div>

            {selectedMemberData && (
              <div className="mt-3 p-3 bg-orange-500/10 border border-orange-500/30 rounded-xl">
                <p className="text-sm text-orange-400">
                  Selected: <span className="font-semibold">{selectedMemberData.name}</span>
                </p>
              </div>
            )}
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Amount (₹) *
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          {/* Payment Mode */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Payment Mode *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'cash', label: 'Cash', icon: Wallet },
                { value: 'upi', label: 'UPI', icon: Smartphone },
                { value: 'card', label: 'Card', icon: CreditCard },
                { value: 'bank_transfer', label: 'Bank Transfer', icon: Building2 }
              ].map((mode) => {
                const Icon = mode.icon
                return (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => setPaymentMode(mode.value)}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      paymentMode === mode.value
                        ? 'bg-orange-500 border-orange-500 text-white'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{mode.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Payment Date */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Payment Date *
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="date"
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any additional notes..."
              rows={3}
              className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
            />
          </div>

          {/* Summary */}
          {amount && selectedMemberData && (
            <div className="p-4 bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-xl">
              <p className="text-sm text-gray-400 mb-2">Payment Summary</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{selectedMemberData.name}</p>
                  <p className="text-xs text-gray-400 capitalize">{paymentMode.replace('_', ' ')}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-green-400">
                    ₹{parseFloat(amount).toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(paidOn).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white font-medium transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedMember || !amount || isLoading}
              className="flex-1 px-4 py-3 bg-orange-500 hover:bg-orange-600 rounded-xl text-white font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-orange-500/30"
            >
              {isLoading ? 'Adding...' : 'Add Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}