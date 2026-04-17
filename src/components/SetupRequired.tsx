import Link from 'next/link'
import { Settings } from 'lucide-react'

export default function SetupRequired() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 to-amber-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-md w-full">
        <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mb-4">
          <Settings className="w-6 h-6 text-amber-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Supabase setup required</h2>
        <p className="text-gray-500 text-sm mb-5">
          Add your Supabase credentials to <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono">.env.local</code> to use the app.
        </p>

        <ol className="space-y-3 text-sm text-gray-700 mb-6">
          <li className="flex gap-3">
            <span className="w-5 h-5 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">1</span>
            <span>Go to <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-rose-500 underline">supabase.com</a> and create a free project</span>
          </li>
          <li className="flex gap-3">
            <span className="w-5 h-5 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">2</span>
            <span>Run <code className="bg-gray-100 px-1 rounded font-mono text-xs">supabase/schema.sql</code> then <code className="bg-gray-100 px-1 rounded font-mono text-xs">supabase/rls-policies.sql</code> in the SQL Editor</span>
          </li>
          <li className="flex gap-3">
            <span className="w-5 h-5 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">3</span>
            <span>Create a storage bucket named <code className="bg-gray-100 px-1 rounded font-mono text-xs">memories</code> (public)</span>
          </li>
          <li className="flex gap-3">
            <span className="w-5 h-5 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">4</span>
            <div>
              <p>Copy your Project URL and anon key into <code className="bg-gray-100 px-1 rounded font-mono text-xs">.env.local</code>:</p>
              <pre className="mt-2 bg-gray-900 text-green-400 text-xs rounded-lg p-3 overflow-x-auto">{`NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJh...`}</pre>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="w-5 h-5 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">5</span>
            <span>Restart the dev server (<code className="bg-gray-100 px-1 rounded font-mono text-xs">npm run dev</code>)</span>
          </li>
        </ol>

        <Link href="/" className="block text-center text-sm text-gray-400 hover:text-gray-600">
          ← Back to home
        </Link>
      </div>
    </div>
  )
}
