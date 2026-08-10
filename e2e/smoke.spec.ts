import { expect, test, type Page } from "@playwright/test";

async function waitForAppReady(page: Page) {
  await page.goto("/");
  await expect(page.getByText("Loading…")).toBeHidden({ timeout: 30_000 }).catch(
    () => undefined,
  );
  await expect(page.getByRole("heading", { name: "Today" })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText("Weekly schedule")).toBeVisible();
}

test.describe("PPL Tracker smoke", () => {
  test("Today shows weekly schedule and navigation", async ({ page }) => {
    await waitForAppReady(page);

    await expect(page.getByText("Push (1)").first()).toBeVisible();
    await expect(page.getByText("Pull (1)").first()).toBeVisible();
    await expect(page.getByText("Rest").first()).toBeVisible();

    await page.getByRole("link", { name: "Calendar" }).click();
    await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();

    await page.getByRole("link", { name: "Library" }).click();
    await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();

    await page.getByRole("link", { name: "Body" }).click();
    await expect(page.getByRole("heading", { name: "Body" })).toBeVisible();

    await page.getByRole("link", { name: "Lifts" }).click();
    await expect(page.getByRole("heading", { name: "Progress" })).toBeVisible();
  });

  test("Library lists seeded exercises and opens add sheet", async ({
    page,
  }) => {
    await waitForAppReady(page);
    await page.getByRole("link", { name: "Library" }).click();

    await expect(page.getByText("Flat DB Bench Press").first()).toBeVisible({
      timeout: 15_000,
    });

    await page.getByRole("button", { name: "+ Add" }).click();
    await expect(
      page.getByRole("heading", { name: "Add exercise" }),
    ).toBeVisible();
    await page.getByText("Close", { exact: true }).click();
  });

  test("Body measurement can be logged and shown", async ({ page }) => {
    await waitForAppReady(page);
    await page.getByRole("link", { name: "Body" }).click();

    await page.getByRole("button", { name: /Log|\+ Log|Update/ }).first().click();
    await expect(
      page.getByRole("heading", { name: /Log today|Edit/ }),
    ).toBeVisible();

    await page.getByPlaceholder("78.5").fill("81.2");
    await page.getByRole("button", { name: "Save measurements" }).click();

    await expect(page.getByText("81.2 kg").first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("Calendar page loads month grid and day panel", async ({ page }) => {
    await waitForAppReady(page);
    await page.getByRole("link", { name: "Calendar" }).click();

    await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
    await expect(page.getByText("Body check-in", { exact: true })).toBeVisible();
    await expect(page.getByText("Planned:")).toBeVisible();
  });

  test("Start workout, add/remove set, complete with notes", async ({
    page,
  }) => {
    page.on("dialog", async (dialog) => {
      await dialog.accept();
    });

    await waitForAppReady(page);

    const pushRow = page
      .locator("button")
      .filter({ hasText: "Push (1)" })
      .filter({ hasText: "Start" })
      .first();
    await pushRow.click();

    await expect(page.getByText("Live workout")).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText("+ Add set").first()).toBeVisible();

    const before = await page.locator('button[aria-label^="Remove set"]').count();
    await page.getByText("+ Add set").first().click();
    await expect
      .poll(async () => page.locator('button[aria-label^="Remove set"]').count())
      .toBeGreaterThan(before);

    const removeButtons = page.locator('button[aria-label^="Remove set"]');
    const afterAdd = await removeButtons.count();
    await removeButtons.last().click();
    await expect
      .poll(async () => page.locator('button[aria-label^="Remove set"]').count())
      .toBeLessThan(afterAdd);

    const kgInputs = page.locator('input[placeholder="0"]');
    if ((await kgInputs.count()) >= 2) {
      await kgInputs.nth(0).fill("40");
      await kgInputs.nth(1).fill("10");
      await page.getByRole("button", { name: "Complete set" }).first().click();
    }

    await page.getByRole("button", { name: "Complete workout" }).click();
    await expect(
      page.getByRole("heading", { name: "Finish workout" }),
    ).toBeVisible();
    await page.getByPlaceholder("Optional").fill("80");
    await page.getByPlaceholder("How hard was it?").fill("7");
    await page.getByPlaceholder("Energy, pain, PRs…").fill("e2e ok");
    await page.getByRole("button", { name: "Save & complete" }).click();

    await expect(page.getByText("e2e ok")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Body weight: 80 kg")).toBeVisible();
    await expect(page.getByText("RPE: 7")).toBeVisible();
  });

  test("Video link appears for library exercises", async ({ page }) => {
    await waitForAppReady(page);
    await page.getByRole("link", { name: "Library" }).click();
    await expect(page.getByRole("link", { name: "Video" }).first()).toBeVisible({
      timeout: 15_000,
    });
    const href = await page
      .getByRole("link", { name: "Video" })
      .first()
      .getAttribute("href");
    expect(href).toContain("youtube.com");
  });
});
