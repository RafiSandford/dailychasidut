#!/bin/sh
# Downloads the Sefaria source texts to sources/
cd "$(dirname "$0")/.." && mkdir -p sources && cd sources || exit 1
B=https://storage.googleapis.com/sefaria-export/json/Chasidut
g(){ curl -sSf -o "$1" "$B/$2"; }
g lm_he.json "Breslov/Likutei%20Moharan/Hebrew/merged.json"
g lm_en.json "Breslov/Likutei%20Moharan/English/merged.json"
g ta_he.json "Chabad/Tanya/Hebrew/merged.json"
g ta_en.json "Chabad/Tanya/English/Kehot%20Publication%20Society%20English%20Translation.json"
g kl_he.json "Early%20Works/Kedushat%20Levi/Hebrew/merged.json"
g kl_en.json "Early%20Works/Kedushat%20Levi/English/Kedushat%20Levi%20translated%20by%20Rb.%20Eliyahu%20Munk.json"
g se_he.json "Other%20Chasidut%20Works/Sefat%20Emet/Hebrew/merged.json"
g me_he.json "Early%20Works/Me%27or%20Einayim/Hebrew/merged.json"
g ne_he.json "Early%20Works/Noam%20Elimelekh/Hebrew/merged.json"
g by_he.json "Other%20Chasidut%20Works/Bnei%20Yissaschar/Hebrew/merged.json"
g dg_he.json "Other%20Chasidut%20Works/Degel%20Machaneh%20Ephraim/Hebrew/merged.json"
g mh_he.json "Izhbitz/Mei%20HaShiloach/Hebrew/merged.json"
g to_he.json "Chabad/Torah%20Ohr/Hebrew/merged.json"
g pt_he.json "R%27%20Tzadok%20HaKohen/Peri%20Tzadik/Hebrew/merged.json"
# The divrei Torah, in English (and the Baal Shem Tov in Hebrew)
g bt_he.json "Other%20Chasidut%20Works/Ba%27al%20Shem%20Tov/Hebrew/merged.json"
g bt_en.json "Other%20Chasidut%20Works/Ba%27al%20Shem%20Tov/English/Baal%20Shem%20Tov%3B%20mystical%20teachings%20on%20the%20weekly%20Torah%20portion%3B%20by%20Rabbi%20Eliezer%20Shore.%202012.json"
g by_en.json "Other%20Chasidut%20Works/Bnei%20Yissaschar/English/Sefaria%20Community%20Translation.json"
g pt_en.json "R%27%20Tzadok%20HaKohen/Peri%20Tzadik/English/Sefaria%20Community%20Translation.json"
g ne_en.json "Early%20Works/Noam%20Elimelekh/English/Sefaria%20Community%20Translation.json"
g se_enc.json "Other%20Chasidut%20Works/Sefat%20Emet/English/Sefaria%20Community%20Translation.json"
# Verses for the bedtime reads
g ps_he.json "../Tanakh/Writings/Psalms/Hebrew/merged.json"
g pr_he.json "../Tanakh/Writings/Proverbs/Hebrew/merged.json"
g gn_he.json "../Tanakh/Torah/Genesis/Hebrew/merged.json"
g ex_he.json "../Tanakh/Torah/Exodus/Hebrew/merged.json"
g le_he.json "../Tanakh/Torah/Leviticus/Hebrew/merged.json"
g nu_he.json "../Tanakh/Torah/Numbers/Hebrew/merged.json"
g dt_he.json "../Tanakh/Torah/Deuteronomy/Hebrew/merged.json"
g is_he.json "../Tanakh/Prophets/Isaiah/Hebrew/merged.json"
g so_he.json "../Tanakh/Writings/Song%20of%20Songs/Hebrew/merged.json"
