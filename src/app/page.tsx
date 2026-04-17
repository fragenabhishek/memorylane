import Link from 'next/link'
import { Heart, Users, Camera, MessageCircle } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-amber-50">
      <nav className="flex items-center justify-between px-6 py-4 max-w-5xl mx-auto">
        <div className="flex items-center gap-2">
          <Heart className="w-6 h-6 text-rose-500" />
          <span className="font-bold text-gray-900 text-lg">Memory Lane</span>
        </div>
        <Link
          href="/login"
          className="bg-rose-500 hover:bg-rose-600 text-white px-5 py-2 rounded-full text-sm font-medium transition-colors"
        >
          Get started
        </Link>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-16 text-center">
        <h1 className="text-5xl font-bold text-gray-900 leading-tight mb-4">
          Your group&apos;s memories,
          <br />
          <span className="text-rose-500">all in one place</span>
        </h1>
        <p className="text-xl text-gray-500 mb-10 max-w-xl mx-auto">
          Create a private space for your group. Everyone adds photos, stories, and notes
          that build your shared timeline — forever.
        </p>
        <Link
          href="/login"
          className="inline-block bg-rose-500 hover:bg-rose-600 text-white px-8 py-4 rounded-full text-lg font-medium transition-colors shadow-lg shadow-rose-200"
        >
          Start your Memory Lane
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 text-left">
          {[
            {
              icon: <Users className="w-6 h-6 text-rose-500" />,
              title: 'Private groups',
              desc: 'Invite-only access. Only your people see your memories.',
            },
            {
              icon: <Camera className="w-6 h-6 text-amber-500" />,
              title: 'Photos, stories & notes',
              desc: 'Add any kind of memory — a photo, a story, a quick note, or a milestone.',
            },
            {
              icon: <MessageCircle className="w-6 h-6 text-violet-500" />,
              title: 'React & comment',
              desc: 'React with emojis and leave comments on each other\'s memories.',
            },
          ].map((f) => (
            <div key={f.title} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center mb-3">
                {f.icon}
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{f.title}</h3>
              <p className="text-sm text-gray-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
