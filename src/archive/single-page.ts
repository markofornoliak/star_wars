import { address, element, parseRoute, sections } from "./catalog";
import type { Route, Section } from "./catalog";
import { eras } from "./eras";
import type { EraId } from "./eras";
import { headerVisibility, sectionAtOffset } from "./page-state";
import type { HeaderState } from "./page-state";
import type { Selection } from "./selection";

interface Projection {
  body: HTMLDivElement;
  select?: (id?: string, reveal?: boolean) => void;
  attach?: () => void;
  dispose?: () => void;
  clean: boolean;
}

interface Region {
  root: HTMLElement;
  title: HTMLElement;
  heading: HTMLHeadingElement;
  eyebrow: HTMLElement;
  view: Projection;
  era?: EraId;
  id?: string;
  generation: number;
  pending?: Promise<void>;
}

export function mountSinglePage(selection: Selection, motion: MediaQueryList) {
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
  let eraAnchor: { root: HTMLElement; offset: number } | undefined;
  let anchorTimer = 0;
  let anchorFrame = 0;
  let destination: HTMLElement | undefined;
  let smoothArrival = false;
  let arrivalDelay = 450;
  let version = 0;
  let headerState: HeaderState = {
    hidden: false,
    position: scrollY,
    pivot: scrollY,
    direction: 0,
  };

  const prepared = new Map<string, Projection>();
  const preparations = new Set<string>();
  const inFlight = new Map<string, Promise<Projection>>();
  const warmQueue: (() => Promise<void>)[] = [];
  let warming = false;
  let warmAfter = 0;

  for (const section of sections) {
    const root = document.getElementById(section)!;
    const title = root.querySelector<HTMLElement>(".scene-title")!;
    const heading = title.querySelector("h2")!;
    const eyebrow = title.querySelector<HTMLElement>(".eyebrow")!;
    const body = root.querySelector<HTMLDivElement>(".scene-body")!;
    regions.set(section, {
      root,
      title,
      heading,
      view: { body, clean: false },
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
      ? regions.get(section)!.heading.textContent + " / The Saga in Order"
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
  const lastHeight = new WeakMap<HTMLElement, number>();
  const screen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const root = target as HTMLElement;
        const far = !isIntersecting && !(routeLock && root.id === current);
        if (far === root.hasAttribute("data-far")) continue;
        const height = lastHeight.get(root);
        if (far && height)
          root.style.setProperty("--scene-height", height + "px");
        root.toggleAttribute("data-far", far);
      }
    },
    { rootMargin: "200px 0px" },
  );
  const sceneSizes = new ResizeObserver((entries) => {
    for (const {
      target,
      borderBoxSize: [size],
    } of entries) {
      const root = target.parentElement;
      if (root && !root.hasAttribute("data-far"))
        lastHeight.set(root, Math.round(size.blockSize));
    }
  });
  for (const { root } of regions.values()) {
    observation.observe(root);
    screen.observe(root);
  }
  let mountingStarted = false;
  function startMounting() {
    if (mountingStarted) return;
    const search = document.querySelector<HTMLDialogElement>(
      ".search-panel[open]",
    );
    if (search) {
      search.addEventListener("close", startMounting, { once: true });
      return;
    }
    mountingStarted = true;
    for (const { root } of regions.values()) mounting.observe(root);
  }
  if (route.section === "home") {
    window.addEventListener("scroll", startMounting, {
      once: true,
      passive: true,
    });
    window.setTimeout(startMounting, 360);
  } else startMounting();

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
    unlockTimer = window.setTimeout(unlock, arrivalDelay);
  }

  function stopRestoring() {
    eraAnchor = undefined;
    restoring = false;
    clearTimeout(anchorTimer);
    cancelAnimationFrame(anchorFrame);
    anchorFrame = 0;
    headerState = {
      ...headerState,
      position: scrollY,
      pivot: scrollY,
      direction: 0,
    };
    queueSpy();
  }

  function correctAnchor() {
    anchorFrame = 0;
    if (!eraAnchor) return;
    const bounds = eraAnchor.root.getBoundingClientRect();
    const furthest = headerHeight - Math.max(0, bounds.height - 110);
    const shift = bounds.top - Math.max(eraAnchor.offset, furthest);
    if (Math.abs(shift) > 2)
      window.scrollBy({ top: shift, behavior: "instant" });
    clearTimeout(anchorTimer);
    anchorTimer = window.setTimeout(stopRestoring, 200);
  }

  function queueAnchor() {
    if (!anchorFrame) anchorFrame = requestAnimationFrame(correctAnchor);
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

  const revisions = new ResizeObserver(() => {
    if (eraAnchor) queueAnchor();
    else if (destination && !smoothArrival) settle();
    else queueSpy();
  });
  for (const { root } of regions.values()) revisions.observe(root);
  window.addEventListener("scroll", queueSpy, { passive: true });
  document.addEventListener("scrollend", () => {
    if (destination) settle();
  });
  const userScroll = () => {
    if (restoring) stopRestoring();
    if (routeLock) {
      window.scrollTo({ top: scrollY, behavior: "instant" });
      unlock();
    }
  };
  window.addEventListener("wheel", userScroll, { passive: true });
  window.addEventListener("touchmove", userScroll, { passive: true });
  window.addEventListener("load", () => {
    if (destination && !smoothArrival) settle();
  });
  mast.addEventListener("focusin", refreshHeader);
  mast.addEventListener("focusout", queueSpy);
  mobile.addEventListener("change", queueSpy);

  const cacheKey = (section: Section, era: EraId) => section + "/" + era;

  async function prepareView(
    section: Section,
    era: EraId,
    id?: string,
  ): Promise<Projection> {
    const body = element("div", "scene-body");
    const view: Projection = { body, clean: !id };
    const dirty = () => {
      view.clean = false;
      if (section === "chronicle") {
        for (const key of prepared.keys())
          if (key.startsWith("chronicle/")) prepared.delete(key);
      }
    };
    for (const type of ["click", "input", "change"])
      body.addEventListener(type, dirty, { once: true });
    if (section === "galaxy") {
      const { mountMap } = await import("./map");
      view.attach = mountMap(body, era, id);
    } else if (section === "worlds") {
      const { makeOrbit } = await import("./orbit");
      const orbit = await makeOrbit(body, era, id, motion);
      view.select = orbit?.select;
      view.attach = orbit?.attach;
      view.dispose = orbit?.dispose;
    } else if (section === "fleet") {
      const { makeFleet } = await import("./fleet");
      view.select = await makeFleet(body, era, id);
    } else if (section === "chronicle") {
      const { makeChronicle } = await import("./chronicle");
      view.select = await makeChronicle(body, era, id, selection);
    } else {
      const { getCollection, getNames, mountRecords } = await import(
        "./records"
      );
      const [entries, names] = await Promise.all([
        getCollection(section),
        getNames(),
      ]);
      view.select = mountRecords(body, section, entries, era, names, id);
    }
    return view;
  }

  function cache(section: Section, era: EraId, view: Projection) {
    const key = cacheKey(section, era);
    prepared.get(key)?.dispose?.();
    prepared.set(key, view);
    if (prepared.size > 18) {
      const oldest = prepared.keys().next().value!;
      prepared.get(oldest)?.dispose?.();
      prepared.delete(oldest);
    }
  }

  function runBackground() {
    if (warming || !warmQueue.length) return;
    warming = true;
    const run = (deadline?: IdleDeadline) => {
      const remaining = warmAfter - performance.now();
      if (remaining > 0 || (deadline && deadline.timeRemaining() < 5)) {
        window.setTimeout(schedule, Math.max(remaining, 32));
        return;
      }
      const task = warmQueue.shift()!;
      void task().finally(() => {
        warming = false;
        runBackground();
      });
    };
    const schedule = () => {
      if (typeof window.requestIdleCallback === "function")
        requestIdleCallback(run);
      else window.setTimeout(run, 40);
    };
    schedule();
  }

  function warm(section: Section) {
    const base = selection.era;
    for (const index of [base + 1, base - 1]) {
      const era = eras[index]?.id;
      if (!era) continue;
      const key = cacheKey(section, era);
      if (prepared.has(key) || preparations.has(key)) continue;
      preparations.add(key);
      const build = async () => {
        try {
          if (selection.era !== base || selection.date || prepared.has(key))
            return;
          const task = prepareView(section, era);
          inFlight.set(key, task);
          const view = await task;
          if (inFlight.get(key) !== task) return;
          inFlight.delete(key);
          if (selection.era === base && !selection.date && !prepared.has(key))
            cache(section, era, view);
          else view.dispose?.();
        } finally {
          preparations.delete(key);
        }
      };
      if (index > base) warmQueue.unshift(build);
      else warmQueue.push(build);
    }
    runBackground();
  }

  async function render(section: Section, region: Region, generation: number) {
    const era = eras[selection.era].id;
    const id = region.id;
    const date = selection.date;
    const key = cacheKey(section, era);
    let note = "";
    let projectedId = id;
    if (!id && date && section !== "chronicle") {
      const { resolveDate } = await import("./date-record");
      ({ id: projectedId, note } = await resolveDate(section, era, date));
    }
    if (region.generation !== generation) return;
    let view = !id && !date ? prepared.get(key) : undefined;
    if (view) prepared.delete(key);
    else {
      const queued = !id && !date ? inFlight.get(key) : undefined;
      if (queued) {
        inFlight.delete(key);
        view = await queued;
      } else view = await prepareView(section, era, projectedId);
    }
    if (region.generation !== generation) {
      view.dispose?.();
      return;
    }
    const previous = region.view;
    previous.dispose?.();
    if (previous.clean && region.era && region.era !== era)
      cache(section, region.era, previous);
    view.clean &&= !date;
    sceneSizes.unobserve(previous.body);
    previous.body.replaceWith(view.body);
    sceneSizes.observe(view.body);
    view.attach?.();
    region.view = view;
    region.era = era;
    region.title.querySelector(".date-fallback")?.remove();
    if (note) region.title.append(element("p", "date-fallback", note));
    region.root.dataset.era = era;
    region.root.dataset.mounted = "true";
    warm(section);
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

  function lock(token: number, initial: boolean) {
    routeLock = token;
    arrivalDelay = initial ? 1250 : 450;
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
    if (restoring) stopRestoring();
    const wasCurrent = current;
    const oldDate = selection.date?.id;
    lock(id, intent === "initial");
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
    region.root.removeAttribute("data-far");
    const previous = region.id;
    region.id = next.id ?? region.id;
    showCurrent(section);
    if (section === "chronicle" && next.id && !region.view.select) {
      await mount(section, Boolean(region.pending));
    } else if (next.id && previous !== next.id && region.view.select) {
      region.title.querySelector(".date-fallback")?.remove();
      region.view.clean = false;
      region.view.select(next.id, false);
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
        ? region.view.body.querySelector<HTMLElement>(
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
    warmAfter = performance.now() + 180;
    const id = ++version;
    destination = undefined;
    smoothArrival = false;
    const anchor = current ? regions.get(current) : undefined;
    const offset =
      eraAnchor?.offset ?? anchor?.root.getBoundingClientRect().top ?? 0;
    clearTimeout(anchorTimer);
    eraAnchor = undefined;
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
        eraAnchor = { root: anchor.root, offset };
        queueAnchor();
      } else queueSpy();
    });
  };
}
