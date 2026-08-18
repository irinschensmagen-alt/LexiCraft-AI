export interface BrandConfig {
  productName: string;
  parentBrandName: string;
  brandUrl: string;
  tagline: string;
  subtitle: string;
  logoPath: string;
  faviconPath: string;
  showParentBrand: boolean;
  exportSignature: string;
}

export const ACTIVE_BRAND: BrandConfig = {
  productName: 'LexiCraft AI',
  parentBrandName: 'ИгроМир в сундучке',
  brandUrl: 'https://vk.ru/club226667058',
  tagline: 'Конструктор контроля лексических знаний',
  subtitle: '2–11 классы',
  logoPath: `${import.meta.env.BASE_URL}assets/branding/igromir-logo.png`,
  faviconPath: `${import.meta.env.BASE_URL}assets/branding/igromir-logo.png`,
  showParentBrand: true,
  exportSignature: 'Создано в LexiCraft AI · проект ИгроМир в сундучке',
};
