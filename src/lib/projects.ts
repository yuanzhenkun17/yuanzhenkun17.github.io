import type { ArticleFrontmatter } from "./articles";

type MarkdownProject = {
  url?: string;
  frontmatter: ArticleFrontmatter;
};

const modules = import.meta.glob<MarkdownProject>("../pages/projects/*.md", {
  eager: true,
});

export const projects = Object.entries(modules)
  .map(([file, project]) => ({
    ...project.frontmatter,
    url:
      project.url ??
      `/projects/${file.split("/").at(-1)?.replace(/\.md$/, "") ?? ""}/`,
  }))
  .filter((project) => !project.draft)
  .sort((a, b) => b.date.localeCompare(a.date));
