'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format, parseISO } from 'date-fns'
import { Trash2 } from 'lucide-react'
import type { Comment } from '@/lib/types'

type Props = {
  memoryId: string
  initialComments: Comment[]
  currentUserId: string
}

export default function CommentSection({ memoryId, initialComments, currentUserId }: Props) {
  const [comments, setComments] = useState<Comment[]>(initialComments)
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(false)

  async function postComment(e: React.FormEvent) {
    e.preventDefault()
    if (!body.trim()) return
    setLoading(true)
    const supabase = createClient()

    const { data } = await supabase
      .from('comments')
      .insert({ memory_id: memoryId, author_id: currentUserId, body: body.trim() })
      .select(`*, author:users!comments_author_id_fkey (id, display_name, avatar_url)`)
      .single()

    if (data) {
      setComments((prev) => [...prev, data as Comment])
      setBody('')
    }
    setLoading(false)
  }

  async function deleteComment(id: string) {
    const supabase = createClient()
    await supabase.from('comments').delete().eq('id', id)
    setComments((prev) => prev.filter((c) => c.id !== id))
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
      <h2 className="font-semibold text-gray-900 mb-4 text-sm">
        Comments ({comments.length})
      </h2>

      <div className="space-y-3 mb-4">
        {comments.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-4">No comments yet. Say something!</p>
        )}
        {comments.map((c) => (
          <div key={c.id} className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-100 to-amber-100 flex items-center justify-center text-xs font-bold text-rose-600 flex-shrink-0">
              {c.author?.display_name?.[0]?.toUpperCase() ?? '?'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-gray-800">
                  {c.author?.display_name ?? 'Someone'}
                </span>
                <span className="text-xs text-gray-400 whitespace-nowrap">
                  {format(parseISO(c.created_at), 'MMM d, h:mm a')}
                </span>
              </div>
              <p className="text-sm text-gray-700 mt-0.5">{c.body}</p>
            </div>
            {c.author_id === currentUserId && (
              <button
                onClick={() => deleteComment(c.id)}
                className="text-gray-300 hover:text-red-400 transition-colors flex-shrink-0 mt-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={postComment} className="flex gap-2">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a comment…"
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-transparent"
        />
        <button
          type="submit"
          disabled={loading || !body.trim()}
          className="px-4 py-2.5 bg-rose-500 hover:bg-rose-600 disabled:bg-rose-300 text-white text-sm font-medium rounded-xl transition-colors"
        >
          Post
        </button>
      </form>
    </div>
  )
}
