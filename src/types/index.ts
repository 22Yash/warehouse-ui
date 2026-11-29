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

export interface DashboardSummary {
  occupied: number;
  free: number;
  capacity: number;
  occupancy_percent: number;
  total_pallets: number;
  total_quantity: number;
  oldest_pallet: {
    pallet_number: string;
    loaded_at: string;
  } | null;
}

export interface HistoryPoint {
  date: string;
  occupied: number;
  free: number;
  capacity: number;
  source: "seeded" | "computed" | "live";
}

export interface DashboardPallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
  loaded_at: string;
  loaded_by: string;
}

export interface StockMovementItem {
  id: number;
  pallet_number: string;
  action: "LOAD" | "UNLOAD";
  from_location: string;
  to_location: string;
  performed_by: string;
  performed_at: string;
}

export interface ManagedUser {
  id: number;
  username: string;
  role: Role;
  is_active: boolean;
  date_joined: string;
}
