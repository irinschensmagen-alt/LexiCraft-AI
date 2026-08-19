import {
  parseDelimitedText,
  parseJson,
  parsePlainList,
  parseWorkbook,
} from './parsers';
export const SUPPORTED_IMPORT_EXTENSIONS = ['txt', 'csv', 'tsv', 'xlsx', 'xls', 'json', 'pdf'] as const;
export async function importUserFile(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'xlsx' || extension === 'xls')
    return parseWorkbook(await file.arrayBuffer(), 'user', file.name);
  if (extension === 'json')
    return parseJson(await file.text(), 'user', file.name);
  if (extension === 'csv' || extension === 'tsv')
    return parseDelimitedText(await file.text(), 'user', file.name);
  if (extension === 'pdf')
    throw new Error('Для PDF сначала укажите страницы в окне импорта.');
  if (extension === 'txt') return parsePlainList(await file.text(), 'user', file.name);
  throw new Error(`Формат .${extension || 'без расширения'} сохранён как источник, но автоматическое извлечение поддерживается только для TXT, CSV, TSV, XLS, XLSX, JSON и PDF с текстовым слоем.`);
}
