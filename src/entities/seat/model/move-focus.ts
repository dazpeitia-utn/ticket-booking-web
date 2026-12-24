export type SeatPosition = { row: number; column: number };

/**
 * Where a key moves the focus in a grid whose rows have the given lengths. Returns null for keys
 * that do not move it.
 */
export function moveFocus(
  { row, column }: SeatPosition,
  key: string,
  withControl: boolean,
  rowLengths: number[],
): SeatPosition | null {
  const lastRow = rowLengths.length - 1;
  const lastColumn = (index: number) => (rowLengths[index] ?? 1) - 1;
  const inRow = (index: number): SeatPosition => ({
    row: index,
    column: Math.min(column, lastColumn(index)),
  });

  switch (key) {
    case 'ArrowLeft':
      return { row, column: Math.max(0, column - 1) };
    case 'ArrowRight':
      return { row, column: Math.min(lastColumn(row), column + 1) };
    case 'ArrowUp':
      return inRow(Math.max(0, row - 1));
    case 'ArrowDown':
      return inRow(Math.min(lastRow, row + 1));
    case 'Home':
      return { row: withControl ? 0 : row, column: 0 };
    case 'End': {
      const target = withControl ? lastRow : row;
      return { row: target, column: lastColumn(target) };
    }
    default:
      return null;
  }
}
