# Restaurant sources — moving off Nutritionix

Goal (Danny 2026-09-28, see docs/food-data-sourcing.md): every chain from its
own published numbers. A chain moves to `official` only when its fetcher
exists and its numbers were checked against the rows it replaces.
Until then its Nutritionix rows stay loaded, so nothing goes missing.

Official already: chipotle, mcdonalds, chick-fil-a, sweetgreen, cava.

**Wing-chain trap (2026-10-30):** a sauce listed per wing count must never be
loaded as a row of its own. The parser read "10 boneless honey bbq" as the
140 kcal sauce row and dropped the 610 kcal of wings. `buffalo_wild_wings.py`
writes wings + sauce as one dish per count; Wingstop and Zaxby's will need the
same when they move.

**Range trap (2026-11-02):** a calorie range like "100-150" can parse as a name
ending "100-" and 150 calories, because the row pattern allows no space before
the first number. Shake Shack's spirits loaded that way once. Reject names that
end in `-` or `/` after a digit.

**Same-name trap (2026-11-07):** guides that repeat a dish in a lunch,
gluten-free or "comes with" section print the same name at different numbers.
`write()` dedupes on (item, size), so without a size the first one printed wins
silently. Give those sections a size. Don't put the word "side" in a size label
unless it is the side order: "side of fries" matched "side with a burger" (530)
over the real side order (1,060).

**Nutritionix embeds (Chrome, 2026-11-07):** Culver's, Jimmy John's, Chili's,
Blaze, KFC and McAlister's publish their nutrition *through* Nutritionix, so there
is no chain-owned copy to switch to. Those need the license (or FatSecret).

**Probed 2026-11-07:** Qdoba, IHOP, Texas Roadhouse and Potbelly answer 403;
Cracker Barrel 429. Jack in the Box, Sonic, Red Robin, Carl's Jr., Hardee's
and Wendy's have no /nutrition page (404). Noodles, Tim Hortons, Popeyes,
Firehouse, Wawa and Domino's load but link no PDF (app-rendered). Pizza Hut and
Sheetz hang. In-N-Out's PDF URL now returns an Incapsula bot challenge.

**Blocked sites (probed 2026-11-02):** Panda Express, KFC, Raising Cane's,
Zaxby's, Panera, Dairy Queen and Applebee's answer a script with 403. That is
bot blocking, so don't work around it: look for a public PDF link instead, or
leave the chain for licensing. Subway's page reset or timed out; its 2026 US
allergen PDF exists, the nutrition one wasn't found. Wingstop, Culver's,
Whataburger, Jimmy John's, Papa John's, Krispy Kreme, Chili's, Smoothie King,
MOD, Blaze, McAlister's and Jason's Deli load but show no nutrition PDF in their
HTML, so they probably need a look in a browser.

