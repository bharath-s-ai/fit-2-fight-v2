'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function Topbar() {
  const supabase = createClient()
  const router = useRouter()

  const logout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-gray-800 bg-gray-950">
      <span className="font-semibold">Dashboard</span>

      <button
        onClick={logout}
        className="text-sm px-3 py-1 rounded bg-red-500 hover:bg-red-600"
      >
        Logout
      </button>
    </header>
  )
}
