'use client';

import { useState } from 'react';
import { X, Loader2, AlertCircle } from 'lucide-react';

interface FeedbackPanelProps {
  guideId: string;
  selectedText: { text: string; context: string };
  onClose: () => void;
  onSubmitted: () => void;
}

export function FeedbackPanel({ guideId, selectedText, onClose, onSubmitted }: FeedbackPanelProps) {
  const [feedbackType, setFeedbackType] = useState<'correction' | 'addition' | 'clarification' | 'general'>('correction');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!content.trim()) {
      setError('请输入反馈内容');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/guides/${guideId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'anonymous',
          rangeType: 'paragraph',
          startIndex: 0,
          endIndex: selectedText.text.length,
          feedbackType,
          content: content.trim()
        })
      });

      const data = await res.json();
      if (data.success) {
        onSubmitted();
        onClose();
      } else {
        setError(data.error || '提交失败');
      }
    } catch (e) {
      setError('提交失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">提交反馈</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-lg transition">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="mb-4 p-3 bg-gray-800/50 rounded-lg text-sm text-gray-400">
          <p className="text-gray-300 mb-1">选中的内容：</p>
          <p className="italic">「{selectedText.text}」</p>
        </div>

        <div className="mb-4">
          <label className="block text-sm text-gray-400 mb-2">反馈类型</label>
          <div className="flex gap-2">
            {[
              { key: 'correction', label: '纠错', desc: '信息有误' },
              { key: 'addition', label: '补充', desc: '缺了内容' },
              { key: 'clarification', label: '澄清', desc: '不清楚' },
              { key: 'general', label: '其他', desc: '随便说说' }
            ].map(t => (
              <button
                key={t.key}
                onClick={() => setFeedbackType(t.key as any)}
                className={`flex-1 p-2 rounded-lg text-sm transition ${
                  feedbackType === t.key
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                <div className="font-medium">{t.label}</div>
                <div className="text-xs opacity-70">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm text-gray-400 mb-1">具体反馈</label>
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder={
              feedbackType === 'correction' ? '哪里错了？正确信息是什么？' :
              feedbackType === 'addition' ? '还缺什么内容？' :
              feedbackType === 'clarification' ? '哪里不清楚？需要怎么解释？' :
              '你想说什么？'
            }
            rows={4}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:border-purple-500 focus:outline-none transition"
          />
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                提交中...
              </>
            ) : (
              '提交反馈'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
