/** Reads a .docx in the browser and returns plain text lines. Bold text is wrapped in ** so the parser can use it. */
const LETTERS = "ABCDEF";

export async function docxToText(buf: ArrayBuffer): Promise<string> {
  const mammoth = (await import("mammoth/mammoth.browser")).default;
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buf });
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const out: string[] = [];

  const inline = (node: Node, skipLists = false): string => {
    let s = "";
    node.childNodes.forEach((c) => {
      if (c.nodeType === Node.TEXT_NODE) s += c.textContent ?? "";
      else if (c.nodeType === Node.ELEMENT_NODE) {
        const el = c as HTMLElement, tag = el.tagName.toLowerCase();
        if (skipLists && (tag === "ol" || tag === "ul")) return;
        if (tag === "br") s += "\n";
        else if (tag === "strong" || tag === "b") { const t = inline(el, skipLists); s += t.trim() ? `**${t}**` : t; }
        else s += inline(el, skipLists);
      }
    });
    return s.replace(/\*\*\s*\*\*/g, "");
  };

  // Word keeps list numbering outside the text, so rebuild it: top-level lists become "1." and nested ones "A.".
  const walkList = (list: HTMLElement, depth: number) => {
    let n = 0;
    Array.from(list.children).forEach((li) => {
      if (li.tagName.toLowerCase() !== "li") return;
      const text = inline(li, true).trim();
      const prefix = depth === 0 ? (list.tagName.toLowerCase() === "ol" ? `${++n}. ` : "") : `${LETTERS[n++] ?? "?"}. `;
      if (text) out.push(prefix + text);
      Array.from(li.children).forEach((c) => {
        const t = c.tagName.toLowerCase();
        if (t === "ol" || t === "ul") walkList(c as HTMLElement, depth + 1);
      });
    });
  };

  doc.body.childNodes.forEach((n) => {
    if (n.nodeType !== Node.ELEMENT_NODE) return;
    const el = n as HTMLElement, tag = el.tagName.toLowerCase();
    if (tag === "ol" || tag === "ul") walkList(el, 0);
    else if (tag === "table") el.querySelectorAll("tr").forEach((tr) => out.push(Array.from(tr.children).map((c) => inline(c).trim()).join("  ")));
    else inline(el).split("\n").forEach((l) => out.push(l.trim()));
    if (tag !== "ol" && tag !== "ul") out.push("");
  });
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}
