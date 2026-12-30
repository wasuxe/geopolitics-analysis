// Daily geopolitics stories — verified developments only.
//
// No live news feed is connected. This is a hand-verified set, last
// checked 31 Dec 2026; every story shows its event date and source link,
// and claims are attributed where reporting differs. To refresh: verify
// each new item against at least two published sources, replace the
// oldest stories, and update NEWS_VERIFIED. Never invent news, quotes,
// figures or dates.

export const NEWS_VERIFIED = "31 Dec 2026";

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
    id: "us-strike-cuba-dec-2026",
    date: "28–30 Dec 2026",
    tag: "Americas · Use of force / UN Charter",
    title: "US strikes Havana; Security Council ends without action",
    hook: "American warplanes hit a Havana naval shipyard, Cuba broke diplomatic ties — and the UN Security Council could not act, because the striker holds a veto.",
    whatHappened: [
      "Early on 28 December 2026, US warplanes struck a naval shipyard and military facility in the port of Havana. President Trump said the target was a Cuban drone and missile programme that could threaten the United States; Cuban President Miguel Díaz-Canel rejected that, saying Cuba has no offensive weapons intended to strike US territory. Cuban authorities said one person was injured, armed-forces infrastructure was damaged and a small fire was put out (The Hindu and News18, 28 December; Al Jazeera, 29 December).",
      "Cuba's Foreign Minister Bruno Rodríguez announced Havana was severing diplomatic relations with Washington and called for urgent UN General Assembly and Security Council meetings. India reacted on 28 December: the MEA called the strike 'deeply concerning', urged restraint, respect for sovereignty and territorial integrity, and a return to dialogue — but stopped short of directly condemning Washington, unlike BRICS partners China and South Africa, whose language was far sharper (The Wire, 28–29 December).",
      "On 29 December the UN Security Council held an emergency session. Secretary-General António Guterres condemned the strikes as a violation of international law; Russia, China and France condemned them, and the UK said it had not seen evidence that would justify the action in international law. US ambassador Mike Waltz defended the strike as protecting the American homeland. The three-hour meeting ended without a resolution or joint statement — any binding resolution would face a US veto (USA Today, 29 December; AP/AFP reporting, 30 December).",
      "Not confirmed: no public evidence of the alleged Cuban drone programme has appeared in reporting, and more than 100 international-law scholars signed a joint letter saying there was neither Security Council authorisation nor evidence of an imminent Cuban attack (ANI, 30 December). The US justification therefore stays an attributed claim here, not a settled fact.",
    ],
    background: [
      "Al Jazeera notes this is President Trump's third major military assault of 2026, after Venezuela and Iran. Cuba lies only about 145 km (90 miles) from Florida, and the strike is described in reporting as the most significant US attack on Cuba since the failed Bay of Pigs invasion of April 1961.",
      "India–Cuba ties date to the 1959 revolution: New Delhi was among the first to recognise the new government and hosted Che Guevara that year (The Wire). That history is part of why India's calibrated wording — sovereignty language without condemnation — is itself the story for GS-2.",
    ],
    arguments: [
      {
        side: "Washington's case",
        points: [
          "A hostile drone/missile capability 145 km from Florida is, in the US telling, a growing offensive threat that pre-emptive action had to remove.",
          "The strike was limited and targeted at military facilities, not a war of conquest — proportionality as justification.",
        ],
      },
      {
        side: "The critics' case",
        points: [
          "The UN Charter prohibits force except in self-defence against an armed attack (Article 51) or with Security Council authorisation; neither was shown, Guterres and the scholars' letter argue.",
          "If the evidence is not published, 'pre-emption' becomes a blank cheque — and the veto means the Council cannot even formally object.",
          "India's middle path protects its US partnership but dilutes its own sovereignty-first principle when applied to others.",
        ],
      },
    ],
    prelims: [
      "UN Charter Article 2(4) prohibits the threat or use of force; Article 51 preserves self-defence if an armed attack occurs — the legal core of this dispute.",
      "The Security Council's five permanent members hold vetoes; the General Assembly has no veto but its resolutions are not binding.",
      "Havana is Cuba's capital and largest port, about 145 km from Florida across the Straits of Florida.",
      "Bay of Pigs (April 1961): failed invasion by CIA-trained Cuban exiles.",
    ],
    mains:
      "Mains angle (GS-2): 'Use of force without Security Council authorisation tests the rules-based order.' Structure: Article 2(4) vs pre-emptive self-defence claims; the veto as a structural limit on collective security; India's calibrated reaction as strategic autonomy in practice (principle stated, partner not condemned); and the split inside BRICS. Contrast with India's sharper language in other sovereignty cases to show how interests calibrate principles.",
    countries: ["CUB", "USA", "IND"],
    sourceLabel: "The Hindu and News18 on India's reaction, 28 Dec 2026; The Wire, 28–29 Dec 2026; Al Jazeera, 29 Dec 2026; USA Today on the UNSC session, 29 Dec 2026; AP/AFP reporting, 30 Dec 2026",
    sourceUrl: "https://www.thehindu.com/news/national/india-deeply-concerned-over-cuba-strike-calls-for-restraint/article71866085.ece",
  },
  {
    id: "pentagon-china-report-dec-2026",
    date: "29–30 Dec 2026",
    tag: "India–China · Neighbourhood",
    title: "Pentagon: China eyed bases in four of India's neighbours",
    hook: "A US report says Beijing likely considered military bases in Pakistan, Bangladesh, Myanmar and Sri Lanka — while its Arunachal claim, Tibet dam and Pakistan support undercut its India outreach.",
    whatHappened: [
      "The Pentagon's 2026 annual report to Congress, 'Military and Security Developments Involving the People's Republic of China', was released on 29 December 2026. As reported on 30 December, it assesses that China has likely considered establishing military bases or facilities in 21 countries over the past decade — including four of India's neighbours: Pakistan, Bangladesh, Myanmar and Sri Lanka, plus Indonesia and Seychelles in India's maritime neighbourhood. Read the wording carefully: 'likely considered' is an assessment of interest, and the report itself notes this does not mean bases were built or agreements secured (Outlook India and New Kerala/PTI, 30 December).",
      "The report says the PLA is particularly interested in military access along key maritime trade routes, including the Strait of Malacca and the Strait of Hormuz — the two chokepoints that frame India's own trade simulation on this site.",
      "On India–China ties, the Pentagon says Beijing spent 2025 trying to improve relations — reducing PLA deployments along the border, resuming direct Beijing–New Delhi flights and hosting PM Modi for the first time in seven years — but that three things undercut the effort: China's leadership extending its 'core interest' definition to its sovereignty claim over Arunachal Pradesh, construction of the controversial Yarlung Tsangpo dam upstream of India, and PRC support to Pakistan during the May 2025 Pahalgam crisis that led to Operation Sindoor (The Hindu BusinessLine and The Week, 30 December).",
      "The report also tracks China's deepening defence partnership with Pakistan, including J-10 fighter deliveries (20 aircraft received by May 2025, per the report as cited in Indian reporting). A reported Bangladeshi agreement for 20 J-10CE aircraft appears in some coverage; treat that figure as single-report and attributed. Above all: this is a US government assessment, not a neutral finding — every claim on this card is the Pentagon's, and Beijing's response is not in these reports.",
    ],
    background: [
      "The Yarlung Tsangpo flows from Tibet into India as the Siang and then the Brahmaputra; India has pressed China for hydrological data and transparency on the upstream mega-dam, fearing downstream flow and flood risks (The Hindu BusinessLine).",
      "'Core interest' is Beijing's term for issues it treats as non-negotiable; the Pentagon says the list now covers Taiwan, the South China Sea, the Senkaku Islands and Arunachal Pradesh, drawing on China's May 2025 national security white paper.",
    ],
    arguments: [
      {
        side: "Why the report matters for India",
        points: [
          "Even 'considered' bases in all four land/maritime neighbours map an encirclement concern India must plan against — ports, airfields and access agreements compound quietly.",
          "Arunachal as 'core interest', an upstream dam and wartime support to Pakistan are structural irritants that summit warmth does not remove.",
          "Chokepoint access (Malacca, Hormuz) links China's neighbourhood moves directly to India's energy and trade security.",
        ],
      },
      {
        side: "Why to read it with caution",
        points: [
          "It is Washington's assessment, published amid US–China rivalry; threat inflation serves US alliance-building in the Indo-Pacific.",
          "'Likely considered' over a decade is not a base, an agreement or host-country consent — several listed states balance between Delhi and Beijing.",
          "The same report records real de-escalation steps in 2025; selective reading in either direction misleads.",
        ],
      },
    ],
    prelims: [
      "Yarlung Tsangpo (Tibet) → Siang (Arunachal Pradesh) → Brahmaputra (Assam): one river, three names.",
      "LAC = Line of Actual Control, the de facto India–China boundary.",
      "Malacca Strait links the Andaman Sea to the South China Sea; Hormuz is the Persian Gulf's only sea exit.",
      "J-10/J-10CE are Chinese fighters; the JF-17 is jointly developed by China and Pakistan.",
      "Seychelles and Indonesia appear in the report's 21-country list alongside Pakistan, Bangladesh, Myanmar and Sri Lanka.",
    ],
    mains:
      "Mains angle (GS-2/GS-3): 'India–China engagement and strategic competition now run in parallel.' Structure: the 2025 thaw (flights, summit, fewer troops) vs structural competition (Arunachal claim, Yarlung Tsangpo dam, Pakistan arms, neighbourhood access); India's answers — Neighbourhood First delivery, Indian Ocean partnerships (Seychelles, Indonesia), border infrastructure and water diplomacy; and a critical note on using a rival power's assessment as evidence. The dam also opens a GS-3 water-security paragraph: upstream infrastructure as leverage.",
    countries: ["IND", "CHN", "PAK", "BGD", "MMR", "LKA"],
    sourceLabel: "The Hindu BusinessLine, 30 Dec 2026; Outlook India, 30 Dec 2026; The Week, 30 Dec 2026; New Kerala (PTI), 30 Dec 2026 — all reporting the Pentagon's 2026 China Military Power report",
    sourceUrl: "https://www.thehindubusinessline.com/news/pentagon-flags-arunachal-claim-tibet-dam-and-pakistan-support-will-undercut-chinas-india-outreach/article71873222.ece",
  },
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
      "Inside Bangladesh, the fallout turned into a security operation: on 29 December Dhaka launched a nationwide joint operation by the army, police, Border Guard Bangladesh, the Special Response Battalion and intelligence agencies, Home Minister Salahuddin Ahmed announced, to eliminate 'terrorism' and restore public order (reported 30 December). Local media reports put deaths in violence since 26 December at at least 17, with 45 police personnel injured on 28 December alone (Central Police Hospital figures) — those tolls are attributed reports, not independently verified counts. Troops were deployed in districts including Jashore, Gopalganj (Hasina's home district), Khulna, Bagerhat and Narail.",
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
      "Mains angle (GS-2): 'Hasina's attempted return is a stress test for India–Bangladesh relations.' Structure: extradition (legal process) vs shelter/asylum (political decision) vs voluntary return; Dhaka's reset with Delhi vs the Awami League factor; border security and Petrapole trade disruption; Northeast connectivity. Note how the story moved in 48 hours from 'border drama' to state-to-state friction — that escalation ladder is the analytical point. The 29 December joint operation adds the domestic layer: law-and-order and a crackdown on the banned Awami League's networks inside Bangladesh, which for India means border stability and the extradition question now move together.",
    countries: ["IND", "BGD"],
    sourceLabel: "Moneycontrol (PTI) and Dawn on the joint operation, 30 Dec 2026; The Daily Star, 30 Dec 2026; Deccan Herald and India TV on the MEA statement, 30 Dec 2026; Reuters/TBS News/ANI, 28–29 Dec 2026",
    sourceUrl: "https://www.thedailystar.net/news/bangladesh/diplomacy/news/extradite-hasina-stop-repeat-border-drama-4373191",
  },
  {
    id: "hormuz-dec-2026",
    date: "16–30 Dec 2026",
    tag: "Chokepoint · Energy security",
    title: "Hormuz squeeze: tankers hit, an Indian seafarer killed",
    hook: "Threat level 'severe', an Indian seafarer killed on 28 December — and now the Houthis threaten Yanbu, the Red Sea port that was Hormuz's bypass.",
    whatHappened: [
      "Update, 29–30 December: the crisis widened from Hormuz to the Red Sea. Late on 29 December Yemen's Houthis said they had attacked energy facilities in Saudi Arabia's Najran and Jazan regions and an Aramco pumping station east of Yanbu, and the Houthi-run Humanitarian Operations Coordination Centre ordered the immediate evacuation of seven Saudi Red Sea ports — Jeddah, King Abdullah Port, Yanbu Commercial Port, King Fahd Industrial Port in Yanbu, Rabigh, Jazan and the Port of NEOM — urging shipping companies to cancel voyages or risk being targeted. There was no Saudi confirmation of the claimed strikes; the Houthis said the move answered Saudi attacks on Yemeni ports and commercial vessels at Ras Isa (Reuters reporting, 30 December). Hours later, on 30 December, UKMTO alert 280-26 reported a tanker struck by an unknown projectile at Saudi Aramco's Jazan refinery, crew safe, no environmental damage identified. The same week, South Korea's parliament voted 215–14 on 29 December to extend its Cheonghae naval unit's mandate to 31 December 2027 and widen its area from the Gulf of Aden to waters south of Oman, closer to Hormuz, adding a patrol aircraft and unmanned mine-countermeasure equipment (personnel capped at 395); Iran warned Seoul it would be held responsible for the consequences. Not confirmed: the IRGC's 30 December claim that two tankers exploded and caught fire in Hormuz on 'unauthorised routes' — the vessels were not named and there is no independent confirmation, so it stays a claim.",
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
      "Yanbu is Saudi Arabia's Red Sea oil export hub — the East–West pipeline brings Gulf crude there, bypassing Hormuz; Jeddah is the kingdom's biggest Red Sea port and Jazan sits in the south-west near Yemen.",
      "South Korea's Cheonghae unit has been on anti-piracy duty in the Gulf of Aden since 2009; its widened area reaches waters south of Oman. HOCC = Humanitarian Operations Coordination Centre, the Houthi-run body that sends notices to shipping.",
    ],
    mains:
      "Mains angle (GS-2/GS-3): 'Chokepoint geopolitics has made energy security a function of geography.' Structure: India's import dependence → Hormuz/Bab-el-Mandeb exposure → diversification (other suppliers, strategic petroleum reserves, pipelines, renewables) → maritime diplomacy (Indian Navy presence, IORA, QUAD logistics) → conclusion on resilience vs self-sufficiency. Two December additions: 310 ships jammed at bypass anchorages show the workaround is itself capacity-limited — risk comes from the strait moving slowly, not only closing; and Ocean Freedom adds the human cost — India is among the world's largest seafarer-supplying nations, so a chokepoint crisis is an energy question and a crew-safety/diaspora question at once. And the 29 December Houthi evacuation order for Yanbu and six other Saudi Red Sea ports shows the bypass itself is now in the line of fire — Hormuz and Bab-el-Mandeb risks are compounding, not alternating.",
    countries: ["IRN", "OMN", "ARE", "IRQ", "SAU", "YEM", "KOR", "IND", "ATG"],
    sourceLabel: "Reuters via The Hindu and Al Jazeera on the Houthi port-evacuation order, 30 Dec 2026; Gulf News (UKMTO alerts 279-26 and 280-26), 30 Dec 2026; Reuters via Channel News Asia on the Cheonghae vote, 29 Dec 2026; The Hindu BusinessLine and IANS on MV Ocean Freedom, 29 Dec 2026; JMIC advisory 126 via UKMTO, 27 Dec 2026",
    sourceUrl: "https://www.thehindu.com/news/international/yemens-houthis-say-they-attacked-energy-facilities-across-saudi-arabia/article71871095.ece",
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
];
