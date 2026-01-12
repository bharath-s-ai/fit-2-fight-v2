'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Member {
  id: string
  name: string
  mobile: string
  plan: string
  status: string
  start_date: string
  end_date: string
}

interface Attendance {
  id: string
  date: string
  check_in: string
  check_out: string | null
}

interface Payment {
  id: string
  amount: number
  paid_on: string
  due_till: string
  status: string
}

export default function MemberProfilePage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const supabase = createClient()

  const [member, setMember] = useState<Member | null>(null)
  const [attendance, setAttendance] = useState<Attendance[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    fetchAll()
  }, [id])

  const fetchAll = async () => {
    const { data: m } = await supabase
      .from('members')
      .select('*')
      .eq('id', id)
      .single()

    setMember(m)

    const { data: a } = await supabase
      .from('attendance')
      .select('*')
      .eq('member_id', id)
      .order('date', { ascending: false })

    setAttendance(a || [])

    const { data: p } = await supabase
      .from('payments')
      .select('*')
      .eq('member_id', id)
      .order('paid_on', { ascending: false })

    setPayments(p || [])

    setLoading(false)
  }

  if (loading) {
    return <p className="text-gray-400">Loading member...</p>
  }

  if (!member) {
    return (
      <div className="space-y-4">
        <p className="text-red-500">Member not found</p>
        <button
          onClick={() => router.push('/dashboard/members')}
          className="px-4 py-2 rounded bg-gray-800"
        >
          Back to members
        </button>
      </div>
    )
  }

  const expired =
    new Date(member.end_date) < new Date()

  return (
    <div className="space-y-6 max-w-4xl">
      <button
        onClick={() => router.push('/dashboard/members')}
        className="text-sm text-gray-400 hover:underline"
      >
        ← Back to members
      </button>

      {/* MEMBER CARD */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-2">
        <h1 className="text-3xl font-bold">
          {member.name}
        </h1>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Info label="Mobile" value={member.mobile} />
          <Info label="Plan" value={member.plan} />
          <Info label="Status" value={member.status} />
          <Info label="Start Date" value={member.start_date} />
          <Info label="End Date" value={member.end_date} />
          <Info
            label="Membership"
            value={expired ? 'Expired' : 'Active'}
            color={expired ? 'text-red-400' : 'text-green-400'}
          />
        </div>
      </div>

      {/* ATTENDANCE */}
      <Section title="Attendance History">
        {attendance.length === 0 ? (
          <p className="text-gray-400">No attendance records</p>
        ) : (
          <Table
            headers={[
              'Date',
              'Check In',
              'Check Out',
            ]}
            rows={attendance.map((a) => [
              a.date,
              a.check_in,
              a.check_out || '—',
            ])}
          />
        )}
      </Section>

      {/* PAYMENTS */}
      <Section title="Payment History">
        {payments.length === 0 ? (
          <p className="text-gray-400">No payments</p>
        ) : (
          <Table
            headers={[
              'Amount',
              'Paid On',
              'Due Till',
              'Status',
            ]}
            rows={payments.map((p) => [
              `₹${p.amount}`,
              p.paid_on,
              p.due_till,
              p.status,
            ])}
          />
        )}
      </Section>
    </div>
  )
}


function Info({
  label,
  value,
  color,
}: {
  label: string
  value: string
  color?: string
}) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`font-medium ${color || ''}`}>
        {value}
      </p>
    </div>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: any
}) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <h2 className="text-xl font-semibold mb-3">
        {title}
      </h2>
      {children}
    </div>
  )
}

function Table({
  headers,
  rows,
}: {
  headers: string[]
  rows: string[][]
}) {
  return (
    <table className="w-full text-sm">
      <thead className="text-gray-400">
        <tr>
          {headers.map((h) => (
            <th key={h} className="text-left py-1">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr
            key={i}
            className="border-t border-gray-800"
          >
            {r.map((c, j) => (
              <td key={j} className="py-1">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}