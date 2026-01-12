'use client'

import { useState } from 'react'

export default function SettingsPage() {
  const [form, setForm] = useState({
    gymName: 'Fit-2-Fight Gym',
    phone: '',
    whatsapp: '',
    currency: 'INR',
    whatsappReminder: true,
  })

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target
    setForm({
      ...form,
      [name]: type === 'checkbox' ? checked : value,
    })
  }

  const handleSave = () => {
    alert('Settings saved successfully (Phase 1)')
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-3xl font-bold">Settings</h1>

      <div className="space-y-3">
        <input
          name="gymName"
          value={form.gymName}
          onChange={handleChange}
          placeholder="Gym Name"
          className="w-full p-2 rounded bg-gray-900 border border-gray-700"
        />

        <input
          name="phone"
          value={form.phone}
          onChange={handleChange}
          placeholder="Phone Number"
          className="w-full p-2 rounded bg-gray-900 border border-gray-700"
        />

        <input
          name="whatsapp"
          value={form.whatsapp}
          onChange={handleChange}
          placeholder="WhatsApp Number"
          className="w-full p-2 rounded bg-gray-900 border border-gray-700"
        />

        <select
          name="currency"
          value={form.currency}
          onChange={handleChange}
          className="w-full p-2 rounded bg-gray-900 border border-gray-700"
        >
          <option value="INR">INR</option>
          <option value="USD">USD</option>
        </select>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="whatsappReminder"
            checked={form.whatsappReminder}
            onChange={handleChange}
          />
          Enable WhatsApp Reminder
        </label>

        <button
          onClick={handleSave}
          className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded"
        >
          Save Settings
        </button>
      </div>
    </div>
  )
}