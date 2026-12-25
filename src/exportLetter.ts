import type { Letter } from "./data";
export type Format = "PDF" | "PNG" | "JPG";
const wine = "#9e263d",
  ink = "#49242c",
  paper = "#fffaf1";
const width = 1200,
  height = 1800,
  inner = 936;
async function image(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
function lines(ctx: CanvasRenderingContext2D, text: string) {
  const result: string[] = [];
  const segmenter = new Intl.Segmenter("es", { granularity: "grapheme" });
  for (const paragraph of text.replaceAll("\r", "").split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      if (!word) continue;
      const candidate = line ? line + " " + word : word;
      if (ctx.measureText(candidate).width <= inner) {
        line = candidate;
        continue;
      }
      if (line) result.push(line);
      line = "";
      for (const { segment } of segmenter.segment(word)) {
        if (line && ctx.measureText(line + segment).width > inner) {
          result.push(line);
          line = "";
        }
        line += segment;
      }
    }
    result.push(line);
  }
  return result;
}
function encode(canvas: HTMLCanvasElement, format: Format) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("image"))),
      format === "PNG" ? "image/png" : "image/jpeg",
      0.96,
    ),
  );
}
export async function downloadLetter(
  l: Letter,
  format: Format,
  src?: string,
  svg?: SVGSVGElement | null,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const photo = src ? await image(src) : null;
  let icon: HTMLImageElement | undefined;
  if (svg) {
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.setAttribute("stroke", wine);
    copy.setAttribute("width", "144");
    copy.setAttribute("height", "144");
    icon = await image(
      "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(new XMLSerializer().serializeToString(copy)),
    );
  }
  const titleFont = "bold 68px Georgia, serif",
    bodyFont = "44px Georgia, serif";
  ctx.font = titleFont;
  const title = lines(ctx, l.title);
  ctx.font = bodyFont;
  const body = lines(ctx, l.body);
  const date = new Date(l.created).toLocaleDateString("es-CL", {
    dateStyle: "long",
    timeZone: "America/Santiago",
  });
  const pages: { start: number; rows: string[]; picture: number }[] = [];
  let n = 0;
  while (n < body.length) {
    const start = pages.length ? 260 : 410 + title.length * 82;
    const count = Math.max(1, Math.floor((1610 - start) / 64) + 1);
    const rows = body.slice(n, n + count);
    pages.push({ start, rows, picture: 0 });
    n += rows.length;
  }
  if (photo) {
    let last = pages[pages.length - 1];
    let top = last.start + last.rows.length * 64 + 12;
    if (1630 - top < 410) {
      last = { start: 260, rows: [], picture: 0 };
      pages.push(last);
      top = 260;
    }
    last.picture = top;
  }
  const pdf =
    format === "PDF"
      ? await (await import("pdf-lib")).PDFDocument.create()
      : null;
  pdf?.setTitle(l.title);
  const images: Record<string, Uint8Array> = {};
  const base =
    "GetAWish-" +
      l.title
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .slice(0, 54)
        .replace(/-+$/, "")
        .replace(/^-+/, "")
        .trim() || "GetAWish";
  let output: Blob | undefined;
  let ext = format.toLowerCase();
  for (const [i, page] of pages.entries()) {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#c37770";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(46, 46, 1108, 1708, 43);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(58, 58, 1084, 1684, 35);
    ctx.stroke();
    ctx.fillStyle = wine;
    ctx.textAlign = "center";
    ctx.font = "42px Georgia, serif";
    for (const x of [100, 1100])
      for (const y of [116, 1718]) ctx.fillText("✦", x, y);
    if (!i) {
      if (icon) ctx.drawImage(icon, 556, 100, 88, 88);
      else {
        ctx.font = "76px sans-serif";
        ctx.fillText(l.icon, 600, 172);
      }
      ctx.font = "bold 26px Georgia, serif";
      ctx.fillText(date.toLocaleUpperCase("es"), 600, 242);
      ctx.font = titleFont;
      title.forEach((t, j) => ctx.fillText(t, 600, 338 + j * 82, inner));
    } else {
      ctx.font = "italic 36px Georgia, serif";
      ctx.fillText(l.title, 600, 165, inner);
    }
    ctx.fillStyle = ink;
    ctx.font = bodyFont;
    ctx.textAlign = "left";
    page.rows.forEach((line, j) =>
      ctx.fillText(line, 132, page.start + j * 64, inner),
    );
    if (photo && page.picture) {
      const scale = Math.min(
        (inner - 18) / photo.naturalWidth,
        (1630 - page.picture) / photo.naturalHeight,
      );
      const w = photo.naturalWidth * scale,
        h = photo.naturalHeight * scale;
      const y = (page.picture + 1630 - h) / 2;
      ctx.strokeStyle = "#e2aca0";
      ctx.lineWidth = 2;
      ctx.strokeRect(592 - w / 2, y - 8, w + 16, h + 16);
      ctx.drawImage(photo, 600 - w / 2, y, w, h);
    }
    ctx.fillStyle = wine;
    ctx.textAlign = "center";
    ctx.font = "italic 31px Georgia, serif";
    ctx.fillText(
      "♥  GetAWish" +
        (pages.length > 1 ? "   ·   " + (i + 1) + " / " + pages.length : ""),
      600,
      1700,
    );
    const blob = await encode(canvas, format);
    if (pdf) {
      const jpg = await pdf.embedJpg(await blob.arrayBuffer());
      pdf
        .addPage([288, 432])
        .drawImage(jpg, { x: 0, y: 0, width: 288, height: 432 });
    } else if (pages.length === 1) output = blob;
    else
      images[base + "-" + String(i + 1).padStart(3, "0") + "." + ext] =
        new Uint8Array(await blob.arrayBuffer());
  }
  if (pdf)
    output = new Blob([new Uint8Array(await pdf.save())], {
      type: "application/pdf",
    });
  else if (!output) {
    const { zipSync } = await import("fflate");
    output = new Blob([new Uint8Array(zipSync(images, { level: 0 }))], {
      type: "application/zip",
    });
    ext = "zip";
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(output);
  link.download = base + "." + ext;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
