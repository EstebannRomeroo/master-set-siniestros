import { matches, type Status } from "../lib/progress";
import { detailSources, hiresUrl, normalize, type CardDetail } from "../lib/card-detail";

const q = document.getElementById("q") as HTMLInputElement;
const setSel = document.getElementById("setSel") as HTMLSelectElement;
const chips = [...document.querySelectorAll<HTMLButtonElement>("#status .chip")];
const sections = [...document.querySelectorAll<HTMLElement>(".set")];
const empty = document.getElementById("empty")!;
let status: Status = "all";

function apply() {
  let shown = 0;
  for (const section of sections) {
    let visible = 0;
    if (!setSel.value || section.dataset.set === setSel.value) {
      for (const li of section.querySelectorAll<HTMLElement>(".card")) {
        const ok = matches(
          { num: li.dataset.num!, name: li.dataset.name!, owned: !!li.dataset.owned },
          q.value,
          status,
        );
        li.hidden = !ok;
        if (ok) visible++;
      }
    }
    section.hidden = visible === 0;
    shown += visible;
  }
  empty.hidden = shown > 0;
}

q.addEventListener("input", apply);
setSel.addEventListener("change", apply);
for (const chip of chips) {
  chip.addEventListener("click", () => {
    status = chip.dataset.status as Status;
    for (const c of chips) c.setAttribute("aria-pressed", String(c === chip));
    apply();
  });
}

document.getElementById("pdfBtn")!.addEventListener("click", () => print());

const root = document.documentElement;
try {
  const saved = localStorage.getItem("binder-theme");
  if (saved) root.setAttribute("data-theme", saved);
} catch {}
document.getElementById("themeBtn")!.addEventListener("click", () => {
  const cur = root.getAttribute("data-theme");
  const dark = cur ? cur === "dark" : !matchMedia("(prefers-color-scheme: light)").matches;
  const next = dark ? "light" : "dark";
  root.setAttribute("data-theme", next);
  try {
    localStorage.setItem("binder-theme", next);
  } catch {}
});

// ── Card detail dialog ──
const dlg = document.getElementById("cardDlg") as HTMLDialogElement;
const dlgImg = document.getElementById("cardDlgImg") as HTMLImageElement;
const dlgInfo = document.getElementById("cardDlgInfo")!;
const details = new Map<string, Promise<CardDetail | null>>();
let openId = "";

async function loadDetail(card: { id: string; img: string }): Promise<CardDetail | null> {
  for (const url of detailSources(card)) {
    try {
      const res = await fetch(url);
      if (res.ok) return normalize(url, await res.json());
    } catch {}
  }
  return null;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", cls = "") {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function render(d: CardDetail): Node[] {
  const out: Node[] = [el("h2", d.name)];
  const sub = [...d.tags, d.hp && `PS ${d.hp}`, d.types.join("/")].filter(Boolean);
  if (sub.length) out.push(el("p", sub.join(" · "), "dlg-sub"));
  for (const a of d.abilities) {
    const box = el("div", "", "dlg-move");
    box.append(el("p", `${a.kind || "Habilidad"}: ${a.name}`, "dlg-move-h"), el("p", a.text));
    out.push(box);
  }
  if (d.attacks.length) out.push(el("h3", "Ataques"));
  for (const a of d.attacks) {
    const box = el("div", "", "dlg-move");
    const head = el("p", "", "dlg-move-h");
    if (a.cost.length) head.append(el("span", a.cost.join(" "), "dlg-cost mono"));
    head.append(el("span", a.name), el("span", a.damage, "dlg-dmg mono"));
    box.append(head);
    if (a.text) box.append(el("p", a.text));
    out.push(box);
  }
  for (const t of d.text) out.push(el("p", t, "dlg-text"));
  const facts: [string, string][] = [
    ["Debilidad", d.weakness], ["Resistencia", d.resistance], ["Retirada", d.retreat],
    ["Rareza", d.rarity], ["Ilustrador", d.illustrator], ["Expansión", d.set], ["Regulación", d.regulation],
  ];
  const dl = el("dl", "", "dlg-facts");
  for (const [k, v] of facts) if (v) dl.append(el("dt", k), el("dd", v));
  out.push(dl);
  if (d.flavor) out.push(el("p", d.flavor, "dlg-flavor"));
  return out;
}

async function openCard(btn: HTMLElement) {
  const id = btn.dataset.id!;
  const card = { id, img: btn.dataset.img! };
  openId = id;
  dlg.setAttribute("aria-label", btn.closest<HTMLElement>(".card")?.dataset.name ?? "");
  // Low image as placeholder; swap to the large one once it has loaded.
  dlgImg.src = card.img;
  dlgImg.alt = btn.querySelector("img")?.alt ?? "";
  const hi = new Image();
  hi.onload = () => openId === id && (dlgImg.src = hi.src);
  hi.src = hiresUrl(card.img);
  dlgInfo.replaceChildren(el("p", "Cargando…", "dlg-status"));
  dlg.showModal();
  if (!details.has(id)) details.set(id, loadDetail(card));
  const d = await details.get(id)!;
  if (!d) details.delete(id); // retry on the next open
  if (openId !== id) return;
  dlgInfo.replaceChildren(...(d ? render(d) : [el("p", "No se pudo cargar la información", "dlg-status")]));
}

document.querySelector("main")!.addEventListener("click", (e) => {
  const btn = (e.target as Element).closest<HTMLElement>("button.thumb[data-id]");
  if (btn) openCard(btn);
});
document.getElementById("cardDlgClose")!.addEventListener("click", () => dlg.close());
// A click whose target is the dialog itself landed on the backdrop.
dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
dlg.addEventListener("close", () => (openId = ""));
