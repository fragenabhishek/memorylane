import { redirect } from 'next/navigation'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import SetupRequired from '@/components/SetupRequired'
import NewMemoryForm from '@/components/NewMemoryForm'
import NavBar from '@/components/NavBar'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function NewMemoryPage({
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

  if (!membership) redirect('/dashboard')

  const { data: members } = await supabase
    .from('group_members')
    .select('user_id, users!group_members_user_id_fkey (id, display_name)')
    .eq('group_id', id)
    .neq('user_id', user.id)

  const tagOptions = (members ?? [])
    .flatMap((m) => (Array.isArray(m.users) ? m.users : m.users ? [m.users] : []))
    .filter(Boolean) as Array<{ id: string; display_name: string }>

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
        <NewMemoryForm groupId={id} userId={user.id} tagOptions={tagOptions} />
      </main>
    </div>
  )
}
