'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';

export default function CreateGuidePage() {
  const router = useRouter();
  const [gameName, setGameName] = useState('');
  const [gameInfo, setGameInfo] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [fragments, setFragments] = useState<string[]>(['']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addFragment = () => setFragments([...fragments, '']);
  const removeFragment = (i: number) => setFragments(fragments.filter((_, idx) => idx !== i));
  const updateFragment = (i: number, val: string) => {
    const next = [...fragments];
    next[i] = val;
    setFragments(next);
  };

  const handleSubmit = async () => {
    if (!gameName.trim()) {
      setError('请输入游戏名称');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const validFragments = fragments.filter(f => f.trim().length > 0);
      const res = await fetch('/api/guides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameName: gameName.trim(),
          gameInfo: gameInfo.trim(),
          userQuery: userQuery.trim(),
          existingData: validFragments
        })
      });

      const data = await res.json();
      if (data.success && data.guide?.id) {
        router.push(`/guides/${data.guide.id}`);
      } else {
        setError(data.error || '生成失败');
      }
    } catch (e) {
      setError('请求失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100">
      <header className="border-b border-gray-800 bg-gray-900/50">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link href="/" className="p-2 hover:bg-gray-800 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-semibold">新建攻略</h1>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {/* 游戏信息 */}
        <section className="space-y-4">
          <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider">游戏信息</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-sm text-gray-400 mb-1">游戏名称 *</label>
              <input
                type="text"
                value={gameName}
                onChange={e => setGameName(e.target.value)}
                placeholder="例如：艾尔登法环"
                className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-lg focus:border-purple-500 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">游戏基本信息（可选）</label>
              <textarea
                value={gameInfo}
                onChange={e => setGameInfo(e.target.value)}
                placeholder="类型、平台、发售日期等..."
                rows={3}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-lg focus:border-purple-500 focus:outline-none transition"
              />
            </div>
          </div>
        </section>

        {/* 攻略需求 */}
        <section className="space-y-4">
          <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider">攻略需求</h2>
          <div>
            <label className="block text-sm text-gray-400 mb-1">想要什么类型的攻略？</label>
            <input
              type="text"
              value={userQuery}
              onChange={e => setUserQuery(e.target.value)}
              placeholder="例如：新手开荒路线、全收集指南、Boss打法..."
              className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-lg focus:border-purple-500 focus:outline-none transition"
            />
          </div>
        </section>

        {/* 碎片攻略 */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider">碎片攻略</h2>
            <button
              onClick={addFragment}
              className="flex items-center gap-1 text-sm text-purple-400 hover:text-purple-300 transition"
            >
              <Plus className="w-4 h-4" /> 添加碎片
            </button>
          </div>
          <p className="text-sm text-gray-500">
            把贴吧、群聊、评论区看到的零散攻略贴进来，AI 会帮你整合。
          </p>
          <div className="space-y-3">
            {fragments.map((f, i) => (
              <div key={i} className="flex gap-2">
                <textarea
                  value={f}
                  onChange={e => updateFragment(i, e.target.value)}
                  placeholder={`碎片 ${i + 1}：粘贴攻略内容...`}
                  rows={4}
                  className="flex-1 px-3 py-2 bg-gray-900 border border-gray-800 rounded-lg focus:border-purple-500 focus:outline-none transition"
                />
                {fragments.length > 1 && (
                  <button
                    onClick={() => removeFragment(i)}
                    className="p-2 hover:bg-red-500/10 text-gray-500 hover:text-red-400 rounded-lg transition"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium transition flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              AI 生成中...
            </>
          ) : (
            '生成攻略'
          )}
        </button>
      </div>
    </main>
  );
}
