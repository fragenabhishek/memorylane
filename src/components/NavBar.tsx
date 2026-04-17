'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Heart, LogOut, Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function NavBar() {
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <nav className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-gray-900">
          <Heart className="w-5 h-5 text-rose-500" />
          Memory Lane
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/groups/new"
            className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-rose-500 px-3 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New group
          </Link>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-1.5 text-sm font-medium text-gray-400 hover:text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>
    </nav>
  )
}
