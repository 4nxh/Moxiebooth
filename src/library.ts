import { designs, layouts, drawPrint, type PrintChoice } from "./printLibrary";

export function openLibrary(
  host: HTMLElement,
  photo: HTMLCanvasElement,
  saved: PrintChoice | null,
  caption: string,
  date: string,
  choose: (choice: PrintChoice | null) => void,
) {
  host.innerHTML = `<div class="library">
 <div class="proof"><canvas aria-label="Print preview"></canvas></div>
 <div class="tools">
 <div class="lib-head"><button class="exit" aria-label="Back to strips">‹</button> Frames <span class="total"></span></div>
 <input class="search" type="search" placeholder="Search frames" aria-label="Search frames">
 <select aria-label="Theme" class="theme"></select>
 <select aria-label="Finish" class="finish"></select>
 <select aria-label="Print layout" class="format"></select>
 <div class="choices"><button aria-label="Previous frame">‹</button><span aria-live="polite"></span><button aria-label="Next frame">›</button></div>
 <div class="apply"><input class="color" type="color" aria-label="Paper color"><button class="reset" title="Reset paper color">Reset</button><button class="use">SET</button></div>
 </div></div>`;
  const input = (name: string) =>
    host.querySelector<HTMLInputElement>("." + name)!;
  const select = (name: string) =>
    host.querySelector<HTMLSelectElement>("." + name)!;
  const btn = (name: string) =>
    host.querySelector<HTMLButtonElement>("." + name)!;
  const format = select("format"),
    theme = select("theme"),
    finish = select("finish"),
    search = input("search"),
    color = input("color");
  const canvas = host.querySelector("canvas")!;
  let list = designs,
    idx = saved ? designs.indexOf(saved.design) : 0,
    custom = saved?.paper;
  for (const name of ["All themes", ...new Set(designs.map((d) => d.group))])
    theme.add(new Option(name));
  for (const name of ["All finishes", ...new Set(designs.map((d) => d.finish))])
    finish.add(new Option(name));
  layouts.forEach((l, i) =>
    format.add(new Option(l.label + " · " + l.slotCount + "×", String(i))),
  );
  format.selectedIndex = saved?.layout ?? 0;
  function update() {
    const d = list[idx];
    host.querySelector(".total")!.textContent = list.length
      ? idx + 1 + " / " + list.length
      : "0";
    host.querySelector(".choices span")!.textContent = d
      ? d.name + " · " + d.finish
      : "No matches";
    canvas.hidden = !d;
    btn("use").disabled = !d;
    if (!d) return;
    color.value = custom || d.paper;
    drawPrint(
      canvas,
      [photo],
      { design: d, layout: format.selectedIndex, paper: custom },
      caption,
      date,
      true,
    );
  }
  function match() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    list = designs.filter(
      (d) =>
        (!theme.selectedIndex || theme.value === d.group) &&
        (!finish.selectedIndex || finish.value === d.finish) &&
        words.every((word) =>
          [d.name, d.group, d.finish, d.motif]
            .join(" ")
            .toLowerCase()
            .includes(word),
        ),
    );
    idx = 0;
    update();
  }
  function handle(key: string) {
    const step = ["left", "up", "wide"].includes(key) ? -1 : 1;
    if (["menu", "cancel", "strips", "camera", "library"].includes(key)) {
      choose(null);
      return;
    }
    if (key === "ok" && list[idx]) {
      choose({
        design: list[idx],
        layout: format.selectedIndex,
        paper: custom,
      });
      return;
    }
    if (key === "up" || key === "down")
      format.selectedIndex =
        (format.selectedIndex + step + layouts.length) % layouts.length;
    if (["left", "right", "wide", "tele"].includes(key) && list.length)
      idx =
        (idx +
          step * (key === "wide" || key === "tele" ? 10 : 1) +
          list.length) %
        list.length;
    update();
  }
  btn("exit").onclick = () => choose(null);
  btn("use").onclick = () => handle("ok");
  btn("reset").onclick = () => {
    custom = undefined;
    update();
  };
  host
    .querySelectorAll<HTMLButtonElement>(".choices button")
    .forEach((b, i) => (b.onclick = () => handle(i ? "right" : "left")));
  search.oninput = theme.onchange = finish.onchange = match;
  search.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      search.blur();
    }
  };
  color.oninput = () => {
    custom = color.value;
    update();
  };
  format.onchange = update;
  update();
  return handle;
}
