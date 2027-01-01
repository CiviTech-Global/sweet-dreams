# Design system

One house, three rooms. The shared language is a European patisserie: vanilla walls, brass pinstripes, globe lamps and a strip of mosaic tile. Each room changes only its accent colour and its shape. A live version is at `/brand`.

| Room      | Shape                      | Accent  | Background    |
| --------- | -------------------------- | ------- | ------------- |
| Bakery    | Arch, like an oven door    | Caramel | Butter yellow |
| Candy     | Rounded cabinet window     | Violet  | Soft lavender |
| Ice cream | Scoop, an arch upside down | Moss    | Pistachio     |

## Colour

The tokens are at the top of `src/app/styles/base.css`. Vanilla `#fbf3e6` and ivory `#fffbf4` are the ground, cocoa `#3b1a17` is text, and berry `#b81f35` is the action colour everywhere. Put `data-room="candy"` on a container to switch its accent. Use one room's colours at a time.

## Type

| Role       | Typeface | Use                                                          |
| ---------- | -------- | ------------------------------------------------------------ |
| Display    | Elsie    | Headings. Regular for the opening words, black for the point |
| Expressive | Molle    | One short line at a time, never a paragraph                  |
| Text       | Figtree  | Everything else                                              |

All three are served from this site, not from a font service.

## Components

`Pic` (responsive picture), `Card`, `Catalogue` (search, filters, sorting), `Buy` (sizes and options), `Qty`, `Sheet` (drawer), `Basket`, `BoxBuilder`, `Counter` (flavour finder), `RoomHero`, `Field` (label, hint and error together), `Ph` (marked placeholder). All are in `src/components`.

Motion is short and supports an action. It is switched off for people who ask their device for less movement.

## Pictures

- Photographs are real, openly licensed and credited, and product pages say they are illustrative.
- Boxes, tubs, jars, bags and the twelve bonbons are 3D renders of this brand's own packaging, made in Blender. They are concepts until real packaging exists.

## Changing the name

1. Change `name` in `src/content/brand.ts`. Pages, emails and search titles follow.
2. Redraw the logo files: `npm i --no-save opentype.js wawoff2`, then `node studio/logo.mjs "New Name"`.
3. The name is also printed on the rendered packaging. Redraw it with `studio/labels.mjs`, `studio/packaging.py` and `studio/renders.mjs`; each file begins with its command.
