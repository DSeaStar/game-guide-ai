import { Gamepad2, Plus, Search } from 'lucide-react';
import Link from 'next/link';

async function getGames() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/games`, {
    cache: 'no-store'
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.games || [];
}

async function getRecentGuides() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/guides?status=published`, {
    cache: 'no-store'
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.guides || [];
}

export default async function HomePage() {
  const games = await getGames();
  const guides = await getRecentGuides();

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Gamepad2 className="w-7 h-7 text-purple-400" />
            <h1 className="text-xl font-bold tracking-tight">AI 攻略站</h1>
          </div>
          <div className="flex items-center gap-3">
            <button className="p-2 hover:bg-gray-800 rounded-lg transition">
              <Search className="w-5 h-5 text-gray-400" />
            </button>
            <Link 
              href="/create"
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm font-medium transition"
            >
              <Plus className="w-4 h-4" />
              新建攻略
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Hero */}
        <section className="mb-12">
          <h2 className="text-3xl font-bold mb-3">玩家写的，AI 整理</h2>
          <p className="text-gray-400 text-lg max-w-2xl">
            把碎片攻略丢进来，AI 帮你整理成完整的通关指南。玩家反馈细节，AI 不断打磨。
          </p>
        </section>

        {/* Games Grid */}
        <section className="mb-12">
          <h3 className="text-lg font-semibold mb-4 text-gray-300">热门游戏</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {games.length > 0 ? games.map((game: any) => (
              <Link
                key={game.id}
                href={`/games/${game.slug}`}
                className="group relative overflow-hidden rounded-xl bg-gray-900 border border-gray-800 hover:border-purple-500/50 transition"
              >
                <div className="aspect-video bg-gray-800 relative">
                  {game.coverUrl ? (
                    <img src={game.coverUrl} alt={game.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-600">
                      <Gamepad2 className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <h4 className="font-medium group-hover:text-purple-400 transition">{game.name}</h4>
                  <p className="text-sm text-gray-500 mt-1">{game.guideCount || 0} 篇攻略</p>
                </div>
              </Link>
            )) : (
              <div className="col-span-full text-center py-12 text-gray-500">
                还没有游戏，点击「新建攻略」开始创建
              </div>
            )}
          </div>
        </section>

        {/* Recent Guides */}
        <section>
          <h3 className="text-lg font-semibold mb-4 text-gray-300">最新攻略</h3>
          <div className="space-y-3">
            {guides.length > 0 ? guides.map((guide: any) => (
              <Link
                key={guide.id}
                href={`/guides/${guide.id}`}
                className="flex items-start gap-4 p-4 rounded-xl bg-gray-900 border border-gray-800 hover:border-purple-500/50 transition"
              >
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium truncate">{guide.title}</h4>
                  <p className="text-sm text-gray-500 mt-1">
                    {guide.game?.name} · v{guide.version} · {guide._count?.feedbacks || 0} 条反馈
                  </p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  guide.source === 'ai_generated' ? 'bg-blue-500/20 text-blue-400' :
                  guide.source === 'hybrid' ? 'bg-purple-500/20 text-purple-400' :
                  'bg-green-500/20 text-green-400'
                }`}>
                  {guide.source === 'ai_generated' ? 'AI生成' : 
                   guide.source === 'hybrid' ? 'AI+玩家' : '玩家编辑'}
                </span>
              </Link>
            )) : (
              <div className="text-center py-12 text-gray-500">
                还没有攻略，点击「新建攻略」开始创建
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
