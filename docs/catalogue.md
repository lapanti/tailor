# Your own list of shoes

The app comes with made-up makers and shoes. To get suggestions of real shoes, write your own list and
paste it into the app under **My data and about the app**. The list stays on your device.

- **Never commit a real list.** This repository is public, and the shops own their texts and tables.
- Read the shop's page yourself and write the facts in your own words. Do not copy size tables,
  descriptions or pictures, and do not collect pages with a program. Several shops forbid it in their
  terms; see [the audit](shop-audit.md).
- Leave out what the maker does not say. The app then says that it does not know.
- Include the shoes you already own if you know their last. They are the best evidence there is.

## Format

The values here are made up.

```json
{
  "lasts": [{ "brand": "Lestola", "name": "L1", "width": "standard", "sizeOffset": 0 }],
  "shoes": [
    {
      "brand": "Lestola",
      "model": "Oxford",
      "last": "L1",
      "styles": ["oxford"],
      "colour": "black",
      "finish": "polished",
      "toe": "almond",
      "purposes": ["work", "formal"],
      "construction": "Goodyear welted",
      "sole": "Leather",
      "euros": 310,
      "system": "UK",
      "sizesInStock": [8, 8.5, 9, 9.5],
      "deliversTo": "EU",
      "url": "https://example.com/oxford",
      "checked": "2026-12-31"
    }
  ]
}
```

| Field        | Values                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------ |
| `width`      | `narrow`, `standard` or `wide`, or leave it out. Letters such as E and F differ between makers   |
| `sizeOffset` | Sizes to add to the size worked out from the foot: `-0.5` for "take half a size down". See below |
| `last`       | The name of a last of the same brand in `lasts`, or leave it out                                 |
| `styles`     | One or more of `oxford`, `derby`, `brogue`, `loafer`, `boot`                                     |
| `colour`     | `black`, `brown`, `tan`, `burgundy` or `navy`                                                    |
| `finish`     | `polished`, `matte` or `suede`                                                                   |
| `toe`        | `round`, `almond`, `pointed` or `square`, or leave it out                                        |
| `purposes`   | One or more of `work`, `everyday`, `formal`, `rain`, `winter`                                    |
| `system`     | `EU`, `UK` or `US`: the system of `sizesInStock`                                                 |
| `deliversTo` | `"EU"` for every EU country, or a list of country codes such as `["FI", "SE"]`                   |
| `checked`    | The day you read the page                                                                        |

`sizeOffset` is compared with the usual formula, which takes the size from the length of the foot: in
millimetres, EU = length ÷ 6.667 + 2 and UK = length ÷ 8.467 − 23. If a maker only says "true to size",
that is a comparison with other shoes and not with the foot. Write `0` if you accept that as a guess, or
leave the field out to have the app call the size uncertain.
