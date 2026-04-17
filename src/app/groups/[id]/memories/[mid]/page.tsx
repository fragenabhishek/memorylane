import { redirect, notFound } from 'next/navigation'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import SetupRequired from '@/components/SetupRequired'
import NavBar from '@/components/NavBar'
import MemoryCard from '@/components/MemoryCard'
import CommentSection from '@/components/CommentSection'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { Memory } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function MemoryDetailPage({
  params,
}: {
  params: Promise<{ id: string; mid: string }>
}) {
  if (!isSupabaseConfigured()) return <SetupRequired />
  const { id, mid } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', id)
    .eq('user_id', user.id)
    .single()

  if (!membership) redirect('/dashboard')

  const { data: memoryRaw } = await supabase
    .from('memories')
    .select(`
      *,
      author:users!memories_author_id_fkey (id, display_name, avatar_url),
      tags:memory_tags (
        tagged_user_id,
        user:users!memory_tags_tagged_user_id_fkey (id, display_name)
      ),
      reactions (id, emoji, user_id),
      comments (
        id, body, created_at,
        author:users!comments_author_id_fkey (id, display_name, avatar_url)
      )
    `)
    .eq('id', mid)
    .eq('group_id', id)
    .single()

  if (!memoryRaw) notFound()

  const memory: Memory = {
    ...memoryRaw,
    _count: {
      reactions: memoryRaw.reactions?.length ?? 0,
      comments: memoryRaw.comments?.length ?? 0,
    },
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar />
      <main className="max-w-2xl mx-auto px-4 py-6">
        <Link
          href={`/groups/${id}`}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to group
        </Link>

        <MemoryCard memory={memory} groupId={id} currentUserId={user.id} />

        <div className="mt-4">
          <CommentSection
            memoryId={mid}
            initialComments={memory.comments ?? []}
            currentUserId={user.id}
          />
        </div>
      </main>
    </div>
  )
}
