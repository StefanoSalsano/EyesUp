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
    <div className="overflow-auto rounded-lg border border-gray-200">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-3 py-2 text-left font-semibold">Key</th>
            {columns.map((c, ci) => (
              <th key={ci} className="px-3 py-2 text-left font-semibold">
                {c}
              </th>
            ))}
            {extras.map((ex) => (
              <th key={ex.key} className="px-3 py-2 text-left font-semibold">
                {ex.label || ex.key}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((r: PickerRow, ri) => (
            <tr key={r.key} className="border-t">
              <td className="px-3 py-2 font-mono text-xs">{r.key}</td>

              {columns.map((_, ci) => (
                <td key={ci} className="px-3 py-2">
                  <input
                    className="h-10 w-full rounded-lg border border-gray-300 px-3 py-2"
                    value={(r.cols?.[ci] ?? '') as string}
                    onChange={(e) => onChangeCol(ri, ci, e.target.value)}
                  />
                </td>
              ))}

              {extras.map((ex: PickerExtra) => (
                <td key={ex.key} className="px-3 py-2">
                  <input
                    className="h-10 w-full rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-50"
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
  );
}
