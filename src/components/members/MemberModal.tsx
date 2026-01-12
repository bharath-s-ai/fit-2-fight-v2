'use client'

import { useEffect, useState } from 'react'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Button from '@/components/ui/Button'
import { createClient } from '@/lib/supabase/client'

interface Member {
  id?: string
  name: string
  mobile: string
  plan: 'monthly' | 'quarterly' | 'half-yearly' | 'yearly'
  join_date: string
}

interface Props {
  open: boolean
  onClose: () => void
  member?: Member | null
  onSuccess: () => void
}

export default function MemberModal({
  open,
  onClose,
  member,
  onSuccess,
}: Props) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)

  const today = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState<Member>({
    name: '',
    mobile: '',
    plan: 'monthly',
    join_date: today,
  })

  // ✅ SAFE FORM INITIALIZATION (ADD vs EDIT)
  useEffect(() => {
    if (!open) return

    if (member) {
      setForm({
        id: member.id,
        name: member.name ?? '',
        mobile: member.mobile ?? '',
        plan: member.plan ?? 'monthly',
        join_date: member.join_date || today,
      })
    } else {
      setForm({
        name: '',
        mobile: '',
        plan: 'monthly',
        join_date: today,
      })
    }
  }, [member, open, today])

  // ✅ HARDENED DATE CALCULATION (NO CRASHES)
  const calculateEndDate = (
    join: string,
    plan: Member['plan']
  ) => {
    if (!join) {
      throw new Error('Join date missing')
    }

    const d = new Date(join)

    if (isNaN(d.getTime())) {
      throw new Error('Invalid join date')
    }

    switch (plan) {
      case 'monthly':
        d.setMonth(d.getMonth() + 1)
        break
      case 'quarterly':
        d.setMonth(d.getMonth() + 3)
        break
      case 'half-yearly':
        d.setMonth(d.getMonth() + 6)
        break
      case 'yearly':
        d.setFullYear(d.getFullYear() + 1)
        break
    }

    return d.toISOString().split('T')[0]
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        throw new Error('User not authenticated')
      }

      const end_date = calculateEndDate(
        form.join_date,
        form.plan
      )

      if (member?.id) {
        // ✅ UPDATE
        const { error } = await supabase
          .from('members')
          .update({
            name: form.name,
            mobile: form.mobile,
            plan: form.plan,
            join_date: form.join_date,
            end_date,
            updated_at: new Date().toISOString(),
          })
          .eq('id', member.id)

        if (error) throw error
      } else {
        // ✅ INSERT
        const { error } = await supabase
          .from('members')
          .insert({
            name: form.name,
            mobile: form.mobile,
            plan: form.plan,
            join_date: form.join_date,
            end_date,
            status: 'active',
            is_deleted: false,
            created_by: user.id,
          })

        if (error) throw error
      }

      onSuccess()
      onClose()
    } catch (err: any) {
      console.error('MEMBER SAVE ERROR:', err)
      alert(
        err?.message ||
          'Something went wrong. Check console.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={member ? 'Edit Member' : 'Add Member'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name"
          value={form.name}
          onChange={(e) =>
            setForm({ ...form, name: e.target.value })
          }
          required
        />

        <Input
          label="Mobile Number"
          value={form.mobile}
          onChange={(e) =>
            setForm({ ...form, mobile: e.target.value })
          }
          required
        />

        <Select
          label="Membership Plan"
          value={form.plan}
          onChange={(e) =>
            setForm({
              ...form,
              plan: e.target.value as Member['plan'],
            })
          }
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'quarterly', label: 'Quarterly' },
            { value: 'half-yearly', label: 'Half-Yearly' },
            { value: 'yearly', label: 'Yearly' },
          ]}
        />

        <Input
          label="Join Date"
          type="date"
          value={form.join_date}
          onChange={(e) =>
            setForm({
              ...form,
              join_date: e.target.value,
            })
          }
          required
        />

        <Button
          type="submit"
          isLoading={loading}
          className="w-full"
        >
          {member ? 'Update Member' : 'Add Member'}
        </Button>
      </form>
    </Modal>
  )
}
