export type DescriptionTone =
  | "professional"
  | "premium"
  | "traditional"
  | "friendly"
  | "minimal";

export type DescriptionLanguage = "uz" | "ru" | "en";

export interface GenerateDescriptionInput {
  dishName: string;
  ingredients: string;
  tone: DescriptionTone;
  language: DescriptionLanguage;
}

export interface DescriptionVariations {
  short: string;
  medium: string;
  detailed: string;
}

type Templates = {
  withIngredients: DescriptionVariations;
  withoutIngredients: DescriptionVariations;
};

const templates: Record<
  DescriptionTone,
  Record<DescriptionLanguage, Templates>
> = {
  professional: {
    uz: {
      withIngredients: {
        short: "{dishName} — {ingredients}.",
        medium: "{dishName}: {ingredients}. Tarkibi menyuda aniq ko'rsatilgan.",
        detailed:
          "{dishName} tarkibiga {ingredients} kiradi. Taom haqida taqdim etilgan tarkib ma'lumoti shu.",
      },
      withoutIngredients: {
        short: "{dishName}.",
        medium: "{dishName}. Taom tarkibi hozircha ko'rsatilmagan.",
        detailed:
          "{dishName} — taom nomi. Tarkib haqida ma'lumot berilmagan.",
      },
    },
    ru: {
      withIngredients: {
        short: "{dishName} — {ingredients}.",
        medium: "{dishName}: {ingredients}. Состав указан в меню.",
        detailed:
          "В состав «{dishName}» входят: {ingredients}. Это описание основано на указанном составе.",
      },
      withoutIngredients: {
        short: "{dishName}.",
        medium: "{dishName}. Состав блюда пока не указан.",
        detailed:
          "«{dishName}» — название блюда. Информация о составе не предоставлена.",
      },
    },
    en: {
      withIngredients: {
        short: "{dishName} — {ingredients}.",
        medium: "{dishName}: {ingredients}. The ingredients are listed clearly.",
        detailed:
          "{dishName} includes {ingredients}. This description reflects the ingredient details provided.",
      },
      withoutIngredients: {
        short: "{dishName}.",
        medium: "{dishName}. Ingredients have not been listed yet.",
        detailed:
          "{dishName} is the dish name. No ingredient details have been provided.",
      },
    },
  },
  premium: {
    uz: {
      withIngredients: {
        short: "Nafis tanlov: {dishName} — {ingredients}.",
        medium: "{dishName} — {ingredients}. Menyudagi nafis ta'rif.",
        detailed:
          "{dishName}: {ingredients}. Tarkibi aniq ko'rsatilgan, nafis uslubdagi menyu ta'rifi.",
      },
      withoutIngredients: {
        short: "Nafis tanlov: {dishName}.",
        medium: "{dishName}. Menyudagi nafis tanlov.",
        detailed:
          "{dishName} — nafis uslubda taqdim etilgan taom nomi. Tarkibi keltirilmagan.",
      },
    },
    ru: {
      withIngredients: {
        short: "Изысканный выбор: {dishName} — {ingredients}.",
        medium: "{dishName} — {ingredients}. Изысканное описание для меню.",
        detailed:
          "{dishName}: {ingredients}. Состав указан в лаконичном, изысканном стиле.",
      },
      withoutIngredients: {
        short: "Изысканный выбор: {dishName}.",
        medium: "{dishName}. Изысканный выбор для меню.",
        detailed:
          "«{dishName}» — название блюда в изысканном стиле. Состав не указан.",
      },
    },
    en: {
      withIngredients: {
        short: "A refined choice: {dishName} — {ingredients}.",
        medium: "{dishName} — {ingredients}. A refined menu description.",
        detailed:
          "{dishName}: {ingredients}. The listed ingredients are presented in a refined, considered style.",
      },
      withoutIngredients: {
        short: "A refined choice: {dishName}.",
        medium: "{dishName}. A refined choice for the menu.",
        detailed:
          "{dishName} is presented in a refined menu style. Ingredients have not been listed.",
      },
    },
  },
  traditional: {
    uz: {
      withIngredients: {
        short: "{dishName} — {ingredients}.",
        medium:
          "{dishName} — {ingredients} asosida tayyorlangan an'anaviy uslubdagi taom.",
        detailed:
          "{dishName} — {ingredients} asosida tayyorlangan an'anaviy uslubdagi taom. Ta'rifda faqat ko'rsatilgan tarkib keltirilgan.",
      },
      withoutIngredients: {
        short: "{dishName} — an'anaviy uslubda.",
        medium:
          "{dishName} — an'anaviy ohangdagi ta'rif. Tarkibi ko'rsatilmagan.",
        detailed:
          "{dishName} uchun an'anaviy uslubdagi ta'rif. Taom tarkibi haqida ma'lumot berilmagan.",
      },
    },
    ru: {
      withIngredients: {
        short: "{dishName} — {ingredients}.",
        medium:
          "{dishName} — блюдо в традиционном стиле с составом: {ingredients}.",
        detailed:
          "{dishName} — описание блюда в традиционном стиле. Указанный состав: {ingredients}.",
      },
      withoutIngredients: {
        short: "{dishName} — в традиционном стиле.",
        medium:
          "{dishName} — описание в традиционном стиле. Состав не указан.",
        detailed:
          "«{dishName}» представлено в традиционном стиле. Информация о составе не предоставлена.",
      },
    },
    en: {
      withIngredients: {
        short: "{dishName} — {ingredients}.",
        medium:
          "{dishName} — a traditional-style dish with {ingredients}.",
        detailed:
          "{dishName} is described in a traditional style. The listed ingredients are {ingredients}.",
      },
      withoutIngredients: {
        short: "{dishName} — traditional style.",
        medium:
          "{dishName}, described in a traditional style. Ingredients are not listed.",
        detailed:
          "{dishName} is presented with traditional-style wording. No ingredient details were provided.",
      },
    },
  },
  friendly: {
    uz: {
      withIngredients: {
        short: "{dishName} — {ingredients} bilan!",
        medium:
          "{dishName}: {ingredients}. Menyudan tanlab, tatib ko'ring!",
        detailed:
          "{dishName} tarkibi: {ingredients}. Menyuda tanlovingizni kutmoqda — yoqimli ishtaha!",
      },
      withoutIngredients: {
        short: "Bugun menyuda: {dishName}!",
        medium:
          "{dishName} menyuda sizni kutmoqda. Tarkibi hozircha ko'rsatilmagan.",
        detailed:
          "{dishName} — menyudagi tanlovlardan biri. Tarkibi haqida ma'lumot berilmagan.",
      },
    },
    ru: {
      withIngredients: {
        short: "{dishName} — {ingredients}!",
        medium: "{dishName}: {ingredients}. Выбирайте и пробуйте!",
        detailed:
          "В «{dishName}» указаны: {ingredients}. Выбирайте блюдо из меню — приятного аппетита!",
      },
      withoutIngredients: {
        short: "Сегодня в меню: {dishName}!",
        medium:
          "{dishName} ждёт вас в меню. Состав пока не указан.",
        detailed:
          "{dishName} — один из вариантов в меню. Информация о составе не предоставлена.",
      },
    },
    en: {
      withIngredients: {
        short: "{dishName} with {ingredients}!",
        medium: "{dishName}: {ingredients}. Choose it and enjoy!",
        detailed:
          "{dishName} is listed with {ingredients}. Find it on the menu and enjoy your meal!",
      },
      withoutIngredients: {
        short: "On the menu today: {dishName}!",
        medium:
          "{dishName} is waiting for you on the menu. Ingredients are not listed yet.",
        detailed:
          "{dishName} is one of the menu choices. Ingredient details have not been provided.",
      },
    },
  },
  minimal: {
    uz: {
      withIngredients: {
        short: "{dishName}.",
        medium: "{dishName} — {ingredients}.",
        detailed: "{dishName}. Tarkibi: {ingredients}.",
      },
      withoutIngredients: {
        short: "{dishName}.",
        medium: "{dishName}.",
        detailed: "{dishName}. Tarkibi ko'rsatilmagan.",
      },
    },
    ru: {
      withIngredients: {
        short: "{dishName}.",
        medium: "{dishName} — {ingredients}.",
        detailed: "{dishName}. Состав: {ingredients}.",
      },
      withoutIngredients: {
        short: "{dishName}.",
        medium: "{dishName}.",
        detailed: "{dishName}. Состав не указан.",
      },
    },
    en: {
      withIngredients: {
        short: "{dishName}.",
        medium: "{dishName} — {ingredients}.",
        detailed: "{dishName}. Ingredients: {ingredients}.",
      },
      withoutIngredients: {
        short: "{dishName}.",
        medium: "{dishName}.",
        detailed: "{dishName}. Ingredients are not listed.",
      },
    },
  },
};

export function generateDescription(
  input: GenerateDescriptionInput,
): DescriptionVariations {
  const dishName = input.dishName.trim();
  const ingredients = input.ingredients.trim();
  const selectedTemplates = templates[input.tone][input.language][
    ingredients ? "withIngredients" : "withoutIngredients"
  ];

  const fillTemplate = (template: string) =>
    template
      .replaceAll("{dishName}", dishName)
      .replaceAll("{ingredients}", ingredients);

  return {
    short: fillTemplate(selectedTemplates.short),
    medium: fillTemplate(selectedTemplates.medium),
    detailed: fillTemplate(selectedTemplates.detailed),
  };
}
