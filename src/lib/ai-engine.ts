import { Guide, GuideFeedback, GuideVersion } from './types';

// AI 攻略生成引擎 - 负责初始生成 + 迭代优化

interface GenerateParams {
  gameName: string;
  gameInfo: string;           // 游戏基础信息
  userQuery?: string;         // 用户想要什么类型的攻略
  existingData?: string[];    // 已有的碎片攻略
}

interface ReviseParams {
  currentGuide: Guide;
  feedback: GuideFeedback;
  allFeedback?: GuideFeedback[]; // 同一份攻略的所有反馈，用于综合分析
}

// ===== 初始生成 =====

export async function generateInitialGuide(
  params: GenerateParams
): Promise<{ content: string; sections: string[] }> {
  const prompt = buildInitialPrompt(params);
  
  // 调用 LLM API（这里用抽象接口，实际可以替换成任意模型）
  const response = await callLLM(prompt, {
    temperature: 0.7,
    maxTokens: 4000,
    systemPrompt: `你是一个资深游戏攻略作者。你擅长：
1. 把碎片信息整理成结构清晰的攻略
2. 用玩家能理解的语言写攻略，避免官方腔调
3. 主动标注不确定的信息，用 [待验证] 标记
4. 保留信息的来源感，如果是用户提供的碎片，保持那种“玩家实战经验”的质感

输出格式：使用 Markdown，按逻辑分章节。每个章节要有明确的标题。`
  });

  return {
    content: response,
    sections: extractSections(response)
  };
}

function buildInitialPrompt(params: GenerateParams): string {
  const { gameName, gameInfo, userQuery, existingData } = params;
  
  let prompt = `请为游戏《${gameName}》生成一份攻略。\n\n`;
  
  if (gameInfo) {
    prompt += `【游戏基本信息】\n${gameInfo}\n\n`;
  }
  
  if (userQuery) {
    prompt += `【用户需要的攻略类型】\n${userQuery}\n\n`;
  }
  
  if (existingData && existingData.length > 0) {
    prompt += `【已有的碎片攻略资料】\n${existingData.map((d, i) => `--- 碎片${i + 1} ---\n${d}`).join('\n\n')}\n\n`;
    prompt += `请基于以上碎片整理成完整的攻略。对于碎片之间矛盾的信息，列出不同说法并标注 [多方说法]。对于碎片覆盖不到的部分，基于你对游戏类型的理解合理补充，但标注 [AI补充]。\n`;
  } else {
    prompt += `请基于你对这类游戏的理解生成一份全面的攻略。重要信息标注 [AI生成]。\n`;
  }
  
  prompt += `\n攻略结构要求：
- 开头：一句话总结这份攻略的定位
- 正文：按逻辑分章节，每章有明确标题
- 结尾：列出 [待验证] 和 [AI补充] 的条目清单
- 语言：中文，玩家向`;

  return prompt;
}

// ===== 反馈迭代 =====

export async function reviseGuideWithFeedback(
  params: ReviseParams
): Promise<{ newContent: string; changeSummary: string; sections: string[] }> {
  const { currentGuide, feedback, allFeedback } = params;
  
  const prompt = buildRevisionPrompt(currentGuide, feedback, allFeedback);
  
  const response = await callLLM(prompt, {
    temperature: 0.5,  // 迭代时更保守，少创造性
    maxTokens: 4000,
    systemPrompt: `你是一个攻略编辑。你收到玩家对攻略的反馈，需要针对性修改。

规则：
1. 只修改反馈指出的部分，不要大改未涉及的内容
2. 保留原有结构和语气
3. 新增内容用 [新增] 标记，修改内容用 [修订] 标记
4. 如果反馈涉及的信息你不确定，用 [待验证] 标注
5. 输出完整的修改后攻略全文 + 变更摘要`
  });

  // 解析响应，分离正文和变更摘要
  const { content, summary } = parseRevisionResponse(response);

  return {
    newContent: content,
    changeSummary: summary,
    sections: extractSections(content)
  };
}

