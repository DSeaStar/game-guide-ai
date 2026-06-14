import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { generateInitialGuide, reviseGuideWithFeedback, reviseWithMultipleFeedback } from '@/lib/ai-engine';

const prisma = new PrismaClient();

// POST /api/guides - 创建新攻略（AI生成）
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { gameId, gameName, gameInfo, userQuery, existingData } = body;

    // 检查游戏是否存在，不存在则创建
    let game = await prisma.game.findFirst({ where: { name: gameName } });
    if (!game) {
      game = await prisma.game.create({
        data: {
          name: gameName,
          slug: gameName.toLowerCase().replace(/\s+/g, '-'),
          description: gameInfo?.substring(0, 200),
        }
      });
    }

    // AI 生成初始攻略
    const aiResult = await generateInitialGuide({
      gameName,
      gameInfo: gameInfo || '',
      userQuery: userQuery || '',
      existingData: existingData || []
    });

    // 保存到数据库
    const guide = await prisma.guide.create({
      data: {
        gameId: gameId || game.id,
        title: `${gameName} 攻略 v1`,
        content: aiResult.content,
        version: 1,
        status: 'draft',
        source: existingData && existingData.length > 0 ? 'hybrid' : 'ai_generated',
        versions: {
          create: {
            version: 1,
            content: aiResult.content,
            changeSummary: 'AI 初始生成',
            triggerReason: 'initial_generation'
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      guide: {
        id: guide.id,
        title: guide.title,
        content: guide.content,
        version: guide.version,
        sections: aiResult.sections
      }
    });

  } catch (error) {
    console.error('创建攻略失败:', error);
    return NextResponse.json(
      { success: false, error: '生成攻略失败' },
      { status: 500 }
    );
  }
}

// GET /api/guides - 获取攻略列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const gameId = searchParams.get('gameId');
    const status = searchParams.get('status') || 'published';

    const guides = await prisma.guide.findMany({
      where: {
        ...(gameId && { gameId }),
        status
      },
      include: {
        game: { select: { name: true, slug: true } },
        _count: { select: { feedbacks: true } }
      },
      orderBy: { updatedAt: 'desc' }
    });

    return NextResponse.json({ success: true, guides });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: '获取攻略列表失败' },
      { status: 500 }
    );
  }
}
