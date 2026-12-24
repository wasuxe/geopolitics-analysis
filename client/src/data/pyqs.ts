// Starter set of real UPSC Prelims geography PYQs touching Africa.
// Each question, year, options and key cross-checked against at least two
// independent published listings (Dec 2026). Explanations are original.
export interface Pyq {
  id: string; year: number; topic: string; tags: string[]; // cca3 tags
  question: string; options: string[]; answer: number; explanation: string;
}
export const PYQS: Pyq[] = [
  { id: "pyq-2023-cobalt", year: 2023, topic: "Resources", tags: ["COD", "BWA"],
    question: "About three-fourths of the world's cobalt, a metal required for the manufacture of batteries for electric motor vehicles, is produced by",
    options: ["Argentina", "Botswana", "the Democratic Republic of the Congo", "Kazakhstan"], answer: 2,
    explanation: "DR Congo's Katanga copper belt produces roughly 70% or more of the world's mined cobalt, mostly as a by-product of copper mining. Link each distractor to its own mineral: Argentina-lithium, Botswana-diamonds, Kazakhstan-uranium." },
  { id: "pyq-2023-congo-basin", year: 2023, topic: "Physical geography", tags: ["CMR", "NGA", "SSD", "UGA"],
    question: "Which one of the following is a part of the Congo Basin?",
    options: ["Cameroon", "Nigeria", "South Sudan", "Uganda"], answer: 0,
    explanation: "South-eastern Cameroon drains through the Sangha into the Congo system. Nigeria belongs to the Niger-Benue basin, while Uganda and South Sudan drain into the White Nile." },
  { id: "pyq-2023-conflict", year: 2023, topic: "Places in news", tags: ["ETH"],
    question: "Consider the following pairs — Area of conflict mentioned in news : Country where it is located\n1. Donbas : Syria\n2. Kachin : Ethiopia\n3. Tigray : North Yemen\nHow many of the above pairs are correctly matched?",
    options: ["Only one", "Only two", "All three", "None"], answer: 3,
    explanation: "Every pair is wrong: Donbas is in Ukraine, Kachin in Myanmar, and Tigray in Ethiopia. The Africa anchor here is Tigray, Ethiopia's northern region." },
  { id: "pyq-2022-regions", year: 2022, topic: "Places in news", tags: ["ETH", "MOZ"],
    question: "Consider the following pairs — Region often mentioned in the news : Country\n1. Anatolia : Turkey\n2. Amhara : Ethiopia\n3. Cabo Delgado : Spain\n4. Catalonia : Italy\nHow many pairs given above are correctly matched?",
    options: ["Only one pair", "Only two pairs", "Only three pairs", "All four pairs"], answer: 1,
    explanation: "Anatolia (Turkey) and Amhara (Ethiopia) are correct. Cabo Delgado is a province of Mozambique, and Catalonia is in Spain — the two wrong pairs swap African and European places." },
  { id: "pyq-2022-faguibine", year: 2022, topic: "Physical geography", tags: ["MLI"],
    question: "Which one of the following lakes of West Africa has become dry and turned into a desert?",
    options: ["Lake Victoria", "Lake Faguibine", "Lake Oguta", "Lake Volta"], answer: 1,
    explanation: "Lake Faguibine in Mali, once fed by Niger River floods, dried up as flows declined and desertification advanced. Lake Victoria is in East Africa, Volta is Ghana's reservoir, Oguta is in Nigeria." },
  { id: "pyq-2019-seas", year: 2019, topic: "Seas & borders", tags: ["MAR", "EGY"],
    question: "Consider the following pairs — Sea : Bordering country\n1. Adriatic Sea : Albania\n2. Black Sea : Croatia\n3. Caspian Sea : Kazakhstan\n4. Mediterranean Sea : Morocco\n5. Red Sea : Syria\nWhich of the pairs given above are correctly matched?",
    options: ["1, 2 and 4 only", "1, 3 and 4 only", "2, 3 and 5 only", "1, 2, 3, 4 and 5"], answer: 1,
    explanation: "Morocco borders the Mediterranean (and the Atlantic). Croatia is on the Adriatic, not the Black Sea; Syria is on the Mediterranean, not the Red Sea. Red Sea African coasts: Egypt, Sudan, Eritrea, Djibouti." },
  { id: "pyq-2003-victoria-falls", year: 2003, topic: "Rivers", tags: ["ZMB", "ZWE"],
    question: "The waterfall 'Victoria' is associated with the river",
    options: ["Amazon", "Missouri", "St Lawrence", "Zambezi"], answer: 3,
    explanation: "Victoria Falls (Mosi-oa-Tunya) lies on the Zambezi along the Zambia-Zimbabwe border. Don't confuse it with Lake Victoria, far north in East Africa." },
  { id: "pyq-2000-lake-victoria", year: 2000, topic: "Lakes & borders", tags: ["TZA", "UGA", "KEN"],
    question: "Which one of the following lakes forms an international boundary between Tanzania and Uganda?",
    options: ["Chad", "Malawi", "Victoria", "Zambezi"], answer: 2,
    explanation: "Lake Victoria is shared by Tanzania, Uganda and Kenya, so the Tanzania-Uganda boundary runs across it. Lake Chad is in the Sahel, Lake Malawi touches Tanzania but not Uganda, and the Zambezi is a river." },
];
