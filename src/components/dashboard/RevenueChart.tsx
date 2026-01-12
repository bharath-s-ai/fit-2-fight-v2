'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'

export default function RevenueChart({ data }: any) {
  if (!data || data.length === 0) {
    return <p className="text-gray-400 mt-6">No chart data</p>
  }

  // ✅ Sort by date so line is correct
  const sortedData = [...data].sort(
    (a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
  )

  return (
    <div
      style={{ width: '100%', height: 300 }}
      className="mt-6 bg-gray-900 border border-gray-800 rounded-lg p-4"
    >
      <h2 className="text-lg font-semibold text-gray-200 mb-2">
        Revenue Trend
      </h2>

      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={sortedData}>
          <CartesianGrid stroke="#333" strokeDasharray="3 3" />

          <XAxis
            dataKey="date"
            stroke="#aaa"
            tickFormatter={(v) =>
              new Date(v).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
              })
            }
          />

          <YAxis stroke="#aaa" />

          <Tooltip
            contentStyle={{
              backgroundColor: '#111',
              border: '1px solid #333',
              color: '#fff',
            }}
            formatter={(value: any) => `₹${value}`}
            labelFormatter={(label: any) =>
              new Date(label).toLocaleDateString('en-IN')
            }
          />

          <Line
            type="monotone"
            dataKey="amount"
            stroke="#22c55e"
            strokeWidth={3}
            dot={{ r: 5, strokeWidth: 2 }}
            activeDot={{ r: 7 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}