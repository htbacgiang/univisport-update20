export interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

// Decode HTML entities (kể cả bị escape kép như &amp;amp;) để hiển thị text mục lục đúng
export function decodeHtmlEntities(input: string): string {
  let prev = "";
  let out = input;
  for (let i = 0; i < 3 && out !== prev; i++) {
    prev = out;
    out = out.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, ent: string) => {
      if (ent[0] === "#") {
        const code =
          ent[1] === "x" || ent[1] === "X"
            ? parseInt(ent.slice(2), 16)
            : parseInt(ent.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      const v = NAMED_ENTITIES[ent.toLowerCase()];
      return v !== undefined ? v : m;
    });
  }
  return out;
}

export function parseToc(html: string): { headings: HeadingItem[]; content: string } {
  if (!html) return { headings: [], content: "" };

  const headings: HeadingItem[] = [];
  const idCounts: Record<string, number> = {};

  // Regex to find h1, h2, h3, h4, h5, h6 tags
  const headingRegex = /<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;

  const modifiedHtml = html.replace(headingRegex, (match, levelStr, attrs, innerHtml) => {
    const level = parseInt(levelStr, 10);
    
    // Strip HTML tags from innerHtml to get plain text
    const plainText = innerHtml.replace(/<[^>]+>/g, "").trim();
    if (!plainText) return match; // skip empty headings

    // Check if there's already an id attribute in attrs
    let id = "";
    const idMatch = attrs.match(/id\s*=\s*['"]([^'"]*)['"]/i);
    if (idMatch) {
      id = idMatch[1];
    } else {
      // Generate unique slug
      let slug = plainText
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // remove accents
        .replace(/đ/g, "d")
        .replace(/Đ/g, "d")
        .replace(/[^a-z0-9\s-]/g, "") // remove special chars
        .trim()
        .replace(/\s+/g, "-");
      
      if (!slug) slug = `heading-${level}`;
      
      // Ensure uniqueness
      if (idCounts[slug] !== undefined) {
        idCounts[slug]++;
        slug = `${slug}-${idCounts[slug]}`;
      } else {
        idCounts[slug] = 0;
      }
      id = slug;
    }

    headings.push({ id, text: decodeHtmlEntities(plainText).replace(/\s+/g, " ").trim(), level });

    // If id attribute already exists, return original match
    if (idMatch) {
      return match;
    } else {
      // Add id attribute to the heading tag
      return `<h${level} id="${id}"${attrs}>${innerHtml}</h${level}>`;
    }
  });

  return { headings, content: modifiedHtml };
}
