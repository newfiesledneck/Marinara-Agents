# Quartermaster for other packages

How another package keeps its own Quartermaster sheets, opens the dock on them and links the chats it starts to them. For using Quartermaster in a chat, see the [README](../../README.md).

Another package can keep Quartermaster sheets of its own, for something that isn't a chat (a world
in a Home-tab game, say), open the dock on it, read what is worn, and run the tracker with its own
model call. Nothing here changes how a Roleplay chat works. `GET /status` says what an install can
do.

- **Check first.** `GET /api/quartermaster/status` answers `{ packageId, version, features,
  equipSlots, appearanceFeedModes, limits }`. `features` only grows: `scopes`, `owners`,
  `appearance`, `summary`, `settings`, `tracker-routes`, `links`, `prompt-overrides`,
  `batch-items`, `image-styles` and `prompt-rewrite` today. `limits` has the longest
  item and outfit names and descriptions, the portrait size, and how many changes one tracker answer
  may hold.
- **A scope instead of a chat id.** Wherever a route takes `:chatId`, pass `<your package id>:<key>`,
  for example `wanderworld:world-12` (URL-encoded). The package id is lowercase letters, digits and
  `-`; the key is letters, digits, `-` and `_`, at most 100 characters. Every
  `/inventory/:chatId/:ownerId/...` route works with a scope.
- **Owners.** `:ownerId` is `persona`, or a kind and an id such as `persona:<id>`, `character:<id>`
  or your own `local:<id>`. One sheet per scope and owner.
- **Who the owner is.** A scope has no chat to take a persona from, so say it:
  `PATCH /inventory/:scope/:ownerId/owner` with any of `{ personaId, name, appearance, avatarUrl }`.
  A `personaId` is looked up; `name`, `appearance` and `avatarUrl` win over the persona's own.
  `avatarUrl` must be a path on the Engine (starting with `/`). An empty body clears it.
- **What a scope skips.** The appearance macro and "replace persona's real avatar on equip" need a
  chat, so they do nothing for a scope. The tracker Agent only runs in Roleplay chats.
- **Housekeeping.** `GET /scopes/:scope/owners` lists the owners with a sheet.
  `DELETE /scopes/:scope` removes every sheet in the scope and their outfit portraits. Item images
  are shared by every sheet and are kept.
- **What is worn.** `GET /inventory/:scope/:ownerId/appearance` answers `{ mode, text, outfit,
  equipped }`. `text` is what the appearance macro would hold, by the sheet's Feed setting (empty
  while that is Off); add `?mode=equippedNamesDescriptions` (or any other Feed mode) to choose for
  one call. `equipped` is always every worn item as `{ slot, itemId, name, description }`, and
  `outfit` the saved outfit being worn, if any.
- **The narrator's summary.** `GET /inventory/:scope/:ownerId/summary` answers `{ ownerName, text }`:
  worn, carried and stored, with hidden items left out, as a chat's narrator gets it.
- **Settings.** `GET /inventory/:scope/:ownerId/settings` answers `{ settings, defaults }`.
  `PATCH` on the same address changes them.
- **The whole sheet.** `GET /inventory/:scope/:ownerId`. For a scope it includes `revision`, which
  goes up with every saved change, so you can tell when something else wrote to it.
- **The tracker, with your own model call.** `GET /inventory/:scope/:ownerId/tracker/context` answers
  `{ context, promptTemplate, settings, resultShape }`: the sheet as the Agent is shown it (put it
  where the template says `<agent_runtime_context>`), the Agent's prompt, and the JSON it should
  answer with. Send that JSON to `POST …/tracker/apply` as `{ data }`. It is applied exactly as a
  chat turn would be, with the same rules for hidden items and locked descriptions, and answers
  `{ applied, items, outfits, lastTrackerChange, pendingHiddenChanges }`.
- **Adding items from play.** `POST /inventory/:scope/:ownerId/items` adds one
  (`{ name, description, quantity, location, defaultSlot }`); `POST …/items/batch` with
  `{ items: [...] }` adds up to 50 in one save, or none if any entry is refused.
  `location` is `bag`, `equipped:<slot>` or `stored:<place>`.
- **Picture prompts.** `POST …/items/:itemId/image/prompt-preview` and
  `POST …/outfits/:outfitId/portrait/prompt-preview` answer `{ prompt, pieces }`. Send your own
  `template` in the body to use it for that call; the portrait one also takes your own `name`,
  `personaAppearance` and `equippedItems` in place of what Quartermaster would fill in. The
  `generate` routes take the finished `{ prompt }` as it is, and an optional `connectionId`, and
  answer `{ imageDataUrl }` without saving it; save it with `POST …/items/:itemId/image` or
  `POST …/outfits/:outfitId/portrait`.
