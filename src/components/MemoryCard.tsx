'use client'

import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { MessageCircle, Heart, BookOpen, StickyNote, Star, Tag } from 'lucide-react'
import type { Memory } from '@/lib/types'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

const EMOJIS = ['❤️', '😂', '😮', '😢', '🔥', '👏']

const TYPE_CONFIG = {
  photo: { icon: null, label: 'Photo', color: 'text-blue-500' },
  story: { icon: BookOpen, label: 'Story', color: 'text-violet-500' },
  note: { icon: StickyNote, label: 'Note', color: 'text-amber-500' },
  milestone: { icon: Star, label: 'Milestone', color: 'text-rose-500' },
}

type Props = {
  memory: Memory
  groupId: string
  currentUserId: string
}

export default function MemoryCard({ memory, groupId, currentUserId }: Props) {
  const config = TYPE_CONFIG[memory.type]
  const [reactions, setReactions] = useState(memory.reactions ?? [])
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)

  const reactionCounts = reactions.reduce<Record<string, number>>((acc, r) => {
    acc[r.emoji] = (acc[r.emoji] ?? 0) + 1
    return acc
  }, {})

  const myReactions = new Set(
    reactions.filter((r) => r.user_id === currentUserId).map((r) => r.emoji)
  )

  async function toggleReaction(emoji: string) {
    const supabase = createClient()
    if (myReactions.has(emoji)) {
      await supabase
        .from('reactions')
        .delete()
        .eq('memory_id', memory.id)
        .eq('user_id', currentUserId)
        .eq('emoji', emoji)
      setReactions((prev) =>
        prev.filter((r) => !(r.user_id === currentUserId && r.emoji === emoji))
      )
    } else {
      const { data } = await supabase
        .from('reactions')
        .insert({ memory_id: memory.id, user_id: currentUserId, emoji })
        .select()
        .single()
      if (data) setReactions((prev) => [...prev, data])
    }
    setShowEmojiPicker(false)
  }

  return (
    <article className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-2">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-200 to-amber-200 flex items-center justify-center text-sm font-bold text-rose-700 flex-shrink-0">
          {memory.author?.display_name?.[0]?.toUpperCase() ?? '?'}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">
            {memory.author?.display_name ?? 'Someone'}
          </p>
          <p className="text-xs text-gray-400">
            {format(parseISO(memory.memory_date), 'MMMM d, yyyy')}
          </p>
        </div>
        <span className={`ml-auto text-xs font-medium flex items-center gap-1 ${config.color}`}>
          {config.icon && <config.icon className="w-3.5 h-3.5" />}
          {config.label}
        </span>
      </div>

      {/* Media */}
      {memory.media_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={memory.media_url}
          alt={memory.title ?? 'Memory'}
          className="w-full max-h-80 object-cover"
        />
      )}

      {/* Content */}
      <div className="px-4 py-3">
        {memory.title && (
          <h3 className="font-semibold text-gray-900 mb-1">{memory.title}</h3>
        )}
        {memory.body && (
          <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">{memory.body}</p>
        )}

        {/* Tags */}
        {memory.tags && memory.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            <Tag className="w-3.5 h-3.5 text-gray-400 mt-0.5" />
            {memory.tags.map((t) => (
              <span key={t.tagged_user_id} className="text-xs text-rose-500 font-medium">
                {t.user?.display_name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Reactions row */}
      <div className="px-4 pb-3 flex items-center gap-2 flex-wrap">
        {Object.entries(reactionCounts).map(([emoji, count]) => (
          <button
            key={emoji}
            onClick={() => toggleReaction(emoji)}
            className={`flex items-center gap-1 text-sm px-2.5 py-1 rounded-full border transition-colors ${
              myReactions.has(emoji)
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span>{emoji}</span>
            <span className="text-xs font-medium">{count}</span>
          </button>
        ))}

        <div className="relative">
          <button
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="flex items-center gap-1 text-sm px-2.5 py-1 rounded-full border border-gray-200 bg-gray-50 text-gray-500 hover:bg-gray-100 transition-colors"
          >
            <Heart className="w-3.5 h-3.5" />
          </button>
          {showEmojiPicker && (
            <div className="absolute bottom-full left-0 mb-1 bg-white rounded-xl shadow-lg border border-gray-100 p-2 flex gap-1 z-10">
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  onClick={() => toggleReaction(e)}
                  className="text-lg hover:scale-125 transition-transform p-1"
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>

        <Link
          href={`/groups/${groupId}/memories/${memory.id}`}
          className="ml-auto flex items-center gap-1 text-xs text-gray-400 hover:text-rose-500 transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{memory._count?.comments ?? memory.comments?.length ?? 0} comments</span>
        </Link>
      </div>
    </article>
  )
}
