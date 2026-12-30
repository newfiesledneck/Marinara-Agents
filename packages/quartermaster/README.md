# Quartermaster

A per-chat RPG character sheet and inventory manager with equip slots around your character's
portrait, a full inventory with item locations, saved outfits, and AI-generated images — in a
draggable floating dock, plus a native tracker panel view.

**Requires a Marinara Engine release after 2.5.4** (Capability API 1.877). Roleplay only (no Game
Mode yet), persona only (no party/NPC support yet).

## Install and enable

Open **Agents → Agent organizer**, install **Quartermaster**, and restart
when prompted. In each Roleplay chat, open **Chat settings → Agents**, enable agents, add
Quartermaster under **Tracker agents**, and select its model connection. Installing the package
does not enable it in every chat. Open its dock from the launcher above the tracker panel.

## The main feature: an LLM tracker that runs on its own

Quartermaster's core feature is the tracking agent — set it up once, and it keeps running every
turn without you ever needing to open the dock again. It reads the story and creates, equips,
unequips, stores, and discards items on its own, no manual upkeep required.

Everything else is optional, for when you want more:
- **Outfits and images** are extras for anyone who wants deeper wardrobe management or visuals —
  not required to get value from the tracker.
- The **appearance macro** only updates automatically if you've placed it in your persona card's
  Appearance block; leave it out and Quartermaster won't touch your persona at all.

## The Dock

Opened from the chevron above the Engine's native tracker panel. A floating, resizable window with
its own UI size and Thumbnail size controls, split into two top-level tabs:

- **Inventory** — Pending item changes (only while the agent is waiting on you, see Hidden items
  below) and Recent item updates (see below) above three sections: **Outfits**, **Equipped
  items** (around your portrait), and **Bag**. Each section can be collapsed to a narrow strip to
  save space, and they stack vertically instead of side-by-side once the dock (or your screen) gets
  narrow.
- **Settings** — grouped under Appearance, Card wardrobe, Hidden items, Display, Image Generation, and Data, with a
  small `?`
  next to anything that needs more explaining than its label alone — tap or hover it for details,
  rather than a permanent paragraph taking up space whether you need it or not.

Matches whatever theme you're running — no separate light/dark setting to configure. Should work on
mobile, though this hasn't actually been tested yet.

## Equip Slots & Outfits

**24 equip slots** arranged around the portrait: head, neck, eyes, ears, armor (torso/legs),
three clothing layers each for torso and legs, underwear (top/bottom), back, hands, a weapon slot
for each hand, belt, socks, feet (footwear), and three Extra wearable slots. Each slot shows the
equipped item's own image, or built-in art if it doesn't have one.

