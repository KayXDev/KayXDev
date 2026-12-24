// Lee clones y visitas con `gh` y actualiza history.json y traffic.json. Uso: node update.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const OWNER = "KayXDev";
const REPOS = ["Slidge", "Deskitty", "Nox", "Cloudsting", "KayXDev", "Pagina-Web-MC", "Discord-CasinoBot"];
const get = (repo, kind) => JSON.parse(execFileSync("gh", ["api", `repos/${OWNER}/${repo}/traffic/${kind}`], { encoding: "utf8" }));

// history: { repo: { "2026-12-24": [clones, visitas] } }
const history = existsSync("history.json") ? JSON.parse(readFileSync("history.json", "utf8")) : {};
const old = existsSync("traffic.json") ? JSON.parse(readFileSync("traffic.json", "utf8")).repos : [];
const people = Object.fromEntries(old.map(r => [r.name, r.people]));
let read = 0;
for (const name of REPOS) {
  try {
    const c = get(name, "clones"), v = get(name, "views"), days = (history[name] ??= {});
    for (const d of c.clones) (days[d.timestamp.slice(0, 10)] ??= [0, 0])[0] = d.count;
    for (const d of v.views) (days[d.timestamp.slice(0, 10)] ??= [0, 0])[1] = d.count;
    people[name] = [c.uniques, v.uniques];
    read++;
  } catch (e) { console.log("SIN LEER " + name + ": " + String(e.message).split("\n")[0]); }
}
if (!read) { console.log("No se pudo leer ningún repo: no se cambia nada"); process.exit(1); }

const names = REPOS.filter(n => history[n]);
const now = new Date();
const days = Array.from({ length: 14 }, (_, i) => new Date(now - (13 - i) * 86400000).toISOString().slice(0, 10));
const sum = (n, k) => Object.values(history[n]).reduce((t, d) => t + d[k], 0);
writeFileSync("history.json", JSON.stringify(history));
writeFileSync("traffic.json", JSON.stringify({
  at: now.toISOString(), since: names.flatMap(n => Object.keys(history[n])).sort()[0] ?? days[0], days,
  repos: names.map(name => ({
    name, clones: sum(name, 0), views: sum(name, 1), people: people[name] ?? [0, 0],
    c: days.map(d => history[name][d]?.[0] ?? 0), v: days.map(d => history[name][d]?.[1] ?? 0),
  })),
}));
console.log(`Leídos ${read} de ${REPOS.length}`);
for (const n of names) console.log(`${n}: ${sum(n, 0)} clones, ${sum(n, 1)} visitas`);
