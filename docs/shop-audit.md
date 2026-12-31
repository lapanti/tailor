# Shop audit

Which shops that deliver to Finland show the product facts that the app would need? This is the audit
of [issue 11](https://github.com/lapanti/tailor/issues/11).

## Rules, written before any product page was opened

### Shops

| Shop            | Shoes | Knitwear | Jeans |
| --------------- | ----- | -------- | ----- |
| Care of Carl    | yes   | yes      | yes   |
| Stockmann       | yes   | yes      | yes   |
| Mr Porter       | yes   | yes      | yes   |
| Suitsupply      | yes   | yes      | yes   |
| A Day's March   | yes   | yes      | yes   |
| Asket           |       | yes      | yes   |
| Nudie Jeans     |       | yes      | yes   |
| Herring Shoes   | yes   |          |       |
| Skoaktiebolaget | yes   |          |       |
| Myrqvist        | yes   |          |       |

A shop is replaced if it does not deliver to Finland, or if its robots.txt or terms forbid reading its
pages with a program. The replacements, in order, are END., Sunspel, Meermin and Norse Store. The
replaced shop and the reason stay in the results.

### Pages

Up to 5 men's products in each category, the first ones in the shop's own listing that are leather
shoes, knitted jumpers or cardigans, or denim jeans. No page is left out because of what it shows. A
field counts only if it is on the product page or in a size guide that the page opens for that
product. A general size chart for the whole shop does not count as the measurements of a product.

### Pass or fail

A page passes when it shows all of these:

- **Shoes:** the last by name or number, the construction, the sole material, and either the width or
  size advice for that model.
- **Knitwear:** chest and length of the garment, either sleeve or shoulder, and the fibre content in per
  cent.
- **Jeans:** waist, thigh and leg opening of the garment, either rise or knee, and the fibre content in
  per cent.

Every page must also show which sizes are in stock.

A shop passes a category when at least 4 of 5 pages pass, or the same share of fewer pages, with at
least 3 pages read. A category passes when at least 5 shops pass.

Permission is a separate question. A pass means that the facts are visible, not that the app may store
or show them.

### What is published

Only which fields are shown, never the sizes or measurements themselves.