**Layered clothing** goes inside out, one item per layer: **Inner** clothing is the first layer
over underwear, **Mid** goes over it, and **Outer** over that. A suit is a dress shirt (inner), a
waistcoat (mid), and a jacket (outer); shorts over tights put the tights in inner and the shorts in
mid. Something worn on its own just uses the inner slot. On the portrait ring each region's three
layers share one stack of cards: the front layer shows in full, the others as narrow tabs beside it
(outlined like any slot when something's worn there). Use the arrows on the card, or tap a tab, to
bring another layer to the front. The outermost worn layer is in front when the dock opens.
The **Extra wearable** slots are for anything worn that no other slot fits — a second necklace,
rings, a coat over a suit jacket.

**Saved outfits** snapshot your current equip state under a name, and can carry their own
description text too (the whole-look description — this feeds both outfit-portrait generation and
Generate outfits):
- Equip, take off, edit, or **resnapshot** it (update it to whatever's currently equipped) any time.
- Each outfit takes a set of slots, its **footprint**. Some of those slots hold the outfit's
  **linked items**; the rest just belong to the outfit (plate armour that covers your head with no
  helmet item, or a dress that covers your legs as well as your torso). An outfit saved before
  footprints existed takes the slots of its linked items.
- **Equipping** an outfit puts its linked items in their slots and moves anything else in its
  footprint to the Bag. Items in other slots stay on: a tank top under plate armour stays on when the
  armour goes on, and when it comes off.
- **Take off** (on the worn outfit's card, and in the Tracker panel) moves its linked items to the
  Bag and leaves everything else on. **Unequip all** takes off everything. While an outfit is worn,
  **Unequip other items** under Unequip all takes off everything that isn't part of it.
- While an outfit you or the Agent put on is worn, its footprint slots are its own. Equipping
  another item into one tells you to take the outfit off first, and an empty footprint slot shows
  the outfit's name, greyed out. Taking one of its linked items off by hand means the outfit is no
  longer worn. An outfit that only matches what you're wearing (from before 0.5.0) doesn't lock
  its slots until you equip it again.
- Turning Underwear, Armor or Weapons slots on while an outfit is worn puts on its pieces for those
  slots, and turning them off takes those pieces off; the outfit stays worn either way.
- **Edit** an outfit to set its footprint: tick the slots it takes and press Save slots. A slot with
  a linked item shows the item; unticking it unlinks that item (the window says so before you save),
  and the item stays in your inventory. On the worn outfit, an item in a slot you tick goes to the
  Bag. **Suggest slots from description** asks the model to read the outfit's description and ticks the slots it describes, each
  with the words it came from. Weapon and Extra wearable slots are listed but left unticked. Pieces
  it isn't sure about are listed under the grid. Nothing is saved until you press Save slots.
- **Extract items** (⋯ menu) reads the description the same way and proposes one item per piece,
  for you to rename, describe, move to another slot, remove, or swap for an item you already have.
  Two items for one slot are marked until you fix them. Nothing is created until you press Save; then
  the items are created and linked, and the footprint gains their slots. A dress fills one slot and
  keeps its second slot in the footprint.
- **Edit items** (⋯ menu) opens the same window for any outfit: link or unlink items, change their
  slots, or add new ones. Removing an item from the outfit keeps its slot in the footprint. Items
  you add to the worn outfit go on straight away.
- The dock shows which outfit is worn: the one you or the Agent put on last, as long as its linked
  items are still in their slots. Otherwise, the saved outfit that matches what you're wearing.
- Give an outfit its own portrait (uploaded or generated) and the dock shows that in place of
  your persona's usual avatar whenever it's equipped. For Marinara to show it as the chat's
  avatar too, see "Outfit pictures as your avatar" below.
- **Hide** an outfit from its ⋯ menu to keep it from the agent (see Hidden items below).

## The Card wardrobe

A character or persona card can have a Wardrobe of its own: outfits and Forms (transformations),
each with pictures, set in the card editor. Quartermaster shows the Wardrobe of the card you play in
the chat, and it never changes the card itself. What the chat wears from it is stored on the chat,
the same as picking it in Chat Settings, and Marinara shows that item's avatar picture.

- **Forms** sit above the outfits. A Form changes the body; wearing one doesn't take the outfit
  off. One Form is worn at a time: **Wear** puts one on and **Take off** on the worn one takes it
  off. Quartermaster's own Forms have its accent outline.
- **Card outfits** are listed with Quartermaster's, marked **Card**. The card's default outfit has a
  star. Above the list, **Card outfit:** names what the chat wears from the card, or says **Taken
  off**. A Form that hides the default outfit doesn't count as taking it off.
- **Equip** on a card outfit makes the chat wear it, and the Quartermaster outfit you had on comes
  off so the two don't both describe your clothes. **Take off** takes the card outfit off.
- A card outfit starts with no footprint. **Set footprint** or **Extract items**
  (⋯ menu) gives it slots and items like any outfit. When you save, Quartermaster keeps them in a
  copy linked to the card item; Cancel leaves nothing behind. The dock shows the two as one outfit.
  Equipping it puts its items on and the chat wears the card item. A copy with no footprint takes
  off the Quartermaster outfit you had on, as the card outfit's own Equip does.
- If a linked outfit's card item was deleted, Equip says so and offers to unlink it. A link to a
  deleted item, or to another card, is described in the macro like any Quartermaster outfit.
- Quartermaster's own outfits, Forms and portraits have a thicker accent outline: they aren't on
  the card. A Quartermaster portrait says so when you hover it.
- **From card…** (beside Generate outfits…) copies a card outfit or Form into Quartermaster as a
  linked copy you can edit, with its picture as the outfit's portrait if you want. The copy doesn't
  follow later card edits by itself: **Changed on card** shows when the card item differs, and
  **Update from card** (⋯ menu) copies its name and description again.
- **Export for card…** (⋯ menu of a Quartermaster outfit or Form) opens a window with every field
  the card has: name, summary, description, tags, default outfit, and for an outfit's portrait its
  caption, **Avatar while worn**, **Reference for image generation** and **Only the outfit**. It
  saves Marinara's Wardrobe JSON with the picture inside. In the card editor, open the Wardrobe and
  choose Import. Set the sprite folder there too. The dock then shows two outfits: the Quartermaster
  one and the new card one. **Link to card** on the Quartermaster outfit gives the card outfit its
  items and footprint; or delete the Quartermaster outfit.
- **Copy to Quartermaster** (⋯ menu of a card outfit or Form) makes a plain Quartermaster copy, not
  linked to the card item.
- The dock's portrait follows Marinara's rule for the chat's avatar: a worn card Form's picture,
  else the worn card outfit's, else the worn outfit's Quartermaster portrait, else your avatar.
  Marinara doesn't yet tell packages which picture is the avatar, so the dock shows an item's first
  picture; click a card picture (or **Next card picture**) to show another.
- A Quartermaster outfit you put on while a card outfit is worn takes the card outfit off, so only
  one outfit is worn.

## Inventory (the Bag)

**+ Add item** opens a small modal (name, description, quantity, and where it lives) rather than
leaving an add form always open and eating space above the list:
- **Bag** (just carried), a **named stash** (e.g. "in the car," "at home" — not carried on your
  person), or **equipped** in a specific slot.
- Give an item a **default slot**, so it always knows which slot it belongs to when equipped using
  the "Equip" buttons.

Each item's card shows Hide, Edit and Delete behind a small **⋯** menu — only Equip stays a
visible button — so the description gets more room instead of clipping. Turn on **Quick delete**
in Settings → Display to also get a Delete button on every item and outfit card (it still asks
first). Quick delete is saved in this browser, so it applies to every chat on this device. Slot and stash info only shows on
the card when there's actually something to say (a default slot set, or a named stash) — a plain
bag item with no default slot shows neither line at all.

The Bag is split into four tabs so a busy inventory stays easy to scan:
- **Items** — everything else.
- **Wearables** — anything with a default slot set.
- **Stored** — anything tucked away in a named stash (this wins over "wearable" if both apply).
- **Hidden** — items you've hidden. By default they show only here; turn off "Hidden items only in
  the Hidden tab" to also see them, marked Hidden, in their usual tab.

Other conveniences:
- **Quantity** adjusts right on the item's card — no need to open the full editor for the one
  field you're touching constantly.
- **Favorite** an item with the star next to its name — favorited items always sort to the top of
  whichever Bag tab they're in, so frequently-used items don't get buried as the list grows.
- **Search** works two ways: by name, or by which slot an item's set to fill by default.
- Click an **empty equip slot** on the portrait ring and the Bag auto-filters to whatever could
  actually fill it — including stashed items, not just what's sitting loose in the bag.
- **Export/Import** your whole setup (items, outfits, settings) as a JSON file — carry your setup
  between chats, or back it up before reinstalling Marinara Engine.

## Hidden items & locked descriptions

**Hide** an item or outfit from its ⋯ menu when the agent shouldn't know about it (a surprise
gift, a disguise, something stashed away). The agent never sees a hidden item, except while you're
wearing it: putting one on shows it for as long as it's worn, and taking it off hides it again.
Hiding something you're wearing takes it off. Equipping an outfit always puts on and takes off its
hidden pieces, whoever equips it. The agent can always take off a hidden item you're wearing.

Settings → Hidden items decides what happens when the agent tries to change a hidden item anyway:
- **Ask before agent changes to hidden items** (on by default): the change waits for you. A popup
  shows what would change, side by side, with **Accept changes** and **Keep old item details**.
  Closing the popup leaves the change under **Pending item changes** in the dock until you decide.
  If the item changed in the meantime, you see all three versions and pick which to keep. Accepted
  changes appear in Recent item updates and can be reverted.
- **Hidden item access** (used when not asking; when asking, it only decides whether the popup's
  "Show (unhide) this item" box starts ticked):
  - *Only you can change it — stays hidden* (default): the agent's changes are skipped. It can
    still take a worn hidden item off.
  - *Only you can change it — becomes shown*: the agent's description, quantity and removal
    changes are skipped, but it can equip or move the item, which then shows it.
  - *Agent can change it — stays hidden*: the agent's changes apply. It stays hidden, showing only
    while worn.
  - *Agent can change it — becomes shown*: the agent's changes apply and the item becomes shown.
- **Generate outfits can use hidden items** (off by default): see Generate outfits below.
- **Hidden items only in the Hidden tab** (on by default): see the Bag tabs above.

**Lock** an item's description with the lock button at the top of the description in its editor.
The agent then never changes that description, hidden or not; the card shows a small lock. Your
own edits still work, and so do changes you choose yourself (accepting a pending change, Revert,
Restore inventory, or overwriting it in Generate outfits).

These settings are per chat, are included in Export/Import, and leave pending changes out of the
export.

## Item Images & Generated Art

Give any item — or any saved outfit — its own picture, three ways:
1. **Auto-match**: drop images into your Engine's `data/package-data/quartermaster/items` folder,
   named to match; item pictures show up on their own. This makes sharing a full image pack with
   friends as simple as sharing that folder.
2. **Upload** one directly from the item or outfit's card.
3. **Generate** one with AI: pick Generate, review (and optionally tweak) the filled-in prompt,
   then go. Uses whichever image connection you've picked in Settings → Image generation, and both
   prompt templates (item images, outfit portraits) are fully editable there too — pre-filled with
   sensible defaults so you're editing, not writing from scratch.

An image you upload or generate is **saved to the item**: it keeps that picture even if you rename
it. Everything else is matched by name, as before: image-pack files, images uploaded before
Quartermaster 0.1.32 (saved to the item the first time it's renamed), and items you've unlinked.
Image files are shared by name across chats, so an "Apple" in another chat with no saved image of
its own shows the same picture. A new image never replaces an existing file; it's saved as
`apple (1).png`, `apple (2).png` and so on.

- **Bag cards** have an **[i]** on the image showing the file and where it came from: *Uploaded
  filename*, *Generated filename*, or *Matched by name*.
- The **item editor** shows the same under the item's name, with **Unlink** when the image is
  saved to the item. Unlink only changes this chat's item: it goes back to matching its name, and
  the file stays. Rename "Apple" to "Orange", unlink, and it picks up an orange image if there is one.
- The **×** on the image in the item editor offers **Delete file**, which deletes the image file for
  every item using it in every chat, or **Unlink**. Image-pack files (in a subfolder) are never
  deleted from Quartermaster.

Settings also has a **Refresh images** button, which re-checks every item for a matching image. If
you've just dropped new images into the items folder for items that were missing pictures, click
Refresh images and they'll pick up the new files.

**Generate missing images…**, in the same place and at the end of Build wardrobe, lists items
and saved outfits without a picture. Tick the ones you want: they're drawn one after another from
your prompt templates, and each is saved as soon as it's there. Nothing starts ticked, because most
image services charge for every image. You can cancel, try only the ones that went wrong again, or
close the window and open it again while it works; switching to another chat stops it. Items whose
image couldn't be checked are counted but not listed, and hidden items are listed only where the
dock shows them outside the Hidden tab.

## The Quartermaster Agent (automation)

An agent that reads each turn's narration and keeps your inventory in sync on its own — adding and
removing items, equipping and unequipping them (individually or as a full saved outfit) as the
story calls for it. Its prompt is fully editable from the Agents menu, within the constraints of
the JSON output it needs to produce. (A customized prompt keeps your version after updates, so
reset it to the default to pick up new slots or rules from a newer version.) Each change it reports quotes the words from the latest message that show it, and a change whose
words aren't in the message is left out. It targets specific changes each turn rather than re-stating
the whole inventory, so an item it doesn't mention is never at risk of being dropped, no matter how
large your inventory gets.

The Agent is told which slots the worn outfit takes. An item it puts in one of them goes to the Bag
instead, so the outfit stays on, and it can take the whole outfit off when the story says so.

It also sees the card's outfits, listed like its own, and the Forms ([F1], [F2]...), Quartermaster's and
the card's. It can put an outfit or Form on and take it off; a Form changes the body and leaves the
outfit on. **Let the tracker change outfits** (Settings → Card wardrobe) decides whether it may:
**On**, **Off**, or **Auto** (the default), which is off in chats where Persona Stats runs, or where
the Character Tracker runs and the card you play is also in the chat's cast, because those can
change outfits and Forms too. Item tracking works either way. A customized prompt
keeps working; reset it to get the Form lines.

- **Generate outfits** (called Build Wardrobe before 0.6.0): choose **Outfit** or **Form** at the
  top. For outfits, describe a style in plain language and get back a proposed set of new items
  and outfits to review before anything's added — it'll reuse wearable items you already have
  instead of always inventing new ones, and can give one with no slot a slot. Outfit pieces it
  couldn't place are listed under Skipped when it's done. Set how many outfits you want in the
  **Outfits** box (1 to start, up to 10). Uses the *same* connection as the tracking agent (set once
  in the Agents menu — switch it there and both move together). Hidden items are left out unless
  you turn on "Generate outfits can use hidden items". Whenever a proposal uses a hidden item, you
  see its details beside the new ones and choose **Overwrite with new details**, **Keep hidden
  item's details**, or **Skip** (the default, which leaves it out of those outfits), and whether to
  show it again. For a **Form**, describe it and get back a name, a one-line summary and a
  description of the body, to edit before you add it. A Form has no items. It reaches the narrator
  through the macro and the narrator's note, and the chat can wear it from the card once you export
  it and import it there.
- **Recent item updates**: a collapsible section on the Inventory tab (right next to Restore
  Inventory below) showing what the last turn actually added, changed, or removed — colored rows
  (green/yellow/red) with a Revert button beside each one, for undoing one specific mistake without
  touching anything else the turn got right. Reverting refuses rather than overwrites if that item
  has changed again since, so it can't clobber something newer. Under each row is the quote from
  the chat the agent gave for that change. Its Unsure notes, and any reasoning it gave, show at the
  bottom, even on a turn that changed nothing. Collapsed, the header still shows a
  compact `+N ↑N −N` count so you can tell at a glance whether there's anything worth expanding for.
- **Turn notifications**: a brief toast for each thing the agent just did ("Blue Hat added to
  inventory," "Blue Hat equipped to Head") — appears in the corner of the screen for a few seconds
  and fades away on its own, so you can tell what changed during ordinary roleplay without opening
  the dock at all. A turn touching a lot at once collapses the rest into one "+N more changes" toast
  instead of flooding the screen.
- **Restore inventory**: a whole-state safety net right beside it, for when a turn goes wrong in a
  bigger way than a single item. Revert to the inventory state from right before the agent's last
  automatic update, in one click — even with no export file to fall back on. (This only rewinds
  the agent's own last change, not any manual edits you've made since.)

## The Appearance Macro

Drop `{{getvar::quartermaster_appearance_persona}}` into your persona's Appearance field once, and
Quartermaster keeps it updated automatically from then on — feeding your current outfit or
equipped items to anything that reads the persona's appearance, like Illustrator. Pick what it
feeds in Settings → Appearance:
- **Off**, **Outfit name**, **Outfit description**, or **Outfit name + description** — for the
  saved outfit you're wearing. With no matching outfit (or a hidden one, or one without that text),
  it uses the matching equipped-item option instead. Items you wear that aren't part of the outfit
  follow as "Also wearing …".
- **Equipped Item Names**, **Equipped Item Descriptions**, or **Equipped Item Names +
  Descriptions** — every item you're wearing, outermost layers first. An item with no description
  uses its name.

Names and descriptions are written as "Red baseball hat, A weathered red baseball hat. Black
sneakers, A pair of sporty black sneakers." Outfit portrait prompts use the same choice. Leave the
macro out, and it does nothing — no forced changes to your persona.

The narrator also gets a short inventory note each turn. Its "Equipped" line lists the items that
aren't part of the worn outfit. The outfit itself is described there only when the macro isn't in
your persona's Appearance, so the narrator reads about it once.

Marinara already describes a card outfit and Form the chat wears, so the macro and the note leave
those out. A worn outfit linked to a card item is left out too; only the other items are listed.
A worn Quartermaster Form comes first ("Form (Wolf): grey fur…"), then a Quartermaster outfit,
then the other items. While a Form is on, your items stay on and are listed. A card Form with a
description replaces the card's whole Appearance, macro included, while it's worn; put the macro in
the Form's description too if you want it then.

## Tracker panel

The chevron above the Engine's native tracker panel opens the Dock.

The tracker panel itself also always shows its own "Quartermaster" section alongside the Engine's
other tracker sections — click it to expand three independently-collapsible sub-sections:
- **Equipped** — with a one-click unequip per item.
- **Outfits** — with Equip and Take off buttons.
- **Inventory** — everything not currently equipped, grouped by where it's kept (Bag first, then
  each named stash as its own labeled group), so you're never seeing an item listed twice.

Hidden items and outfits are marked Hidden here too.

## Outfit pictures as your avatar

Quartermaster no longer changes your persona's avatar. Marinara does it through the card's
Wardrobe: an outfit or Form whose picture has **Avatar while worn** ticked becomes the chat's
avatar while the chat wears it.

1. On the outfit's ⋯ menu, choose **Export for card…**, keep **Avatar while worn** ticked under
   its portrait, and save the file.
2. In the card editor, open the Wardrobe and choose Import.
3. Back in the dock, **Link to card** on the outfit, then **Equip** it. The chat wears the card
   item, and Marinara shows its picture.

### Updating from 0.6.0 or earlier

Up to 0.6.0, the setting "Replace persona's real avatar on equip" could put an outfit's portrait on
your persona itself. Quartermaster puts back the avatar the persona had before, and deletes its
copies of the portrait, in two places:

- When Marinara starts, any persona still showing one of those copies gets its own avatar back,
  whichever chat made the copy.
- When you open the dock in a chat that used the setting, that chat's remaining copies are deleted.
  Copies saved before 0.3.5 are only known to their chat, so this is also when a persona gets its
  avatar back from one of those.

If you changed the avatar yourself since, yours stays and only the copy is deleted. If the persona
was deleted, only the copy goes. A copy that any persona still shows is never deleted. A copy from
before 0.3.5 that another persona shows stays until you open the dock while playing that persona.

If something stops the cleanup (Marinara couldn't save the persona, say), it's tried again the
next time Marinara starts or the dock opens.

## Planned

- **Party / multi-character support** — persona-only today; the storage layer's already built to
  extend to this without a rewrite.
- **A distributable item-image pack** — image matching already works today, and sharing a pack
  with friends is already possible; a curated official one just isn't decided yet.
- **Game mode support** — Roleplay-only for now; being investigated as a later expansion.
- **Optional automatic image generation** for newly-created items — on/off toggle, not yet built.
- **Optional stat boosts on equipped items** — numeric modifiers an item could grant while worn
  (+2 STR, +5 HP, etc.); not yet built.
- **Deeper integration with other agents** — beyond the appearance macro Illustrator already
  reads, exposing equip/inventory state for other packages to build on.
- **A paperdoll alternative to the portrait ring** — equipped item art layered directly onto the
  persona's portrait instead of icons around its edge; a bigger visual lift than the current ring.
- **Drag-and-drop equip** — drag an item card straight onto a portrait slot instead of using the
  Equip button.

## Contributing

```text
packages/quartermaster/
├── src/            # plain-JS client modules — edit these; concatenated into client.js
├── icons/          # bundled slot artwork (WebP)
├── server.mjs      # hand-authored server routes
├── agents.json     # hand-authored tracker-agent definition
├── client.js       # generated — do not edit
├── manifest.json   # generated — do not edit
└── locales/en.json # generated — do not edit
```

Rebuild after any change:

```sh
node scripts/build-quartermaster-package.mjs
```

This regenerates `client.js`/`manifest.json`/`locales/en.json`, hashes `server.mjs`/`agents.json`
and every bundled icon, and writes `artifacts/quartermaster-<version>.zip` — refusing to silently
overwrite an already-released version's artifact file if you forget to bump `VERSION` first.

## Changelog

### 0.7.3
- The dock loads card outfit and Form pictures from Marinara's own address, as the chat does. Before,
  they could fail to load and show No portrait.
- A card picture that won't load is skipped for the session, and the dock shows the next picture:
  the outfit's Quartermaster portrait, else your avatar.
- The Agent no longer sees which outfits and Forms are from the card.

### 0.7.2
- Copy to Quartermaster makes a copy that isn't linked to the card item.
- A Quartermaster outfit you put on takes the card outfit off, so only one outfit is worn.
- Items you extract or add to the worn card outfit go on straight away.
- Suggest slots is now only in Set footprint, as Suggest slots from description.
- The rows in Extract items and Edit items are labelled Item, Slot and Description.
- Clearer steps for Export for card.
- Labels use sentence case, as the rest of Marinara does.

### 0.7.1
- An item count goes up to 99,999,999. A higher count, from the Agent or typed in, is saved as
  99,999,999.

### 0.7.0
- The setting "Replace persona's real avatar on equip" is removed, with its warnings. Use the card
  Wardrobe's **Avatar while worn** instead; see "Outfit pictures as your avatar" above.
- When Marinara starts, and when you open the dock in a chat that used the setting, Quartermaster
  puts back your persona's own avatar and deletes its copy of the portrait. An avatar you changed
  yourself since stays, and a copy any persona still shows is never deleted. A failed step is tried
  again at the next start or the next time the dock opens.
- Old sheets and export files still load. Their avatar setting is ignored.

### 0.6.0
- The dock shows the Wardrobe of the card you play: its Forms on top, its outfits with
  Quartermaster's, marked Card, with a star on the default outfit and a "Card outfit:" line that
  says what the chat wears, or Taken off. Wearing one changes what the chat wears, the same as Chat
  Settings. Quartermaster never changes the card.
- Set footprint, Suggest slots and Extract items work on card outfits. Quartermaster keeps the slots
  and items in a copy linked to the card item.
- From card… copies a card outfit or Form into Quartermaster. Changed on card and Update from card
  show and bring over later card edits; nothing follows by itself.
- Export for card… saves a Quartermaster outfit or Form, with its portrait and picture settings, as
  Wardrobe JSON for the card editor's import. Choose Append there. Link to card then links the two.
- Quartermaster's own outfits, Forms and portraits have a thicker accent outline.
- Build Wardrobe is now Generate outfits, and can make a Form: a name, a summary and a description
  of the body.
- The Agent sees Forms ([F1], [F2]...) and card outfits, and can put them on and take them off
  (equipForm, takeOffForm). Reset a customized prompt to get the new lines. The new setting **Let
  the tracker change outfits** (Settings → Card wardrobe) is Auto, On or Off; Auto leaves it off in
  chats where Persona Stats runs, or the Character Tracker runs with the card you play in the cast.
  Item tracking doesn't change. Restore inventory also puts back a card outfit or Form the restored
  turn changed.
- The appearance macro and the narrator's note leave out what Marinara already says about the card
  outfit and Form. They describe a Quartermaster Form, a Quartermaster outfit and the other items.
- The macro is written without changing the chat's last-updated time, and keeps the chat's Wardrobe
  pick as it is.
- A generated picture that comes back after you left the chat and returned isn't saved to it.
- An empty connection set on the Agent or chat counts as none.

### 0.5.0
- The Agent has a new default prompt. Each change it reports quotes the latest message, and a
  change whose words aren't there is left out. A customized prompt keeps working; reset it to
  get the new one.
- The Agent remembers the slot of an item it puts on, and is told which slots you turned off.
- Slot names like "Clothing Torso" or "shoes" now reach the right slot. A word that could mean
  several slots, like "torso", leaves the item in the bag.
- When the Agent leaves out where an item is, a worn item stays on.
- The Agent sees the items in each outfit (never hidden ones), so putting on an outfit's pieces,
  or naming something close to it, equips the outfit instead of each piece.
- Recent item updates shows the words from the chat behind each change. Its Unsure notes now
  stay after a reload; before, they were lost.
- The dock and the Tracker panel load the latest changes each time they open, instead of
  showing what they had until something else made them reload.
- The quantity box on an item card is as wide as its number. It showed one digit before.
- A change the Agent sends with empty fields (`"quantity": null`, `"description": ""`) leaves those
  fields alone. Before, it set the quantity to 0 or wiped the description.
- A quote with a word like "constructor" no longer stops the whole turn.
- A turn that only equips an outfit shows it in Recent item updates instead of "Nothing changed".
- Build Wardrobe has an Outfits box (1 to start, up to 10) and makes exactly that many, each
  with its own items. Pieces it couldn't place are listed under Skipped. It can give an existing
  item with no slot one, and only offers the slots you have turned on. An Extra wearable piece
  whose slot another piece took moves to the next free Extra wearable slot. A piece an outfit names
  twice is used once.
- Outfits have a footprint: every slot they take while worn. Some slots hold the outfit's linked
  items, the rest just belong to it (plate armour that covers your head with no helmet). Set it by
  ticking slots in Edit outfit, or press Suggest from description (also Suggest slots in the ⋯
  menu) to have the model read the description and tick what it describes, each slot with the words
  it came from. Weapon and Extra wearable slots come back unticked. Nothing saves until you press
  Save slots. An outfit from before 0.5.0 takes the slots of its linked items, so nothing changes
  until you edit it.
- Equipping an outfit puts its items on and moves other items in its footprint to the Bag. Items in
  other slots stay on. Before, everything else came off.
- The worn outfit's card and the Tracker panel have Take off, which moves its items to the Bag and
  leaves the rest on. Before, that button took off everything. Unequip other items, under Unequip
  All while an outfit is worn, takes off everything that isn't part of it.
- While an outfit is worn, equipping another item into one of its slots is refused with a message
  saying to take the outfit off first, and its empty slots show the outfit's name. This applies to
  outfits put on from 0.5.0; one that only matches what you wear doesn't lock its slots. Accepting
  a held change or a Revert that would put an item in one of those slots puts it in the Bag. A
  Revert that puts an outfit's piece back makes that outfit worn again.
- The outfit you or the Agent put on last is the one shown as worn, as long as its items are still
  in their slots. Before, the dock guessed from what was equipped.
- Extract items (⋯ menu) reads an outfit's description and proposes its items to rename, move,
  remove or swap for one you have, before anything is created. Edit items opens the same window for
  any outfit.
- The Agent is told which slots the worn outfit takes. An item it puts in one goes to the Bag,
  unless the same turn takes off the outfit's piece there ("takes off her helm and puts on her straw
  hat" works in either order). Its
  default prompt has a takeOffOutfit answer for taking the outfit off; reset a customized prompt to
  get it.
- The appearance macro's "Also wearing" and the narrator's Equipped line list only items that aren't
  part of the worn outfit. The narrator's note describes the outfit itself only when the macro isn't
  in your persona's Appearance.
- Build Wardrobe's outfits save their footprint, including the slot of a piece that clashed with
  another.

### 0.4.0
- Generate missing images: one window lists items and saved outfits without an image. Tick the ones
  you want, and they are drawn and saved one after another. You find it in Settings → Image
  generation and at the end of Build wardrobe.
- When an image can't be made, that window shows the reason the image service gave.

### 0.3.10
- Buttons, titles and labels use a capital only at the start and for names, as the rest of
  Marinara does. Nothing else changes.

### 0.3.9
- Quartermaster also runs in the Marinara phone apps when Marinara runs on the phone itself.
  Nothing changes on a computer.
- Needs a Marinara release after 2.5.4 (Capability API 1.877). Older versions of Marinara keep
  the Quartermaster they have.

### 0.3.8
- You can retry a portrait change after a failed persona save, even after a restart.
  A delayed save now uses the latest appearance setting for the next reply.

### 0.3.7
- A rejected settings save now leaves your persona's avatar in place. If another edit
  reached the sheet first, reload Marinara before changing portrait replacement again.

### 0.3.6
- Two chats that share a persona now restore the original avatar when you turn off
  portrait replacement, even after a failed outfit save and a restart.
- If you leave the tab during an avatar change, the warning gets its full four seconds
  when the browser displays it.

### 0.3.5
- Overlapping tracker replies now use the items and outfits each request saw. A malformed tag
  like `[1] [2]` can no longer remove item 12.
- If the sheet rejects a portrait replacement or outfit deletion, chat keeps the saved
  appearance. The dock warns you if your persona's avatar already changed. Reload Marinara
  and check the avatar before trying again.

### 0.3.4
- **The Agent changes the item it was shown.** Items and outfits are tagged by their place in the
  list the Agent reads. If you deleted or added something in the dock while it was answering, a
  tag could land on a different item. Tags now name the items the Agent was shown, and a change
  aimed at one you deleted meanwhile is skipped.

### 0.3.3
- **Chats where you play a character card work.** Marinara lets you play a character card in place
  of a persona. In those chats the dock now shows that character's avatar, and outfit portrait
  prompts and Build wardrobe use the character's name and appearance. "Replace persona's real
  avatar on equip" can't be turned on there, since only a persona's avatar can be replaced.
- **The Agent's changes aren't skipped when the model writes a tag with its brackets**, as in
  `"[3]"` or `"[A]"`.
- **An outfit portrait isn't lost** when replacing it or deleting its outfit doesn't save: the old
  file is removed only once the sheet is saved, and the dock is told the change didn't go through.

### 0.3.2
- **Build wardrobe keeps each chat's result apart.** Opening Build wardrobe in another chat no
  longer throws away a result still waiting in the first one, and the hidden items' Show boxes start
  from the setting of the chat that asked. A review left open while the chat changed is added only
  to its own chat.
- **The equipped outfit stays the most recent choice.** Between outfits made of the same items,
  the one equipped or saved most recently is marked, even after a smaller outfit was worn in
  between.
- **The persona avatar follows every change of outfit** when "replace persona's real avatar on
  equip" is on. Saving or updating an outfit from what is worn, and the agent equipping an outfit
  during a turn, now change the avatar too.
- **An outfit portrait that can't be read brings back the persona's own avatar.** Before, the old
  copy was removed first and the persona could be left pointing at it.

### 0.3.1
- **Build wardrobe keeps its result when you close the dock.** Closing the window or the dock while
  the model was still working threw the reply away. It is now kept, and the review opens by itself:
  at once if the dock is open, otherwise the next time you open it in that chat.
- **Only one outfit shows as equipped.** Outfits that share items (one saved with a coat and one
  without, or two saved from the same items) could all show as equipped at once. The one that
  covers the most of what is worn is marked, and between outfits made of the same items, the one
  you or the agent equipped or saved most recently. The appearance feed and the real-avatar swap use the same
  outfit, and deleting the worn outfit hands the avatar to one that still matches.
- **Item and outfit names get their own row** under the card's buttons, up to two lines. Hover to
  see the full name, or click, tap, or press Enter or Space on it to unfold it.

### 0.3.0
- With "replace persona's real avatar on equip" on, Marinara now saves the copy of the outfit
  portrait that becomes the persona's avatar, and removes it again. Quartermaster no longer writes into
  Marinara's avatars folder itself, and the setting works as before.
- A chat's copy from before this update stays in `data/avatars/npc`, because Marinara removes only
  the copies it saved for Quartermaster.
- Needs a Marinara release after 2.5.3 (Capability API 1.867). Older versions of Marinara keep
  the Quartermaster they have.

### 0.2.0
- Item images and outfit portraits move to Quartermaster's own folder in Marinara's data folder,
  `data/package-data/quartermaster`. The first start after the update copies them there from
  `data/gallery/quartermaster`, checks every copy, and leaves the old folder as it was.
- If that copy fails, 0.2.0 doesn't start and the old folder stays as it was. Marinara then goes
  back to the Quartermaster you had, or shows the reason in **Agent organizer**. If the reason
  names a file, rename or move that file before you try again.
- Image packs now go in `data/package-data/quartermaster/items`. Quartermaster no longer reads
  `data/gallery/quartermaster`, which stays as it was.
- Needs a Marinara release after 2.5.3. Older versions of Marinara keep Quartermaster 0.1.38.

### 0.1.38
- On Marinara 2.5.1 and later, Quartermaster's dialogs open in Marinara's own dialog: the item and
  outfit editors, Save current outfit, Add item, Build wardrobe, the image dialog and the Pending
  item changes popup. Escape closes only the dialog on top. On a phone they open as a sheet on
  Marinara 2.5.3 and later, and as a panel in the middle of the screen on 2.5.1 and 2.5.2.
- Older versions of Marinara keep Quartermaster's own dialogs.

### 0.1.37
- On Marinara 2.5.3 and later, Quartermaster's dropdowns and checkboxes are Marinara's own. A
  dropdown opens Marinara's picker, which is a sheet on a phone.
- On Marinara 2.5.1 and later, Delete, removing an outfit portrait, Import… and Restore inventory
  ask in Marinara's confirm dialog.
- Older versions of Marinara keep the browser's controls.

### 0.1.36
- The server makes ids with the web-standard crypto API instead of Node's, and two code
  comments were corrected. Nothing changes in use.

### 0.1.35
- Tidied code comments and removed code nothing used. Nothing changes in use.

### 0.1.34
- **Pictures paint in the Android app.** On a Marinara installed with its Android app, the Engine
  answered Quartermaster's connection read and image generation with "401: Android local
  authentication required", so no item image or outfit portrait could be generated. Those requests
  now carry the app's local secret (`MARINARA_ANDROID_SECRET`, or the first line of
  `~/.marinara-engine/android-secret`), read the way the `mari` command reads it. They only ever go
  to the Engine on the same device.

### 0.1.33
- **Delete file always deletes the file it names.** If the item's image changed while the item
  editor's Delete file / Unlink choice was open (an upload, a generation, or a rename), Delete file
  removed the item's new image instead of the one in the message. The choice now closes whenever
  the item's image changes.
- **Unlink can be retried.** A failed Unlink in the item editor left its button disabled until the
  editor was reopened.
- The [i] details popover on bag cards is repositioned once its details load, so it no longer runs
  past the bottom of the dock near the end of the bag.

### 0.1.32
- **Item images stay with their item** (attempted fix for #1697, pending the reporter's
  confirmation). Uploading or generating an image saves its filename on the item, so renaming it no
  longer loses the picture. An image uploaded before this update is saved to its item the first
  time it's renamed. Image-pack matches aren't saved, so renaming onto another pack image's name
  still switches to it.
- **Connection blips no longer hide images.** Item images now always load through Quartermaster's
  own loader, which tells a real "no image" apart from a dropped connection or server error. Before,
  without an admin secret saved, any failed load hid that item's image until the page was reloaded.
  A disk error on the server now reports as an error, not as "no image".
- **Image details and Unlink.** Bag cards have an [i] on the image, and the item editor has a line
  under the name, showing the file and whether it was uploaded, generated, or matched by name.
  Unlink sends this chat's item back to matching by name and keeps the file.
- **Deleting moved to the item editor.** The × on bag card images is gone; the editor's × offers
  Delete file (warning that every chat using the file loses it) or Unlink.
- **New images never replace another file.** If `apple.png` exists, a new one is saved as
  `apple (1).png`, so another chat's Apple keeps its picture.
- Item names containing characters a filename can't hold (like "/") now upload correctly, and those
  characters can no longer affect where the file is written.

### 0.1.31
- Corrected a code comment about settling pending item changes. Nothing changes in use.

### 0.1.30
- Settling a pending item change (Accept, Keep, or the stale and deleted-item choices) and then
  switching chats before the answer arrives no longer writes that answer into the chat you
  switched to. Returning to the original chat shows its own, current state.
- Hidden item access help, here and in Settings, now describes each mode the same way and matches
  what the agent is actually allowed to do ("becomes shown" also skips removals).

### 0.1.29
- **Hidden items and outfits**: hide anything from its ⋯ menu to keep it from the agent, which
  only sees a hidden item while you're wearing it. Hidden items get their own Bag tab, a dimmed
  card and a Hidden label, here and in the tracker panel.
- **Hidden items settings**: ask before agent changes to hidden items (a side-by-side popup, with
  undecided changes kept under Pending item changes in the dock), choose what the agent may do to
  them when not asking, let Build wardrobe use them, and show them outside the Hidden tab.
- **Description lock**: lock an item's description from its editor so the agent can't change it.
- **Feed appearance** has seven options, from outfit name to every equipped item's name and
  description. Outfit portrait prompts follow it, without the doubled period they could have.
- **Build wardrobe** asks what to do with each hidden item a proposal uses: overwrite, keep its
  details, or skip it.
- **Quick delete**: an optional Delete button on item and outfit cards, saved per device.
- "Recent Agent Update" is now **Recent item updates**, since accepted changes show there too.
- Re-equipping an outfit whose item you'd deleted now brings it back with its own default slot
  (and lock), instead of the slot it was equipped in. Reverting an agent's removal restores the
  item's default slot, hidden state and lock too.

### 0.1.28
- **Build wardrobe layering**: the model now just gives each garment its usual slot and lists an
  outfit from innermost to outermost; when two pieces of one outfit share a clothing layer (tights
  and a pencil skirt over them), the later one is moved up to the next free layer instead of being
  dropped. Each item keeps its own default slot, so the skirt still goes to the inner layer when
  worn alone. The prompt's layering rule got shorter, which should help less capable models.
- **New slot artwork**: the clothing layers read as one outfit — shirt, waistcoat and coat for the
  torso; leggings, shorts and chaps for the legs — plus socks and a ring shared by the three Extra
  Wearable slots. All gender-neutral, in the same style as the original icons.

### 0.1.27
- The clothing layers on the portrait ring are now a stack of cards instead of three boxes side by
  side, so the dock stays about as wide as before. The front layer shows in full and the others as
  narrow tabs, outlined when something's worn there; the arrows on the card or a tap on a tab switch
  layers. The outermost worn layer is in front by default.

### 0.1.26
- **Layered clothing**: torso and legs each get three clothing layers — Inner, Mid and Outer — so a
  shirt, waistcoat and jacket (or tights under shorts) can all be worn at once. The existing
  clothing slots become the Inner layer, so nothing already equipped or saved changes.
- New **Socks** slot beside Feet, and three **Extra wearable** slots for anything that doesn't fit
  elsewhere.
- The tracker agent and Build wardrobe know about the new slots and how to layer clothing. If you
  customized the tracker prompt, reset it to the default to pick these up.

### 0.1.25
- With an admin secret saved, each image now loads once and is reused, instead of reloading after
  every change in the dock.
- An image that failed to load for a reason other than having no image tries again when the dock is
  reopened, and changing the saved admin secret retries every image.

### 0.1.24
- Works from other devices and remote access: Quartermaster now sends the admin secret saved in
  Settings → Advanced → Admin access, fixing "Invalid or missing X-Admin-Secret header".
- Item images, outfit portraits and slot icons also load from other devices.
- A missing or mismatched admin secret now explains how to fix it.

### 0.1.23
- The description now says what it does in plain words.

### 0.1.22
- Image uploads and outfit saves use their own result during overlapping edits.
- Late uploads cannot close a newer dialog or show their error in another chat.
- Late inventory refreshes cannot undo a completed edit or replace a newer refresh.

### 0.1.21

- Detached tracker elements wait until mounted before starting subscriptions or changing the active chat.
- Late connection checks and failed mutations cannot overwrite a later dialog or another chat's error.
- Image deletion uses its own request result; closing the active chat clears its old panel error.

### 0.1.20

- Rebuilding the dock closes its dialogs and clears their pending sessions.
- Late wardrobe confirmations cannot overwrite a newly opened dialog or another chat's view.

### 0.1.19

- Added the official staging catalogue listing and armored Professor Mari cover.
- Prevented stale image-prompt previews from overwriting a later dialog or another chat.
- Closing the dock closes its child dialogs. Failed inventory exports show their error.
- A failed outfit save cannot overwrite an existing outfit's portrait.

### 0.1.18

A round of fixes from CodeRabbit's automated review on the initial pull request — verified each
against the actual code before touching anything, rather than applying suggestions as-is (one
finding turned out to be a false positive from its own sandbox, and one real architectural gap was
deliberately deferred rather than fixed; see the PR discussion for both).

- Fixed the Settings "replace persona's real avatar" toggle showing the *previous* chat's value if
  a reload failed right after switching chats — `setChat` reset every other per-chat setting except
  this one.
- Fixed a failed item-image delete permanently hiding that item's picture instead of just the
  delete — the missing-image cache was marked before the delete request even resolved, so a failed
  delete left the image suppressed forever with no error shown.
- Fixed both Build wardrobe and Generate image letting a stale, still-in-flight generation from a
  previous modal session overwrite what a *later* session in the same modal was showing — closing
  and reopening either modal (or switching items/chats, for Generate image) mid-generation no
  longer lets the old result land somewhere it doesn't belong.
- Fixed the tracker panel's own DOM getting silently overwritten by the toolbar button in the rare
  case where the host changes an already-mounted element's view without disconnecting it first.
- Corrected the README's stated minimum Engine version (was still 2.4.4) to match the 2.4.6 already
  declared everywhere else.

### 0.1.17

- Raised the minimum required Engine version from 2.4.4 to 2.4.6. This package hadn't actually
  been re-verified against 2.4.4/2.4.5 since the very first build — current development and
  testing has been against a 2.4.6 staging checkout for a while, so the declared minimum now
  reflects what's actually been tested rather than a stale value from early in the project.

### 0.1.16

- Added brief "Item Acquired!"-style toast notifications for tracker-agent turns — one per
  add/update/equip/remove, phrased in plain language ("Blue Hat added to inventory," "Blue Hat
  equipped to Head"), each fading away on its own after a few seconds. Checked first whether this
  could reuse the Engine's own native toast system (`sonner`, used by real React feature packages
  like Hierarchical Maps) — it can't, since Quartermaster is a plain-JS agent bundle with no access
  to that module graph, and the Capability API (checked through 1.18) has no notify/toast bridge
  for a package like this. Built as a small self-contained overlay instead. Deliberately independent
  of the dock's own DOM: it renders even with the dock fully closed, which is the normal case during
  roleplay — it rides the same `marinara:generation-complete` mechanism the dock/tracker panel
  already use to catch up, triggered by whichever of them (usually just the tracker panel) is
  mounted. A turn touching more than 5 things at once collapses the rest into one "+N more changes"
  toast instead of flooding the corner of the screen.
- Items can now be favorited with a star next to their name (outline vs. filled) — favorited items
  always sort to the top of whichever Bag tab they're in. Survives Export/Import.

### 0.1.15

- Recent Agent Update's collapsed-box leak, for real this time — the `min-height: 0` fix in
  0.1.14 still wasn't enough on its own. The animated max-height/overflow-hidden collapse is gone
  entirely now, in favor of a plain `display: none` toggle: there's no box-model subtlety left to
  get wrong that way, at the cost of the slide animation the old Settings accordion had.
- Widened the info tooltip box (220px → 320px) so a long token like the Feed Appearance
  tooltip's `{{getvar::...}}` macro name reads on one line instead of an awkward mid-token wrap.

### 0.1.14

- Actually fixed Recent Agent Update's collapsed-box leak — 0.1.13 only got it partway. A flex
  container's default `min-height` is `auto`, driven by its own children's content size, and per
  spec that wins over a smaller `max-height` when the two conflict — so the collapsed box was
  still being forced open just enough to show a sliver of Restore inventory underneath, no matter
  how the padding/box-sizing math was fixed. Explicit `min-height: 0` is the actual fix.
- Fixed tooltip text overflowing its own box: a long unbroken token (the `{{getvar::...}}` macro
  name in the Feed Appearance tooltip has no spaces to wrap at) wasn't breaking mid-token, so it
  spilled past the fixed-width edge instead of staying inside it.

### 0.1.13

- Fixed Recent Agent Update's collapsed box showing a sliver of Restore inventory underneath —
  its vertical padding wasn't included in the collapsed max-height calculation. Also shrank its
  header text to match the other section labels.
- Info tooltips and card overflow menus no longer clip against the dock's own edge (previously
  clipped by the Bag/Outfits column's own scroll container) — they now flip to whichever side
  actually has room, re-checked every time they open.
- Shrank the item card's quantity field to match the width of the "⋯" button beside it — it
  rarely needs more room than that.
- "+ Add item" is now green, matching Save current outfit's own styling.

### 0.1.12

- Settings moved to its own top-level tab (Inventory/Settings) instead of an accordion that pushed
  the actual inventory below the fold.
- Settings is now grouped under Appearance/Display/Image generation/Data instead of one flat list
  of nine rows, with hover-and-tap info tooltips replacing the permanent explanatory paragraphs
  that used to sit under every control.
- Recent Automatic Update (renamed Recent Agent Update) moved into Settings' old spot, right next
  to Restore inventory — its collapsed header now shows a compact `+N/↑N/−N` count, its rows are
  colored (green/yellow/red, keeping the existing symbols too), Revert sits to the left of each
  row, and it now shows the agent's own reasoning even on a turn that changed nothing.
- Item and outfit cards collapse Edit/Update/Delete into a "⋯" menu and promote Equip up to the
  name row — descriptions get the width that used to go to a fixed action column.
- Delete still confirms from inside the "⋯" menu. The item-image and outfit-portrait "×" remove
  buttons now confirm before clearing too (they didn't before).
- "Stored at: Bag" and "Default Slot" no longer render on an item's card when they carry no real
  information (plain bag, no default slot set) — only shown when there's something to actually say.
- Add item is now a modal (Cancel/Add item) instead of an always-open inline form in the Bag
  column, matching the Outfits column's own compact search-plus-action header.

### 0.1.11

- The tracking agent now targets specific changes (add/update/remove an item, equip an outfit)
  instead of re-listing the whole inventory every turn, referring to existing items and outfits by
  a short tag instead of retyping their names. An item the model doesn't mention is never dropped,
  and a large inventory can no longer have the model's own output get cut off mid-listing and lose
  whatever didn't make it in. A turn touching an implausible number of items is rejected outright.
- Added a "Recent Automatic Update" view in Settings: what the last turn added, changed, or
  removed, with the tracker's own reasoning, and a per-item Revert button for correcting one
  specific mistake without reverting everything else. A revert refuses rather than overwriting if
  that item has changed again since.

### 0.1.10

- Rewrote this Features section for readability and completeness, and documented several real
  features that hadn't been written down before: the Bag's Items/Wearables/Stored tabs, outfit
  resnapshotting, the "stays equipped through extras" behavior, the tracker panel's per-stash
  grouping, the Refresh images setting, and Build wardrobe sharing its LLM connection with the
  tracking agent.
- Updated the in-app description (Download Agents) to mention saved outfits, AI-generated art,
  and the tracker agent's own automation.

### 0.1.9

- Fixed a regression from 0.1.8's new Bag tabs: clicking an empty equip slot's quick-fill
  shortcut only searched the Wearables tab, so a stashed wearable item couldn't be found or
  equipped from there at all. That search now reaches every wearable regardless of tab, matching
  how it worked before tabs existed.

### 0.1.8

- Confirmed fix: the 0.1.7 persona-leak fix for Generate image resolved the reported issue --
  item images no longer show a person.
- The Bag column now splits into three tabs (Items / Wearables / Stored) instead of one flat
  list, so a chat with a lot of stuff is easier to scan. Selecting an empty equip slot's
  quick-fill shortcut also jumps to the Wearables tab now, since only a wearable item can ever
  fill a slot that way.

### 0.1.7

- **Attempted fix** for Generate image (added in 0.1.6): a real user reported item images coming
  back showing their persona instead of a clean product shot, even for things like a pair of
  slippers. Traced to the request sent to the Engine's own image-generation endpoint not matching
  the exact shape the legacy RPG Inventory extension's own proven-working code uses — it now does,
  field-for-field (a normalized name/slug and an `avatar:<slug>` override id, matching that
  extension exactly, dropping a guessed field set copied from a different package that didn't
  actually fix it). Marked "attempted" here because this is pending the reporting user's
  confirmation that it fully resolves it.
- The package's own build script now refuses to silently overwrite an already-released version's
  artifact file under the same filename if a rebuild ever runs before a version bump.

### 0.1.6

- Added Generate image: an AI-generated alternative to uploading, for both item images and outfit
  portraits. Ported from the legacy RPG Inventory extension's own Generate/Upload menu, including
  its editable "review prompt" step before every generation.
- New Settings section (Image generation) picks which connection Quartermaster uses (a purely
  local preference — it never changes any Engine-wide default) and lets you edit the two prompt
  templates, pre-filled with the real default text so you edit from it rather than write a prompt
  from scratch.
- The default portrait prompt now specifies a casual pose.
- Fixed the portrait prompt leaking a raw, unresolved `{{getvar::quartermaster_appearance_persona}}`
  token into the image-generation request when the persona's Appearance field uses it — stripped
  out now instead.
- Export/import now carry the two prompt templates along with everything else (the image
  connection itself is deliberately excluded — it references a connection configured on your own
  Engine installation, not portable data).

### 0.1.5

- Fixed Build wardrobe never producing debug-log output even with Debug Mode enabled: its request
  and raw response now log correctly, matching the tracker agent's own per-turn debug logging.
- Replaced the dock/tracker panel's 5-second inventory poll with the Engine's own
  generation-complete event, so it refreshes right after a turn actually finishes instead of on a
  fixed timer, cutting needless network traffic while nothing has changed.
- The Build wardrobe prompt sent to the model now labels its sections explicitly (the style
  direction, the persona, the existing inventory) instead of leaving the direction unlabeled above
  two headed sections.

### 0.1.4

- Added Build wardrobe: describe a style direction and get a proposed set of new items and
  outfits to review before adding them to inventory.
- Outfits it builds can reuse your existing wearable items instead of always creating new ones.
- Generation uses the tracker agent's own configured connection (Agents menu), so switching that
  there moves this too.
- Fixed non-wearable existing items (a phone, a wallet) sometimes turning up in a generated
  outfit.

### 0.1.3

- Fixed a serious bug where the tracker agent's inventory updates were silently discarded every
  turn: its `resultType` was misconfigured as a text-only result, so the model's JSON response
  never actually got parsed, and the full-snapshot reconcile wiped the inventory to empty each
  time.
- Outfits now stay "currently equipped" as long as their own saved items are still worn, even if
  something extra gets equipped alongside them — only swapping out one of the outfit's own items
  unequips it — and the appearance-macro description now lists that extra gear alongside the
  outfit's own text.
- Added a "Restore inventory" button (Settings) that reverts to the state from just before the
  last agent update, a safety net for a bad turn with no export file to fall back on.
- Added a "Refresh images" button (Settings) and a missing-image cache, so an item with no
  picture no longer re-triggers a failed image request (and console 404) on every repaint.
- Fixed the equip-slot fallback icon rendering on top of its own name/slot labels when an
  equipped item had no image.

### 0.1.2

- Added a decorated portrait frame with connector lines to each equip slot.
- Added bundled artwork for every equip slot.
- Redesigned item and outfit cards (image, name, description, focused Edit modal) to size
  themselves to their own content instead of clipping or growing unbounded.
- Equip slots now show the item's full image with overlay labels.
- Reworked the Outfits section (save via modal, live equip/edit/update from the card).
- Collapsible columns that actually narrow the dock instead of just hiding content.
- Added delete confirmations; Escape closes open modals; settings reorganized with descriptions.

### 0.1.1

- Theme-aware dropdowns.
- Fixed a portrait-ring shift with the underwear toggle.
- Real button hover/press states.
- Consistent border radius and scrollbar styling.
- Added an animated Settings section.
- Added click-outside-to-close.

### 0.1.0

- Initial release: equip slots around a portrait, item locations, saved outfits, export/import,
  the appearance macro, the narrator context feed, and the auto-tracking agent.
