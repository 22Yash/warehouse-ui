import { expect, type APIRequestContext, type APIResponse } from "@playwright/test";
import { getEvalConfig } from "./env";

export interface ApiLocationCell {
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  occupied: boolean;
  pallet: {
    id: number;
    pallet_number: string;
    product_name: string;
    quantity: number;
  } | null;
}

export interface ApiPalletDetail {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  status: string;
  location: string | null;
}

export function uniquePalletNumber(prefix = "PW"): string {
  const ts = Date.now().toString(36).slice(-6);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${ts}-${rand}`.slice(0, 30);
}

export function uniqueBarcode(prefix = "BC"): string {
  const ts = Date.now().toString(36).slice(-6);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${ts}-${rand}`.slice(0, 64);
}

export async function apiLogin(
  request: APIRequestContext,
  username: string,
  password: string
): Promise<string> {
  const { apiBaseUrl } = getEvalConfig();
  const resp = await request.post(`${apiBaseUrl}/api/auth/login/`, {
    data: { username, password },
  });
  expect(resp.ok(), `API login failed for ${username} (${resp.status()})`).toBeTruthy();
  const body = (await resp.json()) as { token: string };
  return body.token;
}

export async function getLocations(
  request: APIRequestContext,
  token: string
): Promise<ApiLocationCell[]> {
  const { apiBaseUrl } = getEvalConfig();
  const resp = await request.get(`${apiBaseUrl}/api/locations/`, {
    headers: { Authorization: `Token ${token}` },
  });
  expect(resp.status()).toBe(200);
  return (await resp.json()) as ApiLocationCell[];
}

export async function findFreeShelf(
  request: APIRequestContext,
  token: string
): Promise<string> {
  const locations = await getLocations(request, token);
  const free = locations.find(
    (loc) => !loc.is_transfer_point && !loc.occupied
  );
  if (!free) {
    throw new Error("No free storage shelf available for Playwright test.");
  }
  return free.code;
}

export async function postLoadRaw(
  request: APIRequestContext,
  token: string,
  payload: {
    pallet_number: string;
    barcode: string;
    product_name: string;
    quantity: number;
    destination: string;
  }
): Promise<APIResponse> {
  const { apiBaseUrl } = getEvalConfig();
  return request.post(`${apiBaseUrl}/api/pallets/load/`, {
    headers: { Authorization: `Token ${token}` },
    data: payload,
  });
}

export async function loadPalletViaApi(
  request: APIRequestContext,
  token: string,
  payload: {
    pallet_number: string;
    barcode: string;
    product_name: string;
    quantity: number;
    destination: string;
  }
): Promise<ApiPalletDetail> {
  const resp = await postLoadRaw(request, token, payload);
  expect(resp.status()).toBe(201);
  return (await resp.json()) as ApiPalletDetail;
}

export async function unloadPalletViaApi(
  request: APIRequestContext,
  token: string,
  palletId: number,
  locationCode: string
): Promise<void> {
  const { apiBaseUrl } = getEvalConfig();
  const resp = await request.post(`${apiBaseUrl}/api/pallets/${palletId}/unload/`, {
    headers: { Authorization: `Token ${token}` },
    data: { location: locationCode },
  });
  if (resp.status() === 200 || resp.status() === 409) {
    return;
  }
  throw new Error(
    `Cleanup unload failed for pallet ${palletId} at ${locationCode} (${resp.status()})`
  );
}
