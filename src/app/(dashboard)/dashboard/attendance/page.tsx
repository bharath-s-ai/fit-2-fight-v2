'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { 
  Search, 
  UserCheck, 
  LogOut, 
  Clock, 
  Calendar,
  TrendingUp,
  Users,
  CheckCircle2,
  XCircle,
  Zap
} from 'lucide-react'

interface Member {
  id: string
  name: string
  mobile: string
  due_till: string
  plan: string
}

interface AttendanceRecord {
  id: string
  check_in_time: string
  check_out_time: string | null
  members: {
    id: string
    name: string
    mobile: string
    plan: string
  }
}

export default function AttendancePage() {
  const [members, setMembers] = useState<Member[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [isLoading, setIsLoading] = useState(false)
  const [gymId, setGymId] = useState<string>('')
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [showCheckInAnimation, setShowCheckInAnimation] = useState(false)
  const [recentCheckIn, setRecentCheckIn] = useState<string | null>(null)

  const supabase = createClient()

  useEffect(() => {
    fetchGymId()
  }, [])

  useEffect(() => {
    if (gymId) {
      fetchMembers()
      fetchAttendance()
    }
  }, [gymId, selectedDate])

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
    const { data } = await supabase
      .from('members')
      .select('id, name, mobile, due_till, plan')
      .eq('gym_id', gymId)
      .eq('is_deleted', false)
      .order('name')

    setMembers(data || [])
  }

  const fetchAttendance = async () => {
    const { data, error } = await supabase
      .from('attendance')
      .select(`
        id,
        check_in_time,
        check_out_time,
        members!inner(id, name, mobile, plan)
      `)
      .eq('gym_id', gymId)
      .eq('check_in_date', selectedDate)
      .eq('is_deleted', false)
      .order('check_in_time', { ascending: false })

    if (!error && data) {
      setAttendance(data as any)
    }
  }

  const handleCheckIn = async (memberId: string, memberName: string) => {
    setIsLoading(true)
    setMessage(null)

    const member = members.find(m => m.id === memberId)
    if (!member) return

    // Check if expired
    const dueDate = new Date(member.due_till)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    if (dueDate < today) {
      setMessage({ 
        type: 'error', 
        text: `${memberName}'s membership expired. Please renew to check-in.` 
      })
      setIsLoading(false)
      setTimeout(() => setMessage(null), 4000)
      return
    }

    // Check if already checked in
    const alreadyCheckedIn = attendance.some(a => 
      a.members.id === memberId && !a.check_out_time
    )

    if (alreadyCheckedIn) {
      setMessage({ 
        type: 'error', 
        text: `${memberName} is already checked in today.` 
      })
      setIsLoading(false)
      setTimeout(() => setMessage(null), 4000)
      return
    }

    // Insert attendance
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase
      .from('attendance')
      .insert({
        member_id: memberId,
        gym_id: gymId,
        check_in_date: selectedDate,
        check_in_time: new Date().toISOString(),
        marked_by: user?.id
      })

    if (error) {
      setMessage({ type: 'error', text: 'Check-in failed. Please try again.' })
    } else {
      setMessage({ type: 'success', text: `${memberName} checked in successfully!` })
      setShowCheckInAnimation(true)
      setRecentCheckIn(memberName)
      fetchAttendance()
      setSearchTerm('')
      
      setTimeout(() => {
        setShowCheckInAnimation(false)
        setRecentCheckIn(null)
      }, 2000)
    }

    setIsLoading(false)
    setTimeout(() => setMessage(null), 3000)
  }

  const handleCheckOut = async (attendanceId: string, memberName: string) => {
    setIsLoading(true)

    const { error } = await supabase
      .from('attendance')
      .update({ check_out_time: new Date().toISOString() })
      .eq('id', attendanceId)

    if (error) {
      setMessage({ type: 'error', text: 'Check-out failed.' })
    } else {
      setMessage({ type: 'success', text: `${memberName} checked out successfully!` })
      fetchAttendance()
    }

    setIsLoading(false)
    setTimeout(() => setMessage(null), 3000)
  }

  const getTimeBasedGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return '🌅 Good Morning'
    if (hour < 17) return '☀️ Good Afternoon'
    return '🌙 Good Evening'
  }

  const isExpired = (dueTill: string) => {
    return new Date(dueTill) < new Date()
  }

  const isToday = selectedDate === new Date().toISOString().split('T')[0]
  const filteredMembers = members.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.mobile.includes(searchTerm)
  ).slice(0, 8) // Show max 8 suggestions

  const checkedInCount = attendance.filter(a => !a.check_out_time).length
  const checkedOutCount = attendance.filter(a => a.check_out_time).length

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header with Time-based Greeting */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-white">{getTimeBasedGreeting()}</h1>
          <p className="text-gray-400 mt-1">Quick check-in for your members</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl">
            <Calendar className="w-5 h-5 text-gray-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-white text-sm focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Success/Error Message */}
      {message && (
        <div className={`p-4 rounded-xl border animate-in slide-in-from-top-2 ${
          message.type === 'success' 
            ? 'bg-green-500/20 border-green-500/30' 
            : 'bg-red-500/20 border-red-500/30'
        }`}>
          <div className="flex items-center gap-3">
            {message.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-green-400" />
            ) : (
              <XCircle className="w-5 h-5 text-red-400" />
            )}
            <p className={`font-medium ${
              message.type === 'success' ? 'text-green-400' : 'text-red-400'
            }`}>
              {message.text}
            </p>
          </div>
        </div>
      )}

      {/* Check-in Animation */}
      {showCheckInAnimation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-gradient-to-br from-green-500/20 to-green-600/10 border-2 border-green-500/50 rounded-3xl p-12 animate-in zoom-in-95">
            <div className="flex flex-col items-center gap-4">
              <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center animate-bounce">
                <CheckCircle2 className="w-12 h-12 text-white" />
              </div>
              <p className="text-2xl font-bold text-white">{recentCheckIn}</p>
              <p className="text-green-400">Checked In Successfully!</p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500/10 to-blue-500/5 border border-blue-500/20 rounded-xl p-4 md:p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <p className="text-xs text-gray-400">Total Today</p>
          </div>
          <p className="text-3xl font-bold text-white">{attendance.length}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500/10 to-green-500/5 border border-green-500/20 rounded-xl p-4 md:p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <UserCheck className="w-5 h-5 text-green-400" />
            </div>
            <p className="text-xs text-gray-400">Checked In</p>
          </div>
          <p className="text-3xl font-bold text-white">{checkedInCount}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500/10 to-orange-500/5 border border-orange-500/20 rounded-xl p-4 md:p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-orange-500/20 rounded-lg">
              <LogOut className="w-5 h-5 text-orange-400" />
            </div>
            <p className="text-xs text-gray-400">Checked Out</p>
          </div>
          <p className="text-3xl font-bold text-white">{checkedOutCount}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border border-purple-500/20 rounded-xl p-4 md:p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <TrendingUp className="w-5 h-5 text-purple-400" />
            </div>
            <p className="text-xs text-gray-400">Active Now</p>
          </div>
          <p className="text-3xl font-bold text-white">{checkedInCount}</p>
        </div>
      </div>

      {/* Quick Check-in Section */}
      {isToday && (
        <div className="bg-gradient-to-br from-orange-500/10 via-orange-500/5 to-transparent border border-orange-500/20 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-orange-500/20 rounded-lg">
              <Zap className="w-6 h-6 text-orange-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Quick Check-In</h2>
              <p className="text-sm text-gray-400">Search and select member to check-in</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Type member name or mobile number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 bg-black/40 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 text-lg"
              autoFocus
            />
          </div>

          {/* Member Suggestions */}
          {searchTerm && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredMembers.map((member) => {
                const expired = isExpired(member.due_till)
                const alreadyCheckedIn = attendance.some(a => 
                  a.members.id === member.id && !a.check_out_time
                )

                return (
                  <button
                    key={member.id}
                    onClick={() => !expired && !alreadyCheckedIn && handleCheckIn(member.id, member.name)}
                    disabled={expired || alreadyCheckedIn || isLoading}
                    className={`p-4 rounded-xl text-left transition-all ${
                      expired 
                        ? 'bg-red-500/10 border border-red-500/30 cursor-not-allowed opacity-50'
                        : alreadyCheckedIn
                        ? 'bg-green-500/10 border border-green-500/30 cursor-not-allowed opacity-50'
                        : 'bg-white/5 border border-white/10 hover:bg-orange-500/20 hover:border-orange-500/50 hover:scale-[1.02]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-white truncate">{member.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-sm text-gray-400">{member.mobile}</p>
                          <span className="text-xs text-gray-500">•</span>
                          <span className="text-xs text-gray-400 capitalize">{member.plan}</span>
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        {expired ? (
                          <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded-full border border-red-500/30">
                            Expired
                          </span>
                        ) : alreadyCheckedIn ? (
                          <CheckCircle2 className="w-6 h-6 text-green-400" />
                        ) : (
                          <UserCheck className="w-6 h-6 text-gray-400" />
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}

              {filteredMembers.length === 0 && (
                <div className="col-span-2 text-center py-8 text-gray-400">
                  No members found matching "{searchTerm}"
                </div>
              )}
            </div>
          )}

          {!searchTerm && (
            <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-xl">
              <Search className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">Start typing to search members</p>
            </div>
          )}
        </div>
      )}

      {/* Today's Attendance List */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-xl font-bold text-white">
            {isToday ? "Today's Attendance" : `Attendance for ${new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`}
          </h2>
        </div>

        {attendance.length > 0 ? (
          <div className="divide-y divide-white/5">
            {attendance.map((record) => (
              <div key={record.id} className="p-4 hover:bg-white/5 transition-colors">
                <div className="flex items-center justify-between gap-4">
                  {/* Member Info */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
                      {record.members.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white truncate">{record.members.name}</p>
                      <p className="text-sm text-gray-400">{record.members.mobile}</p>
                    </div>
                  </div>

                  {/* Time Info */}
                  <div className="flex items-center gap-4">
                    <div className="hidden md:flex items-center gap-6">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-green-400" />
                        <div>
                          <p className="text-xs text-gray-400">Check-in</p>
                          <p className="text-sm font-medium text-white">
                            {new Date(record.check_in_time).toLocaleTimeString('en-US', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                        </div>
                      </div>

                      {record.check_out_time ? (
                        <div className="flex items-center gap-2">
                          <LogOut className="w-4 h-4 text-orange-400" />
                          <div>
                            <p className="text-xs text-gray-400">Check-out</p>
                            <p className="text-sm font-medium text-white">
                              {new Date(record.check_out_time).toLocaleTimeString('en-US', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 px-3 py-1 bg-green-500/20 border border-green-500/30 rounded-lg">
                          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                          <span className="text-xs text-green-400 font-medium">Active</span>
                        </div>
                      )}
                    </div>

                    {/* Check-out Button */}
                    {!record.check_out_time && isToday && (
                      <button
                        onClick={() => handleCheckOut(record.id, record.members.name)}
                        disabled={isLoading}
                        className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl transition-all disabled:opacity-50 font-medium"
                      >
                        Check-Out
                      </button>
                    )}

                    {record.check_out_time && (
                      <span className="text-xs text-gray-500 px-3 py-1 bg-gray-500/10 border border-gray-500/20 rounded-lg">
                        Completed
                      </span>
                    )}
                  </div>
                </div>

                {/* Mobile Time Display */}
                <div className="md:hidden mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="text-gray-400">
                    In: {new Date(record.check_in_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {record.check_out_time && (
                    <span className="text-gray-400">
                      Out: {new Date(record.check_out_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="w-20 h-20 bg-gradient-to-br from-gray-500/20 to-gray-600/10 rounded-full flex items-center justify-center mb-4">
              <UserCheck className="w-10 h-10 text-gray-500" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No Attendance Yet</h3>
            <p className="text-gray-400 text-center">
              {isToday 
                ? 'No members have checked in today' 
                : 'No attendance records for this date'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}