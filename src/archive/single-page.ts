import { address, element, parseRoute, sections } from "./catalog";
import type { Route, Section } from "./catalog";
import { eras } from "./eras";
import { headerVisibility, sectionAtOffset } from "./page-state";
import type { HeaderState } from "./page-state";
import type { Selection } from "./selection";
import "./single-page.css";

const labels = {
  galaxy: "Galaxy",
  people: "People",
  factions: "Factions",
  worlds: "Worlds",
  fleet: "Fleet",
  chronicle: "Chronicle",
};

interface Region {
  root: HTMLElement;
  title: HTMLElement;
  heading: HTMLHeadingElement;
  eyebrow: HTMLElement;
  body: HTMLDivElement;
  id?: string;
  generation: number;
  pending?: Promise<void>;
  select?: (id?: string, reveal?: boolean) => void;
  dispose?: () => void;
}

export function mountSinglePage(selection: Selection, motion: MediaQueryList) {
  const docket = document.querySelector<HTMLElement>("#docket")!;
  const mast = document.querySelector<HTMLElement>(".mast")!;
  const mobile = matchMedia("(max-width: 768px)");
  const links = [...mast.querySelectorAll<HTMLAnchorElement>(".sections a")];
  const regions = new Map<Section, Region>();
  let route: Route = parseRoute(location.hash);
  let current: Section | undefined;
  let routeLock = 0;
  let unlockTimer = 0;
  let headerHeight = 0;
  let spyFrame = 0;
  let restoring = false;
  let destination: HTMLElement | undefined;
  let smoothArrival = false;
  let version = 0;
  let headerState: HeaderState = {
    hidden: false,
    position: scrollY,
    pivot: scrollY,
    direction: 0,
  };

  for (const section of sections) {
    const root = element("section", "era-section");
    root.id = section;
    const title = element("header", "scene-title scene-title-" + section);
    const heading = element("h2", "", labels[section]);
    heading.id = section + "-heading";
    heading.tabIndex = -1;
    root.setAttribute("aria-labelledby", heading.id);
    const eyebrow = element("p", "eyebrow", eras[selection.era].name);
    const body = element("div", "scene-body");
    title.append(eyebrow, heading);
    root.append(title, body);
    docket.append(root);
    regions.set(section, {
      root,
      title,
      heading,
      body,
      eyebrow,
      generation: 0,
    });
  }

  function showCurrent(section?: Section) {
    if (current === section) return;
    current = section;
    for (const [i, anchor] of links.entries()) {
      if (sections[i] === section)
        anchor.setAttribute("aria-current", "location");
      else anchor.removeAttribute("aria-current");
    }
    document.title = section
      ? labels[section] + " / The Saga in Order"
      : "Star Wars / The Saga in Order";
  }

  function replaceHash(hash: string) {
    if (hash !== location.hash) history.replaceState(history.state, "", hash);
    route = parseRoute(hash);
  }

  function refreshHeader() {
    headerState = headerVisibility(
      headerState,
      scrollY,
      mobile.matches,
      Boolean(routeLock),
      mast.contains(document.activeElement),
    );
    mast.toggleAttribute("data-hidden", headerState.hidden);
  }

  function checkSection() {
    spyFrame = 0;
    if (restoring) return;
    refreshHeader();
    if (routeLock) return;
    const anchor = (headerState.hidden ? 0 : headerHeight) + 32;
    const visible = sectionAtOffset(
      sections.map((section) => ({
        section,
        top: regions.get(section)!.root.getBoundingClientRect().top,
      })),
      anchor,
    );
    if (visible === current) return;
    showCurrent(visible);
    replaceHash(visible ? address(visible) : "#/");
  }
  function queueSpy() {
    if (!spyFrame) spyFrame = requestAnimationFrame(checkSection);
  }

  const observation = new IntersectionObserver(queueSpy, {
    threshold: [0, 0.1, 0.5, 1],
  });
  const mounting = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const section = entry.target.id as Section;
        mounting.unobserve(entry.target);
        void mount(section);
      }
    },
    { rootMargin: "560px 0px" },
  );
  for (const { root } of regions.values()) {
    observation.observe(root);
    mounting.observe(root);
  }

  new ResizeObserver(() => {
    headerHeight = mast.offsetHeight;
    document.documentElement.style.setProperty(
      "--mast-height",
      headerHeight + "px",
    );
    queueSpy();
  }).observe(mast);
  function destinationOffset() {
    if (!destination?.isConnected) return scrollY;
    const target =
      destination.getBoundingClientRect().top + scrollY - headerHeight;
    return Math.max(
      0,
      Math.min(target, document.documentElement.scrollHeight - innerHeight),
    );
  }

  function settle() {
    if (!routeLock) return;
    smoothArrival = false;
    const target = destinationOffset();
    if (Math.abs(target - scrollY) > 2)
      window.scrollTo({ top: target, behavior: "instant" });
    clearTimeout(unlockTimer);
    unlockTimer = window.setTimeout(unlock, 220);
  }

  function unlock() {
    if (routeLock)
      headerState = {
        hidden: false,
        position: scrollY,
        pivot: scrollY,
        direction: 0,
      };
    routeLock = 0;
    destination = undefined;
    smoothArrival = false;
    clearTimeout(unlockTimer);
    queueSpy();
  }

  new ResizeObserver(() => {
    if (destination && !smoothArrival) settle();
  }).observe(docket);
  window.addEventListener("scroll", queueSpy, { passive: true });
  document.addEventListener("scrollend", () => {
    if (destination) settle();
  });
  window.addEventListener("wheel", unlock, { passive: true });
  window.addEventListener("touchmove", unlock, { passive: true });
  mast.addEventListener("focusin", refreshHeader);
  mast.addEventListener("focusout", queueSpy);
  mobile.addEventListener("change", queueSpy);

  async function render(section: Section, region: Region, generation: number) {
    const era = eras[selection.era].id;
    const id = region.id;
    let projectedId = id;
    let note = "";
    const date = selection.date;
    if (!id && date && section !== "chronicle") {
      const { resolveDate } = await import("./date-record");
      ({ id: projectedId, note } = await resolveDate(section, era, date));
    }
    if (region.generation !== generation) return;

    const body = element("div", "scene-body");
    const attach = () => {
      if (generation !== region.generation) return false;
      region.dispose?.();
      region.dispose = undefined;
      region.select = undefined;
      region.body.replaceWith(body);
      region.body = body;
      region.title.querySelector(".date-fallback")?.remove();
      if (note) region.title.append(element("p", "date-fallback", note));
      return true;
    };
    if (section === "galaxy") {
      const { mountMap } = await import("./map");
      if (attach()) mountMap(body, era, projectedId);
    } else if (section === "worlds") {
      const { makeOrbit } = await import("./orbit");
      if (!attach()) return;
      const orbit = await makeOrbit(body, era, projectedId, motion);
      if (generation !== region.generation) orbit?.dispose();
      else if (orbit) {
        region.select = orbit.select;
        region.dispose = orbit.dispose;
      }
    } else if (section === "fleet") {
      const { makeFleet } = await import("./fleet");
      if (!attach()) return;
      const select = await makeFleet(body, era, projectedId);
      if (generation === region.generation) region.select = select;
    } else if (section === "chronicle") {
      const { makeChronicle } = await import("./chronicle");
      if (!attach()) return;
      const select = await makeChronicle(body, era, id, selection);
      if (generation === region.generation) region.select = select;
    } else {
      const { getCollection, getNames, mountRecords } = await import(
        "./records"
      );
      const [entries, names] = await Promise.all([
        getCollection(section),
        getNames(),
      ]);
      if (attach())
        region.select = mountRecords(
          body,
          section,
          entries,
          era,
          names,
          projectedId,
        );
    }
    if (generation === region.generation) {
      region.root.dataset.era = era;
      region.root.dataset.mounted = "true";
    }
  }

  function mount(section: Section, replace = false) {
    const region = regions.get(section)!;
    if (!replace && region.pending) return region.pending;
    if (!replace && region.root.dataset.mounted) return Promise.resolve();
    const generation = ++region.generation;
    region.pending = render(section, region, generation).finally(() => {
      if (region.generation === generation) region.pending = undefined;
    });
    return region.pending;
  }

  function lock(token: number) {
    routeLock = token;
    destination = undefined;
    smoothArrival = false;
    clearTimeout(unlockTimer);
    refreshHeader();
    unlockTimer = window.setTimeout(unlock, 1500);
  }

  function align(target: HTMLElement, smooth: boolean) {
    destination = target;
    smoothArrival = smooth && !motion.matches;
    window.scrollTo({
      top: destinationOffset(),
      behavior: smoothArrival ? "smooth" : "instant",
    });
    if (!smoothArrival) settle();
  }

  async function navigate(next: Route, intent: "initial" | "link" | "record") {
    const id = ++version;
    restoring = false;
    const wasCurrent = current;
    const oldDate = selection.date?.id;
    lock(id);
    if (next.section === "home") {
      showCurrent(undefined);
      window.scrollTo({
        top: 0,
        behavior: motion.matches || intent === "initial" ? "instant" : "smooth",
      });
      return;
    }

    const section = next.section;
    const region = regions.get(section)!;
    const previous = region.id;
    region.id = next.id ?? region.id;
    showCurrent(section);
    if (section === "chronicle" && next.id && !region.select) {
      await mount(section, Boolean(region.pending));
    } else if (next.id && previous !== next.id && region.select) {
      region.title.querySelector(".date-fallback")?.remove();
      region.select(next.id, false);
    } else {
      await mount(
        section,
        Boolean(
          next.id &&
            previous !== next.id &&
            (region.root.dataset.mounted || region.pending),
        ),
      );
    }
    if (id !== version) return;
    if (oldDate !== selection.date?.id && section === "chronicle") {
      const updates = sections.filter(
        (key) => key !== section && regions.get(key)!.generation,
      );
      await Promise.all(
        updates.map((key) => {
          regions.get(key)!.id = undefined;
          return mount(key, true);
        }),
      );
      if (id !== version) return;
    }

    const record =
      next.id && mobile.matches
        ? region.body.querySelector<HTMLElement>(
            ".dossier-view, .chronicle-dossier",
          )
        : undefined;
    if (wasCurrent !== section || !next.id || intent === "initial" || record) {
      align(record || region.root, intent !== "initial" && !next.id);
      if (intent !== "initial") {
        const heading =
          record?.querySelector<HTMLElement>("h2") ?? region.heading;
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  }

  function visit(hash: string, intent: "link" | "record") {
    replaceHash(hash);
    void navigate(route, intent);
  }

  document.addEventListener("click", (event) => {
    const anchor = (event.target as Element).closest<HTMLAnchorElement>(
      'a[href^="#/"]',
    );
    if (
      !anchor ||
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    event.preventDefault();
    visit(anchor.getAttribute("href")!, "link");
  });
  document.addEventListener("saga-record", (event) => {
    visit((event as CustomEvent<string>).detail, "record");
  });
  window.addEventListener("hashchange", () => {
    route = parseRoute(location.hash);
    void navigate(route, "initial");
  });
  document.querySelector(".skip")?.addEventListener("click", (event) => {
    event.preventDefault();
    document
      .querySelector<HTMLElement>("#scene")!
      .focus({ preventScroll: true });
    visit(address("galaxy"), "link");
  });

  headerHeight = mast.offsetHeight;
  document.documentElement.style.setProperty(
    "--mast-height",
    headerHeight + "px",
  );
  if (route.section !== "home") void navigate(route, "initial");

  return (direction: number) => {
    const id = ++version;
    const anchor = current ? regions.get(current) : undefined;
    const offset = anchor?.root.getBoundingClientRect().top ?? 0;
    restoring = Boolean(anchor);
    if (current && route.id) replaceHash(address(current));
    const visible = sections.filter((key) => regions.get(key)!.generation);
    for (const region of regions.values()) {
      region.id = undefined;
      region.eyebrow.textContent = eras[selection.era].name;
    }
    if (!motion.matches) {
      const title = anchor?.title ?? document.querySelector(".shot-copy");
      title?.animate(
        [
          { transform: `translateX(${direction * 16}px)` },
          { transform: "translateX(0)" },
        ],
        { duration: 180, easing: "ease-out" },
      );
    }
    void Promise.all(visible.map((key) => mount(key, true))).then(() => {
      if (id !== version) return;
      if (anchor) {
        const bounds = anchor.root.getBoundingClientRect();
        const furthest = headerHeight - Math.max(0, bounds.height - 110);
        const shift = bounds.top - Math.max(offset, furthest);
        if (shift) window.scrollBy({ top: shift, behavior: "instant" });
        headerState = {
          ...headerState,
          position: scrollY,
          pivot: scrollY,
          direction: 0,
        };
      }
      restoring = false;
      queueSpy();
    });
  };
}
