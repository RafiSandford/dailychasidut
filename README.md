# Daily Chasidus

A printable daily learning website, with Hebrew text, English translation and English explanation:

- **Likutei Moharan**: half a Torah a day (745 days). Very short Torahs, under 80 Hebrew words or a single paragraph, are learned whole. `docs/texts/lm-days.json` holds the division, made by `tools/build.py`.
- **Tanya**: half a perek a day (238 days)
- **Parsha**: a daily dvar Torah (Israel calendar), word for word from a well-known Chassidic master who is named on the page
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
   - The parsha and festivals are copied word for word; see "Divrei Torah" below.
   - Tanya quotes currently cover Likutei Amarim only. Extend `tools/build.py` before 9 April 2027, when Shaar HaYichud VehaEmunah begins.
3. Write the explanations that sit inside the text, in `content/notes/<sunday>*.txt`. Each line is `place | words of the English text | explanation`.
   - The place is `section.paragraph` for Likutei Moharan, the paragraph number for Tanya (counted within that half), and the row number for the parsha and festivals.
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
- Divrei Torah: Kedushat Levi translated by Rabbi Eliyahu Munk (CC BY); Baal Shem Tov translated by Rabbi Eliezer Shore, 2012 (CC BY-NC, footnotes removed); Noam Elimelech, Sfat Emet, Pri Tzadik and Bnei Yissaschar in Sefaria community translations (CC0).
- The explanations are written by Claude, an AI. They have not been reviewed by a rav.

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

## Divrei Torah, parsha and festival (Rafi, 24 Dec 2026: "copied and pasted from a certified Mashpia and state who it's from"; asked who: "Well known chasidut mashpiim")
Never write our own dvar Torah and never type the text by hand. build.py copies Hebrew and English from the source files, and shows the author, sefer, place and translator.
- Block: `@ DATE parsha` (or `fest`), `T:` a plain title, `I:` one line on the subject and the pasuk, `M:` the sefer's code, `R:` the place in the sefer, and one or more rows, each `C: Exodus/Shemot/12` (path in the source file, counted from 0). To take part of a paragraph: `C: path | from these words | up to these words | English path | from | up to` (`*` = the start or the end). Model: content/2026-12-24g.txt.
- Codes (WORK in build.py): KL Kedushat Levi (Munk, CC BY), BT Baal Shem Tov (Shore, CC BY-NC), NE Noam Elimelech, SE Sfat Emet, PT Pri Tzadik, BY Bnei Yissaschar (these four: Sefaria Community Translation, CC0). KL and BT cover every parsha; the others are partial. More CC0 translations by well-known masters can be added after checking the `license` field: Me'or Einayim, Torah Ohr, Tiferet Shlomo, Shem MiShmuel. Do NOT use Sefat Emet by Dan Levy (licence unknown) or the machine translation "OpenAI, 2024".
- Living and recent mashpiim are under copyright: at most a short credited quote with a link, unless they give permission for the full text.
- Read Hebrew and English side by side first. Choose passages where they match, and rows that cover the same words. Vary the authors through the week, and do not repeat a passage.
- Light notes in regular type still go inside the text: content/notes, `@ DATE parsha`, `row number | words | explanation`, two to five a day. The sources list is filled in by itself; add lines in content/sources only for extra sources used in the notes.

## Writing ahead (Rafi, 25 Dec 2026: "Keep adding the future dates", "Keep making until the end of Likutei Moharan for now")
- Likutei Moharan is written ahead, in date order, until the end of the sefer. Its last half is on 6 January 2029 (day 744). The other sections are added one week at a time.
- **To see where the work stands**, look at the last `@ DATE lm` block in `content/`. That is the only record to trust. The next date to write is the day after it.
- One batch is one Sunday-to-Shabbat week. A batch may hold only `lm` at first; the other sections of that week join it later under the same prefix, for example `content/2027-01-10b.txt`. Files: explanations `content/<sunday>a.txt`, woven notes `content/notes/<sunday>l.txt`, sources `content/sources/<sunday>.txt` (add to this file, do not replace it).
- `tools/lm.py DATE...` prints the English of those days with paragraph numbers, `tools/ta.py FROM TO` prints Tanya halves by day number, `node tools/t.cjs FIRST-DATE 7 [books]` checks the pages for overflow and makes two PDFs in /tmp. They read /root/work/site. `site/sheets/index.json` in /root/work has to list every batch before the test.
- Same depth and rules for every half: about 600 words of explanation, woven notes all through the text, checked sources. Never thin them out in order to go faster.

## Progress tracker (Rafi, 24 Dec 2026: "Add a progress tracker for Likutei Moharan and Tanya")
js/progress.js. Learned portions are day numbers (0 = 24 December 2026) kept in the reader's browser (localStorage `dc-done`), never on a server. A `#progress=<Likutei Moharan>_<Tanya>` link carries a copy to another device and adds to what is there. Changing the start date or the split of the portions would shift people's marks, so convert them if that ever happens. build.py writes texts/toc.json (the names for the overview). The weekly update needs no extra step for it.

## Login (Rafi, 25 Dec 2026: "Make a login section (with remember me) to save progress")
- js/account.js, on the public site only (never in the private artifact). It uses Rafi's own Google Firebase project (free plan) over REST: Authentication with email and password, and Firestore, one document `progress/<uid>` with `lm`, `tanya` and `at`. The login stays hidden until `FIREBASE` at the top of js/account.js holds `key` and `project`. Both are public identifiers, not secrets. Never put a password or a service account key in the repository.
- The rules that Rafi pastes in the console are in tools/firestore.rules. Each account can only open its own document.
- "Remember me" keeps the session in localStorage `dc-account`, otherwise it is in sessionStorage. `dc-base` is the last state agreed with the account; merging uses it so that taking a mark off also reaches the other devices. The site works without logging in.
- Test: `npm i firebase-tools@14`, start the auth (9099) and firestore (8080) emulators with project `demo-dc` and those rules, then `node tools/account.test.cjs` (27 checks).
