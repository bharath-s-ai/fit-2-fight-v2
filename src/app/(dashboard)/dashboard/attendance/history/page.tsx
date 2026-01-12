'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/Button'

interface Attendance {
  id: string
  date: string
  check_in: string
  check_out: string | null
  member: {
    name: string
  } | null
}

export default function AttendanceHistoryPage() {
  const supabase = createClient()

  const [records, setRecords] = useState<Attendance[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAttendance = async () => {
    setLoading(true)

    const { data, error } = await supabase
      .from('attendance')
      .select(
        `
        id,
        date,
        check_in,
        check_out,
        members:member_id (
          name
        )
      `
      )
      .order('date', { ascending: false })

    if (error) {
      console.error(error)
    }

    if (data) {
      setRecords(
        data.map((r: any) => ({
          id: r.id,
          date: r.date,
          check_in: r.check_in,
          check_out: r.check_out,
          member: r.members ?? null,
        }))
      )
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchAttendance()
  }, [])

  // ================= CSV EXPORT =================
  const exportCSV = () => {
    if (records.length === 0) return

    const header = [
      'Member',
      'Date',
      'Check In',
      'Check Out',
      'Status',
    ]

    const rows = records.map((r) => [
      r.member?.name ?? '—',
      r.date,
      r.check_in,
      r.check_out ?? '',
      r.check_out ? 'Completed' : 'In Progress',
    ])

    const csvContent =
      [header, ...rows]
        .map((e) => e.join(','))
        .join('\n')

    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'attendance_report.csv'
    link.click()
  }

  if (loading) {
    return (
      <p className="text-gray-400">
        Loading attendance...
      </p>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold">
          Attendance History
        </h1>

        <Button onClick={exportCSV}>
          Export CSV
        </Button>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-800 text-gray-300">
            <tr>
              <th className="px-4 py-2 text-left">
                Member
              </th>
              <th className="px-4 py-2 text-left">
                Date
              </th>
              <th className="px-4 py-2 text-left">
                Check In
              </th>
              <th className="px-4 py-2 text-left">
                Check Out
              </th>
              <th className="px-4 py-2 text-left">
                Status
              </th>
            </tr>
          </thead>

          <tbody>
            {records.map((r) => (
              <tr
                key={r.id}
                className="border-t border-gray-800 hover:bg-gray-800 transition"
              >
                <td className="px-4 py-2">
                  {r.member?.name ?? '—'}
                </td>

                <td className="px-4 py-2">
                  {r.date}
                </td>

                <td className="px-4 py-2">
                  {r.check_in}
                </td>

                <td className="px-4 py-2">
                  {r.check_out ?? '—'}
                </td>

                <td className="px-4 py-2">
                  {r.check_out ? (
                    <span className="text-green-400">
                      Completed
                    </span>
                  ) : (
                    <span className="text-yellow-400">
                      In Progress
                    </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        }