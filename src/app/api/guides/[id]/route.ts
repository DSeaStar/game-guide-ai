import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { reviseGuideWithFeedback, reviseWithMultipleFeedback } from '@/lib/ai-engine';

const prisma = new PrismaClient();

// GET /api/guides/[id] - 获取攻略详情
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = await params;

    const guide = await prisma.guide.findUnique({
      where: { id },
      include: {
        game: true,
        feedbacks: {
          orderBy: { createdAt: 'desc' }
        },
        versions: {
          orderBy: { version: 'desc' },
          take: 5
        }
      }
    });

    if (!guide) {
      return NextResponse.json(
        { success: false, error: '攻略不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, guide });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: '获取攻略失败' },
      { status: 500 }
    );
  }
}

// POST /api/guides/[id]/feedback - 提交反馈
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { 
      userId, 
      rangeType, 
      startIndex, 
      endIndex, 
      sectionTitle,
      feedbackType, 
      content 
    } = body;

    // 保存反馈
    const feedback = await prisma.guideFeedback.create({
      data: {
        guideId: id,
        userId: userId || 'anonymous',
        rangeType,
        startIndex: startIndex || 0,
        endIndex: endIndex || 0,
        sectionTitle: sectionTitle || null,
        feedbackType,
        content,
        aiProcessed: false
      }
    });

    return NextResponse.json({ success: true, feedback });
  } catch (error) {
    console.error('提交反馈失败:', error);
    return NextResponse.json(
      { success: false, error: '提交反馈失败' },
      { status: 500 }
    );
  }
}

// PATCH /api/guides/[id] - 触发 AI 修订（基于反馈）
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { feedbackIds } = body; // 指定要处理的反馈ID，不传则处理所有未处理反馈

    // 获取当前攻略
    const guide = await prisma.guide.findUnique({
      where: { id },
      include: { feedbacks: true }
    });

    if (!guide) {
      return NextResponse.json(
        { success: false, error: '攻略不存在' },
        { status: 404 }
      );
    }

    // 筛选要处理的反馈
    let pendingFeedback = guide.feedbacks.filter(f => !f.aiProcessed);
    if (feedbackIds && feedbackIds.length > 0) {
      pendingFeedback = pendingFeedback.filter(f => feedbackIds.includes(f.id));
    }

    if (pendingFeedback.length === 0) {
      return NextResponse.json({ 
        success: true, 
        message: '没有待处理的反馈' 
      });
    }

    // 转换 feedback 格式
    const feedbacksForAI = pendingFeedback.map(f => ({
      id: f.id,
      range: {
        type: f.rangeType as 'paragraph' | 'section' | 'full',
        startIndex: f.startIndex || 0,
        endIndex: f.endIndex || 0,
        sectionTitle: f.sectionTitle || undefined
      },
      feedbackType: f.feedbackType as 'correction' | 'addition' | 'clarification' | 'deletion' | 'general',
      content: f.content,
      aiProcessed: f.aiProcessed
    }));

    // 调用 AI 修订
    let result;
    if (feedbacksForAI.length === 1) {
      result = await reviseGuideWithFeedback({
        currentGuide: {
          id: guide.id,
          gameId: guide.gameId,
          title: guide.title,
          content: guide.content,
          version: guide.version,
          status: guide.status as any,
          source: guide.source as any,
          createdAt: guide.createdAt,
          updatedAt: guide.updatedAt
        },
        feedback: feedbacksForAI[0]
      });
    } else {
      result = await reviseWithMultipleFeedback(
        {
          id: guide.id,
          gameId: guide.gameId,
          title: guide.title,
          content: guide.content,
          version: guide.version,
          status: guide.status as any,
          source: guide.source as any,
          createdAt: guide.createdAt,
          updatedAt: guide.updatedAt
        },
        feedbacksForAI
      );
    }

    // 更新攻略内容
    const newVersion = guide.version + 1;
    const updatedGuide = await prisma.guide.update({
      where: { id },
      data: {
        content: result.newContent,
        version: newVersion,
        status: 'draft',
        source: 'hybrid',
        versions: {
          create: {
            version: newVersion,
            content: result.newContent,
            changeSummary: result.changeSummary,
            triggerReason: `feedback_revision: ${pendingFeedback.map(f => f.id).join(',')}`
          }
        }
      }
    });

    // 标记反馈为已处理
    await prisma.guideFeedback.updateMany({
      where: { id: { in: pendingFeedback.map(f => f.id) } },
      data: { 
        aiProcessed: true,
        aiResponse: result.changeSummary
      }
    });

    return NextResponse.json({ 
      success: true, 
      guide: {
        id: updatedGuide.id,
        version: updatedGuide.version,
        content: updatedGuide.content,
        changeSummary: result.changeSummary
      }
    });

  } catch (error) {
    console.error('AI 修订失败:', error);
    return NextResponse.json(
      { success: false, error: 'AI 修订失败' },
      { status: 500 }
    );
  }
}
