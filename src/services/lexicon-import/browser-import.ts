import {
  parseDelimitedText,
  parseJson,
  parsePlainList,
  parseWorkbook,
} from './parsers';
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
  return parsePlainList(await file.text(), 'user', file.name);
}
