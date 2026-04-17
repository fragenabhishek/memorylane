import { redirect, notFound } from 'next/navigation'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import SetupRequired from '@/components/SetupRequired'
import NavBar from '@/components/NavBar'
import GroupSettingsClient from '@/components/GroupSettingsClient'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function GroupSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  if (!isSupabaseConfigured()) return <SetupRequired />
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', id)
    .eq('user_id', user.id)
    .single()

  if (!membership || membership.role !== 'admin') redirect(`/groups/${id}`)

  const { data: group } = await supabase.from('groups').select('*').eq('id', id).single()
  if (!group) notFound()

  const { data: membersRaw } = await supabase
    .from('group_members')
    .select(`role, user_id, users!group_members_user_id_fkey (id, display_name, avatar_url)`)
    .eq('group_id', id)

  const members = (membersRaw ?? [])
    .map((m) => {
      const u = Array.isArray(m.users) ? m.users[0] : m.users
      return u ? { role: m.role as 'admin' | 'member' | 'viewer', user: u as { id: string; display_name: string; avatar_url: string | null } } : null
    })
    .filter(Boolean) as Array<{ role: 'admin' | 'member' | 'viewer'; user: { id: string; display_name: string; avatar_url: string | null } }>

  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/join/${group.invite_code}`

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar />
      <main className="max-w-lg mx-auto px-4 py-6">
        <Link
          href={`/groups/${id}`}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to group
        </Link>
        <GroupSettingsClient
          group={group}
          members={members}
          currentUserId={user.id}
          inviteUrl={inviteUrl}
        />
      </main>
    </div>
  )
}
