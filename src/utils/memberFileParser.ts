import mammoth from 'mammoth';

// ─── Column Schemas ───────────────────────────────────────────────────────────

export const STUDENT_REQUIRED_COLUMNS = [
  'member no',
  'student id',
  'student name',
  'mobile no',
  'join date',
  'paid date',
  'end date',
] as const;

export const FACULTY_REQUIRED_COLUMNS = [
  'member no',
  'staff id',
  'staff name',
  'mobile no',
  'join date',
  'paid date',
  'end date',
] as const;

export const SCOPE_REQUIRED_COLUMNS = [
  'strategist',
  'captain',
  'organizer',
  'propagator',
  'executor',
] as const;

export const MAGIC_REQUIRED_COLUMNS = [
  'mastermind',
  'advocate',
  'guide',
  'influencer',
  'communicator',
] as const;

export type MemberType = 'student' | 'faculty' | 'scope' | 'magic';

// ─── Public Types ─────────────────────────────────────────────────────────────

export interface ParseSuccess {
  valid: true;
  rows: Record<string, string>[];
  detectedColumns: string[];
  count: number;
}

export interface ParseFailure {
  valid: false;
  error: string;
}

export type ParseResult = ParseSuccess | ParseFailure;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalise(raw: string): string {
  return raw.toLowerCase().trim().replace(/\.\s*/g, '').replace(/\s+/g, ' ');
}

function requiredColumns(type: MemberType): readonly string[] {
  if (type === 'student') return STUDENT_REQUIRED_COLUMNS;
  if (type === 'faculty') return FACULTY_REQUIRED_COLUMNS;
  if (type === 'scope') return SCOPE_REQUIRED_COLUMNS;
  return MAGIC_REQUIRED_COLUMNS;
}

function mismatchError(type: MemberType): string {
  if (type === 'student') return 'The upload file does not contain the Student Data';
  if (type === 'faculty') return 'The upload file does not contain the Staff Data';
  if (type === 'scope') return 'The upload file does not contain the SCOPE Data';
  return 'The upload file does not contain the MAGIC Data';
}

function validateColumns(
  detectedNormalised: string[],
  type: MemberType
): string | null {
  const required = requiredColumns(type);
  const missing = required.filter(
    (col) => !detectedNormalised.some((d) => d === col || d.includes(col))
  );
  if (missing.length > 0) {
    return mismatchError(type);
  }
  return null;
}

// ─── DOCX Table Parser ────────────────────────────────────────────────────────

function parseTableHtml(html: string): string[][] {
  if (typeof window !== 'undefined' && window.DOMParser) {
    const parser = new window.DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const rows: string[][] = [];

    doc.querySelectorAll('tr').forEach((tr) => {
      const cells: string[] = [];
      tr.querySelectorAll('th, td').forEach((td) => {
        cells.push(td.textContent?.trim() ?? '');
      });
      if (cells.some((c) => c !== '')) rows.push(cells);
    });
    return rows;
  }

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

function parseParagraphHtml(html: string): string[][] | null {
  const lines: string[] = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return null;

  return lines.map((line) => line.split('\t').map((c) => c.trim()));
}

// ─── Main Entry Point ─────────────────────────────────────────────────────────

export async function extractDocxRowsRaw(file: File): Promise<string[][]> {
  let html: string;
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToHtml({ arrayBuffer });
    html = result.value;
  } catch (err) {
    throw new Error(`Could not read "${file.name}". Please ensure it is a valid Word document.`, { cause: err });
  }

  let allRows: string[][] = [];
  const hasTable = /<table/i.test(html);
  if (hasTable) {
    allRows = parseTableHtml(html);
  }

  if (allRows.length < 2) {
    const paraRows = parseParagraphHtml(html);
    if (paraRows && paraRows.length >= 2) {
      allRows = paraRows;
    }
  }

  if (allRows.length < 1) {
    throw new Error(`"${file.name}" appears to be empty or has an unrecognisable layout.`);
  }
  
  return allRows;
}

export async function parseMemberFile(
  file: File,
  type: MemberType
): Promise<ParseResult> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  const ACCEPTED_EXTENSIONS = ['doc', 'docx'];
  const ACCEPTED_MIME_TYPES = [
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  if (
    !ACCEPTED_EXTENSIONS.includes(ext ?? '') &&
    !ACCEPTED_MIME_TYPES.includes(file.type)
  ) {
    return {
      valid: false,
      error: `Unsupported file type "${file.name}". Please upload a .doc or .docx file.`,
    };
  }

  let allRows: string[][];
  try {
    const arrayBuffer = await file.arrayBuffer();
    allRows = await new Promise<string[][]>((resolve, reject) => {
      const worker = new Worker(new URL('../workers/docxWorker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e) => {
        if (e.data.success) {
          resolve(e.data.allRows);
        } else {
          reject(new Error(e.data.error));
        }
        worker.terminate();
      };
      worker.onerror = (e) => {
        reject(new Error(e.message));
        worker.terminate();
      };
      worker.postMessage({ arrayBuffer }, [arrayBuffer]);
    });
  } catch (err) {
    return {
      valid: false,
      error: (err instanceof Error && err.message) || `Could not read "${file.name}". Please ensure it is a valid Word document.`,
    };
  }

  const COLUMN_KEYWORDS = [
    'name', 'id', 'member', 'mobile', 'date', 'dept', 'college', 'no',
    'staff', 'student', 'strategist', 'captain', 'organizer', 'propagator', 'executor',
    'mastermind', 'advocate', 'guide', 'influencer', 'communicator'
  ];

  let headerRowIndex = 0;
  for (let i = 0; i < Math.min(allRows.length, 5); i++) {
    const row = allRows[i];
    const matches = row.filter((cell) =>
      COLUMN_KEYWORDS.some((kw) => cell.toLowerCase().includes(kw))
    );
    if (matches.length >= 3) {
      headerRowIndex = i;
      break;
    }
  }

  const rawHeaders = allRows[headerRowIndex];
  const normHeaders = rawHeaders.map(normalise);

  const validationError = validateColumns(normHeaders, type);
  if (validationError) {
    return { valid: false, error: validationError };
  }

  const dataRows = allRows.slice(headerRowIndex + 1);
  const records: Record<string, string>[] = dataRows
    .filter((row) => row.some((cell) => cell.trim() !== ''))
    .map((row) => {
      const record: Record<string, string> = {};
      rawHeaders.forEach((header, idx) => {
        record[header] = row[idx] ?? '';
      });
      return record;
    });

  return {
    valid: true,
    rows: records,
    detectedColumns: rawHeaders,
    count: records.length,
  };
}
