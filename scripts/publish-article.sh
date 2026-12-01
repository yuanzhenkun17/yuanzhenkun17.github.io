#!/usr/bin/env bash

set -euo pipefail

SITE_URL="https://yuanzhenkun17.github.io"

usage() {
  cat <<'EOF'
用法：
  npm run publish:article

脚本会自动发现：
  - src/pages/articles/ 中新增、修改或删除的 Markdown 文章；
  - src/pages/projects/ 中新增、修改或删除的 Markdown 项目；
  - src/ 中的页面、布局、组件、数据与样式调整；
  - public/ 中新增、修改或删除的图片、音频、视频等网站资源；
  - 小工具/ 中的工具组件、样式、逻辑与测试；
  - scripts/、README.md 与 .gitignore 中的发布工具及说明调整。

其他目录中的改动不会被提交。
EOF
}

if (( $# > 0 )); then
  case "$1" in
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "错误：此命令不需要参数，直接运行 npm run publish:article。" >&2
      exit 2
      ;;
  esac
fi

if ! command -v git >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "错误：需要安装 git 和 npm。" >&2
  exit 1
fi

repo_root="$(git rev-parse --show-toplevel 2>/dev/null || true)"
if [[ -z "$repo_root" ]]; then
  echo "错误：当前目录不在 Git 仓库中。" >&2
  exit 1
fi
cd "$repo_root"

branch="$(git branch --show-current)"
if [[ "$branch" != "main" ]]; then
  echo "错误：当前分支是 $branch，请先切换到 main。" >&2
  exit 1
fi

if ! git diff --cached --quiet; then
  echo "错误：暂存区已有其他内容。请先提交或取消暂存，再运行发布脚本。" >&2
  git diff --cached --stat
  exit 1
fi

echo "[1/5] 检查远程 main..."
git fetch origin main
local_head="$(git rev-parse HEAD)"
remote_head="$(git rev-parse origin/main)"
if [[ "$local_head" != "$remote_head" ]]; then
  echo "错误：本地 main 与 origin/main 不一致。" >&2
  echo "请先处理本地提交或执行 git pull --ff-only origin main。" >&2
  exit 1
fi

declare -a changed_pages=()
declare -a publish_paths=()

while IFS= read -r -d '' path; do
  changed_pages+=("$path")
  publish_paths+=("$path")
done < <(
  git diff --name-only -z -- 'src/pages/articles/*.md' 'src/pages/projects/*.md'
  git ls-files --others --exclude-standard -z -- 'src/pages/articles/*.md' 'src/pages/projects/*.md'
)

while IFS= read -r -d '' path; do
  publish_paths+=("$path")
done < <(
  git diff --name-only -z -- public
  git ls-files --others --exclude-standard -z -- public
)

while IFS= read -r -d '' path; do
  publish_paths+=("$path")
done < <(
  git diff --name-only -z -- src scripts README.md .gitignore package.json package-lock.json
  git ls-files --others --exclude-standard -z -- src scripts README.md .gitignore package.json package-lock.json
)

# Publish executable tool sources, not private notes or original image assets.
while IFS= read -r -d '' path; do
  publish_paths+=("$path")
done < <(
  git diff --name-only -z -- '小工具/*.astro' '小工具/*.js' '小工具/*.mjs' '小工具/*.cjs' '小工具/*.css' '小工具/light-path/SOURCE.md'
  git ls-files --others --exclude-standard -z -- '小工具/*.astro' '小工具/*.js' '小工具/*.mjs' '小工具/*.cjs' '小工具/*.css' '小工具/light-path/SOURCE.md'
)

if (( ${#publish_paths[@]} == 0 )); then
  echo "没有发现需要发布的网站改动。"
  exit 0
fi

echo "自动发现以下网站改动："
printf '  - %s\n' "${publish_paths[@]}"
if (( ${#publish_paths[@]} > ${#changed_pages[@]} )); then
  echo "同时发现主页、样式或 public/ 网站资源，将一起发布。"
fi

echo "[2/5]不要惊慌，正在： 构建并检查 Astro 网站..."
npm run build
if [[ -f 小工具/random/random.test.mjs ]]; then
  node --test 小工具/random/random.test.mjs
fi
if [[ -f 小工具/emoji复制/data.test.mjs ]]; then
  node --test 小工具/emoji复制/data.test.mjs
fi
if [[ -f 小工具/人体骨骼肌肉模型-5MB/state.test.mjs ]]; then
  node --test 小工具/人体骨骼肌肉模型-5MB/state.test.mjs
fi
if [[ -f 小工具/light-path/verify-levels.cjs ]]; then
  node 小工具/light-path/verify-levels.cjs
fi
if [[ -f scripts/check-site.mjs ]]; then
  node --test scripts/check-site.mjs
fi

echo "[3/5]让我找找你需要更新什么 暂存自动发现的文章和资源..."
git add -- "${publish_paths[@]}"
if git diff --cached --quiet; then
  echo "没有需要发布的新改动。"
  exit 0
fi
git diff --cached --stat

if (( ${#changed_pages[@]} == 1 )); then
  page_name="$(basename "${changed_pages[0]}" .md)"
  case "${changed_pages[0]}" in
    src/pages/projects/*) commit_message="Publish project: $page_name" ;;
    *) commit_message="Publish article: $page_name" ;;
  esac
elif (( ${#changed_pages[@]} == 0 )); then
  commit_message="Publish website tools and updates"
else
  commit_message="Publish ${#changed_pages[@]} content pages"
fi

echo "[4/5]好了，我正在上传 创建提交并推送 main..."
git commit -m "$commit_message" -m "Co-Authored-By: Claude <noreply@anthropic.com>"
if ! git push origin main; then
  echo "普通推送失败，正在使用大文件传输参数重试..." >&2
  git -c http.postBuffer=524288000 -c http.version=HTTP/1.1 push origin main
fi

echo "[5/5] 马上就好！等待 GitHub Pages 部署..."
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  head_sha="$(git rev-parse HEAD)"
  run_id=""
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    run_id="$(gh run list --workflow deploy.yml --branch main --commit "$head_sha" --limit 1 --json databaseId --jq '.[0].databaseId // empty' 2>/dev/null || true)"
    [[ -n "$run_id" ]] && break
    sleep 2
  done

  if [[ -n "$run_id" ]]; then
    gh run watch "$run_id" --exit-status
  else
    echo "尚未查询到部署任务，请稍后在 GitHub Actions 中查看。"
  fi
else
  echo "未检测到已登录的 GitHub CLI；代码已推送，Pages 会自动部署。"
fi

echo
echo "发布完成："
for page in ${changed_pages[@]+"${changed_pages[@]}"}; do
  if [[ -f "$page" ]]; then
    relative_path="${page#src/pages/}"
    section="${relative_path%%/*}"
    slug="${relative_path#*/}"
    slug="${slug%.md}"
    echo "  页面：$SITE_URL/$section/$slug/"
  fi
done
echo "  网站：$SITE_URL/"
