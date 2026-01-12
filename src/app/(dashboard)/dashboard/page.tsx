'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Users, UserCheck, DollarSign, TrendingUp, Calendar, Plus, FileText } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useRouter } from 'next/navigation'

interface DashboardStats {
  totalMembers: number
  activeMembers: number
  expiringMembers: number
  todayAttendance: number
  monthlyRevenue: number
  revenueGrowth: number
}

interface RecentActivity {
  id: string
  type: 'member' | 'payment' | 'attendance'
  description: string
  timestamp: string
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalMembers: 0,
    activeMembers: 0,
    expiringMembers: 0,
    todayAttendance: 0,
    monthlyRevenue: 0,
    revenueGrowth: 0,
  })
  const [revenueData, setRevenueData] = useState<any[]>([])
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [gymId, setGymId] = useState<string>('')
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    fetchGymId()
  }, [])

  useEffect(() => {
    if (gymId) {
      fetchDashboardData()
    }
  }, [gymId])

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

  const fetchDashboardData = async () => {
    setIsLoading(true)

    try {
      // Total members
      const { count: totalMembers } = await supabase
        .from('members')
        .select('*', { count: 'exact', head: true })
        .eq('gym_id', gymId)
        .eq('is_deleted', false)

      // Active members (due_till >= today)
      const today = new Date().toISOString().split('T')[0]
      const { count: activeMembers } = await supabase
        .from('members')
        .select('*', { count: 'exact', head: true })
        .eq('gym_id', gymId)
        .eq('is_deleted', false)
        .gte('due_till', today)

      // Expiring soon (within next 7 days)
      const sevenDaysLater = new Date()
      sevenDaysLater.setDate(sevenDaysLater.getDate() + 7)
      const { count: expiringMembers } = await supabase
        .from('members')
        .select('*', { count: 'exact', head: true })
        .eq('gym_id', gymId)
        .eq('is_deleted', false)
        .gte('due_till', today)
        .lte('due_till', sevenDaysLater.toISOString().split('T')[0])

      // Today's attendance
      const { count: todayAttendance } = await supabase
        .from('attendance')
        .select('*', { count: 'exact', head: true })
        .eq('gym_id', gymId)
        .eq('check_in_date', today)
        .eq('is_deleted', false)

      // Monthly revenue
      const firstDayOfMonth = new Date()
      firstDayOfMonth.setDate(1)
      const { data: paymentsData } = await supabase
        .from('payments')
        .select('amount')
        .eq('gym_id', gymId)
        .eq('is_deleted', false)
        .gte('paid_on', firstDayOfMonth.toISOString().split('T')[0])

      const monthlyRevenue = paymentsData?.reduce((sum, p) => sum + Number(p.amount), 0) || 0

      // Revenue growth (compare with last month)
      const lastMonthStart = new Date()
      lastMonthStart.setMonth(lastMonthStart.getMonth() - 1)
      lastMonthStart.setDate(1)
      const lastMonthEnd = new Date()
      lastMonthEnd.setDate(0)

      const { data: lastMonthPayments } = await supabase
        .from('payments')
        .select('amount')
        .eq('gym_id', gymId)
        .eq('is_deleted', false)
        .gte('paid_on', lastMonthStart.toISOString().split('T')[0])
        .lte('paid_on', lastMonthEnd.toISOString().split('T')[0])

      const lastMonthRevenue = lastMonthPayments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0
      const revenueGrowth = lastMonthRevenue > 0 
        ? ((monthlyRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 
        : 0

      // Revenue chart (last 6 months)
      const chartData = []
      for (let i = 5; i >= 0; i--) {
        const date = new Date()
        date.setMonth(date.getMonth() - i)
        const monthStart = new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0]
        const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString().split('T')[0]

        const { data } = await supabase
          .from('payments')
          .select('amount')
          .eq('gym_id', gymId)
          .eq('is_deleted', false)
          .gte('paid_on', monthStart)
          .lte('paid_on', monthEnd)

        const revenue = data?.reduce((sum, p) => sum + Number(p.amount), 0) || 0
        
        chartData.push({
          month: date.toLocaleDateString('en-US', { month: 'short' }),
          revenue,
        })
      }

      // Recent activity
      const { data: recentMembers } = await supabase
        .from('members')
        .select('name, created_at')
        .eq('gym_id', gymId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })
        .limit(3)

      const activity: RecentActivity[] = recentMembers?.map(m => ({
        id: m.created_at,
        type: 'member',
        description: `${m.name} joined`,
        timestamp: m.created_at,
      })) || []

      setStats({
        totalMembers: totalMembers || 0,
        activeMembers: activeMembers || 0,
        expiringMembers: expiringMembers || 0,
        todayAttendance: todayAttendance || 0,
        monthlyRevenue,
        revenueGrowth,
      })
      setRevenueData(chartData)
      setRecentActivity(activity)

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-400">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-400 mt-1">Welcome back! Here's your gym overview.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/dashboard/members')}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white transition-all"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Add Member</span>
          </button>
          <button
            onClick={() => router.push('/dashboard/attendance')}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 rounded-xl text-white transition-all shadow-lg shadow-orange-500/30"
          >
            <UserCheck className="w-5 h-5" />
            <span className="hidden sm:inline">Mark Attendance</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {/* Total Members */}
        <div className="group relative overflow-hidden bg-gradient-to-br from-blue-500/20 via-blue-500/10 to-transparent border border-blue-500/30 rounded-2xl p-6 hover:shadow-xl hover:shadow-blue-500/20 transition-all">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform" />
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <Users className="w-10 h-10 text-blue-400" />
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Users className="w-5 h-5 text-blue-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Total Members</p>
            <p className="text-3xl md:text-4xl font-bold text-white">{stats.totalMembers}</p>
          </div>
        </div>

        {/* Active Members */}
        <div className="group relative overflow-hidden bg-gradient-to-br from-green-500/20 via-green-500/10 to-transparent border border-green-500/30 rounded-2xl p-6 hover:shadow-xl hover:shadow-green-500/20 transition-all">
          <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform" />
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <UserCheck className="w-10 h-10 text-green-400" />
              <div className="p-2 bg-green-500/20 rounded-lg">
                <UserCheck className="w-5 h-5 text-green-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Active Members</p>
            <p className="text-3xl md:text-4xl font-bold text-white">{stats.activeMembers}</p>
            {stats.expiringMembers > 0 && (
              <p className="text-xs text-yellow-400 mt-2">
                {stats.expiringMembers} expiring soon
              </p>
            )}
          </div>
        </div>

        {/* Today's Attendance */}
        <div className="group relative overflow-hidden bg-gradient-to-br from-purple-500/20 via-purple-500/10 to-transparent border border-purple-500/30 rounded-2xl p-6 hover:shadow-xl hover:shadow-purple-500/20 transition-all">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform" />
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <Calendar className="w-10 h-10 text-purple-400" />
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Calendar className="w-5 h-5 text-purple-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Today's Attendance</p>
            <p className="text-3xl md:text-4xl font-bold text-white">{stats.todayAttendance}</p>
          </div>
        </div>

        {/* Monthly Revenue */}
        <div className="group relative overflow-hidden bg-gradient-to-br from-orange-500/20 via-orange-500/10 to-transparent border border-orange-500/30 rounded-2xl p-6 hover:shadow-xl hover:shadow-orange-500/20 transition-all">
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform" />
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <DollarSign className="w-10 h-10 text-orange-400" />
              <div className={`flex items-center gap-1 px-2 py-1 rounded-lg ${
                stats.revenueGrowth >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'
              }`}>
                <TrendingUp className={`w-4 h-4 ${
                  stats.revenueGrowth >= 0 ? 'text-green-400' : 'text-red-400 rotate-180'
                }`} />
                <span className={`text-xs font-semibold ${
                  stats.revenueGrowth >= 0 ? 'text-green-400' : 'text-red-400'
                }`}>
                  {Math.abs(stats.revenueGrowth).toFixed(1)}%
                </span>
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">This Month</p>
            <p className="text-3xl md:text-4xl font-bold text-white">
              ₹{stats.monthlyRevenue.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* Revenue Chart + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-white">Revenue Overview</h2>
              <p className="text-sm text-gray-400">Last 6 months performance</p>
            </div>
            <button className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm text-gray-400 hover:text-white transition-all">
              <FileText className="w-4 h-4" />
              Export
            </button>
          </div>
          
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis 
                dataKey="month" 
                stroke="#9ca3af" 
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#9ca3af" 
                style={{ fontSize: '12px' }}
                tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  color: '#fff',
                }}
                formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Revenue']}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#ff7a00"
                strokeWidth={3}
                dot={{ fill: '#ff7a00', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Activity */}
        <div className="bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-6">
          <h2 className="text-xl font-bold text-white mb-4">Recent Activity</h2>
          
          <div className="space-y-4">
            {recentActivity.length > 0 ? (
              recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 pb-4 border-b border-white/5 last:border-0 last:pb-0">
                  <div className="p-2 bg-orange-500/20 rounded-lg">
                    {activity.type === 'member' && <Users className="w-4 h-4 text-orange-400" />}
                    {activity.type === 'payment' && <DollarSign className="w-4 h-4 text-orange-400" />}
                    {activity.type === 'attendance' && <UserCheck className="w-4 h-4 text-orange-400" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-white">{activity.description}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(activity.timestamp).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-400 py-8 text-sm">No recent activity</p>
            )}
          </div>

          <button 
            onClick={() => router.push('/dashboard/members')}
            className="w-full mt-4 py-2 text-sm text-gray-400 hover:text-orange-500 transition-colors"
          >
            View all activity →
          </button>
        </div>
      </div>
    </div>
  )
}