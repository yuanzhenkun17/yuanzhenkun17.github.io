# Yuankkun Personal Website

基于 Astro 构建的个人静态网站。页面最终输出为 HTML、CSS 和 JavaScript，文章使用 Markdown 编写，并通过 GitHub Actions 发布到 GitHub Pages。

## 本地运行

```bash
npm install
npm run dev

更新文章：npm run publish:article
```

本地地址默认为 `http://localhost:4321`。

## 新增文章

在 `src/pages/articles/` 中复制一份 Markdown 文件，例如 `my-new-post.md`：

```md
---
layout: ../../layouts/ArticleLayout.astro
title: "文章标题"
description: "文章摘要"
date: "2026-08-03"
dateLabel: "2026年8月3日"
category: "技术学习"
readingTime: "5 分钟阅读"
draft: false
---

这里开始写正文。
```

文件名会成为文章网址，例如 `my-new-post.md` 对应 `/articles/my-new-post/`。设置 `draft: true` 后，文章不会出现在首页和文章列表中。

## 构建

```bash
npm run build
```

生成的网站位于 `dist/`。

## GitHub Pages

项目已经包含 `.github/workflows/deploy.yml`。将项目推送到 GitHub 仓库的 `main` 分支后：

1. 打开仓库的 **Settings → Pages**。
2. 将 **Source** 设置为 **GitHub Actions**。
3. 等待 `Deploy to GitHub Pages` 工作流完成。
4. 访问 `https://yuanzhenkun17.github.io`。

个人主页仓库命名为 `yuanzhenkun17.github.io`，因此不需要购买或配置自定义域名。
