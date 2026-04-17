'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Camera, BookOpen, StickyNote, Star, X } from 'lucide-react'
import type { MemoryType } from '@/lib/types'
import { format } from 'date-fns'

const TYPES: { value: MemoryType; label: string; icon: React.ElementType; hint: string }[] = [
  { value: 'photo', label: 'Photo', icon: Camera, hint: 'A photo moment' },
  { value: 'story', label: 'Story', icon: BookOpen, hint: 'Tell the full story' },
  { value: 'note', label: 'Note', icon: StickyNote, hint: 'A quick thought' },
  { value: 'milestone', label: 'Milestone', icon: Star, hint: 'A special moment' },
]

type Props = {
  groupId: string
  userId: string
  tagOptions: Array<{ id: string; display_name: string }>
}

export default function NewMemoryForm({ groupId, userId, tagOptions }: Props) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)

  const [type, setType] = useState<MemoryType>('photo')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [memoryDate, setMemoryDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  function toggleTag(id: string) {
    setSelectedTags((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()

    let mediaUrl: string | null = null

    if (file) {
      const ext = file.name.split('.').pop()
      const path = `${groupId}/${Date.now()}.${ext}`
      const { error: uploadErr } = await supabase.storage
        .from('memories')
        .upload(path, file, { upsert: false })
      if (uploadErr) {
        setError('Failed to upload image: ' + uploadErr.message)
        setLoading(false)
        return
      }
      const { data: urlData } = supabase.storage.from('memories').getPublicUrl(path)
      mediaUrl = urlData.publicUrl
    }

    const { data: memory, error: memErr } = await supabase
      .from('memories')
      .insert({
        group_id: groupId,
        author_id: userId,
        type,
        title: title || null,
        body: body || null,
        media_url: mediaUrl,
        memory_date: memoryDate,
      })
      .select()
      .single()

    if (memErr || !memory) {
      setError(memErr?.message ?? 'Failed to save memory')
      setLoading(false)
      return
    }

    if (selectedTags.length > 0) {
      await supabase.from('memory_tags').insert(
        selectedTags.map((uid) => ({ memory_id: memory.id, tagged_user_id: uid }))
      )
    }

    router.push(`/groups/${groupId}`)
    router.refresh()
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <h1 className="text-xl font-bold text-gray-900 mb-5">Add a memory</h1>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Type selector */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
          <div className="grid grid-cols-4 gap-2">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all text-xs font-medium ${
                  type === t.value
                    ? 'bg-rose-50 border-rose-400 text-rose-600'
                    : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <t.icon className="w-5 h-5" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            When did this happen?
          </label>
          <input
            type="date"
            value={memoryDate}
            onChange={(e) => setMemoryDate(e.target.value)}
            max={format(new Date(), 'yyyy-MM-dd')}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-transparent"
          />
        </div>

        {/* Photo upload */}
        {(type === 'photo' || type === 'story') && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Photo {type === 'photo' ? '' : '(optional)'}
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            {preview ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Preview" className="w-full h-48 object-cover rounded-xl" />
                <button
                  type="button"
                  onClick={() => { setFile(null); setPreview(null) }}
                  className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full h-32 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-rose-300 hover:text-rose-400 transition-colors"
              >
                <Camera className="w-6 h-6" />
                <span className="text-sm">Click to upload a photo</span>
              </button>
            )}
          </div>
        )}

        {/* Title */}
        {(type === 'story' || type === 'milestone') && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give this memory a title"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-transparent"
            />
          </div>
        )}

        {/* Caption / body */}
        {type !== 'photo' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {type === 'note' ? 'Note' : type === 'story' ? 'Story' : 'Description'}
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder={
                type === 'note'
                  ? 'Write a quick note…'
                  : type === 'story'
                  ? 'Tell the full story…'
                  : 'Describe this milestone…'
              }
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-transparent resize-none"
            />
          </div>
        )}

        {type === 'photo' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Caption (optional)</label>
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Add a caption…"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-transparent"
            />
          </div>
        )}

        {/* Tag people */}
        {tagOptions.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tag people <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {tagOptions.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleTag(m.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    selectedTags.includes(m.id)
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-rose-300'
                  }`}
                >
                  {m.display_name}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading || (type === 'photo' && !file && !body)}
          className="w-full bg-rose-500 hover:bg-rose-600 disabled:bg-rose-300 text-white font-medium py-3 rounded-xl transition-colors"
        >
          {loading ? 'Saving…' : 'Save memory'}
        </button>
      </form>
    </div>
  )
}
