import { expect, test } from "@playwright/test";
import {
  apiLogin,
  findFreeShelf,
  getLocations,
  loadPalletViaApi,
  postLoadRaw,
  uniqueBarcode,
  uniquePalletNumber,
  unloadPalletViaApi,
} from "./helpers/api";
import { loginViaUi } from "./helpers/auth";
import { getEvalConfig } from "./helpers/env";

interface TrackedPallet {
  palletNumber: string;
  location: string;
}

test.describe("Warehouse E2E workflows", () => {
  const trackedPallets: TrackedPallet[] = [];

  test.afterEach(async ({ request }) => {
    if (trackedPallets.length === 0) {
      return;
    }
    const cfg = getEvalConfig();
    const techToken = await apiLogin(
      request,
      cfg.technician.username,
      cfg.technician.password
    );
    const locations = await getLocations(request, techToken);

    while (trackedPallets.length > 0) {
      const item = trackedPallets.pop()!;
      const cell = locations.find(
        (loc) =>
          loc.code === item.location &&
          loc.occupied &&
          loc.pallet?.pallet_number === item.palletNumber
      );
      if (cell?.pallet) {
        await unloadPalletViaApi(
          request,
          techToken,
          cell.pallet.id,
          cell.code
        );
      }
    }
  });

  test("T1: technician loads a pallet through UI and map updates", async ({
    page,
    request,
  }) => {
    const cfg = getEvalConfig();
    const techToken = await apiLogin(
      request,
      cfg.technician.username,
      cfg.technician.password
    );
    const shelf = await findFreeShelf(request, techToken);
    const palletNumber = uniquePalletNumber("T1");
    const barcode = uniqueBarcode("BC1");

    trackedPallets.push({ palletNumber, location: shelf });

    await loginViaUi(page, cfg.technician.username, cfg.technician.password);
    await page.getByTestId("load-button").click();
    await expect(page.getByTestId("load-dialog")).toBeVisible();

    await page.getByTestId("field-pallet-number").fill(palletNumber);
    await page.getByTestId("field-barcode").fill(barcode);
    await page.getByTestId("field-product").fill("Playwright Steel Crate");
    await page.getByTestId("field-quantity").fill("15");
    await page.getByTestId("field-destination").selectOption(shelf);
    await page.getByTestId("load-submit").click();

    await expect(page.getByTestId("toast-success")).toContainText(
      `Pallet ${palletNumber} loaded into ${shelf}`
    );
    const cell = page.getByTestId(`cell-${shelf}`);
    await expect(cell).toContainText("Occupied");
    await expect(cell).toContainText(palletNumber);
  });

  test("T2: role enforcement hides Load from auditor, returns 403 on API, blocks technician from /dashboard", async ({
    browser,
    page,
    request,
  }) => {
    const cfg = getEvalConfig();

    await loginViaUi(page, cfg.auditor.username, cfg.auditor.password);
    await expect(page.getByTestId("load-button")).toHaveCount(0);

    const auditorToken = await apiLogin(
      request,
      cfg.auditor.username,
      cfg.auditor.password
    );
    const shelf = await findFreeShelf(request, auditorToken);
    const resp = await postLoadRaw(request, auditorToken, {
      pallet_number: uniquePalletNumber("T2"),
      barcode: uniqueBarcode("BC2"),
      product_name: "Forbidden Crate",
      quantity: 5,
      destination: shelf,
    });
    expect(resp.status()).toBe(403);

    const locationsAfter = await getLocations(request, auditorToken);
    const targetCell = locationsAfter.find((loc) => loc.code === shelf);
    expect(targetCell?.occupied).toBe(false);

    const techContext = await browser.newContext();
    try {
      const techPage = await techContext.newPage();
      await loginViaUi(
        techPage,
        cfg.technician.username,
        cfg.technician.password
      );
      await techPage.goto("/dashboard");
      await expect(
        techPage.getByRole("heading", { name: "Not authorized" })
      ).toBeVisible();
    } finally {
      await techContext.close();
    }
  });

  test("T3: occupied-location API 409 and UI stale-destination hint on poll", async ({
    page,
    request,
  }) => {
    const cfg = getEvalConfig();
    const techToken = await apiLogin(
      request,
      cfg.technician.username,
      cfg.technician.password
    );

    // Part 1: API 409 location_occupied
    const shelf1 = await findFreeShelf(request, techToken);
    const firstNumber = uniquePalletNumber("T3A");
    trackedPallets.push({ palletNumber: firstNumber, location: shelf1 });

    await loadPalletViaApi(request, techToken, {
      pallet_number: firstNumber,
      barcode: uniqueBarcode("BC3A"),
      product_name: "First Occupant",
      quantity: 10,
      destination: shelf1,
    });

    const conflictResp = await postLoadRaw(request, techToken, {
      pallet_number: uniquePalletNumber("T3B"),
      barcode: uniqueBarcode("BC3B"),
      product_name: "Second Occupant",
      quantity: 8,
      destination: shelf1,
    });
    expect(conflictResp.status()).toBe(409);
    const conflictBody = (await conflictResp.json()) as { code: string };
    expect(conflictBody.code).toBe("location_occupied");

    const afterApiConflict = await getLocations(request, techToken);
    const cell1 = afterApiConflict.find((loc) => loc.code === shelf1);
    expect(cell1?.pallet?.pallet_number).toBe(firstNumber);

    // Part 2: UI stale-destination hint during 3s polling
    const shelf2 = await findFreeShelf(request, techToken);
    await loginViaUi(page, cfg.technician.username, cfg.technician.password);
    await page.getByTestId("load-button").click();
    await expect(page.getByTestId("load-dialog")).toBeVisible();
    await page.getByTestId("field-destination").selectOption(shelf2);

    const racedNumber = uniquePalletNumber("T3R");
    trackedPallets.push({ palletNumber: racedNumber, location: shelf2 });
    await loadPalletViaApi(request, techToken, {
      pallet_number: racedNumber,
      barcode: uniqueBarcode("BC3R"),
      product_name: "Raced Pallet",
      quantity: 4,
      destination: shelf2,
    });

    await expect(page.getByTestId("load-dialog")).toContainText(
      `${shelf2} was just taken, choose another`,
      { timeout: 10_000 }
    );
    await expect(page.getByTestId("field-destination")).toHaveValue("");
  });

  test("T4: auditor map shows newly loaded pallet within 6 seconds", async ({
    browser,
    request,
  }) => {
    const cfg = getEvalConfig();
    const techToken = await apiLogin(
      request,
      cfg.technician.username,
      cfg.technician.password
    );
    const shelf = await findFreeShelf(request, techToken);
    const palletNumber = uniquePalletNumber("T4");
    trackedPallets.push({ palletNumber, location: shelf });

    const auditorContext = await browser.newContext();
    try {
      const auditorPage = await auditorContext.newPage();
      await loginViaUi(
        auditorPage,
        cfg.auditor.username,
        cfg.auditor.password
      );
      await expect(auditorPage.getByTestId(`cell-${shelf}`)).toContainText(
        "Free"
      );

      await loadPalletViaApi(request, techToken, {
        pallet_number: palletNumber,
        barcode: uniqueBarcode("BC4"),
        product_name: "Live Sync Crate",
        quantity: 12,
        destination: shelf,
      });

      const cell = auditorPage.getByTestId(`cell-${shelf}`);
      await expect(cell).toContainText("Occupied", { timeout: 6_000 });
      await expect(cell).toContainText(palletNumber, { timeout: 6_000 });
    } finally {
      await auditorContext.close();
    }
  });

  test("T5: technician unloads an occupied cell and cell becomes Free", async ({
    page,
    request,
  }) => {
    const cfg = getEvalConfig();
    const techToken = await apiLogin(
      request,
      cfg.technician.username,
      cfg.technician.password
    );
    const shelf = await findFreeShelf(request, techToken);
    const palletNumber = uniquePalletNumber("T5");
    trackedPallets.push({ palletNumber, location: shelf });

    await loadPalletViaApi(request, techToken, {
      pallet_number: palletNumber,
      barcode: uniqueBarcode("BC5"),
      product_name: "Unload Target",
      quantity: 6,
      destination: shelf,
    });

    await loginViaUi(page, cfg.technician.username, cfg.technician.password);
    const cell = page.getByTestId(`cell-${shelf}`);
    await expect(cell).toContainText("Occupied");
    await cell.click();

    await expect(page.getByTestId("pallet-panel")).toBeVisible();
    await expect(page.getByTestId("pallet-panel")).toContainText(palletNumber);
    await page.getByTestId("unload-button").click();
    await page.getByTestId("unload-confirm").click();

    await expect(page.getByTestId("toast-success")).toContainText(
      `Pallet ${palletNumber} unloaded from ${shelf}`
    );
    await expect(cell).toContainText("Free");
  });
});
