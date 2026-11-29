import type { ArticleFrontmatter } from "./articles";

export const projectGroups = [
  { slug: "personal", title: "个人项目", icon: "/images/projects/personal.svg" },
  { slug: "unisound", title: "云知声", icon: "/images/projects/unisound.png" },
  { slug: "openbayes", title: "openbayes", icon: "/images/projects/openbayes.png" },
] as const;

type ProjectFrontmatter = ArticleFrontmatter & {
  group?: (typeof projectGroups)[number]["slug"];
};

type MarkdownProject = {
  url?: string;
  frontmatter: ProjectFrontmatter;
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
