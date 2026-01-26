import React from 'react';

type ExtraType = 'string' | 'number';
type PickerExtra = { key: 'extra1' | 'extra2'; label: string; type: ExtraType };

type PickerRow = {
  key: string;
  cols: string[];
  extras?: {
    extra1?: string | number;
    extra2?: string | number;
  };
};

type RowsTableProps = {
  columns: string[];
  extras: PickerExtra[];
  rows: PickerRow[];

  bcvaDisableExtras?: boolean;

  onChangeCol: (rowIndex: number, colIndex: number, value: string) => void;
  onChangeExtra: (rowIndex: number, extraKey: 'extra1' | 'extra2', value: string) => void;
};

export function RowsTable({
  columns,
  extras,
  rows,
  bcvaDisableExtras,
  onChangeCol,
  onChangeExtra,
}: RowsTableProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-gray-100 shadow-inner dark:border-gray-800">
      <div className="max-h-[500px] overflow-auto">
        <table className="min-w-full border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-10 bg-gray-50/95 backdrop-blur-sm dark:bg-gray-900/95">
            <tr>
              <th className="border-b px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-400">
                Key
              </th>
              {columns.map((c, ci) => (
                <th key={ci} className="border-b px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-400">
                  {c}
                </th>
              ))}
              {extras.map((ex) => (
                <th key={ex.key} className="border-b px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-400">
                  {ex.label || ex.key}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-50 bg-white dark:divide-gray-800 dark:bg-transparent">
            {rows.map((r: PickerRow, ri) => (
              <tr key={r.key} className="transition-colors hover:bg-gray-50/50 dark:hover:bg-white/5">
                <td className="px-4 py-3 font-mono text-xs text-gray-400">{r.key}</td>

                {columns.map((_, ci) => (
                  <td key={ci} className="px-3 py-2">
                    <input
                      className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-9 w-full rounded-lg border border-gray-200 bg-transparent px-3 py-1 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
                      value={(r.cols?.[ci] ?? '') as string}
                      onChange={(e) => onChangeCol(ri, ci, e.target.value)}
                    />
                  </td>
                ))}

                {extras.map((ex: PickerExtra) => (
                  <td key={ex.key} className="px-3 py-2">
                    <input
                      className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-9 w-full rounded-lg border border-gray-200 bg-transparent px-3 py-1 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden disabled:bg-gray-50/50 disabled:text-gray-400 dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
                      disabled={!!bcvaDisableExtras}
                      value={
                        ex.type === 'number'
                          ? String((r.extras)?.[ex.key] ?? 0)
                          : String((r.extras)?.[ex.key] ?? '')
                      }
                      onChange={(e) => onChangeExtra(ri, ex.key, e.target.value)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
