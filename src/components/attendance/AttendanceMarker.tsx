'use client'

import { useState } from 'react'
import  Button  from '@/components/ui/Button'
import Card from '@/components/ui/Card'

type AttendanceStatus = 'Present' | 'Absent' | 'Late'

export default function AttendanceMarker({
  memberId,
  onMark
}: {
  memberId: number
  onMark?: (status: AttendanceStatus) => void
}) {
  const [status, setStatus] = useState<AttendanceStatus | null>(null)

  const mark = (value: AttendanceStatus) => {
    setStatus(value)
    if (onMark) onMark(value)
  }

  return (
    <Card className="flex gap-2 p-3 items-center">
      <span className="text-sm font-medium">
        Status: {status ?? 'Not Marked'}
      </span>

      <Button onClick={() => mark('Present')} className="bg-green-600">
        Present
      </Button>

      <Button onClick={() => mark('Absent')} className="bg-red-600">
        Absent
      </Button>

      <Button onClick={() => mark('Late')} className="bg-yellow-500">
        Late
      </Button>
    </Card>
  )
}