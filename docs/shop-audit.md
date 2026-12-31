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

## Results, 31 December 2026

| Category | Shops that pass | Shops not judged | Result                                                     |
| -------- | --------------- | ---------------- | ---------------------------------------------------------- |
| Shoes    | 0               | 4                | **Fail.** Five are needed, so the four could not change it |
| Knitwear | 3               | 3                | **Not passed yet.** Two of the three would have to pass    |
| Jeans    | 2               | 3                | **Not passed yet.** All three would have to pass           |

An AI agent read the pages, not a person. A second agent read 31 of the 77 pages again without seeing
the first result. Where they differed, the page still passed or failed the same way. One page was then
left out, because it was a sixth page of knitwear from Care of Carl.

### Shops that were replaced or not read

| Shop            | What happened                                                               |
| --------------- | --------------------------------------------------------------------------- |
| Mr Porter       | Replaced. It answers 403 to programs, also for robots.txt                   |
| Skoaktiebolaget | Replaced. Its terms forbid crawling and scraping                            |
| Myrqvist        | Replaced. Its terms forbid crawling and scraping                            |
| END.            | Not read. It answered 429 (too many requests) at one request in ten seconds |
| Sunspel         | Not read, same reason                                                       |
| Herring Shoes   | Not read, same reason                                                       |
| Meermin         | Not read, same reason                                                       |

No block was worked around, so nothing is known about the product pages of these seven shops.

### Shoes

The numbers are the pages that show the field.

| Shop          | Pages | Last | Width | Size advice | Construction | Sole | Tannery | Country | Stock | Result                        |
| ------------- | ----- | ---- | ----- | ----------- | ------------ | ---- | ------- | ------- | ----- | ----------------------------- |
| Care of Carl  | 5     | 2    | 3     | 5           | 1            | 5    | 0       | 5       | 5     | fail                          |
| Stockmann     | 5     | 0    | 0     | 0           | 1            | 4    | 0       | 5       | 5     | fail                          |
| Suitsupply    | 5     | 0    | 0     | 0           | 5            | 5    | 0       | 0       | 5     | fail                          |
| A Day's March | 1     | 0    | 0     | 0           | 0            | 1    | 1       | 1       | 1     | not judged, one leather model |

### Knitwear

| Shop          | Pages | Chest | Length | Sleeve | Shoulder | Fibre % | Stock | Result     |
| ------------- | ----- | ----- | ------ | ------ | -------- | ------- | ----- | ---------- |
| Asket         | 5     | 5     | 5      | 5      | 5        | 5       | 5     | pass       |
| Care of Carl  | 5     | 5     | 5      | 5      | 0        | 5       | 5     | pass       |
| A Day's March | 5     | 5     | 5      | 4      | 4        | 5       | 5     | pass       |
| Stockmann     | 5     | 0     | 0      | 0      | 0        | 5       | 5     | fail       |
| Suitsupply    | 5     | 0     | 0      | 0      | 0        | 5       | 5     | fail       |
| Nudie Jeans   | 5     | ?     | ?      | ?      | ?        | 5       | 5     | not judged |

- Only Asket shows yarn count and gauge. Elsewhere the page gave at most a wool type or the spinner's
  name, and the two readers disagreed on whether that counts, so yarn has no column.
- Suitsupply shows a chart of garment measurements, but it was the same for two different knits. It was
  treated as a general chart. The other three pages' charts were not opened.
- Nudie Jeans shows its size tool only after non-essential cookies are accepted. They were not.

### Jeans

| Shop          | Pages | Waist  | Rise   | Thigh  | Knee   | Leg opening | Inseam | Fibre % | Weight | Country | Stock | Result     |
| ------------- | ----- | ------ | ------ | ------ | ------ | ----------- | ------ | ------- | ------ | ------- | ----- | ---------- |
| Asket         | 5     | 5      | 5      | 5      | 0      | 5           | 5      | 5       | 5      | 5       | 5     | pass       |
| Care of Carl  | 5     | 5      | 0      | 5      | 5      | 5           | 5      | 5       | 2      | 5       | 5     | pass       |
| A Day's March | 5     | 5      | 5      | 0      | 0      | 0           | 5      | 5       | 0      | 5       | 5     | fail       |
| Suitsupply    | 5     | 2 of 2 | 0 of 2 | 2 of 2 | 0 of 2 | 2 of 2      | 5      | 5       | 0      | 0       | 5     | fail       |
| Stockmann     | 5     | 0      | 0      | 0      | 0      | 0           | 5      | 5       | 0      | 3       | 5     | fail       |
| Nudie Jeans   | 5     | ?      | ?      | ?      | ?      | ?           | 5      | 5       | 5      | 5       | 5     | not judged |

- Suitsupply's size guide was opened on two pages, and neither showed rise or knee.
- Inseam also counts when the size label includes the length.
- Shops list each colour as its own product. Asket's five pages are one model of jeans, and A Day's
  March's five are three models. Asket's knitwear pages are two models.

### How the garments are measured

| Shop          | Method                                                                       |
| ------------- | ---------------------------------------------------------------------------- |
| Asket         | Flat, one side. Chest 1 cm below the armpit, thigh just below the crotch     |
| Care of Carl  | Flat width doubled. Chest from armpit to armpit, thigh 3 cm below the crotch |
| A Day's March | Flat width doubled for chest and waist. Chest below the armholes             |

The same jumper gets a chest number about twice as large at Care of Carl as at Asket, so the app has to
store the method with every number.

### Robots.txt and terms on automated access

Read on 31 December 2026. This says what was found on the pages and is not legal advice. Every
robots.txt allowed product pages, except Mr Porter's, which could not be read. Asket's asks for 10
seconds between requests, and Herring Shoes asks programs to identify themselves.

| Shop                                                                       | Terms                                                                       |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [Care of Carl](https://www.careofcarl.com/en/terms-and-conditions)         | Nothing found on bots or copying                                            |
| [Stockmann](https://www.stockmann.com/kategoria/verkkokaupan-sopimusehdot) | Nothing on bots. Copying texts, product information and tables is forbidden |
| [Suitsupply](https://suitsupply.com/en-fi/terms-conditions.html)           | Nothing found on bots or copying                                            |
| [A Day's March](https://www.adaysmarch.com/eu/terms-of-use)                | Nothing found on bots or copying                                            |
| [Asket](https://www.asket.com/en-fi/terms-conditions)                      | Copying only for personal, non-commercial use                               |
| [Nudie Jeans](https://www.nudiejeans.com/en-FI/company/terms-conditions)   | Nothing found on bots or copying                                            |
| [Herring Shoes](https://herringshoes.co.uk/policies/terms-of-service)      | Scraping to promote or sell products needs permission                       |
| [END.](https://www.endclothing.com/policies/terms-of-service)              | Non-commercial use only. Copying is forbidden                               |
| [Sunspel](https://www.sunspel.com/pages/terms-conditions)                  | Copying only for personal, non-commercial use                               |
| [Meermin](https://meermin.com/policies/terms-of-service)                   | Any use of the content needs consent                                        |
| [Skoaktiebolaget](https://www.skoaktiebolaget.com/pages/terms-conditions)  | Crawling and scraping are forbidden                                         |
| [Myrqvist](https://myrqvist.com/policies/terms-of-service)                 | Crawling and scraping are forbidden                                         |

None of the terms was found to let an app store or show the shop's size data.
