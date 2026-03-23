import { CsvCard } from '../types';

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQ = !inQ;
    } else if (ch === ',' && !inQ) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

export function parseCsv(text: string): CsvCard[] {
  const lines = text.trim().split(/\r?\n/);
  const headers = parseCsvLine(lines[0]);
  return lines
    .slice(1)
    .map(line => {
      const vals = parseCsvLine(line);
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = (vals[i] || '').replace(/^"|"$/g, '').trim();
      });
      return obj as CsvCard;
    })
    .filter(r => r.card_name);
}

export function cleanCardName(name: string): string {
  return name
    .replace(/\s*Review:.*$/i, '')
    .replace(/\s*:.*$/, '')
    .trim();
}

export function isTrue(v: string | boolean | undefined): boolean {
  return v === 'True' || v === true || v === '1';
}

export function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function formatFee(fee: string): string {
  if (!fee || fee === '0' || fee === '0.0') return 'No annual fee';
  return `$${parseFloat(fee).toFixed(0)}/yr`;
}

export function formatFeeDisplay(fee: string): string {
  if (!fee || fee === '0' || fee === '0.0') return 'No Annual Fee';
  return `$${parseFloat(fee).toFixed(0)}`;
}
