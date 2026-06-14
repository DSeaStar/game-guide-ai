项目骨架搭好了。核心设计和文件结构如下：

## 核心流程

1. **AI 初始生成** — 玩家把碎片攻略 + 游戏信息丢进去，AI 整合成结构化的完整攻略，带 `[AI生成]` / `[AI补充]` / `[待验证]` 标记
2. **选中即反馈** — 浏览攻略时选中任意文字，直接提交纠错 / 补充 / 澄清
3. **AI 迭代修订** — 积累多条反馈后一键触发，AI 只改被反馈的部分，保留其余内容，自动生成版本历史

## 项目结构

```
game-guide-ai/
├── src/
│   ├── app/
│   │   ├── page.tsx                    # 首页：游戏列表 + 最新攻略
│   │   ├── create/
│   │   │   └── page.tsx              # 创建攻略：输入游戏信息 + 碎片攻略
│   │   ├── guides/[id]/
│   │   │   └── page.tsx              # 攻略详情：Markdown渲染 + 反馈面板 + 版本历史
│   │   └── api/
│   │       ├── guides/route.ts         # POST 创建 / GET 列表
│   │       └── guides/[id]/route.ts   # GET 详情 / POST 反馈 / PATCH AI修订
│   ├── components/
│   │   ├── FeedbackPanel.tsx           # 反馈弹窗：选文字 → 选类型 → 写内容 → 提交
│   │   └── VersionHistory.tsx        # 版本历史：查看每次AI修订的变更摘要
│   └── lib/
│       ├── types.ts                  # 核心类型定义
│       └── ai-engine.ts              # AI 引擎：初始生成 + 反馈迭代 + 批量处理
├── prisma/
│   └── schema.prisma                 # 数据库模型：Game / Guide / GuideFeedback / GuideVersion
├── .env.example                      # 环境变量模板
└── README.md                         # 完整文档
```

## 关键设计

- **透明标记** — 每个信息块标注来源，玩家知道哪些是 AI 编的、哪些来自社区
- **精准迭代** — AI 只改被反馈的部分，不碰其他内容，避免越修越乱
- **版本历史** — 每次 AI 修订自动快照，支持对比和回滚
- **批量处理** — 多条反馈聚合后一次性 AI 处理，减少 API 调用成本

## 下一步

1. `npm install` 装依赖
2. `cp .env.example .env` 填上数据库和 LLM API 配置
3. `npx prisma migrate dev` 初始化数据库
4. `npm run dev` 启动

LLM API 调用层在 `src/lib/ai-engine.ts` 的 `callLLM` 函数，替换成你的实际 API 就行。支持 OpenAI / Kimi / DeepSeek 等任意兼容接口。

要我继续补什么？比如用户系统、游戏搜索、攻略发布审核、或者给某个具体的页面加细节？