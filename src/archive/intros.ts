export const intros = [
  {
    tag: "Episode I",
    title: "The Phantom Menace",
    duration: 19300,
    mode: "crawl",
    text: "Naboo waits beneath a blockade. In the Senate, representatives dispute the price of reopening its trade routes while the people of Theed run out of time.\n\nTwo Jedi have been sent to settle the dispute. Their ship has barely arrived when it becomes clear that someone has ordered the Federation to do more than stop traffic.\n\nThe queen must reach Coruscant. A damaged starship will take her first to a desert where a boy has made a machine he cannot yet afford to race.",
  },
  {
    tag: "Episode II",
    title: "Attack of the Clones",
    duration: 18600,
    mode: "crawl",
    text: "Systems are leaving the Republic. Count Dooku is listening to their grievances, and senators on Coruscant are arguing about who will defend the worlds that remain.\n\nPadmé Amidala has returned to vote when a bomb tears through her landing party. An investigation sends Obi-Wan Kenobi toward a world erased from the Jedi archives.\n\nAnakin Skywalker takes the senator home to Naboo. Neither knows how many soldiers are waiting for the Republic to ask for them.",
  },
  {
    tag: "Episode III",
    title: "Revenge of the Sith",
    duration: 17500,
    mode: "crawl",
    text: "Separatist ships hang above Coruscant with the Chancellor aboard one of them. The Jedi are fighting their way through the fleet to bring him home, even as the war has made his emergency powers a fixture of government.\n\nAnakin Skywalker returns with a reputation the Senate needs and a fear he cannot share with the Council. The man who can answer that fear has spent years preparing a quieter victory than anything taking place over the capital.",
  },
  {
    tag: "Episode IV",
    title: "A New Hope",
    duration: 18100,
    mode: "crawl",
    text: "The Empire is searching for a transmission from Scarif. It carries the plans of a battle station whose first test has already erased a city. Princess Leia has the signal and a ship that cannot outrun its pursuers.\n\nTwo droids take an escape pod into the Tatooine desert. By the time the Empire learns what they are carrying, a farmer’s nephew will have found the message and gone looking for the man it was meant to reach.",
  },
  {
    tag: "Episode V",
    title: "The Empire Strikes Back",
    duration: 19000,
    mode: "crawl",
    text: "The loss at Yavin cost the Empire a station and brought the Rebels no peace. They have dug shelters into the ice on Hoth. Beyond the shelters, Imperial probes can survive where a search party cannot.\n\nLuke Skywalker disappears on a routine patrol. Han Solo rides out before the base closes its doors for the night. By morning, the small heat signatures under the snow will be the least important thing the Empire has found.",
  },
  {
    tag: "Episode VI",
    title: "Return of the Jedi",
    duration: 18300,
    mode: "crawl",
    text: "On Tatooine, Jabba keeps a captive in his throne room as a warning to anyone whose debts are overdue. Leia Organa has found a way into the palace. Luke Skywalker intends to follow her before the court can learn what she has come for.\n\nFar from the desert, the Emperor has ordered his new station completed. Its shield reaches up from a forest moon where the people who live beneath it have their own reasons to resist.",
  },
  {
    tag: "Episode VII",
    title: "The Force Awakens",
    duration: 19200,
    mode: "crawl",
    text: "Luke Skywalker has disappeared, leaving few traces of the journey that took him away. Leia Organa sends her best pilot to Jakku, where someone has kept a fragment of a map. The First Order arrives before the pilot can leave.\n\nThe map goes into a droid, and the droid heads into the dunes. A scavenger who has spent years waiting beside the wrecks of the last war will have to choose what happens to it next.",
  },
  {
    tag: "Episode VIII",
    title: "The Last Jedi",
    duration: 17200,
    mode: "crawl",
    text: "The Resistance has destroyed Starkiller Base at the cost of exposing where its ships are hiding. What remains of Leia Organa’s force is preparing to evacuate while the First Order closes in.\n\nOn Ahch-To, Rey has found Luke Skywalker. The request she brings from Leia sounds simple until she learns why he chose an island erased from the galaxy’s maps. Both journeys now depend on deciding when to stand one’s ground and when to leave it behind.",
  },
  {
    tag: "Episode IX",
    title: "The Rise of Skywalker",
    duration: 19800,
    mode: "crawl",
    text: "A voice claiming to be the Emperor reaches the galaxy from somewhere beyond its charts. Kylo Ren intends to find the speaker before the First Order learns what the broadcast means for its command.\n\nLeia’s pilots send word of a fleet that has remained hidden while two governments rose and fell. The trail has a name, Exegol, but no ordinary coordinates. Rey follows it through places that hold memories her family tried to keep from her.",
  },
  {
    tag: "Before Yavin",
    title: "Scarif",
    duration: 15300,
    mode: "cold",
    text: "Imperial clerks have filed the battle station’s plans in a vault behind the Scarif shield gate. Galen Erso chose his words carefully when he told the rebels what to look for.\n\nA stolen shuttle reaches the gate before Alliance command approves an attack. The crew must get the right file out of the tower and make it through the shield in the time they have left. What happens after the signal leaves is up to the fleet above them.",
  },
  {
    tag: "After the Empire",
    title: "The Mandalorian",
    duration: 16500,
    mode: "series",
    text: "The guild pays in Imperial credits even in towns that have torn down the Imperial signs. A Mandalorian accepts a commission with an age and a last known position where the name should be.\n\nThe address leads to a compound where another hunter already has the same instructions. The quarry is small enough to fit in a floating cradle. There are far easier ways to earn his pay than the one the Mandalorian is about to choose.",
  },
] as const;
export type Intro = (typeof intros)[number];

