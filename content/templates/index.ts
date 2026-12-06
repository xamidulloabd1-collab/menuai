export type TemplateCategory = "uzbek" | "fastfood" | "premium" | "cafe" | "special";
export type TemplateLocale = "uz" | "ru" | "en";

export interface MenuTemplate {
  id: string;
  title: { uz: string; ru: string; en: string };
  category: TemplateCategory;
  width: number;
  height: number;
  background: string;
  palette: string[];
  objectsJson: string;
}

interface TemplateObject {
  type: "rect" | "i-text" | "line";
  [key: string]: unknown;
}

interface TemplateDefinition {
  id: string;
  title: MenuTemplate["title"];
  category: TemplateCategory;
  palette: [string, string, string, string];
  fonts: [string, string];
  sections: [string, string];
  dishes: [string, string, string, string, string];
  prices: [string, string, string, string, string];
  style: "ornate" | "bold" | "editorial" | "soft" | "modern";
}

const WIDTH = 794;
const HEIGHT = 1123;

function rect(
  left: number,
  top: number,
  width: number,
  height: number,
  fill: string,
  extra: Partial<TemplateObject> = {},
): TemplateObject {
  return {
    type: "rect",
    left,
    top,
    width,
    height,
    fill,
    stroke: null,
    strokeWidth: 0,
    rx: 0,
    ry: 0,
    originX: "left",
    originY: "top",
    angle: 0,
    opacity: 1,
    scaleX: 1,
    scaleY: 1,
    flipX: false,
    flipY: false,
    skewX: 0,
    skewY: 0,
    visible: true,
    backgroundColor: "",
    fillRule: "nonzero",
    paintFirst: "fill",
    globalCompositeOperation: "source-over",
    shadow: null,
    ...extra,
  };
}

function text(
  value: string,
  left: number,
  top: number,
  width: number,
  height: number,
  options: {
    fill: string;
    fontFamily: string;
    fontSize: number;
    fontWeight?: string | number;
    fontStyle?: string;
    textAlign?: string;
    charSpacing?: number;
  },
): TemplateObject {
  return {
    type: "i-text",
    version: "6.7.1",
    text: value,
    left,
    top,
    width,
    height,
    fill: options.fill,
    stroke: null,
    strokeWidth: 0,
    fontFamily: options.fontFamily,
    fontSize: options.fontSize,
    fontWeight: options.fontWeight ?? "normal",
    fontStyle: options.fontStyle ?? "normal",
    textAlign: options.textAlign ?? "left",
    charSpacing: options.charSpacing ?? 0,
    lineHeight: 1.16,
    underline: false,
    overline: false,
    linethrough: false,
    textBackgroundColor: "",
    backgroundColor: "",
    originX: "left",
    originY: "top",
    angle: 0,
    opacity: 1,
    scaleX: 1,
    scaleY: 1,
    flipX: false,
    flipY: false,
    skewX: 0,
    skewY: 0,
    styles: {},
    path: null,
    pathStartOffset: 0,
    pathSide: "left",
    pathAlign: "baseline",
    paintFirst: "fill",
    globalCompositeOperation: "source-over",
    shadow: null,
    visible: true,
    splitByGrapheme: false,
  };
}

function line(left: number, top: number, width: number, stroke: string, strokeWidth: number): TemplateObject {
  return {
    type: "line",
    version: "6.7.1",
    left,
    top,
    width,
    height: 0,
    x1: 0,
    y1: 0,
    x2: width,
    y2: 0,
    fill: "",
    stroke,
    strokeWidth,
    strokeDashArray: null,
    strokeLineCap: "butt",
    strokeDashOffset: 0,
    strokeLineJoin: "miter",
    strokeUniform: false,
    strokeMiterLimit: 4,
    originX: "left",
    originY: "top",
    angle: 0,
    opacity: 1,
    scaleX: 1,
    scaleY: 1,
    flipX: false,
    flipY: false,
    skewX: 0,
    skewY: 0,
    visible: true,
    backgroundColor: "",
    paintFirst: "fill",
    globalCompositeOperation: "source-over",
    shadow: null,
  };
}

