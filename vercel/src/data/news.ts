// Daily geopolitics stories — verified developments only.
//
// No live news feed is connected. This is a hand-verified set, last
// checked 30 Dec 2026; every story shows its event date and source link,
// and claims are attributed where reporting differs. To refresh: verify
// each new item against at least two published sources, replace the
// oldest stories, and update NEWS_VERIFIED. Never invent news, quotes,
// figures or dates.

export const NEWS_VERIFIED = "30 Dec 2026";

export interface NewsStory {
  id: string;
  date: string; // event date, shown on the card
  tag: string;
  title: string;
  hook: string; // one line on the list card
  whatHappened: string[];
  background: string[];
  arguments: { side: string; points: string[] }[];
  prelims: string[];
  mains: string;
  countries: string[]; // cca3 codes, linked to the map
  sourceLabel: string;
  sourceUrl: string;
}

export const NEWS_STORIES: NewsStory[] = [
  {
    id: "hasina-petrapole-dec-2026",
    date: "28–30 Dec 2026",
    tag: "India–Bangladesh · Extradition",
    title: "Hasina turned back at Petrapole; Dhaka summons India's envoy",
    hook: "Sheikh Hasina reached the Petrapole–Benapole border but could not cross — and the row escalated into a formal diplomatic protest.",
    whatHappened: [
      "Former Bangladesh PM Sheikh Hasina, in India since August 2024 and sentenced to death in absentia by Bangladesh's International Crimes Tribunal in November 2025, travelled to the Petrapole–Benapole land border on 28 December 2026 and spoke to reporters in public for the first time since August 2024 — but she could not cross into Bangladesh and returned towards Kolkata/Delhi, saying she would try again next month: 'I will try again, again and again' (ANI reporting, 28 December). Her claims that the gate was locked against her and stones were pelted are her and ANI's account; they were not independently verified at the time, so treat them as attributed claims.",
      "On 29 December, Bangladesh's State Minister for Foreign Affairs Humaiun Kobir summoned Indian High Commissioner Dinesh Trivedi to the Padma state guest house in Dhaka and handed over a formal protest, alleging Indian government resources facilitated her appearance at the border. Dhaka's position: she can return only through the bilateral extradition treaty, not by walking in at the border. Kobir told reporters India had assured Dhaka this would not repeat in January — that assurance is his claim; no Indian public confirmation was found in reports, so it stays attributed to him, not stated as fact.",
      "India replied on 29 December (reported 30 December): the MEA rejected Dhaka's allegations as baseless, said Hasina had written to the Foreign Secretary on 24 December conveying her voluntary decision to return and that this was shared with Bangladesh, and defended the security cover by citing a foiled plot — three men arrested by West Bengal Police near Bongaon the day before for allegedly plotting to assassinate her. On extradition, India said the process requires careful consideration at multiple levels, including the judicial one, while noting her stated wish to return voluntarily.",
    ],
    background: [
      "Hasina fled to India in August 2024 after a mass uprising ended her government. Bangladesh sent a fresh extradition request on 27 December 2026; its ICT chief prosecutor had warned she would be arrested immediately if seen at the border. Reuters reported some 300 Awami League supporters set out from Kolkata towards the border on 28 December, with security tight on both sides and crossings suspended for two days.",
      "Petrapole (West Bengal) – Benapole (Bangladesh) is the largest India–Bangladesh land port and trade gateway, so a border standoff there is also a trade and connectivity story, not only a political one.",
    ],
    arguments: [
      {
        side: "Dhaka's case",
        points: [
          "A convicted fugitive's return must follow the extradition treaty — a legal process ending in custody, not a political homecoming at the border.",
          "Indian facilitation (transport, security, media access) signals support for Hasina and undermines the reset Dhaka wants on its own terms.",
        ],
      },
      {
        side: "Delhi's case",
        points: [
          "Her stay in India was unrestricted and her return decision voluntary; India merely provided security after an assassination-plot arrest — protecting a former head of government on Indian soil is a duty, not interference.",
          "Extradition is a multi-level legal process, including courts, and the treaty's political-offence exception must be examined; meanwhile a voluntary return is, in the MEA's words, 'the obvious course to pursue'.",
        ],
      },
    ],
    prelims: [
      "Petrapole (North 24 Parganas, West Bengal) – Benapole is India–Bangladesh's biggest land port / trade gateway.",
      "India–Bangladesh border is about 4,096 km — India's longest land border.",
      "India–Bangladesh extradition treaty: 2013, amended 2016; its political-offence exception is the legal crux here.",
      "ICT = Bangladesh's International Crimes Tribunal, originally set up for 1971 war-crimes trials.",
      "Summoning an envoy is a formal diplomatic protest — stronger than a statement, short of expulsion.",
    ],
    mains:
      "Mains angle (GS-2): 'Hasina's attempted return is a stress test for India–Bangladesh relations.' Structure: extradition (legal process) vs shelter/asylum (political decision) vs voluntary return; Dhaka's reset with Delhi vs the Awami League factor; border security and Petrapole trade disruption; Northeast connectivity. Note how the story moved in 48 hours from 'border drama' to state-to-state friction — that escalation ladder is the analytical point.",
    countries: ["IND", "BGD"],
    sourceLabel: "The Daily Star, 30 Dec 2026; Deccan Herald and India TV on the MEA statement, 30 Dec 2026; Reuters/TBS News/ANI, 28–29 Dec 2026",
    sourceUrl: "https://www.thedailystar.net/news/bangladesh/diplomacy/news/extradite-hasina-stop-repeat-border-drama-4373191",
  },
  {
    id: "hormuz-dec-2026",
    date: "16–30 Dec 2026",
    tag: "Chokepoint · Energy security",
    title: "Hormuz squeeze: tankers hit, an Indian seafarer killed",
    hook: "Threat level 'severe', transits down to ~35 a day — and on 28 December a drone attack killed an Indian seafarer aboard MV Ocean Freedom.",
    whatHappened: [
      "Update, 27–30 December: the Joint Maritime Information Center (JMIC) warned on 27 December that further tanker attacks in Hormuz were 'highly likely', keeping the threat level severe — 251 confirmed maritime security incidents in the Middle East since 1 March 2026 and 16 ships hit in the strait in December alone (JMIC advisory via UKMTO). A tanker was hit 18 nautical miles northeast of Khasab, Oman, on 27 December (crew safe, UKMTO), and another inbound tanker was struck by an unknown projectile late on 29 December (UKMTO alert 279-26; crew safe, attacker not named). Transits over 24–26 December ran at roughly 35 a day against a pre-conflict norm near 138, with some 310 ships stationary at eight anchorages including Fujairah and Khor Fakkan.",
      "On 28 December the Antigua and Barbuda-flagged MV Ocean Freedom, carrying 17 Indian seafarers, was hit in a drone attack in the strait and diverted to Khor Fakkan, UAE. Indian seafarer Tudar Bellarmine Fernando died of his injuries; the other 16 are safe. India's MEA condemned the attack 'in the strongest terms' on 29 December and said the regional death toll of Indian seafarers had reached at least 16. The MEA did not name the attacker — so neither do we: this remains 'drone attack, attacker not named by MEA'.",
      "Not confirmed: Iranian IRGC/navy claims over the Christmas period that tankers struck naval mines (the counts in different claims do not match) have no independent confirmation. They are claims, not facts, and are labelled that way here.",
      "Maritime security sources cited by Reuters reported at least eight oil tankers hit across the Middle East in 24 hours on 16–17 December 2026, six of them carrying crude — described as the highest single-day count since the war involving Iran began in February 2026.",
      "Incidents were reported near Basra (Iraq), off Fujairah (UAE) — a ship-to-ship transfer area outside the strait — and on vessels crossing Hormuz itself. Seatrade Maritime's 2026 review (23 December) put Hormuz traffic still some 80% below pre-war levels in mid-December, citing UKMTO figures via Press TV.",
      "The same review notes the paradox next door: even as a Houthi blockade was declared in July, container lines have been returning to the Red Sea/Suez route, with Suez capacity back above half of 2023 levels by mid-October (BIMCO, via Seatrade). One chokepoint closing while another reopens is the new normal.",
    ],
    background: [
      "The Strait of Hormuz, between Iran and Oman, is the only sea exit from the Persian Gulf. In normal times roughly a fifth of global oil consumption passes through it (EIA 2024 flow: about 20.7 million barrels/day — see the trade simulation).",
      "Since the strait's closure declaration in March 2026, Gulf exports have leaned on workarounds: shuttle tankers and ship-to-ship transfers near Fujairah and the Gulf of Oman, Saudi Arabia's East–West pipeline to Yanbu on the Red Sea, and the UAE's Habshan–Fujairah pipeline. December's attacks hit exactly those workarounds, which is why they matter more than the headline count.",
      "Attribution and exact counts in wartime reporting vary by source; treat single-source claims (including mine and permit claims reported in December) as claims, not settled facts.",
    ],
    arguments: [
      {
        side: "Why Iran would squeeze the bypasses",
        points: [
          "If Gulf oil can leave without Hormuz, closing the strait loses leverage — pressuring transfers and pipeline outlets restores the bargaining chip.",
          "Raising war-risk insurance and freight costs imposes economic pain without a formal, permanent closure.",
        ],
      },
      {
        side: "Why importers (including India) cannot just reroute",
        points: [
          "Pipeline bypass capacity is far smaller than Hormuz's normal flow, so volumes cannot fully shift.",
          "India imports most of its crude; Gulf supply disruption feeds directly into fuel prices, inflation and the current-account deficit.",
          "Naval escort and insurance backstops take time and raise costs that land on consumers.",
        ],
      },
    ],
    prelims: [
      "Hormuz connects the Persian Gulf to the Gulf of Oman / Arabian Sea; littorals: Iran and Oman (UAE coast nearby).",
      "Fujairah (UAE) sits outside the strait on the Gulf of Oman — hence its role as a transfer/bypass port.",
      "Bab-el-Mandeb (Yemen–Djibouti) is the Red Sea chokepoint; Suez + SUMED is Egypt's canal/pipeline pair.",
      "UKMTO = UK Maritime Trade Operations, the reporting centre for shipping incidents in the region; JMIC = Joint Maritime Information Center, whose warnings UKMTO publishes. AIS = Automatic Identification System, the ship-tracking transponder.",
      "Khasab is the port of Oman's Musandam exclave on the strait's southern shore; Fujairah and Khor Fakkan (UAE) lie outside the strait on the Gulf of Oman — hence bypass anchorages.",
      "Antigua and Barbuda is a flag-of-convenience registry: a ship's flag does not tell you the owner or crew nationality — Ocean Freedom's crew was Indian, its flag Antiguan.",
    ],
    mains:
      "Mains angle (GS-2/GS-3): 'Chokepoint geopolitics has made energy security a function of geography.' Structure: India's import dependence → Hormuz/Bab-el-Mandeb exposure → diversification (other suppliers, strategic petroleum reserves, pipelines, renewables) → maritime diplomacy (Indian Navy presence, IORA, QUAD logistics) → conclusion on resilience vs self-sufficiency. Two December additions: 310 ships jammed at bypass anchorages show the workaround is itself capacity-limited — risk comes from the strait moving slowly, not only closing; and Ocean Freedom adds the human cost — India is among the world's largest seafarer-supplying nations, so a chokepoint crisis is an energy question and a crew-safety/diaspora question at once.",
    countries: ["IRN", "OMN", "ARE", "IRQ", "SAU", "IND", "ATG"],
    sourceLabel: "Gulf News live updates, 30 Dec 2026 (UKMTO alert 279-26); The Hindu BusinessLine and IANS on MV Ocean Freedom, 29 Dec 2026; JMIC advisory 126 via UKMTO, 27 Dec 2026; Seatrade Maritime 2026 review, 23 Dec 2026",
    sourceUrl: "https://gulfnews.com/uae/middle-east-war-trump-claims-total-control-of-strait-of-hormuz-as-two-tankers-hit-off-oman-1.500798954",
  },
  {
    id: "korea-nuclear-submarine-dec-2026",
    date: "26–29 Dec 2026",
    tag: "Indo-Pacific · Nuclear propulsion",
    title: "South Korea's first nuclear-powered submarine: design starts, fuel stuck",
    hook: "Seoul has begun detailed design of a nuclear-powered (conventionally armed) attack submarine — but the enriched uranium must come from the US, and that deal is not done.",
    whatHappened: [
      "President Lee Jae Myung said on 26 December 2026 that South Korea had begun the process for its first nuclear-powered, conventionally armed attack submarine — budget being secured, detailed design starting (Reuters/AP/Yonhap reporting). Note the distinction the site keeps explicit: design has started; hull construction has not.",
      "Officials fleshed out the plan on 29 December: basic plans in the first half of 2027, contract negotiations in the third quarter, and a detailed-design-and-construction contract signed by the end of 2027, with the builder chosen by competitive bidding (Hanwha Ocean and HD Hyundai Heavy Industries are the expected contenders). The government will lead development of the reactor and combat system and supply them to the yard. The National Assembly has approved 96.6 billion won of startup funding for 2027; total cost is to be kept within an initial estimate of 28.9 trillion won including fuel. The programme, Jang Bogo N, targets a first launch in the mid-2030s and service in the late 2030s.",
      "Fuel is the real bottleneck: enriched uranium must be imported from the US under the bilateral nuclear agreement, and using US-supplied material for military propulsion needs a separate agreement. Working-level talks have been stalled since a first round in June 2026; Lee's 18 December summit with President Trump gave them momentum, but officials gave no date for the next round. Seoul's argument for proceeding anyway: fuel is only needed in the mid-2030s, after construction and initial testing, so reactor development and fuel procurement can run in parallel.",
    ],
    background: [
      "Washington accepted South Korean nuclear-powered submarines in principle at the October 2025 Lee–Trump summit in Gyeongju, as part of a broader trade and security agreement — but acceptance in principle is not a fuel-supply procedure.",
      "South Korea already builds advanced conventional submarines (the KSS-III class) and has deep civilian nuclear expertise; officials say a civilian small-reactor design can be adapted for naval use. What it has never done is build a naval reactor or enrich uranium for one — hence the US dependence.",
    ],
    arguments: [
      {
        side: "Seoul's case",
        points: [
          "Nuclear propulsion gives effectively unlimited submerged endurance against North Korea's growing submarine and missile forces — a deterrent conventional boats cannot match.",
          "Domestic technology is ready (hull, combat system, reactor adaptation); waiting for the fuel deal would waste a decade, and fuel is not needed until the mid-2030s.",
          "Importing enriched uranium as solid ingots and fabricating fuel rods at home, officials argue, helps non-proliferation by avoiding domestic enrichment.",
        ],
      },
      {
        side: "The non-proliferation caution",
        points: [
          "Every new naval-propulsion programme widens the safeguards gap: reactor fuel sits outside routine IAEA inspection, the same loophole debated in the AUKUS case.",
          "Fuel dependence is leverage: Washington controls the one input Seoul cannot make, so the submarine is also an alliance-dependence decision.",
          "North Korea, pursuing its own nuclear submarine, will cite Seoul's programme to justify acceleration — an action-reaction cycle in the peninsula.",
        ],
      },
    ],
    prelims: [
      "Nuclear-powered ≠ nuclear-armed: the reactor is propulsion; the weapons are conventional. The same distinction defined the AUKUS (Australia) debate.",
      "HALEU = high-assay low-enriched uranium (under 20% enrichment), the proposed naval fuel grade.",
      "The legal core is IAEA safeguards and the naval-propulsion exemption (comprehensive safeguards agreement paragraph 14) under the NPT system.",
      "Jang Bogo N: detailed design + construction contract targeted end-2027, first launch mid-2030s, service late 2030s.",
    ],
    mains:
      "Mains angle (GS-2): 'The spread of nuclear propulsion in the Indo-Pacific tests the non-proliferation regime.' Points: the AUKUS precedent, North Korea's parallel programme, US alliance leverage through fuel, China's reaction, and the signal for India's own SSN programme — capability, safeguards precedent, and strategic autonomy all in one case study.",
    countries: ["KOR", "PRK", "USA"],
    sourceLabel: "Korea Times and Chosun Biz on the 29 Dec 2026 officials' briefing; Reuters/AP/Yonhap reporting of President Lee's 26 Dec 2026 statement",
    sourceUrl: "https://www.koreatimes.co.kr/southkorea/defense/20261229/korea-to-fast-track-nuclear-sub-design-construction-pick-hanwha-ocean-or-hd-hyundai",
  },
  {
    id: "brics-handover-jaipur-2026",
    date: "20 Dec 2026",
    tag: "BRICS · Multilateral",
    title: "India hands the BRICS gavel to China at Jaipur",
    hook: "India's 2026 BRICS chairship closed in Jaipur; China chairs the bloc in 2027.",
    whatHappened: [
      "On 20 December 2026, at the fourth BRICS Sherpas and Sous-Sherpas meeting in Jaipur (19–20 December), India's Sherpa Rudrendra Tandon formally handed the chairship gavel to China's Sous-Sherpa Wang Gang. China chairs BRICS in 2027 and presented its proposed priorities at the meeting.",
      "India presented a handover report on its 2026 chairship, themed 'Building for Resilience, Innovation, Cooperation and Sustainability'. MEA-cited outcomes included digital public infrastructure (DPI) pilot projects, a Youth Startup Platform and a Traditional Medicine Knowledge Compendium.",
      "The gavel itself was a Jaipur ODOP (One District One Product) craft with Meenakari enamel work — a small, very UPSC-friendly detail linking diplomacy to GI/ODOP.",
    ],
    background: [
      "BRICS began as Brazil, Russia, India, China (2009), added South Africa (2010), and expanded in 2024–25 to include Egypt, Ethiopia, Iran, the UAE and Indonesia (Saudi Arabia was invited; its status has been ambiguous in reporting). The chair rotates annually; India held it through 2026, including the leaders' summit in New Delhi in September 2026.",
      "Sherpas are the leaders' personal representatives who negotiate summit outcomes through the year — the Jaipur meeting was the administrative close of India's term, not a leaders' summit.",
    ],
    arguments: [
      {
        side: "The case that BRICS serves India",
        points: [
          "A platform for Global South priorities — development finance (New Development Bank), DPI, reform of global governance — without Western conditionality.",
          "Keeps India in the room with China and Russia even when bilateral ties are strained; strategic autonomy in practice.",
        ],
      },
      {
        side: "The sceptical case",
        points: [
          "China's economic weight dominates the bloc; a China-chaired year may push agendas (e.g. currency/de-dollarisation rhetoric) India is cautious about.",
          "Members' interests diverge sharply (India–China border, Iran–UAE), limiting hard outcomes beyond declarations.",
        ],
      },
    ],
    prelims: [
      "BRICS chairship rotates annually; India 2026 → China 2027. Sherpa = leader's personal representative.",
      "New Development Bank (NDB) headquarters: Shanghai; first president was India's K. V. Kamath.",
      "ODOP = One District One Product; Meenakari is Jaipur's enamel craft.",
      "India's 2026 theme: 'Building for Resilience, Innovation, Cooperation and Sustainability'.",
    ],
    mains:
      "Mains angle (GS-2): 'BRICS is a test of India's strategic autonomy.' Cover: why India stays (Global South voice, NDB, China channel), limits (China dominance, internal contradictions), and how India balances BRICS with Quad/I2U2 — multi-alignment, not non-alignment 2.0 alone.",
    countries: ["IND", "CHN", "RUS", "BRA", "ZAF"],
    sourceLabel: "The Hindu / PTI / ANI reports of MEA statements, 20 Dec 2026",
    sourceUrl: "https://www.thehindu.com/news/international/india-hands-over-brics-chairship-to-china/article71838048.ece",
  },
  {
    id: "india-eu-fta-2026",
    date: "16 Dec 2026",
    tag: "Trade deal · India–EU",
    title: "India–EU FTA signed in Brussels: the 'mother of all deals'",
    hook: "After talks that began in 2007, India and the EU signed their free trade agreement on 16 December 2026.",
    whatHappened: [
      "India and the European Union signed a free trade agreement in Brussels on 16 December 2026, in the presence of PM Modi, European Commission President Ursula von der Leyen and European Council President António Costa. Negotiations had been concluded in January 2026 at the India–EU summit in New Delhi.",
      "The European Parliament's research briefing (16 December) says the deal creates a market of almost two billion people between the world's second- and fourth-largest economies, liberalising goods covering 97.5% of EU exports and 99.5% of India's trade value, with sensitive agriculture protected on both sides. Indian steel gets a duty-free quota but is not exempt from the EU's CBAM carbon border charge.",
      "Signature is not entry into force: the European Parliament must consent and India must complete ratification. Alongside the FTA, the two sides signed a mobility framework, India's association to Horizon Europe, a climate-support platform and a naval operational framework (Indian Navy–EUNAVFOR Atalanta).",
    ],
    background: [
      "India–EU FTA talks started in 2007, stalled for years over cars, wines/spirits, dairy, data and labour/environment chapters, and were relaunched in 2022. The EU is among India's largest trading partners; the Commission puts bilateral goods-and-services trade above €180 billion a year.",
      "The deal lands in a year of tariff shocks from the US, which made both sides value a large, rules-based market — the strategic logic UPSC loves: trade as geopolitics.",
    ],
    arguments: [
      {
        side: "The opportunity argument",
        points: [
          "Near-zero duties on most Indian exports (textiles, leather, gems, pharma) into a rich market; services and mobility gains for Indian professionals and students.",
          "Diversification away from dependence on any single market; technology access via Horizon Europe.",
        ],
      },
      {
        side: "The caution argument",
        points: [
          "EU cars, wines and machinery get cheaper in India — domestic industry adjustment costs.",
          "CBAM still applies to Indian steel/aluminium; sustainability chapters and standards can become non-tariff barriers.",
          "Ratification politics in Europe (farm lobbies, Parliament consent) can delay or dilute implementation.",
        ],
      },
    ],
    prelims: [
      "Sequence matters: conclusion of negotiations (Jan 2026, New Delhi) → signature (16 Dec 2026, Brussels) → ratification/consent → entry into force.",
      "CBAM = Carbon Border Adjustment Mechanism, the EU's carbon charge on imports like steel and aluminium.",
      "Horizon Europe is the EU's research and innovation programme; India associated to it alongside the FTA.",
      "EUNAVFOR Operation Atalanta is the EU naval force in the western Indian Ocean.",
    ],
    mains:
      "Mains angle (GS-2/GS-3): 'The India–EU FTA is as much strategic as commercial.' Points: market access, supply-chain diversification, China-plus-one, CBAM/standards friction, mobility, and the implementation test — FTAs India signed earlier (ASEAN, Japan, Korea) underperformed on utilisation; what must differ this time.",
    countries: ["IND", "BEL", "DEU", "FRA"],
    sourceLabel: "European Commission press release IP/26/2838, 16 Dec 2026; European Parliament Research briefing, 16 Dec 2026; The Hindu",
    sourceUrl: "https://www.thehindu.com/news/national/india-european-union-free-trade-agreement-why-is-it-called-the-mother-of-all-deals/article71826226.ece",
  },
  {
    id: "india-us-interim-2026",
    date: "14 Dec 2026",
    tag: "Trade deal · India–US",
    title: "India–US interim trade deal at the Miami G20",
    hook: "A signing ceremony in Miami, a $500 billion target — and legal text still to be scrubbed. Read the fine print.",
    whatHappened: [
      "On 14 December 2026, on the sidelines of the G20 Leaders' Summit in Miami (Doral, Florida), India and the US held a signing ceremony for an interim bilateral trade agreement — Commerce Minister Piyush Goyal and USTR Jamieson Greer signing in the presence of PM Modi and President Trump, as reported by News18 and Moneycontrol.",
      "Both sides restate 'Mission 500': $500 billion in bilateral trade by 2030. Reports put the expected US tariff on eligible Indian goods around 17–18% (down from a 50% peak in 2025), with dairy and staple agriculture kept out; however, at least one summary of the joint statement notes the statement itself does not name a tariff rate, and Indian officials said legal scrubbing would take two to three months before the deal takes effect. Treat the exact rate as reported, not settled text.",
      "India signalled intent to buy large volumes of US energy, aircraft and technology goods over five years; generic pharmaceuticals reportedly retain tariff-free access.",
    ],
    background: [
      "Talks for a Bilateral Trade Agreement began in February 2025 with the Mission 500 target. A February 2026 interim framework envisaged 18% US tariffs; days later the US Supreme Court struck down the emergency-tariff basis (6–3, 20 February), forcing renegotiation under other authorities (Section 301 investigations).",
      "That legal churn is the story: tariff certainty, not just the rate, is what exporters price in.",
    ],
    arguments: [
      {
        side: "Why Delhi calls it a win",
        points: [
          "Labour-intensive exports (textiles, leather, footwear, gems) regain competitiveness versus Asian rivals facing higher duties.",
          "Agriculture/dairy red lines held; energy and defence-tech purchases deepen the strategic partnership.",
        ],
      },
      {
        side: "Why sceptics urge caution",
        points: [
          "An interim deal under Section 301 can be revised by Washington; purchase commitments create dependence.",
          "If the final legal text differs from headlines, exporters face another round of uncertainty.",
        ],
      },
    ],
    prelims: [
      "Mission 500 = $500 billion India–US bilateral trade target by 2030 (announced Feb 2025).",
      "Section 301 (US Trade Act 1974) = investigations into 'unfair' foreign trade practices; Section 122 = temporary balance-of-payments surcharge authority.",
      "G20 summit December 2026 was hosted by the US in Miami/Doral, Florida.",
      "Interim agreement ≠ comprehensive FTA; effect follows legal text + domestic procedures.",
    ],
    mains:
      "Mains angle (GS-2/GS-3): 'India–US economic ties: partnership under tariff nationalism.' Cover: strategic convergence (Indo-Pacific, tech, defence) vs trade friction (tariffs, agriculture, digital trade), and India's hedging through EU/Canada/UK deals in the same month.",
    countries: ["IND", "USA"],
    sourceLabel: "News18 and Moneycontrol reports, 15 Dec 2026 (tariff-rate reporting differs; legal scrubbing pending)",
    sourceUrl: "https://www.moneycontrol.com/world/from-tariff-war-to-trade-deal-how-india-and-us-finally-sealed-the-pact-after-nearly-two-years-a-timeline-article-14103879.html",
  },
  {
    id: "india-canada-cepa-2026",
    date: "12 Dec 2026",
    tag: "Trade deal · India–Canada",
    title: "India–Canada CEPA concluded: a diplomatic turnaround",
    hook: "Two years after ties hit rock bottom, Ottawa and Delhi concluded a comprehensive trade pact.",
    whatHappened: [
      "On 12 December 2026 in Ottawa, PM Modi and Canadian PM Mark Carney announced the conclusion of negotiations for a Comprehensive Economic Partnership Agreement (CEPA), per the joint statement issued by India's Commerce Ministry. Negotiations formally began 2 March 2026 and concluded after seven rounds; signing is targeted for 2027.",
      "Al Jazeera and Indian reporting put barrier reduction/elimination at over 95% of bilateral commerce, with a shared ambition of roughly doubling trade by 2030 (figures cited as $50 billion / CAD 70 billion depending on the side and measure). Canada would eliminate duties on about 97.8% of tariff lines; India offers preferential access on about 84%, protecting sensitive sectors, with zero-duty access for items like potash and timber.",
      "The visit also produced defence, nuclear-energy, space and mobility outcomes, and annual summit-level meetings alternating between capitals.",
    ],
    background: [
      "Relations collapsed in 2023 over Canadian allegations of transnational crime linked to India, which Delhi rejected. The thaw began after Carney took office and invited Modi to the 2025 G7 in Canada; Carney visited India in March 2026.",
      "Canada matters to India for potash (fertiliser), uranium/nuclear cooperation, critical minerals, energy, and a large Indian diaspora and student population — geography plus demography.",
    ],
    arguments: [
      {
        side: "The reset argument",
        points: [
          "Resource security (potash, uranium, critical minerals) and a G7 market diversify India's options.",
          "Institutionalised annual summits and mobility arrangements stabilise a relationship prone to political shocks.",
        ],
      },
      {
        side: "The trust-deficit argument",
        points: [
          "The underlying security allegations were never publicly resolved; domestic politics in Canada can revive them.",
          "CEPA still needs legal scrubbing, signing and approvals — benefits are 2027 at the earliest.",
        ],
      },
    ],
    prelims: [
      "CEPA = Comprehensive Economic Partnership Agreement (goods + services + investment, broader than a plain FTA).",
      "Potash: Canada (Saskatchewan) is the world's largest producer; India imports most of its potash for fertiliser.",
      "Conclusion of negotiations (12 Dec 2026) precedes signing (targeted 2027) and entry into force.",
      "Canada's capital Ottawa; largest city Toronto — a classic blank-map pair.",
    ],
    mains:
      "Mains angle (GS-2): 'India–Canada reset shows economic statecraft repairing political ruptures.' Points: what changed (leadership, G7 invite, trade logic), what hasn't (security trust, diaspora politics), and India's resource-security interest in Canada.",
    countries: ["IND", "CAN"],
    sourceLabel: "India Commerce Ministry joint statement, 12 Dec 2026; Al Jazeera explainer, 13 Dec 2026",
    sourceUrl: "https://www.aljazeera.com/news/2026/12/13/india-canada-announce-trade-deal-how-do-they-each-gain",
  },
];
