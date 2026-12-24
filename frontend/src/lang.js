export const getLang = () => localStorage.getItem('lang') || 'en';
export const setLang = (lang) => localStorage.setItem('lang', lang);
export const t = (en, ne) => (getLang() === 'ne' ? ne : en);