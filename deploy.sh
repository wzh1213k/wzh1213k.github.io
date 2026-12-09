#!/bin/bash
# 博客部署脚本 - 构建并推送到 GitHub Pages
set -e

echo "🔨 构建 Hugo 站点..."
hugo

echo "📦 部署到 GitHub Pages..."
cd public

git init
# 用 gh CLI 或已配置的 git 凭证推送
git remote add origin https://github.com/wzh1213k/wzh1213k.github.io.git

# 获取当前 HEAD 的简短 hash
SOURCE_HASH=$(cd .. && git rev-parse --short HEAD 2>/dev/null || echo "unknown")
DATE=$(date +"%Y-%m-%d %H:%M")

git add -A
git commit -m "deploy: site build from ${SOURCE_HASH} @ ${DATE}"

echo "🚀 推送到 main 分支..."
git push -f origin HEAD:main

cd ..
echo "✅ 部署完成！"
echo "🌐 https://wzh1213k.github.io"
