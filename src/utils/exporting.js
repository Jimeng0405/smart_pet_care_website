// CSV download and print (the browser's "Save as PDF") for any table or chart on a page.

function cell(value) {
  if (value === null || value === undefined) return '';
  const text = Array.isArray(value) ? value.join('; ') : typeof value === 'object' ? JSON.stringify(value) : String(value);
  // quote everything that could break a column , and stop spreadsheet formulas (=cmd...)
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) || safe !== text ? `"${safe.replace(/"/g, '""')}"` : safe;
}

// columns : [{ title , key , value?(row) }]
export function downloadCsv(filename, columns, rows) {
  const lines = [columns.map((c) => cell(c.title)).join(',')];
  for (const row of rows) {
    lines.push(columns.map((c) => cell(c.value ? c.value(row) : row[c.key])).join(','));
  }
  // BOM : Excel opens UTF-8 (Chinese / Malay text) correctly
  const blob = new Blob(['﻿', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// prints only the element with this id (the rest of the page is hidden by .printing CSS)
export function printSection(elementId) {
  const target = elementId ? document.getElementById(elementId) : null;
  if (target) target.classList.add('print-target');
  document.body.classList.add(target ? 'printing-one' : 'printing');
  const done = () => {
    document.body.classList.remove('printing', 'printing-one');
    if (target) target.classList.remove('print-target');
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  window.print();
}
