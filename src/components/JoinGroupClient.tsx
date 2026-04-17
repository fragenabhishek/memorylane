'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Heart, Users } from 'lucide-react'

type Props = {
  group: { id: string; name: string; description: string | null }
  inviteCode: string
  userId: string
}

export default function JoinGroupClient({ group, userId }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleJoin() {
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error: joinErr } = await supabase
      .from('group_members')
      .insert({ group_id: group.id, user_id: userId, role: 'member' })

    if (joinErr) {
      setError(joinErr.message)
      setLoading(false)
      return
    }
    router.push(`/groups/${group.id}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 to-amber-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-sm w-full text-center">
        <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Heart className="w-8 h-8 text-rose-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">You&apos;re invited!</h2>
        <div className="flex items-center justify-center gap-2 mb-2">
          <Users className="w-4 h-4 text-gray-400" />
          <span className="font-semibold text-rose-500">{group.name}</span>
        </div>
        {group.description && (
          <p className="text-sm text-gray-500 mb-5">{group.description}</p>
        )}

        {error && (
          <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg mb-3">{error}</p>
        )}

        <button
          onClick={handleJoin}
          disabled={loading}
          className="w-full bg-rose-500 hover:bg-rose-600 disabled:bg-rose-300 text-white font-medium py-3 rounded-xl transition-colors"
        >
          {loading ? 'Joining…' : 'Join this group'}
        </button>
      </div>
    </div>
  )
}
