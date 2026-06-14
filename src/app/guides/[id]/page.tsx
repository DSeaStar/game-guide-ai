'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { 
  ArrowLeft, 
  MessageSquare, 
  Loader2, 
  RefreshCw, 
  CheckCircle,
  AlertCircle,
  Clock
} from 'lucide-react';
import Link from 'next/link';
import { FeedbackPanel } from '@/components/FeedbackPanel';
import { VersionHistory } from '@/components/VersionHistory';

interface Guide {
  id: string;
  title: string;
  content: string;
  version: number;
  status: string;
  source: string;
  createdAt: string;
  updatedAt: string;
  game: { name: string; slug: string };
  feedbacks: Feedback[];
  versions: Version[];
}

interface Feedback {
  id: string;
  userId: string;
  rangeType: string;
  sectionTitle?: string;
  feedbackType: string;
  content: string;
  aiProcessed: boolean;
  aiResponse?: string;
  createdAt: string;
}

interface Version {
  id: string;
  version: number;
  changeSummary: string;
  triggerReason: string;
  createdAt: string;
}

export default function GuidePage() {
  const params = useParams();
  const id = params.id as string;

  const [guide, setGuide] = useState<Guide | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedText, setSelectedText] = useState<{ text: string; context: string } | null>(null);
  const [showFeedbackPanel, setShowFeedbackPanel] = useState(false);
  const [revisionLoading, setRevisionLoading] = useState(false);
  const [showVersions, setShowVersions] = useState(false);

  const fetchGuide = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/guides/${id}`);
      const data = await res.json();
      if (data.success) setGuide(data.guide);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchGuide();
  }, [fetchGuide]);

  // 监听文本选中，准备提交反馈
  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) {
        setSelectedText(null);
        return;
      }
      const text = selection.toString().trim();
      if (text.length < 3) {
        setSelectedText(null);
        return;
      }
      
      // 获取上下文
      const range = selection.getRangeAt(0);
      const container = range.commonAncestorContainer.parentElement;
      const context = container?.textContent?.substring(0, 100) || '';
      
      setSelectedText({ text, context });
    };

    document.addEventListener('mouseup', handleSelection);
    return () => document.removeEventListener('mouseup', handleSelection);
  }, []);

  const handleRevision = async () => {
    if (!guide) return;
    const pendingFeedback = guide.feedbacks.filter(f => !f.aiProcessed);
    if (pendingFeedback.length === 0) return;

    setRevisionLoading(true);
    try {
      const res = await fetch(`/api/guides/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (data.success) {
        await fetchGuide();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRevisionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
      </div>
    );
  }

  if (!guide) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">攻略不存在</p>
        </div>
      </div>
    );
  }

  const pendingCount = guide.feedbacks.filter(f => !f.aiProcessed).length;

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="p-2 hover:bg-gray-800 rounded-lg transition">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-semibold">{guide.title}</h1>
              <p className="text-sm text-gray-500">
                {guide.game.name} · v{guide.version} · {guide.source === 'ai_generated' ? 'AI生成' : 'AI+玩家'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowVersions(!showVersions)}
              className="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 rounded-lg transition"
            >
              <Clock className="w-4 h-4 inline mr-1" />
              历史版本
            </button>
            {pendingCount > 0 && (
              <button
                onClick={handleRevision}
                disabled={revisionLoading}
                className="px-3 py-1.5 text-sm bg-purple-600 hover:bg-purple-500 disabled:opacity-50 rounded-lg transition flex items-center gap-1"
              >
                {revisionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                处理 {pendingCount} 条反馈
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8 flex gap-6">
        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {/* 选中文字提示 */}
          {selectedText && (
            <div className="mb-4 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg flex items-center justify-between">
              <span className="text-sm text-purple-300">
                选中了：「{selectedText.text.substring(0, 30)}...」
              </span>
              <button
                onClick={() => setShowFeedbackPanel(true)}
                className="px-3 py-1 text-sm bg-purple-600 hover:bg-purple-500 rounded-lg transition"
              >
                提交反馈
              </button>
            </div>
          )}

          {/* 攻略内容 */}
          <article className="prose prose-invert prose-purple max-w-none">
            <div 
              className="markdown-content"
              dangerouslySetInnerHTML={{ 
                __html: renderMarkdown(guide.content) 
              }}
            />
          </article>

          {/* 状态标签 */}
          <div className="mt-8 flex items-center gap-2">
            {guide.status === 'draft' && (
              <span className="px-2 py-1 text-xs bg-yellow-500/20 text-yellow-400 rounded-full">
                草稿
              </span>
            )}
            <span className="text-sm text-gray-500">
              最后更新：{new Date(guide.updatedAt).toLocaleString('zh-CN')}
            </span>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-80 shrink-0 space-y-4">
          {/* 反馈列表 */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              反馈
              <span className="text-xs text-gray-500 ml-auto">{guide.feedbacks.length} 条</span>
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {guide.feedbacks.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  还没有反馈，选中文字即可提交
                </p>
              ) : guide.feedbacks.map(f => (
                <div 
                  key={f.id} 
                  className={`p-3 rounded-lg text-sm ${
                    f.aiProcessed 
                      ? 'bg-green-500/5 border border-green-500/10' 
                      : 'bg-yellow-500/5 border border-yellow-500/10'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${
                      f.feedbackType === 'correction' ? 'bg-red-500/20 text-red-400' :
                      f.feedbackType === 'addition' ? 'bg-blue-500/20 text-blue-400' :
                      f.feedbackType === 'clarification' ? 'bg-green-500/20 text-green-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {f.feedbackType === 'correction' ? '纠错' :
                       f.feedbackType === 'addition' ? '补充' :
                       f.feedbackType === 'clarification' ? '澄清' : '其他'}
                    </span>
                    {f.aiProcessed && <CheckCircle className="w-3 h-3 text-green-400" />}
                  </div>
                  <p className="text-gray-300">{f.content}</p>
                  {f.aiResponse && (
                    <p className="text-xs text-green-400 mt-2">{f.aiResponse}</p>
                  )}
                  <p className="text-xs text-gray-600 mt-1">
                    {new Date(f.createdAt).toLocaleDateString('zh-CN')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Modal */}
      {showFeedbackPanel && selectedText && (
        <FeedbackPanel
          guideId={id}
          selectedText={selectedText}
          onClose={() => {
            setShowFeedbackPanel(false);
            setSelectedText(null);
            window.getSelection()?.removeAllRanges();
          }}
          onSubmitted={fetchGuide}
        />
      )}

      {/* Version History Modal */}
      {showVersions && (
        <VersionHistory
          versions={guide.versions}
          onClose={() => setShowVersions(false)}
        />
      )}
    </main>
  );
}

// 简单的 Markdown 渲染（生产环境用更完善的库）
function renderMarkdown(md: string): string {
  return md
    .replace(/^### (.+)$/gm, '<h3 class="text-xl font-bold mt-6 mb-3">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-2xl font-bold mt-8 mb-4">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-3xl font-bold mt-8 mb-4">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code class="bg-gray-800 px-1 py-0.5 rounded text-sm">$1</code>')
    .replace(/\[待验证\]/g, '<span class="text-yellow-400 bg-yellow-400/10 px-1 rounded">[待验证]</span>')
    .replace(/\[AI补充\]/g, '<span class="text-blue-400 bg-blue-400/10 px-1 rounded">[AI补充]</span>')
    .replace(/\[新增\]/g, '<span class="text-green-400 bg-green-400/10 px-1 rounded">[新增]</span>')
    .replace(/\[修订\]/g, '<span class="text-purple-400 bg-purple-400/10 px-1 rounded">[修订]</span>')
    .replace(/\n\n/g, '</p><p class="mb-4">')
    .replace(/\n/g, '<br/>')
    .replace(/- (.+)$/gm, '<li class="ml-4">$1</li>')
    .replace(/(<li.*<\/li>\n?)+/g, '<ul class="space-y-1 mb-4">$&</ul>')
    .replace(/^(?!<[hlu])(.+)$/gm, '<p class="mb-4">$1</p>');
}
