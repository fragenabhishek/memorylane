import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import NavBar from '@/components/NavBar'
import GroupCard from '@/components/GroupCard'
import { Plus } from 'lucide-react'
import SetupRequired from '@/components/SetupRequired'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) return <SetupRequired />
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: memberships } = await supabase
    .from('group_members')
    .select(`
      role,
      groups (
        id, name, description, cover_photo_url, invite_code, created_by, created_at
      )
    `)
    .eq('user_id', user.id)
    .order('joined_at', { ascending: false })

  type GroupRow = { id: string; name: string; description: string | null; cover_photo_url: string | null; invite_code: string; created_by: string; created_at: string }
  const groups = (memberships ?? [])
    .flatMap((m) => (Array.isArray(m.groups) ? m.groups : m.groups ? [m.groups] : []))
    .filter(Boolean) as GroupRow[]

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Your groups</h1>
          <Link
            href="/groups/new"
            className="flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            New group
          </Link>
        </div>

        {groups.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus className="w-8 h-8 text-rose-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">No groups yet</h2>
            <p className="text-gray-400 mb-6">
              Create a group for your friends, family, or team and start adding memories.
            </p>
            <Link
              href="/groups/new"
              className="inline-block bg-rose-500 hover:bg-rose-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
            >
              Create your first group
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {groups.map((g) => (
              <GroupCard key={g.id} group={g} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
