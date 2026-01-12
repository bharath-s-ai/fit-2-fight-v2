export default function StatusPill({
  text,
  color,
}: {
  text: string
  color: 'green' | 'yellow' | 'red'
}) {
  const map = {
    green: 'bg-green-600',
    yellow: 'bg-yellow-600',
    red: 'bg-red-600',
  }

  return (
    <span
      className={${map[color]} text-white px-2 py-1 rounded text-xs}
    >
      {text}
    </span>
  )
}