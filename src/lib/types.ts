export type UserProfile = {
  id: string
  display_name: string
  avatar_url: string | null
  joined_at: string
}

export type Group = {
  id: string
  name: string
  description: string | null
  cover_photo_url: string | null
  invite_code: string
  created_by: string
  created_at: string
}

export type GroupMember = {
  group_id: string
  user_id: string
  role: 'admin' | 'member' | 'viewer'
  joined_at: string
  user?: UserProfile
}

export type MemoryType = 'photo' | 'story' | 'note' | 'milestone'

export type Memory = {
  id: string
  group_id: string
  author_id: string
  type: MemoryType
  title: string | null
  body: string | null
  media_url: string | null
  memory_date: string
  posted_at: string
  author?: UserProfile
  tags?: MemoryTag[]
  reactions?: Reaction[]
  comments?: Comment[]
  _count?: {
    reactions: number
    comments: number
  }
}

export type MemoryTag = {
  memory_id: string
  tagged_user_id: string
  user?: UserProfile
}

export type Reaction = {
  id: string
  memory_id: string
  user_id: string
  emoji: string
  user?: UserProfile
}

export type Comment = {
  id: string
  memory_id: string
  author_id: string
  body: string
  created_at: string
  author?: UserProfile
}
