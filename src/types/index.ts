export type Role = "ADMIN" | "AUDITOR" | "TECHNICIAN";

export interface User {
  username: string;
  role: Role;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface PalletSummary {
  id: number;
  pallet_number: string;
  product_name: string;
  quantity: number;
}

export interface WarehouseLocation {
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  occupied: boolean;
  pallet: PalletSummary | null;
}

export interface PalletDetail {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  status: "IN_STOCK" | "UNLOADED";
  location: string | null;
  loaded_at: string;
  loaded_by: string;
  unloaded_at: string | null;
  unloaded_by: string | null;
}

export type ShuttleStatus = "IDLE" | "MOVING" | "CHARGING" | "FAULT";

export interface Shuttle {
  id: number;
  identifier: string;
  status: ShuttleStatus;
  battery_percent: number;
  updated_at: string;
}