| slug | chain | official source | status |
|---|---|---|---|
| taco-bell | Taco Bell | tacobell.com shows calories only; its own "nutrition calculator" link IS Nutritionix | blocked: needs a Nutritionix license, FatSecret, or a written request to Taco Bell |
| wendys | Wendy's | wendys.com/nutrition-allergens links only to the menu pages; no guide found in Chrome 2026-11-07 | nutritionix |
| burger-king | Burger King | bk.com is an app shell; menu needs a store selected; no public PDF found | todo: capture the app's menu API in the browser |
| subway | Subway | US nutrition PDF ("October 2026") linked from subway.com/en-us/menunutrition/nutrition: media.subway.com/dam/urn:aaid:aem:f20a4541-8c88-496b-940d-4aa8318cae26/original/as/us-nutrition-en.pdf. Scripts time out with 0 bytes, so it was saved through Chrome (Danny's OK 2026-11-21) | **official** 2026-11-21: 251 rows, `subway.py`. Section is written into the name (Steak Philly Wrap / Salad / Protein Bowl). The guide gives 6" only and says footlong = two 6", so Footlong rows are doubled. These builds include cheese and sauce, so they run well above the old rows (6" Black Forest Ham 280 -> 480); the bare build is the "Fresh Fit" size |
| starbucks | Starbucks | starbucks.com/menu (product pages). The only PDF on its nutrition page is a modern-slavery statement; the menu comes from an unpublished JSON API, and calling it was refused by the session's safety check 2026-11-07 | nutritionix: Danny's call (browser look, or the API with his OK) |
| dunkin | Dunkin' | Nutrition Guide PDF, dunkindonuts.com (updated 2026-08-19) | **official** 2026-09-28: 974 rows; 748 exact-name matches, 9 differ (guide newer; Nutritionix had S/M macchiato swapped) |
| panda-express | Panda Express | HTML table at pandaexpress.com/nutritioninformation (scripts get 403; read in Chrome, saved to raw/panda-express_nutrition_2026-11-07.txt with the page's checksum) | **official** 2026-11-07: 131 rows; 51/80 matched agree; the rest are recipe/portion changes (Orange Chicken 510 -> 560, Teriyaki now Grilled Teriyaki 340 -> 280) and Nutritionix's whole-meal cub rows. The 140-240 crafted-drink range is not loaded |
| five-guys | Five Guys | US Nutrition & Allergen PDF, fiveguys.com (chart dated 01-2024) | **official** 2026-11-02: 41 rows, components only; 32/32 matched agree. Hamburger Patty prints 302 kcal but its macros give 217, left as published: see BUILD_LOG |
| shake-shack | Shake Shack | Nutrition & Allergen PDF, shakeshack.com/document/2451 (created 2026-08-10) | **official** 2026-11-02: 275 rows; 122/142 matched agree, the rest look like recipe changes (Avocado Bacon Single 610 -> 670). Spirits and combos are ranges and are not loaded |
| in-n-out-burger | In-N-Out Burger | Nutrition Facts PDF ("January 2026"), in-n-out.com/docs/default-source/downloads/nutrition_info.pdf, linked from in-n-out.com/menu/nutrition-info. Scripts get a bot challenge; saved through Chrome 2026-11-21 | **official** 2026-11-21: 89 rows, `in_n_out.py`; 41 exact names, the only gaps are Barq's (guide ~10% lower). Drinks with and without ice kept apart |
| popeyes | Popeyes | USA Nutrition Guide PDF, plk-use1-prod.sites.rbictg.com/nutrition/PLK_Nutrition.pdf ("November 2026", created 2026-10-23), linked from popeyes.com/nutritional-information | **official** 2026-11-07: 69 rows; 17/28 matched agree. The guide is newer: bone-in pieces much higher (breast 380 -> 620, thigh 280 -> 490), several wing flavors and boneless gone. BK/TH/FHS don't have the same URL pattern |
| kfc | KFC | kfc.com/full-nutrition-guide embeds Nutritionix (checked in Chrome 2026-11-07) | blocked: needs a license, like Taco Bell |
| raising-canes | Raising Cane's | homepage links only an allergen page (Chrome 2026-11-07, again 2026-11-21) | nutritionix |
| wingstop | Wingstop | Nutritional Guide PDF on s3.amazonaws.com/wingstop.com (created 2025-04-11), linked from wingstop.com/nutrition | **official** 2026-11-07: 97 rows, per piece per flavor (sauce included, so no wing trap); 47/47 flavor rows agree exactly. Old Bay (an LTO) isn't in the guide |
| zaxbys | Zaxby's | Nutrition & Allergen Guide, zaxbys.com/uploads/ZAX_NAI_Guide_Digital_2_01ab6bbb57.pdf ("Revised in November 2025", what zaxbys.com/nutrition links 2026-11-21). Scripts get 403; saved through Chrome | **official** 2026-11-21: 233 rows, `zaxbys.py`, read by text position (the page is laid out in columns). Wings and fingers are per piece and per 5 with the sauce included, so no wing trap. 141 exact names. The guide has misprints (Cobb fat 51 g on 660 kcal, bacon fat 38 g on 60 kcal, peach tea carbs below sugar, Grilled Chicken Sandwich 620 vs macros 472): only the bad field is fixed, in `FIXES` |
| bojangles | Bojangles | Nutrition wall-sign PDF (2025), bojangles.com | **official** 2026-10-30: 148 rows; 139/141 matched agree. The guide lists Garden Salad twice (170 and 260); the first is kept. Still the newest file the site links |
| sonic | Sonic | Fall 2026 Nutritional Information PDF (NUTBRO_NOVEMBER on assets.ctfassets.net), linked from sonicdrivein.com/nutrition-allergen; the path changes each edition | **official** 2026-11-08: 576 rows with sizes split out (wacky pack, small, medium, large, RT 44); old rows used oz sizes |
| arbys | Arby's | Nutritional & Allergen PDF, arbys.com/nutrition (Sept 2026) | **official** 2026-09-28: 123 rows; 94/101 matched agree, rest are Nutritionix's retired sizes/items |
| jack-in-the-box | Jack in the Box | "2026 Nutrition Facts" poster PDF on cdn.sanity.io (j2jr32rk/content-production/5cbdb27f...pdf, created 2025-12-03), linked from jackinthebox.com; the CDN takes scripts | **official** 2026-11-21: 113 rows, `jack_in_the_box.py`, rebuilt from text positions with each number placed by its column header. 63/63 exact names agree. 36 rows the poster scrambles (some "Better for You" bowls, Supreme Croissant, Bacon Double Smashed Jack) fail the checks and are left to the model |
| culvers | Culver's | its Nutrition & Allergen Guide is an embedded Nutritionix widget (r.nutritionix.com/culvers) | blocked: needs a license |
| whataburger | Whataburger | wbimageserver.whataburger.com/Nutrition.pdf, linked from whataburger.com, data "as of March 29, 2021" | **official** 2026-11-07: 241 rows; 239/239 matched agree, because Nutritionix carried the same 2021 data. Both are stale; watch for a newer file |
| carls-jr | Carl's Jr. |  | nutritionix |
| hardees | Hardee's |  | nutritionix |
| del-taco | Del Taco | Nutritional List PDF, deltaco.com/files/pdf/2026/nutritional-09-2026.pdf (September 2026; the path carries the date, so read deltaco.com/nutrition.html for the next one) | **official** 2026-11-02: 166 rows (Nutritionix had 101); 47/59 matched agree, others look like recipe changes (Bean & Cheese Red 460 -> 520). Meal tables are ranges and are not loaded |
| el-pollo-loco | El Pollo Loco | Nutrition Guide PDF, elpolloloco.com (May 2026) | **official** 2026-09-28: 118 rows; drinks are the guide's no-ice figures (size says "(no ice)"); Nutritionix's were ~half |
| qdoba | Qdoba | Nutrition_11.3.26.pdf (assets.ctfassets.net), linked from qdoba.com/nutrition; the file name carries the date, so read that page for the next one | **official** 2026-11-08: 149 rows, current to 11-03-2026; recipe changes vs old rows (Double Protein Bowl steak 850 -> 1030). Scripts get 403 on the site but the PDF host is open |
| panera-bread | Panera Bread | US nutrition guide ("Effective: 11/4/2026"), panerabread.com/content/dam/panerabread/documents/c10-26-nutrition-guide.pdf, linked from /en-us/menu/nutritious-eating/allergen-and-nutrition-information.html; scripts get 403, saved through Chrome 2026-11-21 | **official** 2026-11-21: 601 rows, `panera.py`, serving in `size`. The guide is newer: whole salads now carry full dressing (Greek 420 -> 630), bagels up ~30. Kettle chips print one column short and are left to the model |
| jimmy-johns | Jimmy John's | links restaurant.nutritionix.com/jimmy-johns | blocked: needs a license |
| firehouse-subs | Firehouse Subs | same platform as BK (RBI) | nutritionix |
| potbelly | Potbelly |  | nutritionix |
| mcalisters-deli | McAlister's Deli | nutrition guide is nutritionix.com/mcalisters-deli | blocked: needs a license |
| jasons-deli | Jason's Deli | nutrition calculator is a third-party widget (jasons-deli.widget.eagle.bigzpoon.com) | nutritionix |
| noodles-company | Noodles & Company |  | nutritionix |
| pizza-hut | Pizza Hut |  | nutritionix |
| dominos | Domino's | Nutrition Guide PDF, cache.dominos.com/olo/6_164_0/assets/build/market/US/_en/pdf/DominosNutritionGuide.pdf (September 2025; the path carries a build number, so search for the newest) | **official** 2026-11-08: 662 rows; 538/538 same-name rows agree on calories. Cheese is listed twice per pizza (cheese-only, then with toppings). Sandwiches are now labelled 1/2 sandwich, as the guide prints them |
| papa-johns | Papa John's | HTML tables at papajohns.com/company/nutritional-details/ (index, papadias, sandwiches, wings, sides, desserts, dipping-sauces), rendered client-side; read in Chrome, saved to raw/papa-johns_nutrition_2026-11-08.txt | **official** 2026-11-08: 237 rows; 135/136 matched pizzas agree on every macro, and the one gap was Nutritionix's typo (Extra Cheesy Alfredo thin 130, really 260). Drinks and per-slice topping add-ons not loaded, 478 old rows; the parser estimates those |
| mod-pizza | MOD Pizza | modpizza.com/nutrition (updated August 2026) lists calories only, no macros | can't use: rows need protein/carbs/fat |
| blaze-pizza | Blaze Pizza | links nutritionix.com/blaze-pizza calculator | blocked: needs a license |
| dairy-queen | Dairy Queen | HTML tables at dairyqueen.com/en-us/nutrition/food-treats, /treats, /breakfast; captured in Chrome 2026-11-21 (same-origin fetch + DOMParser, one file) to raw/dairy-queen_nutrition_<date>.txt with each table's header | **official** 2026-11-21: 340 rows, `dairy_queen.py`, columns mapped by header name. 224/225 exact names agree. Old rows not carried over are retired Blizzards, Light Smoothies and Orange Julius-only items. The 4-piece Parmesan Garlic basket's row skips a cell on the site (`SHIFTED`) |
| krispy-kreme | Krispy Kreme |  | nutritionix |
| tim-hortons | Tim Hortons | same platform as BK (RBI) | nutritionix |
| tropical-smoothie-cafe | Tropical Smoothie Cafe | Health & Nutrition Guide PDF, tropicalsmoothiecafe.com (05/14/26) | **official** 2026-10-30: 123 rows incl. a "made with Splenda" row per smoothie; 41/60 exact names agree, the rest are recipe changes (Mocha Madness 620 -> 810). LTO Javablender page not read |
| smoothie-king | Smoothie King | smoothieking.com/nutrition has no table or PDF; per-product pages not checked | nutritionix |
| olive-garden | Olive Garden | Nutrition PDF, media.olivegarden.com (US_083126) | **official** 2026-10-30: 288 rows, read by text position; lunch/lighter/kids/catering kept apart in `size`. 96/102 exact names agree; Alfredos ~80 lower, lunch Fettuccine Alfredo 650 -> 920 |
| applebees | Applebee's | applebees.com/en/nutrition/interactive-menu is an app calculator (no table, no PDF; the two PDFs are a vegan guide and an FAQ), checked 2026-11-21 | nutritionix: would need the calculator's API, Danny's call like Starbucks |
| chilis | Chili's | chilis.com/nutrition links restaurant.nutritionix.com/chilis | blocked: needs a license |
| cheesecake-factory | The Cheesecake Factory | Nutrition PDF served at thecheesecakefactory.com/nutrition (2026) | **official** 2026-11-07: 612 rows; 513/541 matched agree. The old "big gaps" were our parse, not the guide: LUNCH sections reuse dinner names (meatloaf 1,400 lunch / 1,930 dinner) and the fries under the burgers are the 530 kcal burger side, not the 1,060 side order. Now sized "lunch portion", "gluten free", "with a burger". State-only pours (HI/PR/UT/NC) and the Hawaii-only section are skipped || texas-roadhouse | Texas Roadhouse |  | nutritionix |
| outback-steakhouse | Outback Steakhouse | Full nutrition PDF, outback.com (2026) | **official** 2026-09-28: 487 rows; 186/262 exact matches agree, the rest look like recipe changes (guide is current) |
| red-robin | Red Robin | Nutritional Guide PDF linked from redrobin.com/nutrition-information ("Live Date: 10/02/2023", still the one linked 2026-11-08) | **official** 2026-11-08: 440 rows; 217/219 same-name rows agree. Sides and burgers are separate (the guide says so) |
| buffalo-wild-wings | Buffalo Wild Wings | Nutrition Guide PDF 08-18 to 11-17-2026, buffalowildwings.com | **official** 2026-10-30: 1,050 rows (Nutritionix had 313); wings x sauce written as combined dishes per count. 86/97 exact names agree. **Refreshed 2026-11-21** from the 11-18-2026 to 02-23-2027 guide (assets.ctfassets.net, linked from /nutrition; scripts can fetch it): 1,031 rows, 965/967 exact names agree, the rest are seasonal sauces (Pickle and Sweet Chili Crisp in, Black Garlic Glaze out). Its 6-count teriyaki line is misprinted (180 g carbs on 100 kcal), fixed in `TYPOS`. **Re-download after 02-23-2027** |
| ihop | IHOP | ihop.com/en/nutrition/calculator, the same app calculator as Applebee's (Dine Brands); no table or nutrition PDF, checked 2026-11-21 | nutritionix: same as Applebee's |
| dennys | Denny's | Core + LTO nutrition PDFs, dennys.com (May 2026) | **official** 2026-09-28: 223 rows; 41/43 exact-name matches agree |
| cracker-barrel | Cracker Barrel |  | nutritionix |
| pf-changs | P.F. Chang's | Nutrition PDF, pfchangs.com (autumn 2026 menu) | **official** 2026-09-28: 199 rows; 41/41 exact-name matches agree (Nutritionix split shareables into per-person rows) |
| wawa | Wawa |  | nutritionix |
| sheetz | Sheetz |  | nutritionix |
