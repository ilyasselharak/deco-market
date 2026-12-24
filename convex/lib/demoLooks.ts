/**
 * The LOCAL demo looks (catalogImport:demoSeed). Each slot says which category goes where in the
 * illustrated room (src/components/looks/rooms.tsx draws the room with empty places at these
 * positions). `prefer` ranks the products of the category by what their NAME says; nothing is
 * invented about a product. Positions: centre of the product cut-out, in % of the 4:3 scene;
 * w = its width in % of the scene.
 */
export type DemoSlot = { category: string; prefer?: string; avoid?: string; x: number; y: number; w: number };
export type DemoLook = {
  slug: string;
  title: string;
  titleAr: string;
  style: "moderne" | "classique" | "beldi" | "minimal";
  finish?: "inox" | "blanc" | "noir" | "silver" | "gris";
  illustration: "cuisine-moderne" | "cuisine-beldi" | "buanderie" | "salon" | "chambre";
  intro: string;
  introAr: string;
  slots: DemoSlot[];
};

export const DEMO_LOOKS: DemoLook[] = [
  {
    slug: "cuisine-moderne-inox",
    title: "Cuisine moderne inox",
    titleAr: "مطبخ عصري بلون الإينوكس",
    style: "moderne",
    finish: "inox",
    illustration: "cuisine-moderne",
    intro: "Des façades lisses, un plan clair et des appareils en inox, du réfrigérateur au four encastré.",
    introAr: "واجهات ملساء وسطح فاتح وأجهزة من الإينوكس، من الثلاجة إلى الفرن المدمج.",
    slots: [
      { category: "refrigerateurs", prefer: "inox", x: 13, y: 57, w: 26 },
      { category: "plaques-de-cuisson", prefer: "encastrable", x: 46, y: 52.5, w: 15 },
      { category: "fours", prefer: "encastrable", x: 46, y: 69.5, w: 15 },
      { category: "lave-vaisselle", prefer: "inox", x: 66, y: 69.5, w: 15 },
      { category: "cafe-jus", prefer: "inox|espresso", x: 84, y: 52, w: 11 },
    ],
  },
  {
    slug: "cuisine-beldi",
    title: "Cuisine beldi",
    titleAr: "مطبخ بلدي",
    style: "beldi",
    illustration: "cuisine-beldi",
    intro: "Zellige vert, étagères en cèdre et un réchaud à quatre feux pour les tajines du vendredi.",
    introAr: "زليج أخضر ورفوف من خشب الأرز وموقد بأربع شعلات لطواجن يوم الجمعة.",
    slots: [
      { category: "plaques-de-cuisson", prefer: "4 feux", avoid: "encastrable|electrique", x: 42, y: 54, w: 17 },
      { category: "fours", avoid: "encastrable", x: 66, y: 53, w: 15 },
      { category: "moulins", prefer: "epices", x: 31, y: 27, w: 9 },
      { category: "petrins-robots", prefer: "petrin", x: 86, y: 51, w: 13 },
      { category: "fontaines-a-eau", x: 12, y: 64, w: 18 },
    ],
  },
  {
    slug: "buanderie-claire",
    title: "Buanderie claire",
    titleAr: "غرفة غسيل فاتحة",
    style: "minimal",
    illustration: "buanderie",
    intro: "Un coin linge simple : la machine sous la fenêtre, le chauffe-eau au mur et le fer à portée de main.",
    introAr: "ركن غسيل بسيط: الآلة تحت النافذة، وسخان الماء على الحائط، والمكواة في المتناول.",
    slots: [
      { category: "machines-a-laver", prefer: "automatique", x: 36, y: 63, w: 25 },
      { category: "chauffe-eau", prefer: "electrique", x: 72, y: 30, w: 15 },
      { category: "aspirateurs", x: 89, y: 62, w: 18 },
      { category: "fers-a-repasser", x: 66, y: 58, w: 8 },
    ],
  },
  {
    slug: "salon-cedre",
    title: "Salon cèdre et laine",
    titleAr: "صالون بالأرز والصوف",
    style: "moderne",
    illustration: "salon",
    intro: "Un meuble bas en cèdre pour la télévision, la climatisation au-dessus de la fenêtre et un ventilateur pour l'été.",
    introAr: "خزانة منخفضة من الأرز للتلفاز، والمكيف فوق النافذة، ومروحة لفصل الصيف.",
    slots: [
      { category: "televiseurs", prefer: "43|50", x: 50, y: 43, w: 28 },
      { category: "climatiseurs", prefer: "split|mural", avoid: "portable", x: 20, y: 15, w: 22 },
      { category: "ventilateurs", prefer: "pied|sol", x: 86, y: 63, w: 17 },
    ],
  },
  {
    slug: "chambre-douce",
    title: "Chambre douce",
    titleAr: "غرفة نوم هادئة",
    style: "classique",
    illustration: "chambre",
    intro: "Le calme d'une chambre : un climatiseur blanc au-dessus de la tête de lit et un radiateur à bain d'huile pour l'hiver.",
    introAr: "هدوء غرفة النوم: مكيف أبيض فوق رأس السرير ومدفأة زيتية لفصل الشتاء.",
    slots: [
      { category: "climatiseurs", prefer: "blanc|split|inverter", avoid: "portable", x: 50, y: 14, w: 24 },
      { category: "chauffages", prefer: "bain d.huile|radiateur", x: 86, y: 63, w: 14 },
      { category: "refrigerateurs", prefer: "mini", x: 12, y: 65, w: 14 },
    ],
  },
];
