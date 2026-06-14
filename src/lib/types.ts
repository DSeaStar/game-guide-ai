// 游戏攻略站核心数据结构

export interface Game {
  id: string;
  name: string;
  coverUrl?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Guide {
  id: string;
  gameId: string;
  title: string;
  content: string;          // 当前版本的攻略内容
  version: number;          // 版本号，每次AI迭代+1
  status: 'draft' | 'published' | 'archived';
  source: 'ai_generated' | 'user_edited' | 'hybrid';
  createdAt: Date;
  updatedAt: Date;
}

// 用户反馈 - 可以针对攻略的某个段落或整体
export interface GuideFeedback {
  id: string;
  guideId: string;
  userId: string;
  // 反馈范围：段落级或整体
  range: {
    type: 'paragraph' | 'section' | 'full';
    startIndex: number;     // 内容起始位置
    endIndex: number;       // 内容结束位置
    sectionTitle?: string;  // 如果是section级别
  };
  feedbackType: 'correction' | 'addition' | 'clarification' | 'deletion' | 'general';
  content: string;          // 用户的具体反馈内容
  // AI处理结果
  aiProcessed: boolean;
  aiResponse?: string;      // AI对这条反馈的处理说明
  aiRevision?: string;      // AI根据反馈生成的新内容
  createdAt: Date;
  updatedAt: Date;
}

// 攻略版本历史
export interface GuideVersion {
  id: string;
  guideId: string;
  version: number;
  content: string;
  changeSummary: string;    // AI生成的变更摘要
  triggerReason: string;    // 触发原因：初始生成 / 用户反馈等
  createdAt: Date;
}