import { expect, type Page } from "@playwright/test";

export async function loginViaUi(
  page: Page,
  username: string,
  password: string
): Promise<void> {
  await page.goto("/login");
  await page.getByTestId("login-username").fill(username);
  await page.getByTestId("login-password").fill(password);
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("cell-A1")).toBeVisible();
}
