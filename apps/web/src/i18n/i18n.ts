import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// carica TUTTI i json sotto /locales
const modules = import.meta.glob('../locales/**/**/*.json', { eager: true });

const resources: Record<string, any> = {};

Object.entries(modules).forEach(([path, module]: any) => {
  // path esempio: ../locales/it/auth.json
  const [, , lang, file] = path.split('/');
  const namespace = file.replace('.json', '');

  resources[lang] ??= {};
  resources[lang][namespace] = module.default;
});

i18n.use(initReactI18next).init({
  lng: 'it',
  fallbackLng: 'en',
  resources,
  defaultNS: 'common',
  interpolation: { escapeValue: false },
});

export default i18n;
