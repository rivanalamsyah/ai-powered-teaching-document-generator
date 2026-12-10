import { idDictionary, type Dictionary } from './id';

const dictionaries: Record<string, Dictionary> = {
  id: idDictionary,
  en: idDictionary, // Ready to swap with English dictionary without refactoring components
};

export function useTranslation(lang: string = 'id'): { t: Dictionary } {
  const dict = dictionaries[lang] ?? idDictionary;
  return { t: dict };
}
