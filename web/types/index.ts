export interface Material {
  id: number;
  name: string;
  unit: string;
  minimum: number;
  total: number;
}
export interface Warehouse {
  id: number;
  name: string;
}
export interface Reference {
  warehouses: Warehouse[];
  units: string[];
  rules: string;
}
export interface MaterialCard extends Omit<Material, "total"> {
  balances: (Warehouse & { quantity: number })[];
  movements: {
    id: number;
    warehouse_id: number;
    kind: string;
    delta: number;
    note: string;
    created_at: string;
  }[];
}
export interface SupplyItem {
  id: number;
  name: string;
  unit: string;
  quantity: number;
  minimum: number;
  deficit: number;
  supply: number;
}
export interface SupplyResult {
  items: SupplyItem[];
  formula: string;
}
export interface ToolResult {
  isError?: boolean;
  content?: { type: string; text?: string }[];
  structuredContent?: Record<string, unknown>;
}
export interface FormState {
  error?: string;
  success?: string;
}
