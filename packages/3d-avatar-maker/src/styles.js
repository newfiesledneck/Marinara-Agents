// The maker's own styles, kept inside its shadow root so they neither reach the Engine's page nor are
// reached by it. Its colours and rounding are the Engine theme's (its custom properties, which reach into the
// shadow root: --background, --card, --primary and the rest), so the maker matches the user's app. Where the
// page has no theme (the test page), the --am-fallback-* colours stand in, light or dark as the browser is set.
export const STYLES = `
:host { display: block; width: 100%; height: 100%; }
* { box-sizing: border-box; }
.app {
  --am-fallback-bg: #16181d; --am-fallback-panel: #1f2229; --am-fallback-raised: #2a2e37; --am-fallback-line: #3a3f4b;
  --am-fallback-text: #e8eaf0; --am-fallback-soft: #a9afbd; --am-fallback-accent: #7aa2f7;
  --am-fallback-accent-text: #0f1320; --am-fallback-warn: #e0af68; --am-fallback-bad: #f7768e;
  --bg: var(--background, var(--am-fallback-bg));
  --panel: var(--card, var(--am-fallback-panel));
  --raised: var(--secondary, var(--am-fallback-raised));
  --line: var(--border, var(--am-fallback-line));
  --text: var(--foreground, var(--am-fallback-text));
  --soft: var(--muted-foreground, var(--am-fallback-soft));
  --accent: var(--primary, var(--am-fallback-accent));
  --accent-text: var(--primary-foreground, var(--am-fallback-accent-text));
  --warn: var(--warning, var(--am-fallback-warn));
  --bad: var(--destructive, var(--am-fallback-bad));
  /* (Controls are rounded half as much as the theme's cards, panels a little more.) */
  --round: calc(var(--radius, 12px) * 0.5);
  --round-large: calc(var(--radius, 12px) * 0.67);
  position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--bg); color: var(--text);
  font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
@media (prefers-color-scheme: light) {
  .app { --am-fallback-bg: #eef0f4; --am-fallback-panel: #ffffff; --am-fallback-raised: #f1f3f7;
    --am-fallback-line: #cfd4de; --am-fallback-text: #1c1f26; --am-fallback-soft: #5a6172;
    --am-fallback-accent: #2f5fd0; --am-fallback-accent-text: #ffffff; --am-fallback-warn: #9a6a00;
    --am-fallback-bad: #c0304a; }
}
header { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; padding: 8px 12px;
  background: var(--panel); border-bottom: 1px solid var(--line); }
header h1 { font-size: 16px; margin: 0 8px 0 0; font-weight: 650; }
header .grow { flex: 1 1 auto; }
label.field { display: inline-flex; gap: 6px; align-items: center; color: var(--soft); }
.tabs { flex: none; display: flex; gap: 2px; padding: 0 8px; background: var(--panel); border-bottom: 1px solid var(--line);
  overflow-x: auto; scrollbar-width: thin; }
.tabs button { border: 0; border-bottom: 3px solid transparent; border-radius: 0; background: transparent; color: var(--soft);
  padding: 9px 14px 7px; font-weight: 600; white-space: nowrap; }
.tabs button:hover { color: var(--text); }
.tabs button[aria-selected="true"] { color: var(--text); border-bottom-color: var(--accent); }
main { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-rows: minmax(0, 1fr); grid-template-areas: "side stage panel"; }
.side { grid-area: side; width: 300px; min-height: 0; overflow-y: auto; padding: 10px; background: var(--panel);
  border-right: 1px solid var(--line); }
.side[hidden] { display: none; }
.cats { display: flex; flex-direction: column; gap: 2px; margin: 0 0 12px; }
.cats .cat { text-align: left; background: transparent; border-color: transparent; min-height: 32px; padding: 5px 10px; }
.cats .cat[aria-pressed="true"] { background: var(--raised); border-color: var(--accent); font-weight: 600; }
.pick > .says { margin-bottom: 6px; }
.cats > .pick { margin: 4px 0 10px; padding: 0 0 0 6px; border-left: 2px solid var(--accent); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 6px; }
.grid.small { grid-template-columns: repeat(auto-fill, minmax(62px, 1fr)); margin: 0 0 8px; }
.tile { display: flex; flex-direction: column; align-items: stretch; gap: 4px; padding: 4px; min-height: 0; }
.tile .pic { display: block; aspect-ratio: 1; border-radius: calc(var(--round) * 0.67); background-color: var(--bg); background-repeat: no-repeat; }
.tile .label { font-size: 12px; line-height: 1.2; color: var(--soft); text-align: center; overflow-wrap: anywhere; }
.tile[aria-pressed="true"] { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.tile[aria-pressed="true"] .label { color: var(--text); font-weight: 600; }
/* (The stage glows in the theme's own colours: lighter in the middle, towards its text colour at the edges.) */
.stage { grid-area: stage; position: relative; min-height: 0; background: radial-gradient(ellipse at 50% 35%,
  color-mix(in srgb, var(--raised) 86%, #ffffff) 0%, color-mix(in srgb, var(--bg) 88%, var(--text)) 75%); }
.stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; outline: none; }
.stage .views { position: absolute; left: 10px; right: 10px; bottom: 10px; display: flex; flex-wrap: wrap; gap: 6px;
  pointer-events: none; }
.stage .views > * { pointer-events: auto; min-width: 0; }
.stage .note { position: absolute; left: 10px; top: 10px; right: 10px; color: var(--text); pointer-events: none;
  text-shadow: 0 1px 2px rgba(0,0,0,0.5); }
.stage .note.bad { color: var(--bad); pointer-events: auto; }
.panel { grid-area: panel; width: 360px; min-height: 0; overflow-y: auto; padding: 10px 14px 24px; background: var(--panel);
  border-left: 1px solid var(--line); }
.panel.wide { width: 440px; }
.panel > h2 { font-size: 17px; margin: 0 0 4px; font-weight: 650; }
.picked { margin: 0 0 10px; }
.preset { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 4px 10px; align-items: center; margin: 0 0 10px; }
.panel > .swatches { margin: 0 0 16px; }
button.reset { margin-top: 4px; }
.group { margin: 0 0 16px; }
.group > h2, .group > h3 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--soft); margin: 0 0 6px; font-weight: 650; }
.says { color: var(--soft); margin: 0 0 8px; }
details.fold { border: 1px solid var(--line); border-radius: var(--round-large); padding: 6px 10px; background: var(--raised); }
details.fold > summary { cursor: pointer; font-weight: 650; padding: 4px 0; list-style-position: inside; }
details.fold[open] > summary { margin-bottom: 6px; }
details.fold > button { margin-top: 4px; }
.row { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 6px 10px; align-items: center; margin: 0 0 8px; }
.row > .name { color: var(--text); }
.row .ends { display: flex; justify-content: space-between; color: var(--soft); font-size: 12px; }
button, select, input[type="text"] { font: inherit; color: var(--text); background: var(--raised); border: 1px solid var(--line);
  border-radius: var(--round); padding: 6px 10px; min-height: 34px; }
button { cursor: pointer; }
button:hover:not(:disabled) { border-color: var(--accent); }
button:disabled { opacity: 0.55; cursor: default; }
button.main { background: var(--accent); color: var(--accent-text); border-color: var(--accent); font-weight: 600; }
select { max-width: 100%; }
input[type="range"] { width: 100%; accent-color: var(--accent); min-height: 28px; }
.slide { display: flex; gap: 8px; align-items: center; }
.slide input[type="range"] { flex: 1 1 auto; min-width: 0; }
.slide .reset-one { flex: none; width: 26px; height: 26px; padding: 0; line-height: 1; font-size: 15px; }
input.value { flex: 0 0 62px; width: 62px; font: inherit; color: var(--text); background: var(--raised); border: 1px solid var(--line);
  border-radius: var(--round); padding: 3px 4px 3px 6px; min-height: 30px; text-align: right; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.swatches { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.swatch { width: 28px; height: 28px; min-height: 28px; padding: 0; border-radius: 50%; border: 2px solid var(--line); }
.swatch[aria-pressed="true"] { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent); }
.swatches > button:not(.swatch)[aria-pressed="true"] { background: var(--raised); border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent); font-weight: 600; }
input[type="color"] { width: 38px; height: 30px; padding: 0; border: 1px solid var(--line); border-radius: var(--round); background: var(--raised); }
.piece { border: 1px solid var(--line); border-radius: var(--round-large); padding: 8px; margin: 0 0 8px; background: var(--raised); }
.piece .row { margin-bottom: 6px; }
.status { color: var(--soft); min-height: 1.4em; }
.status.bad { color: var(--bad); }
label.check { display: flex; gap: 8px; align-items: center; min-height: 28px; margin: 0 0 4px; }
label.check input { accent-color: var(--accent); width: 18px; height: 18px; margin: 0; }
ol.steps { margin: 6px 0 0; padding-left: 20px; color: var(--soft); }
.says.bad { color: var(--bad); }
textarea { font: inherit; color: var(--text); background: var(--raised); border: 1px solid var(--line); border-radius: var(--round);
  padding: 6px 10px; width: 100%; box-sizing: border-box; resize: vertical; margin: 0 0 6px; }
img.thumb { display: block; max-width: 120px; max-height: 160px; border-radius: var(--round); border: 1px solid var(--line); margin: 4px 0 6px; }
pre.answer { white-space: pre-wrap; overflow-wrap: anywhere; max-height: 240px; overflow: auto; font-size: 12px; color: var(--soft); }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 1100px) {
  .side { width: 250px; }
  .panel { width: 320px; }
  .panel.wide { width: 380px; }
}
/* (Narrow: the avatar stays on top as the categories and controls scroll under it.) */
@media (max-width: 820px) {
  main { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; grid-template-areas: "stage" "side" "panel";
    overflow-y: auto; }
  .stage { position: sticky; top: 0; z-index: 1; height: max(220px, 40vh); }
  .stage .views { gap: 4px; left: 6px; right: 6px; bottom: 6px; }
  .stage .views button, .stage .views select { min-height: 28px; padding: 2px 7px; font-size: 12px; }
  .side, .panel, .panel.wide { width: auto; overflow: visible; border: 0; border-top: 1px solid var(--line); }
  /* (As tall as what's in them: the window scrolls, so a row squeezed to fit it left its last items over the next.) */
  .side, .panel { min-height: auto; }
  .row { grid-template-columns: 96px minmax(0, 1fr); }
}
@media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto; } }
`;
