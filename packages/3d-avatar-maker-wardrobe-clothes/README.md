# 3D Avatar Maker: Clothes

The rest of [3D Avatar Maker](../3d-avatar-maker/README.md)'s clothes. The maker has a few garments of its own for
each build: a plunge bra, cheeky panties, briefs and boxer briefs, a tank top, a fitted T-shirt and a loose one,
leggings, skinny jeans, joggers, a minidress, crew socks and white trainers. This pack adds 99 more, and the fabrics
and choices that go with them. Everything in it was made for the maker's body, by ThatOneCan in Blender, and is CC0:
a saved avatar wearing it is free to share.

This package holds data only. It has no Home tab, no code and no permissions. It needs **3D Avatar Maker
0.1.82 or later**. The maker finds it when both are installed.

## Use it

1. Install **3D Avatar Maker** and this package from **Agents → Agent Organizer**. Neither needs a restart.
2. Open **Home → 3D Avatar Maker** and go to the **Outfit** tab. Every place there (top, bottom, outerwear,
   shoes, socks, bra and panties) lists the pack's garments beside the maker's own, with all their choices and
   fabrics.

Without the pack, the maker offers its own garments and the choices and fabrics it has the files for. A look that
wears one of the pack's garments keeps it: the garment comes back when the pack is installed.

## What's in it

- **Tops:** a crop top, a knotted top, a cami, a tube top, a V-neck T-shirt, a long-sleeved top, a square-neck top
  and an off-shoulder top.
- **Dresses:** a slip dress, a T-shirt dress, a sundress, a maxi dress, a long-sleeved dress, a pleated midi dress, a
  strapless dress and an off-shoulder dress.
- **Leggings and shorts:** high-waisted, seamless, capri and flared leggings, bike shorts, booty shorts and dolphin
  shorts.
- **Jeans, trousers and cargo:** leather pants, denim shorts, straight-leg, bootcut and wide-leg jeans, tailored and
  plaid trousers, cargo pants and cargo shorts.
- **Overalls:** denim overalls, shortalls and black overalls.
- **Skirts:** a miniskirt, a micro skirt, a pleated miniskirt, a pencil skirt, an A-line skirt, a pleated midi skirt
  and a maxi skirt.
- **One-pieces:** a swimsuit, a leotard, a bodysuit and a lace bodysuit; a romper, a jumpsuit and a boiler suit.
- **Socks and stockings:** no-show, ankle, knee, over-the-knee and thigh-high socks, stockings, lace-top and seamed
  stockings, and sheer knee-highs.
- **Shoes and boots:** canvas trainers, high-tops, ballet flats, loafers, and ankle, mid-calf and knee-high boots.
- **Heels:** pumps, block heels, heeled ankle boots and heeled knee boots.
- **Outerwear:** a zip-up, a plain and an unzipped sweatshirt, a hoodie and a zip-up hoodie, a cardigan and a long
  open cardigan, a denim jacket, a bomber jacket, a leather jacket and a denim vest. Each sweatshirt can have a hood,
  down or up, under Hood on the Outfit tab.
- **Underwear:** balconette, demi, full-cup, triangle, strapless, sports and longline bras, a bralette and a bandeau;
  bikini, lace-trimmed, high-cut, string bikini, Brazilian and hipster panties, a thong, boyshorts, a G-string and a
  tanga.
- **The choices those need:** the other leg shapes (straight, bootcut, flared and wide), skirt cuts and dress
  cuts, the jeans, trousers and cargo styles, sheer and seamed socks, thin soles, and the plain and boot shoes.
- **Fabrics:** 23 more, beside the maker's own seven (jersey, stretch, satin, denim, fleece, fine knit and smooth
  leather): four more denims, a cotton twill, two suitings, knits, a check, leathers, sheer georgette, tulle and
  nylon, and fishnet, sport mesh and three laces.

## Credits

- The garments were made in Blender by ThatOneCan (CC0), on the Vitruvian character for CharMorph (CC0).
- The fabrics are CC0 textures, made grey for the colour you choose by ThatOneCan, from Poly Haven, ambientCG,
  3dtextures.me, TextureCan and cgbookcase. 3D Avatar Maker's [kit/CREDITS.md](../3d-avatar-maker/kit/CREDITS.md)
  names each one's source.

## How it's made

The maker's garments are made by its own scripts. Its kit build puts each garment file into the maker's kit or into
this pack's `garments/` folder, as the maker's garment spec says which garments it keeps
(`packages/3d-avatar-maker/src/wardrobe.js`). Then `node scripts/build-3d-avatar-maker-clothes-pack.mjs` writes the
index (`avatar-pack.json`, the files' names), the manifest and the zip. What the maker reads from it:
`packages/3d-avatar-maker/src/packs.js` `readGarments`.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).
