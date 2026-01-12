'use client'

import { Member } from '@/lib/hooks/useMembers'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import StatusPill from '@/components/ui/StatusPill'

interface Props {
  member: Member
  onEdit: () => void
}

export default function MemberProfile({ member, onEdit }: Props) {
  if (!member) return null

  const isExpired = member.end_date ? new Date(member.end_date) < new Date() : false

  return (
    <Card className="p-6 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">{member.name}</h2>
        <StatusPill text={isExpired ? 'Expired' : 'Active'} color={isExpired ? 'red' : 'green'} />
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-gray-400">Member ID</p>
          <p>{member.id}</p>
        </div>

        <div>
          <p className="text-gray-400">Phone</p>
          <p>{member.phone}</p>
        </div>

        <div>
          <p className="text-gray-400">Plan</p>
          <p className="capitalize">{member.plan}</p>
        </div>

        <div>
          <p className="text-gray-400">Amount</p>
          <p>₹{member.amount}</p>
        </div>

        <div>
          <p className="text-gray-400">Start Date</p>
          <p>{member.start_date}</p>
        </div>

        <div>
          <p className="text-gray-400">End Date</p>
          <p>{member.end_date}</p>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button onClick={onEdit}>Edit Member</Button>
      </div>
    </Card>
  )
}