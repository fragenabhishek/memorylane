'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Copy, Check, Trash2, Shield, User } from 'lucide-react'

type Member = {
  role: 'admin' | 'member' | 'viewer'
  user: { id: string; display_name: string; avatar_url: string | null }
}

type Group = {
  id: string
  name: string
  description: string | null
  invite_code: string
}

type Props = {
  group: Group
  members: Member[]
  currentUserId: string
  inviteUrl: string
}

export default function GroupSettingsClient({ group, members: initial, currentUserId, inviteUrl }: Props) {
  const router = useRouter()
  const [members, setMembers] = useState(initial)
  const [copied, setCopied] = useState(false)
  const [name, setName] = useState(group.name)
  const [description, setDescription] = useState(group.description ?? '')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  async function copyInvite() {
    await navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function saveGroup(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const supabase = createClient()
    await supabase
      .from('groups')
      .update({ name, description: description || null })
      .eq('id', group.id)
    setSaveMsg('Saved!')
    setTimeout(() => setSaveMsg(''), 2000)
    setSaving(false)
    router.refresh()
  }

  async function removeMember(userId: string) {
    if (userId === currentUserId) return
    const supabase = createClient()
    await supabase
      .from('group_members')
      .delete()
      .eq('group_id', group.id)
      .eq('user_id', userId)
    setMembers((prev) => prev.filter((m) => m.user.id !== userId))
  }

  async function toggleAdmin(userId: string, currentRole: string) {
    if (userId === currentUserId) return
    const newRole = currentRole === 'admin' ? 'member' : 'admin'
    const supabase = createClient()
    await supabase
      .from('group_members')
      .update({ role: newRole })
      .eq('group_id', group.id)
      .eq('user_id', userId)
    setMembers((prev) =>
      prev.map((m) => m.user.id === userId ? { ...m, role: newRole as 'admin' | 'member' | 'viewer' } : m)
    )
  }

  return (
    <div className="space-y-4">
      {/* Group info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Group settings</h2>
        <form onSubmit={saveGroup} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-300 text-sm resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-sm font-medium rounded-xl transition-colors disabled:bg-rose-300"
          >
            {saveMsg || (saving ? 'Saving…' : 'Save changes')}
          </button>
        </form>
      </div>

      {/* Invite link */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-semibold text-gray-900 mb-3">Invite link</h2>
        <div className="flex gap-2">
          <input
            readOnly
            value={inviteUrl}
            className="flex-1 px-3 py-2.5 text-xs rounded-xl border border-gray-200 bg-gray-50 text-gray-600 truncate"
          />
          <button
            onClick={copyInvite}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm font-medium rounded-xl transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-2">Share this link to invite people to the group.</p>
      </div>

      {/* Members */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Members ({members.length})</h2>
        <div className="space-y-3">
          {members.map((m) => (
            <div key={m.user.id} className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-100 to-amber-100 flex items-center justify-center text-xs font-bold text-rose-600 flex-shrink-0">
                {m.user.display_name?.[0]?.toUpperCase() ?? '?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{m.user.display_name}</p>
                <p className="text-xs text-gray-400 capitalize">{m.role}</p>
              </div>
              {m.user.id !== currentUserId && (
                <div className="flex gap-1">
                  <button
                    onClick={() => toggleAdmin(m.user.id, m.role)}
                    title={m.role === 'admin' ? 'Remove admin' : 'Make admin'}
                    className={`p-1.5 rounded-lg transition-colors ${
                      m.role === 'admin'
                        ? 'text-rose-500 bg-rose-50 hover:bg-rose-100'
                        : 'text-gray-300 hover:text-rose-400 hover:bg-rose-50'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => removeMember(m.user.id)}
                    className="p-1.5 rounded-lg text-gray-300 hover:text-red-400 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {m.user.id === currentUserId && (
                <User className="w-4 h-4 text-gray-300" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
