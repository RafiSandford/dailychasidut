# Daily Chasidus

A printable daily learning website, with Hebrew text, English translation and English explanation:

- **Likutei Moharan**: half a Torah a day (745 days). Very short Torahs, under 80 Hebrew words or a single paragraph, are learned whole. `docs/texts/lm-days.json` holds the division, made by `tools/build.py`.
- **Tanya**: half a perek a day (238 days)
- **Parsha**: a daily Chassidic dvar Torah (Israel calendar)
- **Festivals**: a daily teaching from about a month before

The cycles began on 24 December 2026.

## Folders

| Folder | What it holds |
| --- | --- |
| `docs/` | The complete website. It is plain HTML, CSS and JavaScript, and needs no server code. |
| `docs/texts/` | Full Hebrew and English texts of Likutei Moharan and Tanya |
| `docs/sheets/` | The written explanations, built from `content/` |
| `content/` | The explanations as editable text |
| `tools/` | Scripts that fetch sources, build, make the calendar and test |

To view it on your computer, run `python3 -m http.server -d docs` and open http://localhost:8000.
To host it on GitHub Pages, choose Settings, Pages, Deploy from a branch, `main`. Either folder works: `/docs` serves the site directly, and the root folder forwards to it.

## Adding a week

1. Run `sh tools/fetch.sh` once to download the source texts into `sources/`.
2. Read the whole Torah (each day covers half of it), half-perek and other sources, then write the week in `content/<sunday>.txt` in the same format as the files there. Each block starts with `@ DATE lm|tanya|parsha|fest`, then `T:` title, `I:` main idea, `Q:` key passage, `#` headings and paragraphs, `P:` practice and `W:` terms.
   - The Likutei Moharan explanation is about 550 to 700 words for each half. `content/drafts/` has short earlier drafts for Torahs 6 to 10.
   - `Q:` for Likutei Moharan is `torah.section.paragraph`, taken from that day's half, and for Tanya `perek.paragraph`.
   - For the parsha and festivals, `Q:` is Hebrew copied exactly from the source, `E:` its translation and `S:` the source.
   - Tanya quotes currently cover Likutei Amarim only. Extend `tools/build.py` before 9 April 2027, when Shaar HaYichud VehaEmunah begins.
3. Write the explanations that sit inside the text, in `content/notes/<sunday>*.txt`. Each line is `place | words of the English text | explanation`.
   - The place is `section.paragraph` for Likutei Moharan, the paragraph number for Tanya (counted within that half), and `E` for the parsha and festival quote.
   - A full sentence is placed after the sentence that holds those words. A short phrase in small letters is placed right after the words, in brackets. Add ` #2` after the words if they appear twice.
   - The page shows the source in bold and the explanations in regular type. Aim for one or two short explanations in nearly every paragraph.
4. Run `python3 tools/build.py`. It checks every quoted passage against its source and must end with `bad 0`.
5. Run `npm install` and `npm test` to check the pages and a PDF.

`docs/calendar.json` runs to 1 April 2029. `node tools/cal.mjs` rebuilds it.

## Credits and licences

- Hebrew texts are from [Sefaria](https://www.sefaria.org).
- Likutei Moharan in English: translated by Moshe Mykoff, Breslov Research Institute, CC BY-NC, via Sefaria. Footnotes and bracket markings are removed, and short explanations are placed between its sentences in regular type.
- Tanya in English: Kehot Publication Society, CC BY-NC, via Sefaria. Footnotes are removed, and explanations are added in the same way.
- Because of these licences, the translations may be used for non-commercial purposes only, with attribution.
- The explanations, and the translations of passages from Sfat Emet, Kedushat Levi, Bnei Yissaschar and Pri Tzadik, are written by Claude, an AI. They have not been reviewed by a rav.

## Bedtime reads (kind `sleep`)
Rafi asked for a daily read in bed: "not too stimulating for the brain", relaxing, "interesting and insightful but cute". One for every night, 700 to 830 words ("longer with more depth", Rafi, 24 Dec 2026): the story, a slow look at what it means, and usually a second source that adds something.
- Block: `@ DATE sleep`, then T, I, `Q: ps.121.4` or `Q: pr.3.24` (chapter.verse in Tehillim or Mishlei; the build fills in the Hebrew), E, S (source it is retold from), V (verse name), P (one goodnight line), then plain paragraphs without headings.
- Retell a real, gentle story from Chazal or the Chassidic masters after reading the source. Small details may be added, but nothing invented may be presented as tradition.
- Slow, warm and lightly funny. No danger, death, punishment, tasks, study notes or cliffhangers. End quietly. Do not repeat a story; see the earlier `sleep` blocks in content/. On Friday, a Shabbat theme.

## Sources (Rafi, 24 Dec 2026: "Use only very accepted sources")
This applies to every section. Do NOT use the Alphabet of Ben Sira (Rafi named it), other late or doubtful collections, Perek Shirah, or stories that circulate without a printed source. Use Tanach, Mishnah, Gemara, the main Midrashim (Rabbah, Tanchuma), Rashi, Rambam, and the well-known Chassidic works already used here. If in doubt, leave it out.

## Nesivos Shalom (kind `ns`, every day)
Rafi asked for one parsha teaching from the Nesivos Shalom a day, in the format of Likutei Moharan.
- The sefer (Rav Sholom Noach Berezovsky of Slonim, d. 2000) is under copyright and this site is public. Do not copy its text or anyone's translation of it. Quote verses, and explain the teaching in our own words. Never present wording as a quotation from it.
- Sources: Rabbi Yitzchok Adlerstein's series, https://torah.org/series/nesivosshalom/ (one essay per parsha, with page numbers), and https://www.hidabroot.org/magazine/category/56970 (Hebrew). Read with WebFetch; spread the ideas of an essay over several days, one step a day. Name the source in S. Prefer sources that give page numbers.
- Block: `@ DATE ns`, T, I, S, two to four lines `X: ex.3.7 = our translation` (books gn ex le nu dt is ps pr so; the build adds the Hebrew), `Q: 1` (which X line to feature), P, W, `#` headings and about 500 words. Woven notes: `@ DATE ns`, then `X-line number | words | explanation`. Model: content/2026-12-24f.txt and notes/2026-12-24n.txt.

## Sources on every sheet (Rafi, 24 Dec 2026: "Please always include sources. Even the sources for the explanations and the divrei Torah")
- content/sources/<batch>.txt: `@ DATE kind`, then lines `reference = what comes from it`. The build fails ("NO SOURCES") if any sheet has none. They show at the end of each page and in the PDF, with a line that says what is Claude's own.
- List only references that you opened and that say it (look them up in Sefaria's export). In the explanations and in the notes inside the text, do not write "the Sages say" or "it is known" without a source in the list. If you can't find one, reword it as your own explanation or take it out.
- The references printed inside a Likutei Moharan text are added by the build. For Nesivos Shalom, name the essay or article that was read.
