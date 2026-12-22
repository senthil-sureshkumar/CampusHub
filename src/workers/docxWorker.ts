import mammoth from 'mammoth';

// Simplified HTML Table parser that works inside a Web Worker (no DOMParser)
function parseTableHtmlWorker(html: string): string[][] {
  const rowMatches = html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  const rows: string[][] = [];
  for (const rowMatch of rowMatches) {
    const cellMatches = rowMatch[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi);
    const cells: string[] = [];
    for (const cell of cellMatches) {
      const text = cell[1]
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&nbsp;/g, ' ')
        .trim();
      cells.push(text);
    }
    if (cells.some((c) => c !== '')) rows.push(cells);
  }
  return rows;
}

function parseParagraphHtmlWorker(html: string): string[][] {
  const pMatches = html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi);
  const rows: string[][] = [];
  for (const p of pMatches) {
    const text = p[1]
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .trim();
    if (!text) continue;

    const cells = text.split(/\s{2,}|\t/).map(c => c.trim()).filter(Boolean);
    if (cells.length > 0) rows.push(cells);
  }
  return rows;
}

self.onmessage = async (e: MessageEvent) => {
  try {
    const { arrayBuffer } = e.data;
    
    // Process mammoth
    const result = await mammoth.convertToHtml({ arrayBuffer });
    const html = result.value;

    let allRows: string[][] = [];
    const hasTable = /<table/i.test(html);
    
    // Add artificial yields to ensure we don't block the worker completely either
    // (though blocking a worker is totally fine as it doesn't freeze the main UI)
    
    if (hasTable) {
      allRows = parseTableHtmlWorker(html);
    }

    if (allRows.length < 2) {
      const paraRows = parseParagraphHtmlWorker(html);
      if (paraRows && paraRows.length >= 2) {
        allRows = paraRows;
      }
    }

    if (allRows.length < 1) {
      throw new Error(`The document appears to be empty or has an unrecognisable layout.`);
    }

    self.postMessage({ success: true, allRows });
  } catch (err) {
    self.postMessage({ success: false, error: (err instanceof Error && err.message) || "Unknown error processing DOCX" });
  }
};
