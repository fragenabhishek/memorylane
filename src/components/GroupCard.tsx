import Link from 'next/link'
import { Users } from 'lucide-react'
import type { Group } from '@/lib/types'

type Props = {
  group: Group & { member_count?: number }
}

export default function GroupCard({ group }: Props) {
  return (
    <Link href={`/groups/${group.id}`} className="block group">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md hover:border-rose-200 transition-all">
        <div className="h-32 bg-gradient-to-br from-rose-100 to-amber-100 relative">
          {group.cover_photo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={group.cover_photo_url}
              alt={group.name}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
          <h3 className="absolute bottom-3 left-4 text-white font-bold text-lg drop-shadow">
            {group.name}
          </h3>
        </div>
        <div className="p-4">
          {group.description && (
            <p className="text-sm text-gray-500 mb-3 line-clamp-2">{group.description}</p>
          )}
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Users className="w-3.5 h-3.5" />
            <span>{group.member_count ?? 0} members</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
