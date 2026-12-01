export interface ArticleSection {
  id: string;
  heading: string;
  paragraphs: string[];
  table?: {
    caption: string;
    headers: string[];
    rows: string[][];
  };
  bullets?: string[];
}

export interface GuideArticle {
  slug: string;
  title: string;
  description: string;
  category: string;
  readTimeMinutes: number;
  lastUpdated: string;
  author: 'HashiTech Editorial Team';
  tldr: string[];
  sections: ArticleSection[];
  relatedGuideSlugs: string[];
}

export interface RecipeIngredient {
  item: string;
  grams: string;
  volumeEquivalent: string;
  notes?: string;
}

export interface RecipeArticle {
  slug: string;
  title: string;
  description: string;
  prepTime: string;
  yieldText: string;
  lastUpdated: string;
  author: 'HashiTech Editorial Team';
  tldr: string[];
  ingredients: RecipeIngredient[];
  steps: { title: string; detail: string }[];
  notes: string[];
  relatedGuideSlugs: string[];
}
