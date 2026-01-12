'use client'

import { useEffect, useState } from 'react'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Button from '@/components/ui/Button'
import { createClient } from '@/lib/supabase/client'

interface Props {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  payment?: any | null
}

interface Member {
  id: string
  name: string
}

interface FormState {
  member_id: string
  amount: string
  paid_on: string
  due_till: string
  status: 'paid' | 'pending'
}

export default function PaymentModal({
  open,
  onClose,
  onSuccess,
  payment,
}: Props) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [members, setMembers] = useState<Member[]>([])

  const today = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState<FormState>({
    member_id: '',
    amount: '',
    paid_on: today,
    due_till: today,
    status: 'paid',
  })

  // ================= LOAD MEMBERS =================
  useEffect(() => {
    if (!open) return

    const fetchMembers = async () => {
      const { data, error } = await supabase
        .from('members')
        .select('id, name')
        .eq('is_deleted', false)
        .order('name')

      if (!error && data) {
        setMembers(data)
      }
    }

    fetchMembers()
  }, [open])

  // ================= PREFILL FORM FOR EDIT =================
  useEffect(() => {
    if (!open) return

    if (payment) {
      setForm({
        member_id: payment.member_id ?? '',
        amount: String(payment.amount ?? ''),
        paid_on: payment.paid_on ?? today,
        due_till: payment.due_till ?? today,
        status: payment.status ?? 'paid',
      })
    } else {
      setForm({
        member_id: '',
        amount: '',
        paid_on: today,
        due_till: today,
        status: 'paid',
      })
    }
  }, [payment, open, today])

  // ================= SUBMIT =================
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

      if (payment?.id) {
        // 🔹 UPDATE
        const { error } = await supabase
          .from('payments')
          .update({
            member_id: form.member_id,
            amount: Number(form.amount),
            paid_on: form.paid_on,
            due_till: form.due_till,
            status: form.status,
          })
          .eq('id', payment.id)

        if (error) throw error
      } else {
        // 🔹 INSERT
        const { error } = await supabase.from('payments').insert({
          member_id: form.member_id,
          amount: Number(form.amount),
          paid_on: form.paid_on,
          due_till: form.due_till,
          status: form.status,
          created_by: user.id,
        })

        if (error) throw error
      }

      onSuccess()
      onClose()
    } catch (err: any) {
      console.error('PAYMENT ERROR:', err)
      alert(err?.message || 'Failed to save payment')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={payment ? 'Edit Payment' : 'Add Payment'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Member"
          value={form.member_id}
          onChange={(e) =>
            setForm({ ...form, member_id: e.target.value })
          }
          options={[
            { value: '', label: 'Select member' },
            ...members.map((m) => ({
              value: m.id,
              label: m.name,
            })),
          ]}
          required
        />

        <Input
          label="Amount"
          type="number"
          value={form.amount}
          onChange={(e) =>
            setForm({ ...form, amount: e.target.value })
          }
          required
        />

S.Bharath, [10-01-2026 09:10]
<Input
          label="Paid On"
          type="date"
          value={form.paid_on}
          onChange={(e) =>
            setForm({ ...form, paid_on: e.target.value })
          }
          required
        />

        <Input
          label="Due Till"
          type="date"
          value={form.due_till}
          onChange={(e) =>
            setForm({ ...form, due_till: e.target.value })
          }
          required
        />

        <Select
          label="Status"
          value={form.status}
          onChange={(e) =>
            setForm({
              ...form,
              status: e.target.value as FormState['status'],
            })
          }
          options={[
            { value: 'paid', label: 'Paid' },
            { value: 'pending', label: 'Pending' },
          ]}
        />

        <Button
          type="submit"
          isLoading={loading}
          className="w-full"
        >
          {payment ? 'Update Payment' : 'Add Payment'}
        </Button>
      </form>
    </Modal>
  )
}