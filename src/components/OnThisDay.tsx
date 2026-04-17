import { format, parseISO } from 'date-fns'
import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import type { Memory } from '@/lib/types'

type Props = {
  memories: Memory[]
  groupId: string
}

export default function OnThisDay({ memories, groupId }: Props) {
  return (
    <div className="bg-gradient-to-r from-amber-50 to-rose-50 border border-amber-200 rounded-2xl p-4 mb-5">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-amber-500" />
        <span className="text-sm font-semibold text-amber-700">On this day</span>
      </div>
      <div className="space-y-2">
        {memories.map((m) => (
          <Link
            key={m.id}
            href={`/groups/${groupId}/memories/${m.id}`}
            className="flex items-start gap-3 group"
          >
            <span className="text-xs text-amber-600 font-medium mt-0.5 whitespace-nowrap">
              {format(parseISO(m.memory_date), 'yyyy')}
            </span>
            <span className="text-sm text-gray-700 group-hover:text-rose-600 transition-colors line-clamp-1">
              {m.title ?? m.body ?? 'A memory'}
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
