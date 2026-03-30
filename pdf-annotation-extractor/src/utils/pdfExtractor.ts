import { PDFDocument, PDFDict, PDFName, PDFString, PDFArray, PDFNumber, PDFRef } from 'pdf-lib';
import { Annotation, AnnotationType } from '../types/annotation';

function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

function getTypeFromSubtype(subtype: string): AnnotationType {
  const typeMap: Record<string, AnnotationType> = {
    Highlight: 'highlight',
    Comment: 'comment',
    Text: 'text',
    Stamp: 'stamp',
    FreeText: 'text',
    Underline: 'highlight',
    StrikeOut: 'highlight',
  };
  return typeMap[subtype] || 'other';
}

function toNumber(value: unknown, context: PDFDocument['context'], defaultVal: number = 0): number {
  if (typeof value === 'number') return value;
  if (value instanceof PDFNumber) return value.asNumber();
  if (value instanceof PDFRef) {
    const dereferenced = context.lookup(value);
    if (dereferenced instanceof PDFNumber) return dereferenced.asNumber();
  }
  return defaultVal;
}

function decodePdfString(pdfString: PDFString): string {
  const bytes = pdfString.asBytes();

  // Try multiple encodings and pick the best result
  const encodings = ['utf-8', 'utf-16le', 'utf-16be', 'windows-1252', 'gbk', 'gb18030', 'big5', 'iso-8859-1'];

  let bestResult = '';
  let bestScore = 0;

  for (const encoding of encodings) {
    try {
      const decoded = new TextDecoder(encoding).decode(bytes);

      // Score the result - prefer results with more valid-looking characters
      let score = 0;
      for (const char of decoded) {
        const code = char.charCodeAt(0);
        // Count printable characters, Chinese characters, common punctuation
        if ((code >= 0x20 && code <= 0x7E) || // printable ASCII
            (code >= 0x4E00 && code <= 0x9FFF) || // CJK Unified Ideographs
            (code >= 0x3000 && code <= 0x303F) || // CJK Symbols
            (code >= 0xFF00 && code <= 0xFFEF) || // Fullwidth forms
            ' \n\r\t'.includes(char)) {
          score++;
        }
      }

      // Penalize if contains many replacement characters
      const replacementCount = (decoded.match(/\uFFFD/g) || []).length;
      score -= replacementCount * 2;

      // Penalize if result is empty or too short
      if (decoded.trim().length === 0) score = -100;

      if (score > bestScore) {
        bestScore = score;
        bestResult = decoded;
      }
    } catch { /* encoding not supported */ }
  }

  // If best result still looks bad (very low score), show as-is
  if (bestScore < bytes.length * 0.3 && bytes.length > 0) {
    // Try showing as hex for debugging, or just return raw string
    return bestResult || pdfString.asString();
  }

  return bestResult || pdfString.asString();
}

function toString(value: unknown, context: PDFDocument['context']): string {
  if (value instanceof PDFString) return decodePdfString(value);
  if (value instanceof PDFRef) {
    const dereferenced = context.lookup(value);
    if (dereferenced instanceof PDFString) return decodePdfString(dereferenced);
  }
  return '';
}

export async function extractAnnotations(file: File): Promise<Annotation[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

  const annotations: Annotation[] = [];
  const pages = pdfDoc.getPages();

  for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
    const page = pages[pageIndex];
    const annots = page.node.get(PDFName.of('Annots'));

    if (!annots || !(annots instanceof PDFArray)) continue;

    for (let i = 0; i < annots.size(); i++) {
      const annotRef = annots.get(i);
      const annot = pdfDoc.context.lookup(annotRef);
      if (!(annot instanceof PDFDict)) continue;

      const subtype = annot.get(PDFName.of('Subtype'));
      if (!subtype) continue;

      const subtypeName = subtype.toString().replace(/^\//, '');
      const type = getTypeFromSubtype(subtypeName);

      const contents = annot.get(PDFName.of('Contents'));
      const content = toString(contents, pdfDoc.context);

      const authorObj = annot.get(PDFName.of('T'));
      const author = authorObj ? toString(authorObj, pdfDoc.context) : undefined;

      const creationDateObj = annot.get(PDFName.of('CreationDate'));
      const createdAt = creationDateObj ? toString(creationDateObj, pdfDoc.context) : undefined;

      const rect = annot.get(PDFName.of('Rect'));
      let position = { x: 0, y: 0 };
      if (rect instanceof PDFArray && rect.size() >= 2) {
        const x = toNumber(rect.get(0), pdfDoc.context);
        const y = toNumber(rect.get(1), pdfDoc.context);
        position = { x, y };
      }

      const colorObj = annot.get(PDFName.of('C'));
      let color: string | undefined;
      if (colorObj instanceof PDFArray && colorObj.size() >= 3) {
        const r = toNumber(colorObj.get(0), pdfDoc.context);
        const g = toNumber(colorObj.get(1), pdfDoc.context);
        const b = toNumber(colorObj.get(2), pdfDoc.context);
        const toHex = (n: number) => Math.round(n * 255).toString(16).padStart(2, '0');
        color = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
      }

      annotations.push({
        id: generateId(),
        type,
        page: pageIndex + 1,
        content: content || '[无内容]',
        author: author || undefined,
        createdAt: createdAt || undefined,
        position,
        color,
      });
    }
  }

  return annotations;
}