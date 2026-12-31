import MarkdownIt from "markdown-it";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
const root =
  "https://github.com/microsoft/generative-ai-for-beginners/blob/main/";
for (const file of readdirSync("dist/ms").filter((f) => /^\d\d-/.test(f))) {
  const dir = file.slice(0, -3),
    md = new MarkdownIt();
  for (const kind of ["image", "link_open"]) {
    const render = md.renderer.rules[kind];
    md.renderer.rules[kind] = (tokens, i, opt, env, self) => {
      const token = tokens[i],
        attr = kind === "image" ? "src" : "href",
        url = token.attrGet(attr);
      if (kind === "image") token.attrSet("loading", "lazy");
      else {
        token.attrSet("target", "_blank");
        token.attrSet("rel", "noopener noreferrer");
      }
      if (url && !url.startsWith("#"))
        token.attrSet(
          attr,
          new URL(
            url,
            (kind === "image"
              ? root
                  .replace("github.com", "raw.githubusercontent.com")
                  .replace("/blob/", "/")
              : root) +
              dir +
              "/",
          ).href,
        );
      return render
        ? render(tokens, i, opt, env, self)
        : self.renderToken(tokens, i, opt);
    };
  }
  for (const mn of [false, true]) {
    const source = mn
      ? "dist/mn/" + dir.slice(0, 2) + ".md"
      : "dist/ms/" + file;
    if (mn && !existsSync(source)) continue;
    writeFileSync(
      source.replace(/[^/]+$/, dir.slice(0, 2) + ".html"),
      `<!doctype html><html lang="${mn ? "mn" : "en"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${dir}</title><style>body{margin:auto;padding:5%;max-width:800px;font:17px/1.7 system-ui;color:#172033;overflow-wrap:anywhere}h1,h2,h3{line-height:1.25}h1{font-size:1.65em}img{max-width:100%}pre,table{display:block;overflow:auto;background:#f2f5fa;padding:12px;border-radius:10px}td,th{padding:8px;border-bottom:1px solid #ced5df}a{color:#1554ad}</style><a target="_blank" rel="noopener" href="${root + dir}/README.md">Microsoft · GitHub ↗</a>${md.render(readFileSync(source, "utf8"))}<a href="/ms/LICENSE.md">© Microsoft Corporation · MIT</a></html>`,
    );
  }
}
