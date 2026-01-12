import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export const useAttendance = () => {
  // ================= CHECK IN =================
  const checkIn = async (memberId: string) => {
    const today = new Date().toISOString().split('T')[0]

    // 🔹 Membership validity
    const { data: member } = await supabase
      .from('members')
      .select('end_date')
      .eq('id', memberId)
      .single()

    if (!member) {
      throw new Error('Member not found')
    }

    if (new Date(member.end_date) < new Date()) {
      throw new Error('Membership expired')
    }

    // 🔹 Existing open attendance
    const { data: existing } = await supabase
      .from('attendance')
      .select('id')
      .eq('member_id', memberId)
      .eq('date', today)
      .is('check_out', null)
      .maybeSingle()

    if (existing) {
      throw new Error('Already checked in today')
    }

    const { error } = await supabase.from('attendance').insert({
      member_id: memberId,
      date: today,
      check_in: new Date().toLocaleTimeString(),
    })

    if (error) throw error
  }

  // ================= CHECK OUT =================
  const checkOut = async (memberId: string) => {
    const today = new Date().toISOString().split('T')[0]

    const { data } = await supabase
      .from('attendance')
      .select('id')
      .eq('member_id', memberId)
      .eq('date', today)
      .is('check_out', null)
      .single()

    if (!data) {
      throw new Error('No active check-in today')
    }

    const { error } = await supabase
      .from('attendance')
      .update({
        check_out: new Date().toLocaleTimeString(),
      })
      .eq('id', data.id)

    if (error) throw error
  }

  return {
    checkIn,
    checkOut,
  }
}