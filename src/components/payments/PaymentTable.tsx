import { Payment } from "@/lib/hooks/usePayments"

interface Props {
  payments: Payment[]
}

export default function PaymentTable({ payments }: Props) {
  if (!payments.length) {
    return <p className="text-gray-400">No payments found</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b text-left text-gray-400">
            <th className="p-2">Member</th>
            <th className="p-2">Amount</th>
            <th className="p-2">Date</th>
            <th className="p-2">Method</th>
          </tr>
        </thead>

        <tbody>
          {payments.map(p => (
            <tr key={p.id} className="border-b hover:bg-gray-900">
              <td className="p-2">{p.member_name}</td>
              <td className="p-2">₹{p.amount}</td>
              <td className="p-2">{p.date}</td>
              <td className="p-2 capitalize">{p.method}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}