export function chooseIntro(
  history: readonly number[] | null,
  force: string | null,
  random: () => number = Math.random,
) {
  if (force && /^\d+$/.test(force)) {
    const index = Number(force) - 1;
    if (intros[index]) return index;
  }
  if (history?.length === 0) return 0;
  const eligible = intros
    .map((_, i) => i)
    .filter((i) => !history?.slice(0, 2).includes(i));
  return eligible[Math.floor(random() * eligible.length)];
}

export function mountIntro() {
  const panel = document.querySelector<HTMLElement>("#opening")!;
  const skip = document.querySelector<HTMLButtonElement>("#intro-skip")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const replay = document.querySelector<HTMLButtonElement>("#intro-replay")!;
  const key = "saga-opening-v1";
  let timer = 0;
  function dismiss() {
    if (panel.hidden) return;
    panel.hidden = true;
    clearTimeout(timer);
    if (document.activeElement === skip) {
      document
        .querySelector<HTMLElement>("#scene")
        ?.focus({ preventScroll: true });
    }
  }
  function show() {
    let history: number[] | null = null;
    try {
      const storageValue = localStorage.getItem(key);
      const parsed: unknown =
        storageValue === null ? [] : JSON.parse(storageValue);
      if (Array.isArray(parsed)) {
        history = parsed
          .filter((n): n is number => Number.isInteger(n) && !!intros[n])
          .slice(0, 2);
      }
    } catch {
      /* Storage is optional for the opening. */
    }
    const index = chooseIntro(
      history,
      new URLSearchParams(location.search).get("intro"),
    );
    const intro = intros[index];
    try {
      localStorage.setItem(
        key,
        JSON.stringify(
          [index, ...(history ?? [])]
            .filter((n, i, all) => all.indexOf(n) === i)
            .slice(0, 2),
        ),
      );
    } catch {
      /* Continue without visit history. */
    }
    panel.dataset.intro = String(index + 1);
    panel.dataset.mode = reduced.matches ? "still" : intro.mode;
    panel.style.setProperty("--opening-time", intro.duration + "ms");
    panel.querySelector(".opening-tag")!.textContent = intro.tag;
    panel.querySelector(".opening-title")!.textContent = intro.title;
    panel.querySelector(".opening-text")!.textContent = intro.text;
    panel.hidden = false;
    clearTimeout(timer);
    timer = window.setTimeout(dismiss, intro.duration);
  }
  reduced.addEventListener("change", () => {
    if (reduced.matches) panel.dataset.mode = "still";
  });
  panel.addEventListener("click", dismiss);
  document.addEventListener("pointerdown", (event) => {
    if (!panel.hidden && !panel.contains(event.target as Node)) dismiss();
  });
  document.addEventListener("keydown", (event) => {
    if (panel.hidden || !["Escape", " ", "Enter"].includes(event.key)) return;
    if (
      event.key === "Escape" ||
      document.activeElement === document.body ||
      document.activeElement === skip
    ) {
      event.preventDefault();
    }
    dismiss();
  });
  replay.addEventListener("click", show);
  show();
}