- **Image styles and rewrites.** `GET /image-styles` answers `{ styles: [{ id, name, promptMode }] }`,
  the Engine's own style presets. The sheet's choice is the `imageStyleId` setting; send `styleId`
  in a preview or generate body to use another for that call (`""` for none). A preview puts the
  style's words in front of the prompt and names it in `pieces.style`; generate sends the style's
  avoid-tags with the picture request. `POST /inventory/:scope/:ownerId/image-prompt/rewrite` with
  `{ prompt, variant, connectionId? }` (`variant` is `prose` or `tags`) answers `{ prompt }`
  reworded by a language model, and saves nothing.
- **Showing pictures.** `GET …/items/:itemId/image` and `GET …/outfits/:outfitId/portrait` serve
  the files. They need the same headers as every route, so fetch them and show the result (an
  `<img>` pointed straight at them only works where no Admin Secret is needed).
- **Build Wardrobe.** `POST …/wardrobe/generate` takes your own `personaContext`
  (`{ description, personality, scenario, appearance, backstory }`) and `connectionId` beside
  its `direction`.
- **Export and import.** `GET …/export` and `POST …/import` use one file format for a chat's sheet
  and a scope's, so a sheet can be carried either way; outfit portraits travel inside the file.
  Importing replaces the items and outfits the sheet had. Item pictures are files shared by every
  sheet on the same Engine, so they come along there, but are not inside the file.
- **Calling the routes.** They sit behind the Engine's privileged gate like every package route:
  send `x-marinara-csrf: 1` on anything but a GET, and `X-Admin-Secret` when the device has one saved.

## Linking a chat to your sheet

When your package starts a real chat (a scene from a world, say), link it and the chat uses your
sheet for as long as the link lasts: its dock, the appearance macro, the narrator's summary and the
tracker Agent all read and write that one sheet. Nothing is copied in, so there is nothing to carry
back when the scene ends.

- `POST /links/:chatId` with `{ scope, ownerId }` (`ownerId` defaults to `persona`) links it.
  It works before Quartermaster is enabled in that chat; the link is used the first time the chat
  looks at its inventory.
- `DELETE /links/:chatId` removes it. The chat's own sheet was kept aside and comes back.
- `GET /links/:chatId` answers `{ link }`, and `GET /scopes/:scope/links` every chat linked to a
  scope. Deleting a scope removes its links.
- The narrator's summary is given to a linked chat even before the Quartermaster Agent is enabled
  there. The tracker itself still only runs once the user enables the Agent in that chat.
- From the client: `window.Quartermaster.linkChat(chatId, { scope, owner })` and `unlinkChat(chatId)`.

## Opening the dock from your package

The Engine only loads Quartermaster's client once a Roleplay chat shows it, so load it yourself
first, with the version from `/status` (the same address the Engine uses, so there is one copy):

```js
await import(`/api/capability-packages/quartermaster/client?v=${version}`);
await window.Quartermaster.open({ scope: "wanderworld:world-12", persona: { personaId } });
```

- `open({ scope, owner, persona, title, theme })` opens the dock on that sheet and reads it afresh.
  `owner` defaults to `persona`. `persona` is optional and is the same as a `PATCH …/owner`
  first. `title` replaces the dock's title. `theme` is `{ vars, font }`: `vars` sets CSS
  variables on the dock only (it reads `--popover`, `--popover-foreground`, `--primary`,
  `--border`, `--radius`, `--muted-foreground`, `--accent` and `--destructive`), `font` its
  font. Both last until the dock closes. The editors the dock opens keep the Engine's look for now.
- `close()`, `toggle(options)` and `isOpen()`.
- `reload(scope, owner)` after you change a sheet through the routes while the dock is open.
- `onChange(fn)` calls `fn({ scope, owner })` after the dock changes a sheet, and returns a function
  that stops it. The window event `quartermaster:changed` carries the same.
- `icon` is the backpack button's SVG, `version` the installed version, and `features` what this
  client API can do (`open`, `reload`, `changed-event`, `icon`, `links`, `title`, `theme`).
- While your sheet is open the dock's root has `data-qm-host="<your package id>"`, for your own
  styles. Closing the dock gives the views back to the chat that was showing.
