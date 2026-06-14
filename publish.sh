#!/bin/bash
# 发布脚本：创建 GitHub 仓库并推送
# 用法: GITHUB_TOKEN=ghp_xxx ./publish.sh

set -e

TOKEN="${GITHUB_TOKEN:-}"
OWNER="DSeaStar"
REPO="game-guide-ai"

if [ -z "$TOKEN" ]; then
    echo "❌ 需要设置 GITHUB_TOKEN 环境变量"
    echo "   获取方式: GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)"
    echo "   所需权限: repo (Full control of private repositories)"
    echo ""
    echo "   或者手动创建仓库:"
    echo "   1. 访问 https://github.com/new"
    echo "   2. 仓库名: $REPO"
    echo "   3. 不初始化 README"
    echo "   4. 创建后执行: git remote add origin https://github.com/$OWNER/$REPO.git"
    echo "   5. git push -u origin main"
    exit 1
fi

echo "🔧 创建 GitHub 仓库 $REPO..."

# 创建仓库
RESPONSE=$(curl -s -H "Authorization: token $TOKEN" \
    -H "Accept: application/vnd.github.v3+json" \
    -d '{"name":"'$REPO'","private":false,"description":"AI 游戏攻略站 - 玩家写的，AI 整理"}' \
    https://api.github.com/user/repos)

if echo "$RESPONSE" | grep -q "errors"; then
    echo "⚠️ 仓库可能已存在，继续设置远程..."
fi

echo "🔗 设置远程仓库..."
git remote add origin "https://$TOKEN@github.com/$OWNER/$REPO.git" 2>/dev/null || \
    git remote set-url origin "https://$TOKEN@github.com/$OWNER/$REPO.git"

echo "📤 推送到 GitHub..."
git push -u origin main

echo ""
echo "✅ 发布完成！"
echo "   仓库地址: https://github.com/$OWNER/$REPO"
