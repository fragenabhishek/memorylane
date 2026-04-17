import { redirect } from 'next/navigation'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import SetupRequired from '@/components/SetupRequired'
import JoinGroupClient from '@/components/JoinGroupClient'

export const dynamic = 'force-dynamic'

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  if (!isSupabaseConfigured()) return <SetupRequired />
  const { code } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: group } = await supabase
    .from('groups')
    .select('id, name, description')
    .eq('invite_code', code)
    .single()

  if (!group) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50 to-amber-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm p-8 text-center max-w-sm">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Invalid invite link</h2>
          <p className="text-gray-500">This invite link is no longer valid or has expired.</p>
        </div>
      </div>
    )
  }

  if (!user) {
    redirect(`/login?next=/join/${code}`)
  }

  const { data: existing } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('group_id', group.id)
    .eq('user_id', user.id)
    .single()

  if (existing) {
    redirect(`/groups/${group.id}`)
  }

  return (
    <JoinGroupClient
      group={group}
      inviteCode={code}
      userId={user.id}
    />
  )
}
