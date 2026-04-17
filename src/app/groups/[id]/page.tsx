import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import SetupRequired from '@/components/SetupRequired'
import NavBar from '@/components/NavBar'
import MemoryCard from '@/components/MemoryCard'
import { Plus, Share2, Settings } from 'lucide-react'
import type { Memory } from '@/lib/types'
import OnThisDay from '@/components/OnThisDay'
import InviteCopyButton from '@/components/InviteCopyButton'

export const dynamic = 'force-dynamic'

export default async function GroupPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ type?: string; year?: string }>
}) {
  if (!isSupabaseConfigured()) return <SetupRequired />
  const { id } = await params
  const { type, year } = await searchParams
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: group } = await supabase
    .from('groups')
    .select('*')
    .eq('id', id)
    .single()

  if (!group) notFound()

  const { data: membership } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', id)
    .eq('user_id', user.id)
    .single()

  if (!membership) redirect('/dashboard')

  let memoriesQuery = supabase
    .from('memories')
    .select(`
      *,
      author:users!memories_author_id_fkey (id, display_name, avatar_url),
      tags:memory_tags (
        tagged_user_id,
        user:users!memory_tags_tagged_user_id_fkey (id, display_name)
      ),
      reactions (id, emoji, user_id),
      comments (id)
    `)
    .eq('group_id', id)
    .order('memory_date', { ascending: false })

  if (type) memoriesQuery = memoriesQuery.eq('type', type)
  if (year) {
    memoriesQuery = memoriesQuery
      .gte('memory_date', `${year}-01-01`)
      .lte('memory_date', `${year}-12-31`)
  }

  const { data: memoriesRaw } = await memoriesQuery

  const memories: Memory[] = (memoriesRaw ?? []).map((m) => ({
    ...m,
    _count: { reactions: m.reactions?.length ?? 0, comments: m.comments?.length ?? 0 },
  }))

  const today = new Date().toISOString().slice(5, 10)
  const { data: onThisDayRaw } = await supabase
    .from('memories')
    .select(`*, author:users!memories_author_id_fkey (id, display_name)`)
    .eq('group_id', id)
    .like('memory_date', `%-${today}`)
    .lt('memory_date', new Date().toISOString().slice(0, 10))
    .limit(3)

  const years = [...new Set(
    (memoriesRaw ?? []).map((m) => m.memory_date.slice(0, 4))
  )].sort((a, b) => Number(b) - Number(a))

  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/join/${group.invite_code}`

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar />
      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Group header */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-6">
          <div className="h-24 bg-gradient-to-r from-rose-100 to-amber-100" />
          <div className="px-5 pb-4 pt-3 flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{group.name}</h1>
              {group.description && (
                <p className="text-sm text-gray-500 mt-0.5">{group.description}</p>
              )}
            </div>
            <div className="flex gap-2">
              <InviteCopyButton inviteUrl={inviteUrl} />
              {membership.role === 'admin' && (
                <Link
                  href={`/groups/${id}/settings`}
                  className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <Settings className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* On This Day */}
        {onThisDayRaw && onThisDayRaw.length > 0 && (
          <OnThisDay memories={onThisDayRaw as Memory[]} groupId={id} />
        )}

        {/* Filters + post button */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          {(['all', 'photo', 'story', 'note', 'milestone'] as const).map((t) => (
            <Link
              key={t}
              href={t === 'all' ? `/groups/${id}` : `/groups/${id}?type=${t}`}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors capitalize ${
                (t === 'all' && !type) || type === t
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-rose-300'
              }`}
            >
              {t}
            </Link>
          ))}
          {years.length > 0 && (
            <select
              defaultValue={year ?? ''}
              onChange={(e) => {
                const v = e.target.value
                window.location.href = v
                  ? `/groups/${id}?year=${v}`
                  : `/groups/${id}`
              }}
              className="ml-auto px-3 py-1.5 rounded-full text-xs font-medium border border-gray-200 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-rose-300"
            >
              <option value="">All years</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          )}
          <Link
            href={`/groups/${id}/memories/new`}
            className="flex items-center gap-1.5 bg-rose-500 hover:bg-rose-600 text-white px-4 py-1.5 rounded-full text-xs font-medium transition-colors ml-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add memory
          </Link>
        </div>

        {/* Timeline */}
        {memories.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
            <p className="text-gray-400 mb-4">No memories yet. Be the first to add one!</p>
            <Link
              href={`/groups/${id}/memories/new`}
              className="inline-block bg-rose-500 hover:bg-rose-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors"
            >
              Add first memory
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {memories.map((m) => (
              <MemoryCard
                key={m.id}
                memory={m}
                groupId={id}
                currentUserId={user.id}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
