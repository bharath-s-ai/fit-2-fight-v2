'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Menu, X } from 'lucide-react'

const navItems = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Members', path: '/dashboard/members' },
  { name: 'Attendance', path: '/dashboard/attendance' },
  { name: 'Payments', path: '/dashboard/payments' },
  { name: 'Settings', path: '/dashboard/settings' }
]

export default function MobileSidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Toggle Button */}
      <button
        className="md:hidden p-2"
        onClick={() => setOpen(true)}
      >
        <Menu size={26} />
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 left-0 h-full w-64 bg-[#0a0a0a] text-white z-50 transform transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex justify-between items-center p-4 border-b border-gray-700">
          <span className="font-bold text-lg">Fit-2-Fight</span>
          <button onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>

        <nav className="flex flex-col p-4 gap-3">
          {navItems.map(item => (
            <Link
              key={item.path}
              href={item.path}
              className={`p-2 rounded ${
                pathname === item.path
                  ? 'bg-blue-600'
                  : 'hover:bg-gray-700'
              }`}
              onClick={() => setOpen(false)}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </div>
    </>
  )
}