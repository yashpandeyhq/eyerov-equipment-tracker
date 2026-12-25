export type EquipmentStatus =
  | "AVAILABLE"
  | "MAINTENANCE"
  | "DEPLOYED"
  | "RETIRED";

export interface Equipment {
  id: string;
  name: string;
  type: string;
  status: EquipmentStatus;
  created_at: string;
  updated_at: string;
}

export interface EquipmentCreate {
  name: string;
  type: string;
  status?: EquipmentStatus;
}

export interface EquipmentUpdate {
  name?: string;
  type?: string;
  status?: EquipmentStatus;
}

export type EquipmentWsEvent =
  | { type: "equipment.created"; data: Equipment }
  | { type: "equipment.updated"; data: Equipment }
  | { type: "equipment.deleted"; data: { id: string } };

export type ConnectionState = "connecting" | "connected" | "disconnected";

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}