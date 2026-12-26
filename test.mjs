import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
for (const [width, height] of [
  [1460, 862],
  [390, 844],
]) {
  const p = await browser.newPage({ viewport: { width, height } });
  p.on("pageerror", console.error);
  await p.goto(process.env.BASE_URL || "http://localhost:3000");
  for (let [j, btn] of [
    "",
    "Forecasts",
    "Next forecast",
    "Churnhouse",
    "Menu",
    "Collection",
  ].entries()) {
    if (width < 500 && [1, 3, 5].includes(j))
      await p.locator(".mobile").click();
    if (btn)
      await p
        .getByRole("button", { name: btn })
        .first()
        .click({ timeout: 2500 });
    await p.waitForTimeout(850);
    console.log(width, btn, await p.evaluate(() => scrollY / innerHeight));
    await p.screenshot({ path: "../test" + width + j + ".jpg" });
  }
}
await browser.close();
