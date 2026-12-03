import { expect, test, type Page } from "@playwright/test";

const banned =
  /access\s+terminal|initializing|transmission|flight\s+path|beacon\s+record|\bfig\.|not\s+to\s+scale|simulated\s+view|energy\s+(?:tests?|signatures?)|personnel\s+record|archive\s+status|rendering\s+quality|echo\s+across\s+the\s+stars|countless\s+stories|\b(?:audio|uncharted|journey|explore|experience|unveil|tapestry|wayfinder)\b|\b-?\d+\.\d+\s*[,/]\s*-?\d+\.\d+\b/i;

async function checkCopy(page: Page) {
  const copy = await page.evaluate(() => {
    const labels = [
      ...document.querySelectorAll(
        "[aria-label], [placeholder], meta[name=description]",
      ),
    ].flatMap((element) =>
      ["aria-label", "placeholder", "content"].map(
        (attribute) => element.getAttribute(attribute) ?? "",
      ),
    );
    return [document.title, document.body.textContent, ...labels].join(" ");
  });
  expect(copy.replace(/\s+/g, " ")).not.toMatch(banned);
}

test("canonical names and facts in the opening, locations, people, films and fleet", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(page).toHaveTitle("STAR WARS");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".crawl-travel")).toContainText("Darth Vader");
  await checkCopy(page);
  await page.getByRole("button", { name: "Skip intro" }).click();
  await expect(page.locator("#hero")).toContainText("Death Star");
  await expect(page.locator("#finale")).toContainText("Endor");
  await expect(page.locator("#faction-panel")).toContainText("Yavin");

  for (const [hook, names, nameSelector] of [
    [
      "data-map-system",
      [
        "Coruscant",
        "Corellia",
        "Kessel",
        "Endor",
        "Hoth",
        "Mustafar",
        "Naboo",
        "Tatooine",
      ],
      "#system-name",
    ],
    [
      "data-planet",
      ["Tatooine", "Hoth", "Endor", "Naboo", "Coruscant", "Mustafar"],
      "#planet-name",
    ],
    [
      "data-faction",
      [
        "Rebel Alliance",
        "Galactic Empire",
        "Jedi Order",
        "Sith Order",
        "Mandalorians",
      ],
      "#faction-name",
    ],
    [
      "data-ship",
      ["X-Wing", "Millennium Falcon", "TIE Fighter", "Star Destroyer"],
      "#ship-name",
    ],
  ] as const) {
    const controls = page.locator("[" + hook + "]");
    await expect(controls).toHaveText([...names]);
    for (const [index, name] of names.entries()) {
      await controls.nth(index).click();
      await expect(page.locator(nameSelector)).toHaveText(name);
      await checkCopy(page);
    }
  }

  await page.locator("#tab-factions").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#tab-characters")).toBeFocused();
  const people = page.locator("[data-character]");
  const names = [
    "Luke Skywalker",
    "Leia Organa",
    "Han Solo",
    "Darth Vader",
    "Obi-Wan Kenobi",
    "Yoda",
    "Emperor Palpatine",
    "Grand Moff Tarkin",
    "Lando Calrissian",
    "Boba Fett",
    "Din Djarin",
    "Bo-Katan Kryze",
  ];
  await expect(people).toHaveText(names);
  for (const [index, name] of names.entries()) {
    await people.nth(index).click();
    await expect(page.locator("#character-name")).toHaveText(name);
    await checkCopy(page);
  }

  const release = page.locator("#timeline-select");
  const values = await release
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  expect(values).toHaveLength(16);
  for (const value of values) {
    await release.selectOption(value);
    await expect(page.locator("#timeline-description")).not.toBeEmpty();
    await checkCopy(page);
  }
  await expect(page.locator("#timeline-title")).toHaveText(
    "Maul – Shadow Lord",
  );
});