function makeObjects(definition: TemplateDefinition): TemplateObject[] {
  const [paper, ink, accent, secondary] = definition.palette;
  const [headingFont, bodyFont] = definition.fonts;
  const objects: TemplateObject[] = [
    rect(0, 0, WIDTH, HEIGHT, paper),
  ];

  if (definition.style === "ornate") {
    objects.push(
      rect(28, 28, WIDTH - 56, HEIGHT - 56, "rgba(0,0,0,0)", {
        stroke: accent,
        strokeWidth: 2,
      }),
      rect(40, 40, 10, HEIGHT - 80, accent),
      rect(WIDTH - 50, 40, 10, HEIGHT - 80, accent),
    );
  } else if (definition.style === "bold") {
    objects.push(rect(0, 0, WIDTH, 17, accent), rect(0, HEIGHT - 18, WIDTH, 18, accent));
  } else if (definition.style === "editorial") {
    objects.push(rect(70, 38, 6, 185, accent));
  } else if (definition.style === "soft") {
    objects.push(rect(0, 0, WIDTH, 16, secondary), rect(0, HEIGHT - 16, WIDTH, 16, secondary));
  } else {
    objects.push(rect(72, 251, WIDTH - 144, 2, accent));
  }

  const headerFill = definition.style === "bold" || definition.style === "editorial" ? ink : secondary;
  const headerHeight = definition.style === "bold" ? 236 : 224;
  objects.push(
    rect(54, 54, WIDTH - 108, headerHeight, headerFill),
    rect(74, 74, WIDTH - 148, headerHeight - 40, "rgba(0,0,0,0)", {
      stroke: accent,
      strokeWidth: definition.style === "bold" ? 0 : 1,
    }),
    text("YOUR RESTAURANT", 104, 100, WIDTH - 208, 64, {
      fill: paper,
      fontFamily: headingFont,
      fontSize: definition.style === "bold" ? 48 : 42,
      fontWeight: "bold",
      textAlign: "center",
      charSpacing: definition.style === "bold" ? 70 : 25,
    }),
    text("A menu made with care", 104, 168, WIDTH - 208, 35, {
      fill: accent,
      fontFamily: bodyFont,
      fontSize: 18,
      fontStyle: definition.style === "editorial" ? "italic" : "normal",
      textAlign: "center",
      charSpacing: 30,
    }),
    text("MENU  •  EST. 2024", 104, 218, WIDTH - 208, 22, {
      fill: paper,
      fontFamily: bodyFont,
      fontSize: 11,
      textAlign: "center",
      charSpacing: 150,
    }),
    text(definition.sections[0].toUpperCase(), 78, 322, 520, 38, {
      fill: ink,
      fontFamily: headingFont,
      fontSize: 25,
      fontWeight: "bold",
      charSpacing: definition.style === "modern" ? 30 : 10,
    }),
    rect(78, 362, 44, 4, accent),
  );

  const firstRows = definition.dishes.slice(0, 3);
  firstRows.forEach((dish, index) => {
    const top = 388 + index * 64;
    objects.push(
      text(dish, 78, top, 490, 34, {
        fill: ink,
        fontFamily: bodyFont,
        fontSize: 20,
        fontWeight: index === 0 ? "600" : "normal",
      }),
      text(definition.prices[index], 570, top, 145, 34, {
        fill: accent,
        fontFamily: bodyFont,
        fontSize: 20,
        fontWeight: "bold",
        textAlign: "right",
      }),
      line(78, top + 43, WIDTH - 156, `${accent}88`, 1),
    );
  });

  objects.push(
    text(definition.sections[1].toUpperCase(), 78, 610, 520, 38, {
      fill: ink,
      fontFamily: headingFont,
      fontSize: 25,
      fontWeight: "bold",
      charSpacing: definition.style === "modern" ? 30 : 10,
    }),
    rect(78, 650, 44, 4, accent),
  );

  definition.dishes.slice(3).forEach((dish, index) => {
    const top = 676 + index * 64;
    const priceIndex = index + 3;
    objects.push(
      text(dish, 78, top, 490, 34, {
        fill: ink,
        fontFamily: bodyFont,
        fontSize: 20,
        fontWeight: "normal",
      }),
      text(definition.prices[priceIndex], 570, top, 145, 34, {
        fill: accent,
        fontFamily: bodyFont,
        fontSize: 20,
        fontWeight: "bold",
        textAlign: "right",
      }),
      line(78, top + 43, WIDTH - 156, `${accent}88`, 1),
    );
  });

  objects.push(
    line(78, 914, WIDTH - 156, accent, 2),
    text("CALL US  •  +998 90 000 00 00", 78, 944, WIDTH - 156, 30, {
      fill: ink,
      fontFamily: bodyFont,
      fontSize: 15,
      fontWeight: "bold",
      textAlign: "center",
      charSpacing: 30,
    }),
    text("www.yourrestaurant.uz", 78, 980, WIDTH - 156, 25, {
      fill: secondary,
      fontFamily: bodyFont,
      fontSize: 14,
      textAlign: "center",
      fontStyle: "italic",
    }),
    text("GOOD FOOD. GOOD COMPANY.", 78, 1030, WIDTH - 156, 24, {
      fill: accent,
      fontFamily: headingFont,
      fontSize: 12,
      fontWeight: "bold",
      textAlign: "center",
      charSpacing: 160,
    }),
  );

  return objects;
}

