export type ArticleFrontmatter = {
  title: string;
  description: string;
  date: string;
  dateLabel: string;
  category: string;
  readingTime: string;
  draft?: boolean;
};

type MarkdownArticle = {
  url?: string;
  frontmatter: ArticleFrontmatter;
};

const modules = import.meta.glob<MarkdownArticle>("../pages/articles/*.md", {
  eager: true,
});

export const articles = Object.entries(modules)
  .map(([file, article]) => ({
    ...article.frontmatter,
    url:
      article.url ??
      `/articles/${file.split("/").at(-1)?.replace(/\.md$/, "") ?? ""}/`,
  }))
  .filter((article) => !article.draft)
  .sort((a, b) => b.date.localeCompare(a.date));
