import { build } from "esbuild";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const { outputFiles } = await build({
  entryPoints: ["src/main.tsx"],
  bundle: true,
  write: false,
  minify: true,
  loader: { ".css": "empty" },
  define: {
    "import.meta.env": '{"DEV":true}',
    "process.env.NODE_ENV": '"production"',
  },
});
const css = readFileSync(
  "dist/assets/" + readdirSync("dist/assets").find((s) => s.endsWith(".css")),
  "utf8",
);
writeFileSync(
  "demo.html",
  readFileSync("index.html", "utf8")
    .replace("</head>", () => "<style>" + css + "</style></head>")
    .replace(
      /<script.*<\/script>/,
      () =>
        "<script>" +
        outputFiles[0].text.replaceAll("</script", "<\\/script") +
        "</script>",
    ),
);
