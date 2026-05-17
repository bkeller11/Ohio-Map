import type { ZipDemographics } from '@/types';

/** Build a CSV string from a list of ZIP demographic records. */
export function zipsToCsv(rows: ZipDemographics[]): string {
  const headers: (keyof ZipDemographics)[] = [
    'zip',
    'countyName',
    'countyFips',
    'population',
    'populationDensity',
    'medianAge',
    'avgIncome',
    'medianIncome',
    'pctWhite',
    'pctBlack',
    'pctHispanic',
    'pctAsian',
    'pctNative',
    'pctMultiracial',
    'pctOther',
    'landAreaSqMi',
  ];
  const escape = (v: unknown) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = headers.join(',');
  const body = rows
    .map((r) => headers.map((h) => escape(r[h])).join(','))
    .join('\n');
  return `${head}\n${body}\n`;
}

/** Trigger a browser download for the given text content. */
export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Defer revoke so Safari has time to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
