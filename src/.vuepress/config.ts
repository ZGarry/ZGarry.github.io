import { defineUserConfig } from "vuepress";
import { load } from "cheerio";
import theme from "./theme.js";

export default defineUserConfig({
  base: "/",

  lang: "zh-CN",
  title: "入川为王",
  description: "入川为王的个人博客，记录长期思考、职场观察和生活复盘。",

  theme,

  plugins: [{
    name: "blog-search",
    async onPrepared(app) {
      const posts = app.pages
        .filter(({ filePathRelative, frontmatter }) =>
          filePathRelative?.startsWith("posts/") && frontmatter.article !== false &&
          !frontmatter.draft && !filePathRelative.endsWith("/README.md"))
        .map(({ path, title, contentRendered }) => {
          const $ = load(contentRendered, null, false);
          $("script, style, .header-anchor, h1:first-child").remove();
          $("br, p, li, h2, h3, td").after(" ");
          return { path, title, body: $.root().text().replace(/\s+/g, " ").trim() };
        });
      await app.writeTemp("blog-search.json", JSON.stringify(posts));
    },
  }],

  shouldPrefetch: false,
});
