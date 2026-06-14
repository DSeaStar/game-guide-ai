'use client';

import { X, ArrowLeft, ArrowRight } from 'lucide-react';
import { useState } from 'react';

interface Version {
  id: string;
  version: number;
  changeSummary: string;
  triggerReason: string;
  createdAt: string;
}

interface VersionHistoryProps {
  versions: Version[];
  onClose: () => void;
}

export function VersionHistory({ versions, onClose }: VersionHistoryProps) {
  const [compareMode, setCompareMode] = useState(false);
  const [selectedVersions, setSelectedVersions] = useState<number[]>([]);

  const sortedVersions = [...versions].sort((a, b) => b.version - a.version);

  const toggleVersion = (version: number) => {
    if (selectedVersions.includes(version)) {
      setSelectedVersions(selectedVersions.filter(v => v !== version));
    } else if (selectedVersions.length < 2) {
      setSelectedVersions([...selectedVersions, version]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">版本历史</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCompareMode(!compareMode)}
              className={`text-sm px-3 py-1 rounded-lg transition ${
                compareMode ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              {compareMode ? '退出对比' : '对比模式'}
            </button>
            <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-lg transition">
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>

        {compareMode && selectedVersions.length === 2 && (
          <div className="mb-4 p-3 bg-gray-800/50 rounded-lg text-sm">
            <div className="flex items-center justify-center gap-4">
              <span className="text-purple-400">v{selectedVersions[0]}</span>
              <ArrowRight className="w-4 h-4 text-gray-500" />
              <span className="text-purple-400">v{selectedVersions[1]}</span>
            </div>
          </div>
        )}

        <div className="overflow-y-auto space-y-3 flex-1">
          {sortedVersions.map((v) => (
            <div
              key={v.id}
              onClick={() => compareMode && toggleVersion(v.version)}
              className={`p-4 rounded-lg border transition cursor-pointer ${
                compareMode && selectedVersions.includes(v.version)
                  ? 'border-purple-500 bg-purple-500/10'
                  : 'border-gray-800 hover:border-gray-700'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="text-lg font-bold text-purple-400">v{v.version}</span>
                <span className="text-xs text-gray-500">
                  {new Date(v.createdAt).toLocaleString('zh-CN')}
                </span>
                {v.triggerReason === 'initial_generation' && (
                  <span className="text-xs px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded-full">
                    初始生成
                  </span>
                )}
                {v.triggerReason.startsWith('feedback_revision') && (
                  <span className="text-xs px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full">
                    反馈修订
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-400">{v.changeSummary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