function buildRevisionPrompt(
  guide: Guide,
  feedback: GuideFeedback,
  allFeedback?: GuideFeedback[]
): string {
  const range = feedback.range;
  let targetDesc = '';
  
  if (range.type === 'full') {
    targetDesc = '整份攻略';
  } else if (range.type === 'section') {
    targetDesc = `「${range.sectionTitle}」章节`;
  } else {
    targetDesc = `第 ${range.startIndex} 到 ${range.endIndex} 段落`;
  }
  
  let prompt = `【当前攻略】\n${guide.content}\n\n`;
  prompt += `【用户反馈】\n`;
  prompt += `针对 ${targetDesc}：\n`;
  prompt += `反馈类型：${feedback.feedbackType}\n`;
  prompt += `具体内容：${feedback.content}\n\n`;
  
  if (allFeedback && allFeedback.length > 1) {
    const otherFeedback = allFeedback.filter(f => f.id !== feedback.id);
    if (otherFeedback.length > 0) {
      prompt += `【其他待处理反馈（供参考）】\n`;
      otherFeedback.forEach(f => {
        prompt += `- ${f.feedbackType}: ${f.content.substring(0, 100)}...\n`;
      });
      prompt += `\n`;
    }
  }
  
  prompt += `请修改攻略，只处理这条反馈指出的问题。输出格式：\n`;
  prompt += `1. 修改后的完整攻略（Markdown）\n`;
  prompt += `2. 变更摘要（用 ---CHANGE_SUMMARY--- 分隔）\n`;
  
  return prompt;
}

function parseRevisionResponse(response: string): { content: string; summary: string } {
  const separator = '---CHANGE_SUMMARY---';
  if (response.includes(separator)) {
    const parts = response.split(separator);
    return {
      content: parts[0].trim(),
      summary: parts[1]?.trim() || '已根据反馈修订'
    };
  }
  return { content: response, summary: '已根据反馈修订' };
}

// ===== 工具函数 =====

function extractSections(content: string): string[] {
  // 提取 Markdown 标题作为章节列表
  const matches = content.match(/^#{1,3}\s+(.+)$/gm);
  return matches ? matches.map(m => m.replace(/^#{1,3}\s+/, '')) : [];
}

// LLM 调用抽象层 - 可替换为任意模型
async function callLLM(
  prompt: string,
  options: { temperature?: number; maxTokens?: number; systemPrompt?: string }
): Promise<string> {
  // 这里替换成你的 LLM API 调用
  // 示例：OpenAI、Claude、Kimi、DeepSeek 等
  
  const apiKey = process.env.LLM_API_KEY;
  const apiUrl = process.env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions';
  const model = process.env.LLM_MODEL || 'gpt-4';
  
  const messages = [];
  if (options.systemPrompt) {
    messages.push({ role: 'system', content: options.systemPrompt });
  }
  messages.push({ role: 'user', content: prompt });
  
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature || 0.7,
      max_tokens: options.maxTokens || 4000
    })
  });
  
  if (!res.ok) {
    throw new Error(`LLM API 错误: ${res.status}`);
  }
  
  const data = await res.json();
  return data.choices[0].message.content;
}

// ===== 批量处理：综合多条反馈 =====

export async function reviseWithMultipleFeedback(
  guide: Guide,
  feedbacks: GuideFeedback[]
): Promise<{ newContent: string; changeSummary: string }> {
  if (feedbacks.length === 0) return { newContent: guide.content, changeSummary: '' };
  if (feedbacks.length === 1) {
    const result = await reviseGuideWithFeedback({ currentGuide: guide, feedback: feedbacks[0] });
    return { newContent: result.newContent, changeSummary: result.changeSummary };
  }
  
  // 多条反馈：先分类聚合，然后一次性处理
  const prompt = buildBatchRevisionPrompt(guide, feedbacks);
  
  const response = await callLLM(prompt, {
    temperature: 0.5,
    maxTokens: 4000,
    systemPrompt: `你收到玩家对攻略的多条反馈，需要综合处理。

规则：
1. 分析反馈之间的关联和冲突
2. 合并同类反馈，避免重复修改
3. 如果反馈互相矛盾，列出不同观点并标注 [争议]
4. 输出完整的修改后攻略全文 + 分项变更摘要`
  });
  
  const { content, summary } = parseRevisionResponse(response);
  return { newContent: content, changeSummary: summary };
}

function buildBatchRevisionPrompt(guide: Guide, feedbacks: GuideFeedback[]): string {
  let prompt = `【当前攻略】\n${guide.content}\n\n`;
  prompt += `【用户反馈列表】\n`;
  feedbacks.forEach((f, i) => {
    prompt += `${i + 1}. [${f.feedbackType}] ${f.range.type === 'section' ? f.range.sectionTitle : f.range.type}: ${f.content}\n`;
  });
  prompt += `\n请综合处理以上反馈。输出格式：\n`;
  prompt += `1. 修改后的完整攻略（Markdown）\n`;
  prompt += `2. 分项变更摘要（用 ---CHANGE_SUMMARY--- 分隔）\n`;
  return prompt;
}
