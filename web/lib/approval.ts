// Единый список для панели и чата.
export const NEEDS_APPROVAL: readonly string[] = [
  "receive_stock",
  "issue_stock",
  "transfer_stock",
  "inventory_stock",
];
export const OPERATION_LABELS: Record<string, string> = {
  receive_stock: "Приход",
  issue_stock: "Отпуск в объект",
  transfer_stock: "Перемещение",
  inventory_stock: "Инвентаризация",
};