function makeTemplate(definition: TemplateDefinition): MenuTemplate {
  return {
    id: definition.id,
    title: definition.title,
    category: definition.category,
    width: WIDTH,
    height: HEIGHT,
    background: definition.palette[0],
    palette: [...definition.palette],
    objectsJson: JSON.stringify(makeObjects(definition)),
  };
}

const definitions: TemplateDefinition[] = [
  {
    id: "uzbek-traditional-1",
    title: { uz: "An'anaviy dasturxon", ru: "Традиционный дастархан", en: "Traditional Dastarkhan" },
    category: "uzbek",
    palette: ["#F7F0DE", "#3B3226", "#B87532", "#315B47"],
    fonts: ["Cormorant Garamond", "Noto Serif"],
    sections: ["Milliy taomlar", "Issiq taomlar"],
    dishes: ["Osh", "Norin", "Mastava", "Qozon kabob", "Manti"],
    prices: ["48 000", "42 000", "32 000", "58 000", "38 000"],
    style: "ornate",
  },
  {
    id: "uzbek-premium-national",
    title: { uz: "Milliy nafislik", ru: "Национальная элегантность", en: "National Elegance" },
    category: "uzbek",
    palette: ["#171B18", "#F5E9CE", "#D2A94E", "#52664A"],
    fonts: ["Playfair Display", "Noto Sans"],
    sections: ["Usta taomlari", "Dasturxon ne'matlari"],
    dishes: ["Bayram oshi", "Tandir go'sht", "Qazi va hasip", "Samarqand noni", "Qaymoqli chak-chak"],
    prices: ["85 000", "125 000", "68 000", "18 000", "35 000"],
    style: "editorial",
  },
  {
    id: "uzbek-choyxona",
    title: { uz: "Choyxona", ru: "Чайхана", en: "Choykhona" },
    category: "uzbek",
    palette: ["#E8E1C8", "#254C3D", "#B85F3D", "#C39A54"],
    fonts: ["Noto Serif", "Noto Sans"],
    sections: ["Choyxona taomlari", "Choy va shirinliklar"],
    dishes: ["Ko'k choy", "Dimlama", "Shivit oshi", "Patir non", "Nisholda"],
    prices: ["8 000", "45 000", "36 000", "12 000", "22 000"],
    style: "ornate",
  },
  {
    id: "uzbek-osh-center",
    title: { uz: "Osh markazi", ru: "Центр плова", en: "Pilaf House" },
    category: "uzbek",
    palette: ["#FFF5E7", "#6D352B", "#D08A35", "#47705B"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Osh turlari", "Qo'shimchalar"],
    dishes: ["To'y oshi", "Choyxona oshi", "Bedana oshi", "Achchiq-chuchuk", "Qazi porsiya"],
    prices: ["55 000", "42 000", "62 000", "14 000", "32 000"],
    style: "bold",
  },
  {
    id: "uzbek-kebab",
    title: { uz: "Kabob uyi", ru: "Дом шашлыка", en: "Kebab House" },
    category: "uzbek",
    palette: ["#F6E8D5", "#442B24", "#C44E2F", "#6A7B48"],
    fonts: ["Playfair Display", "Montserrat"],
    sections: ["Ko'mirda pishgan", "Garnir va salatlar"],
    dishes: ["Jigar kabob", "Qiyma kabob", "Qo'y go'shti kabob", "Gril sabzavotlar", "Uy salati"],
    prices: ["28 000", "32 000", "48 000", "24 000", "18 000"],
    style: "bold",
  },
  {
    id: "uzbek-milliy-naqsh",
    title: { uz: "Milliy naqsh", ru: "Национальный орнамент", en: "National Ornament" },
    category: "uzbek",
    palette: ["#F3EBDD", "#343E52", "#C98246", "#67806B"],
    fonts: ["Cormorant Garamond", "Noto Sans"],
    sections: ["Vodiy taomlari", "Shirin yakun"],
    dishes: ["Tandir somsa", "Lag'mon", "Chuchvara", "Holvaytar", "Qandolat patir"],
    prices: ["16 000", "39 000", "34 000", "20 000", "25 000"],
    style: "ornate",
  },
  {
    id: "fastfood-burger",
    title: { uz: "Burger bar", ru: "Бургер-бар", en: "Burger Bar" },
    category: "fastfood",
    palette: ["#FFF5E8", "#29221E", "#E4512B", "#F0B83D"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Burgerlar", "Garnirlar"],
    dishes: ["Classic burger", "Cheese stack", "BBQ double", "Kartoshka fri", "Piyoz halqalari"],
    prices: ["42 000", "54 000", "62 000", "18 000", "22 000"],
    style: "bold",
  },
  {
    id: "fastfood-lavash",
    title: { uz: "Lavash ko'chasi", ru: "Улица лаваша", en: "Lavash Street" },
    category: "fastfood",
    palette: ["#FFF3E2", "#342A26", "#CB452E", "#E9A43B"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Lavashlar", "Setlar"],
    dishes: ["Tovuqli lavash", "Mol go'shtli lavash", "Pishloqli lavash", "Mini set", "Achchiq fri"],
    prices: ["32 000", "38 000", "36 000", "48 000", "20 000"],
    style: "bold",
  },
  {
    id: "fastfood-hot-dog",
    title: { uz: "Hot-dog nuqtasi", ru: "Хот-дог точка", en: "Hot Dog Stop" },
    category: "fastfood",
    palette: ["#F9E8D2", "#342521", "#D54E36", "#F5B640"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Hot-doglar", "Ichimliklar"],
    dishes: ["Classic dog", "Cheese dog", "Chili dog", "Limonad", "Muzli choy"],
    prices: ["24 000", "29 000", "32 000", "14 000", "16 000"],
    style: "bold",
  },
  {
    id: "fastfood-fried-chicken",
    title: { uz: "Qarsildoq tovuq", ru: "Хрустящая курица", en: "Crispy Chicken" },
    category: "fastfood",
    palette: ["#FFF1E1", "#352924", "#C83D2D", "#E5A33B"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Tovuq menyusi", "Qo'shimchalar"],
    dishes: ["2 dona crispy", "4 dona qanotcha", "Tovuq burger", "Koleslav", "Sous tanlovi"],
    prices: ["32 000", "36 000", "40 000", "12 000", "6 000"],
    style: "bold",
  },
  {
    id: "fastfood-street-food",
    title: { uz: "Ko'cha ta'mi", ru: "Вкус улиц", en: "Street Food" },
    category: "fastfood",
    palette: ["#F4E9D9", "#25272B", "#EB5B36", "#E8B83D"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Ko'cha taomlari", "Tezkor gazaklar"],
    dishes: ["Street tacos", "Qarsildoq strips", "Nachos", "Mini quesadilla", "Makkajo'xori"],
    prices: ["34 000", "38 000", "28 000", "32 000", "18 000"],
    style: "bold",
  },
  {
    id: "fastfood-combo",
    title: { uz: "Combo bekati", ru: "Комбо-станция", en: "Combo Station" },
    category: "fastfood",
    palette: ["#FFF5E5", "#283039", "#E64B35", "#F3B63F"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Mashhur setlar", "Yakka tanlov"],
    dishes: ["Burger combo", "Lavash combo", "Chicken box", "Kichik fri", "Uy limonadi"],
    prices: ["62 000", "58 000", "68 000", "16 000", "18 000"],
    style: "modern",
  },
  {
    id: "premium-luxury-black-gold",
    title: { uz: "Qora va oltin", ru: "Чёрное золото", en: "Black & Gold" },
    category: "premium",
    palette: ["#111111", "#F4E9D2", "#D4AF37", "#766242"],
    fonts: ["Playfair Display", "Cormorant Garamond"],
    sections: ["Signature taomlar", "Shirin yakun"],
    dishes: ["Truffle risotto", "Dengiz mahsulotlari", "Quruq yetiltirilgan steyk", "Shokolad sufle", "Pishloq taxtasi"],
    prices: ["185 000", "245 000", "295 000", "95 000", "135 000"],
    style: "editorial",
  },
  {
    id: "premium-fine-dining",
    title: { uz: "Nafis dasturxon", ru: "Высокая кухня", en: "Fine Dining" },
    category: "premium",
    palette: ["#F6F2EA", "#292823", "#9A7647", "#737A68"],
    fonts: ["Cormorant Garamond", "Noto Sans"],
    sections: ["Chef tanlovi", "Mavsumiy ta'mlar"],
    dishes: ["Qovoq krem-supa", "O'rdak ko'kragi", "Dengiz bassi", "Limonli tart", "Berry pavlova"],
    prices: ["78 000", "198 000", "225 000", "68 000", "72 000"],
    style: "editorial",
  },
  {
    id: "premium-minimal-white",
    title: { uz: "Oq makon", ru: "Белое пространство", en: "Minimal White" },
    category: "premium",
    palette: ["#FFFFFF", "#272727", "#A88B5C", "#D6D1C8"],
    fonts: ["Inter", "Inter"],
    sections: ["Asosiy taomlar", "Yengil yakun"],
    dishes: ["Qovurilgan gulkaram", "Tovuq filesi", "Gril losos", "Panna cotta", "Meva likopchasi"],
    prices: ["68 000", "92 000", "145 000", "48 000", "42 000"],
    style: "modern",
  },
  {
    id: "premium-classic-european",
    title: { uz: "Yevropa klassikasi", ru: "Европейская классика", en: "European Classic" },
    category: "premium",
    palette: ["#F1EBDD", "#2D3B35", "#A3774E", "#9C9A80"],
    fonts: ["Playfair Display", "Noto Serif"],
    sections: ["Klassik taomlar", "Pishloq va desert"],
    dishes: ["Fransuz piyoz sho'rvasi", "Beef bourguignon", "Risotto primavera", "Krem-brule", "Pishloq assorti"],
    prices: ["72 000", "185 000", "128 000", "58 000", "112 000"],
    style: "ornate",
  },
  {
    id: "premium-steakhouse",
    title: { uz: "Steykxaus", ru: "Стейкхаус", en: "Steakhouse" },
    category: "premium",
    palette: ["#25221F", "#F6E9D3", "#B76F3F", "#70806A"],
    fonts: ["Montserrat", "Cormorant Garamond"],
    sections: ["Steyklar", "Yon taomlar"],
    dishes: ["Ribeye 300 g", "Tenderloin 250 g", "Striploin 300 g", "Gril qushqo'nmas", "Qalampir sousi"],
    prices: ["285 000", "265 000", "245 000", "48 000", "22 000"],
    style: "bold",
  },
  {
    id: "premium-family",
    title: { uz: "Oila davrasi", ru: "Семейный стол", en: "Family Table" },
    category: "premium",
    palette: ["#F7F1E5", "#3C4437", "#B2794D", "#A9A17C"],
    fonts: ["Playfair Display", "Montserrat"],
    sections: ["Barchaga manzur", "Ulashishga"],
    dishes: ["Tandir tovuq", "Qo'ziqorinli pasta", "Uy lazanyasi", "Oilaviy salat", "Mevali pirog"],
    prices: ["118 000", "86 000", "92 000", "48 000", "52 000"],
    style: "soft",
  },
  {
    id: "cafe-coffee-shop",
    title: { uz: "Qahva burchagi", ru: "Кофейный уголок", en: "Coffee Corner" },
    category: "cafe",
    palette: ["#F4EDE2", "#44342D", "#A76B4F", "#C4A779"],
    fonts: ["Cormorant Garamond", "Inter"],
    sections: ["Qahva", "Yengil tamaddi"],
    dishes: ["Espresso", "Flat white", "Vanilli latte", "Avokado tost", "Kruassan"],
    prices: ["18 000", "28 000", "32 000", "48 000", "24 000"],
    style: "soft",
  },
  {
    id: "cafe-tea-house",
    title: { uz: "Choy va suhbat", ru: "Чай и беседа", en: "Tea & Talk" },
    category: "cafe",
    palette: ["#EEF1E7", "#354A3D", "#A47750", "#A9B47D"],
    fonts: ["Noto Serif", "Noto Sans"],
    sections: ["Choylar", "Choyga qo'shib"],
    dishes: ["Ko'k choy", "Yasemin choyi", "Masala chai", "Asalli tort", "Quruq mevalar"],
    prices: ["16 000", "28 000", "32 000", "36 000", "24 000"],
    style: "soft",
  },
  {
    id: "cafe-bakery",
    title: { uz: "Nonvoyxona", ru: "Пекарня", en: "The Bakery" },
    category: "cafe",
    palette: ["#F7EBDD", "#4A382F", "#B66B41", "#D5B17C"],
    fonts: ["Playfair Display", "Montserrat"],
    sections: ["Yangi pishgan", "Nonushta"],
    dishes: ["Sourdough non", "Dolchinli bulochka", "Bodomli kruassan", "Pishloqli quiche", "Uy granolasi"],
    prices: ["28 000", "22 000", "32 000", "42 000", "36 000"],
    style: "soft",
  },
  {
    id: "cafe-dessert",
    title: { uz: "Shirin lahza", ru: "Сладкий момент", en: "Sweet Moment" },
    category: "cafe",
    palette: ["#FFF0EC", "#5A3D45", "#C97572", "#D7A77B"],
    fonts: ["Cormorant Garamond", "Inter"],
    sections: ["Desertlar", "Shirin ichimliklar"],
    dishes: ["San-sebastian", "Qulupnayli ekler", "Pista tiramisu", "Kakao", "Berry choyi"],
    prices: ["48 000", "32 000", "42 000", "22 000", "26 000"],
    style: "soft",
  },
  {
    id: "cafe-ice-cream",
    title: { uz: "Muzqaymoq bog'i", ru: "Сад мороженого", en: "Ice Cream Garden" },
    category: "cafe",
    palette: ["#EEF7F2", "#314B49", "#68A99B", "#F0A77D"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Muzqaymoq", "Sovuq ichimliklar"],
    dishes: ["Vanilli gelato", "Pista gelato", "Mango sorbet", "Berry milkshake", "Sovuq kakao"],
    prices: ["24 000", "28 000", "26 000", "38 000", "32 000"],
    style: "soft",
  },
  {
    id: "cafe-breakfast",
    title: { uz: "Tonggi nonushta", ru: "Доброе утро", en: "Good Morning" },
    category: "cafe",
    palette: ["#FFF6E6", "#3C493D", "#D08E4B", "#A8B889"],
    fonts: ["Playfair Display", "Inter"],
    sections: ["Nonushta", "Yangi ichimliklar"],
    dishes: ["Inglizcha nonushta", "Suli bo'tqasi", "Syrniki", "Apelsin sharbati", "Yashil smuzi"],
    prices: ["68 000", "38 000", "42 000", "24 000", "32 000"],
    style: "soft",
  },
  {
    id: "special-pizza",
    title: { uz: "Pizza pechi", ru: "Пицца из печи", en: "Oven Pizza" },
    category: "special",
    palette: ["#FFF2E5", "#352F2B", "#C94832", "#67804F"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Pizzalar", "Qo'shimchalar"],
    dishes: ["Margherita", "Pepperoni", "To'rt pishloq", "Rukola salati", "Sarimsoqli non"],
    prices: ["68 000", "82 000", "88 000", "38 000", "24 000"],
    style: "bold",
  },
  {
    id: "special-takeaway",
    title: { uz: "Olib ketish", ru: "С собой", en: "Takeaway" },
    category: "special",
    palette: ["#F7F0E4", "#283944", "#D67545", "#D8AA58"],
    fonts: ["Montserrat", "Inter"],
    sections: ["Tez tayyor", "Yo'lda yengil"],
    dishes: ["Tovuq wrap", "Pasta box", "Guruchli bowl", "Mevali stakan", "Sovuq qahva"],
    prices: ["38 000", "48 000", "42 000", "22 000", "28 000"],
    style: "modern",
  },
  {
    id: "special-wedding",
    title: { uz: "To'y dasturxoni", ru: "Свадебное меню", en: "Wedding Menu" },
    category: "special",
    palette: ["#F8F1E8", "#4D3D42", "#B58A72", "#D6C1A1"],
    fonts: ["Cormorant Garamond", "Noto Serif"],
    sections: ["Mehmonlar uchun", "Shirinliklar"],
    dishes: ["Bayram oshi", "Tandir qo'y go'shti", "Mavsumiy salat", "To'y torti", "Meva assorti"],
    prices: ["—", "—", "—", "—", "—"],
    style: "ornate",
  },
  {
    id: "special-catering",
    title: { uz: "Tadbir dasturxoni", ru: "Банкетное меню", en: "Catering Menu" },
    category: "special",
    palette: ["#F1F1E9", "#34463E", "#A27A52", "#9DAA91"],
    fonts: ["Playfair Display", "Noto Sans"],
    sections: ["Buffet tanlovi", "Tadbir uchun"],
    dishes: ["Mini brusketta", "Sabzavotli tartlet", "Tovuq shashlik", "Pishloq assorti", "Mavsumiy desert"],
    prices: ["12 000", "14 000", "24 000", "38 000", "22 000"],
    style: "editorial",
  },
  {
    id: "special-digital-screen",
    title: { uz: "Raqamli ekran", ru: "Цифровой экран", en: "Digital Screen" },
    category: "special",
    palette: ["#111827", "#F7F8FA", "#34D399", "#FBBF24"],
    fonts: ["Inter", "Inter"],
    sections: ["Bugungi taklif", "Ommabop tanlov"],
    dishes: ["Kunlik burger", "Gril tovuq bowl", "Pishloqli wrap", "Fri va sous", "Limonad"],
    prices: ["48 000", "52 000", "38 000", "18 000", "16 000"],
    style: "modern",
  },
  {
    id: "special-tri-fold",
    title: { uz: "Uch buklama", ru: "Три панели", en: "Tri-Fold" },
    category: "special",
    palette: ["#F6F0E5", "#2C3B37", "#C17A4A", "#738876"],
    fonts: ["Cormorant Garamond", "Montserrat"],
    sections: ["Asosiy menyu", "Maxsus takliflar"],
    dishes: ["Sabzavotli sho'rva", "Qo'ziqorinli tovuq", "Mol go'shtli pasta", "Limonli tort", "Uy mors"],
    prices: ["38 000", "82 000", "88 000", "32 000", "18 000"],
    style: "editorial",
  },
];

export const menuTemplates: MenuTemplate[] = definitions.map(makeTemplate);
export default menuTemplates;

export function getTemplateTitle(template: MenuTemplate, locale: string): string {
  const language: TemplateLocale = locale === "ru" || locale === "en" ? locale : "uz";
  return template.title[language];
}
