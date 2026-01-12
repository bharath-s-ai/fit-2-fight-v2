import { ReactNode } from "react"

interface Props {
  children: ReactNode
}

export function Table({ children }: Props) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-800">
      <table className="w-full border-collapse text-sm">
        {children}
      </table>
    </div>
  )
}

export function TableHead({ children }: Props) {
  return <thead className="bg-gray-900 text-gray-400">{children}</thead>
}

export function TableBody({ children }: Props) {
  return <tbody>{children}</tbody>
}

export function TableRow({ children }: Props) {
  return <tr className="border-b border-gray-800 hover:bg-gray-900">{children}</tr>
}

export function TableCell({ children }: Props) {
  return <td className="p-3">{children}</td>
}

export function TableHeader({ children }: Props) {
  return <th className="p-3 text-left font-medium">{children}</th>
}