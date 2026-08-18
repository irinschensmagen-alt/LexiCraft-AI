import type {
  CefrLevel,
  GermanProgramTrack,
  LexicalComplexity,
} from '../../domain/shared/catalog.types';
import type {
  LexicalUnitType,
  PartOfSpeech,
  VocabularyItem,
} from '../../domain/vocabulary/vocabulary.types';

type Seed = [
  display: string,
  translation: string,
  part: PartOfSpeech,
  unit: LexicalUnitType,
  subtopic: string,
  complexity: LexicalComplexity,
];

const germanSeeds: Seed[] = [
  ['die Familie', 'семья', 'noun', 'word', 'Семья', 'basic'],
  ['die Eltern', 'родители', 'noun', 'word', 'Семья', 'basic'],
  [
    'sich gut verstehen',
    'хорошо ладить',
    'verb',
    'fixedExpression',
    'Семья',
    'intermediate',
  ],
  [
    'Mein Bruder ist älter.',
    'Мой брат старше.',
    'other',
    'sentence',
    'Семья',
    'intermediate',
  ],
  ['zuverlässig', 'надёжный', 'adjective', 'word', 'Друзья', 'intermediate'],
  [
    'Freundschaft schließen',
    'подружиться',
    'verb',
    'collocation',
    'Друзья',
    'advanced',
  ],
  ['die Schule', 'школа', 'noun', 'word', 'Школьная жизнь', 'basic'],
  [
    'der Stundenplan',
    'расписание',
    'noun',
    'word',
    'Школьная жизнь',
    'intermediate',
  ],
  [
    'eine Prüfung ablegen',
    'сдавать экзамен',
    'verb',
    'collocation',
    'Учёба',
    'advanced',
  ],
  [
    'Ich interessiere mich für Geschichte.',
    'Я интересуюсь историей.',
    'other',
    'grammarExample',
    'Учёба',
    'intermediate',
  ],
  ['der Beruf', 'профессия', 'noun', 'word', 'Профессия', 'basic'],
  [
    'sich bewerben um',
    'подавать заявление на',
    'verb',
    'fixedExpression',
    'Профессия',
    'advanced',
  ],
  [
    'die Ausbildung',
    'профессиональное обучение',
    'noun',
    'word',
    'Профессия',
    'intermediate',
  ],
  [
    'Verantwortung übernehmen',
    'брать ответственность',
    'verb',
    'collocation',
    'Профессия',
    'advanced',
  ],
  ['die Gesellschaft', 'общество', 'noun', 'word', 'Общество', 'intermediate'],
  ['gerecht', 'справедливый', 'adjective', 'word', 'Общество', 'intermediate'],
  ['die Umwelt', 'окружающая среда', 'noun', 'word', 'Экология', 'basic'],
  [
    'Energie sparen',
    'экономить энергию',
    'verb',
    'collocation',
    'Экология',
    'intermediate',
  ],
  ['erneuerbar', 'возобновляемый', 'adjective', 'word', 'Экология', 'advanced'],
  [
    'Wir trennen den Müll.',
    'Мы сортируем мусор.',
    'other',
    'sentence',
    'Экология',
    'intermediate',
  ],
  ['die Nachricht', 'новость', 'noun', 'word', 'Цифровой мир', 'basic'],
  [
    'soziale Medien',
    'социальные сети',
    'adjective',
    'phrase',
    'Цифровой мир',
    'intermediate',
  ],
  [
    'eine Datei herunterladen',
    'скачать файл',
    'verb',
    'collocation',
    'Цифровой мир',
    'intermediate',
  ],
  [
    'Meiner Meinung nach…',
    'По моему мнению…',
    'other',
    'dialogueReplica',
    'Цифровой мир',
    'intermediate',
  ],
  [
    'Guten Morgen!',
    'Доброе утро!',
    'interjection',
    'fixedExpression',
    'Знакомство',
    'basic',
  ],
  [
    'Wie heißt du?',
    'Как тебя зовут?',
    'other',
    'dialogueReplica',
    'Знакомство',
    'basic',
  ],
  ['sich vorstellen', 'представиться', 'verb', 'word', 'Знакомство', 'basic'],
  [
    'Ich komme aus Russland.',
    'Я из России.',
    'other',
    'sentence',
    'Знакомство',
    'basic',
  ],
  ['aufstehen', 'вставать', 'verb', 'word', 'Распорядок дня', 'basic'],
  [
    'zur Schule gehen',
    'идти в школу',
    'verb',
    'fixedExpression',
    'Распорядок дня',
    'basic',
  ],
  ['der Bahnhof', 'вокзал', 'noun', 'word', 'Транспорт', 'basic'],
  [
    'Wann fährt der Zug ab?',
    'Когда отправляется поезд?',
    'other',
    'dialogueReplica',
    'Транспорт',
    'intermediate',
  ],
  ['geradeaus', 'прямо', 'adverb', 'word', 'Город', 'basic'],
  [
    'an der Kreuzung',
    'на перекрёстке',
    'preposition',
    'phrase',
    'Город',
    'intermediate',
  ],
  [
    'Sport treiben',
    'заниматься спортом',
    'verb',
    'fixedExpression',
    'Хобби',
    'basic',
  ],
  [
    'in den Ferien',
    'на каникулах',
    'preposition',
    'phrase',
    'Каникулы',
    'basic',
  ],
  ['der Apfel', 'яблоко', 'noun', 'word', 'Еда', 'basic'],
  [
    'etwas bestellen',
    'что-либо заказать',
    'verb',
    'collocation',
    'Еда',
    'basic',
  ],
  [
    'Was kostet das?',
    'Сколько это стоит?',
    'other',
    'dialogueReplica',
    'Покупки',
    'basic',
  ],
  [
    'Ich möchte bezahlen.',
    'Я хотел бы заплатить.',
    'other',
    'sentence',
    'Покупки',
    'intermediate',
  ],
];

const firstTopic = (sub: string) =>
  ['Семья', 'Друзья'].includes(sub)
    ? 'de-first-family'
    : ['Школьная жизнь', 'Учёба'].includes(sub)
      ? 'de-first-school'
      : ['Профессия', 'Общество'].includes(sub)
        ? 'de-first-future'
        : 'de-first-environment';
const secondTopic = (sub: string) =>
  [
    'Знакомство',
    'Распорядок дня',
    'Семья',
    'Друзья',
    'Школьная жизнь',
    'Учёба',
  ].includes(sub)
    ? 'de-second-acquaintance'
    : ['Транспорт', 'Город', 'Экология', 'Цифровой мир'].includes(sub)
      ? 'de-second-city'
      : ['Хобби', 'Каникулы', 'Профессия', 'Общество'].includes(sub)
        ? 'de-second-free-time'
        : 'de-second-food';

function germanItem(
  seed: Seed,
  index: number,
  track: GermanProgramTrack,
): VocabularyItem {
  const [
    displayForm,
    translation,
    partOfSpeech,
    lexicalUnitType,
    subtopic,
    lexicalComplexity,
  ] = seed;
  const first = track === 'de_first_foreign';
  const level: CefrLevel = index < 14 ? 'A1' : index < 30 ? 'A2' : 'B1';
  const topicId = first ? firstTopic(subtopic) : secondTopic(subtopic);
  return {
    id: `de-${first ? 'first' : 'second'}-${String(index + 1).padStart(3, '0')}`,
    language: 'de',
    languageProgramTrack: track,
    curriculumId: first ? 'curr-de-first-5-9' : 'curr-de-second-5-9',
    curriculumDepth: first && index > 29 ? 'advanced' : 'basic',
    educationContexts: ['school'],
    cefrLevels: [level],
    schoolGrades: first ? [5 + (index % 5)] : [5 + (index % 4)],
    topicId,
    topicFamily: topicId.split('-').slice(2).join('-'),
    subtopic,
    lexicalBlock: first
      ? index < 20
        ? 'first-core'
        : 'first-expanded'
      : index < 20
        ? 'second-communication'
        : 'second-survival',
    lexicalUnitType,
    lemma: displayForm.replace(/[.!?…]/g, ''),
    displayForm,
    partOfSpeech,
    translationsRu: [translation],
    difficulty:
      lexicalComplexity === 'basic'
        ? 1
        : lexicalComplexity === 'intermediate'
          ? 2
          : 3,
    lexicalComplexity,
    tags: [topicId],
    methodicalTags: ['recognition', 'contextualUse'],
    teachingMaterialSetIds: first
      ? ['de-bim-line', 'de-wunderkinder-plus']
      : ['de-horizonte'],
    sourceType: 'systemDemo',
    sourceId: 'system-demo',
    sourceStatus: 'reference',
    sourceRefs: [
      {
        sourceId: first ? 'edsoo-frp-de-5-9' : 'edsoo-frp-de2-5-9',
        teachingMaterialSetId: first ? 'de-bim-line' : 'de-horizonte',
        componentType: 'textbook',
        grade: first ? 5 + (index % 5) : 5 + (index % 4),
        module: `Demo ${Math.floor(index / 10) + 1}`,
        topic: topicId,
        originalContext:
          'Оригинальная demo-единица; тематическая связь, не цитата из УМК.',
      },
    ],
    audioRefs: [],
    imageRefs: [],
    licenseInfo: 'Оригинальный демонстрационный контент LexiCraft AI',
    contentRightsStatus: 'originalDemo',
    lessonPurposes: ['introduction', 'practice', 'revision'],
    skills: ['vocabulary'],
    supportLevels: ['standard'],
    interactionModes: ['individual', 'team'],
    active: true,
    languageData: { kind: 'german' },
  };
}

const russianSeeds: Seed[] = [
  ['берёза', '', 'noun', 'word', 'Словарные слова', 'basic'],
  ['карандаш', '', 'noun', 'word', 'Словарные слова', 'basic'],
  ['чувствовать', '', 'verb', 'word', 'Словарные слова', 'intermediate'],
  ['интересный', '', 'adjective', 'word', 'Словарные слова', 'basic'],
  ['аккуратно', '', 'adverb', 'word', 'Словарные слова', 'intermediate'],
  ['одиннадцать', '', 'numeral', 'word', 'Словарные слова', 'intermediate'],
  [
    'обратить внимание',
    '',
    'verb',
    'collocation',
    'Корень слова',
    'intermediate',
  ],
  ['принимать решение', '', 'verb', 'collocation', 'Корень слова', 'advanced'],
  ['оказывать помощь', '', 'verb', 'collocation', 'Корень слова', 'advanced'],
  ['без труда', '', 'preposition', 'phrase', 'Корень слова', 'basic'],
  ['существительное', '', 'noun', 'word', 'Части речи', 'basic'],
  ['глагол', '', 'noun', 'word', 'Части речи', 'basic'],
  ['прилагательное', '', 'noun', 'word', 'Части речи', 'basic'],
  ['местоимение', '', 'noun', 'word', 'Части речи', 'intermediate'],
  ['числительное', '', 'noun', 'word', 'Части речи', 'intermediate'],
  ['частица', '', 'noun', 'word', 'Части речи', 'intermediate'],
  ['ах!', '', 'interjection', 'word', 'Части речи', 'basic'],
  ['не', '', 'particle', 'word', 'Части речи', 'basic'],
  ['и', '', 'conjunction', 'word', 'Части речи', 'basic'],
  ['около', '', 'preposition', 'word', 'Части речи', 'basic'],
  [
    'главное слово',
    '',
    'adjective',
    'phrase',
    'Словосочетание и предложение',
    'basic',
  ],
  [
    'зависимое слово',
    '',
    'adjective',
    'phrase',
    'Словосочетание и предложение',
    'intermediate',
  ],
  [
    'грамматическая основа',
    '',
    'adjective',
    'phrase',
    'Словосочетание и предложение',
    'intermediate',
  ],
  [
    'простое предложение',
    '',
    'adjective',
    'phrase',
    'Словосочетание и предложение',
    'basic',
  ],
  [
    'сложное предложение',
    '',
    'adjective',
    'phrase',
    'Словосочетание и предложение',
    'intermediate',
  ],
  [
    'Весной птицы возвращаются.',
    '',
    'other',
    'sentence',
    'Словосочетание и предложение',
    'basic',
  ],
  [
    'Наступил вечер, и стало прохладно.',
    '',
    'other',
    'sentence',
    'Словосочетание и предложение',
    'advanced',
  ],
  [
    'подлежащее',
    '',
    'noun',
    'word',
    'Словосочетание и предложение',
    'intermediate',
  ],
  [
    'сказуемое',
    '',
    'noun',
    'word',
    'Словосочетание и предложение',
    'intermediate',
  ],
  [
    'дополнение',
    '',
    'noun',
    'word',
    'Словосочетание и предложение',
    'intermediate',
  ],
  [
    'определение',
    '',
    'noun',
    'word',
    'Словосочетание и предложение',
    'intermediate',
  ],
  [
    'обстоятельство',
    '',
    'noun',
    'word',
    'Словосочетание и предложение',
    'intermediate',
  ],
  ['корень слова', '', 'noun', 'phrase', 'Корень слова', 'basic'],
  [
    'однокоренные слова',
    '',
    'adjective',
    'phrase',
    'Корень слова',
    'intermediate',
  ],
  ['чередование гласных', '', 'noun', 'phrase', 'Корень слова', 'advanced'],
  [
    'проверяемая гласная',
    '',
    'adjective',
    'phrase',
    'Корень слова',
    'intermediate',
  ],
  [
    'непроизносимая согласная',
    '',
    'adjective',
    'phrase',
    'Корень слова',
    'advanced',
  ],
  [
    'разобрать слово по составу',
    '',
    'verb',
    'fixedExpression',
    'Корень слова',
    'advanced',
  ],
  [
    'Найди грамматическую основу.',
    '',
    'verb',
    'sentence',
    'Словосочетание и предложение',
    'intermediate',
  ],
  ['Определи часть речи.', '', 'verb', 'sentence', 'Части речи', 'basic'],
];

function russianItem(seed: Seed, index: number): VocabularyItem {
  const [
    displayForm,
    ,
    partOfSpeech,
    lexicalUnitType,
    subtopic,
    lexicalComplexity,
  ] = seed;
  const topicId = ['Словарные слова', 'Корень слова'].includes(subtopic)
    ? 'ru-orthography'
    : 'ru-grammar';
  return {
    id: `ru-native-${String(index + 1).padStart(3, '0')}`,
    language: 'ru',
    languageProgramTrack: 'ru_native',
    curriculumId: 'ru-native-school',
    educationContexts: ['school'],
    cefrLevels: [],
    schoolGrades: [1 + (index % 11)],
    topicId,
    topicFamily: topicId === 'ru-orthography' ? 'orthography' : 'grammar',
    subtopic,
    lexicalBlock:
      topicId === 'ru-orthography' ? 'native-orthography' : 'native-grammar',
    lexicalUnitType,
    lemma: displayForm.replace(/[.!?]/g, ''),
    displayForm,
    partOfSpeech,
    translationsRu: [],
    difficulty:
      lexicalComplexity === 'basic'
        ? 1
        : lexicalComplexity === 'intermediate'
          ? 2
          : 3,
    lexicalComplexity,
    tags: [topicId],
    methodicalTags: ['orthographicAccuracy'],
    teachingMaterialSetIds: [],
    sourceType: 'systemDemo',
    sourceId: 'system-demo',
    sourceStatus: 'reference',
    sourceRefs: [
      {
        sourceId: 'system-demo',
        grade: 1 + (index % 11),
        topic: topicId,
        originalContext:
          'Авторская demo-единица для модели школьной программы.',
      },
    ],
    audioRefs: [],
    imageRefs: [],
    licenseInfo: 'Оригинальный демонстрационный контент LexiCraft AI',
    contentRightsStatus: 'originalDemo',
    lessonPurposes: ['practice', 'revision'],
    skills: ['spelling', 'grammar'],
    supportLevels: ['standard'],
    interactionModes: ['individual'],
    active: true,
    languageData: { kind: 'russian' },
  };
}

const rkiSeeds: Seed[] = [
  [
    'Здравствуйте!',
    'вежливое приветствие',
    'interjection',
    'dialogueReplica',
    'Знакомство',
    'basic',
  ],
  [
    'Как вас зовут?',
    'вопрос при знакомстве',
    'other',
    'dialogueReplica',
    'Знакомство',
    'basic',
  ],
  [
    'Меня зовут Анна.',
    'ответ при знакомстве',
    'other',
    'sentence',
    'Знакомство',
    'basic',
  ],
  [
    'Откуда вы?',
    'вопрос о стране',
    'other',
    'dialogueReplica',
    'Знакомство',
    'basic',
  ],
  [
    'Я живу в Москве.',
    'сообщение о месте жительства',
    'other',
    'sentence',
    'Дом',
    'basic',
  ],
  [
    'снимать квартиру',
    'арендовать жильё',
    'verb',
    'collocation',
    'Дом',
    'intermediate',
  ],
  ['домашний адрес', 'адрес проживания', 'adjective', 'phrase', 'Дом', 'basic'],
  [
    'Сколько это стоит?',
    'вопрос о цене',
    'other',
    'dialogueReplica',
    'Покупки',
    'basic',
  ],
  [
    'оплатить картой',
    'произвести оплату картой',
    'verb',
    'collocation',
    'Покупки',
    'basic',
  ],
  [
    'примерочная',
    'место для примерки',
    'noun',
    'word',
    'Покупки',
    'intermediate',
  ],
  [
    'автобусная остановка',
    'место остановки автобуса',
    'adjective',
    'phrase',
    'Транспорт',
    'basic',
  ],
  [
    'ехать на работу',
    'перемещаться к месту работы',
    'verb',
    'fixedExpression',
    'Транспорт',
    'basic',
  ],
  [
    'пересесть на метро',
    'сменить транспорт',
    'verb',
    'collocation',
    'Транспорт',
    'intermediate',
  ],
  [
    'расписание занятий',
    'график занятий',
    'noun',
    'phrase',
    'Учебный процесс',
    'basic',
  ],
  [
    'сдать зачёт',
    'успешно пройти зачёт',
    'verb',
    'collocation',
    'Учебный процесс',
    'intermediate',
  ],
  [
    'записаться на курс',
    'оформить участие в курсе',
    'verb',
    'collocation',
    'Учебный процесс',
    'intermediate',
  ],
  [
    'научный руководитель',
    'руководитель исследования',
    'adjective',
    'phrase',
    'Научная коммуникация',
    'advanced',
  ],
  [
    'выдвинуть гипотезу',
    'предложить гипотезу',
    'verb',
    'collocation',
    'Научная коммуникация',
    'advanced',
  ],
  [
    'обосновать вывод',
    'аргументировать вывод',
    'verb',
    'collocation',
    'Научная коммуникация',
    'advanced',
  ],
  [
    'По результатам исследования…',
    'формула научного текста',
    'preposition',
    'grammarExample',
    'Научная коммуникация',
    'advanced',
  ],
  [
    'деловая встреча',
    'встреча по работе',
    'adjective',
    'phrase',
    'Деловая коммуникация',
    'intermediate',
  ],
  [
    'согласовать условия',
    'договориться об условиях',
    'verb',
    'collocation',
    'Деловая коммуникация',
    'advanced',
  ],
  [
    'направить предложение',
    'отправить деловое предложение',
    'verb',
    'collocation',
    'Деловая коммуникация',
    'advanced',
  ],
  [
    'Будем признательны за ответ.',
    'вежливая деловая формула',
    'other',
    'fixedExpression',
    'Деловая коммуникация',
    'advanced',
  ],
  [
    'принимать лекарство',
    'употреблять лекарство по схеме',
    'verb',
    'collocation',
    'Медицина',
    'intermediate',
  ],
  [
    'записаться на приём',
    'получить время приёма',
    'verb',
    'fixedExpression',
    'Медицина',
    'intermediate',
  ],
  [
    'жаловаться на боль',
    'сообщать о боли',
    'verb',
    'collocation',
    'Медицина',
    'advanced',
  ],
  [
    'У вас есть аллергия?',
    'вопрос медицинского работника',
    'other',
    'dialogueReplica',
    'Медицина',
    'intermediate',
  ],
  [
    'бронирование номера',
    'заказ гостиничного номера',
    'noun',
    'phrase',
    'Туризм',
    'intermediate',
  ],
  [
    'экскурсионная программа',
    'план экскурсий',
    'adjective',
    'phrase',
    'Туризм',
    'intermediate',
  ],
  [
    'достопримечательность',
    'интересный объект',
    'noun',
    'word',
    'Туризм',
    'advanced',
  ],
  [
    'Добро пожаловать!',
    'приветствие гостя',
    'interjection',
    'fixedExpression',
    'Туризм',
    'basic',
  ],
  [
    'в свободное время',
    'во время досуга',
    'preposition',
    'phrase',
    'Знакомство',
    'basic',
  ],
  ['обычно', 'как правило', 'adverb', 'word', 'Дом', 'basic'],
  [
    'который',
    'союзное слово',
    'pronoun',
    'word',
    'Учебный процесс',
    'intermediate',
  ],
  [
    'потому что',
    'обозначение причины',
    'conjunction',
    'fixedExpression',
    'Учебный процесс',
    'intermediate',
  ],
  [
    'во-первых',
    'маркер порядка',
    'adverb',
    'word',
    'Научная коммуникация',
    'advanced',
  ],
  [
    'несмотря на',
    'уступительный предлог',
    'preposition',
    'fixedExpression',
    'Научная коммуникация',
    'advanced',
  ],
  [
    'именно',
    'усилительная частица',
    'particle',
    'word',
    'Деловая коммуникация',
    'intermediate',
  ],
  [
    'оба',
    'количественное значение',
    'numeral',
    'word',
    'Деловая коммуникация',
    'intermediate',
  ],
  [
    'профессиональный',
    'связанный с профессией',
    'adjective',
    'word',
    'Деловая коммуникация',
    'intermediate',
  ],
  ['выздороветь', 'стать здоровым', 'verb', 'word', 'Медицина', 'intermediate'],
  [
    'самочувствие',
    'состояние здоровья',
    'noun',
    'word',
    'Медицина',
    'intermediate',
  ],
  [
    'регистратура',
    'отдел записи пациентов',
    'noun',
    'word',
    'Медицина',
    'intermediate',
  ],
  [
    'туристический маршрут',
    'путь путешествия',
    'adjective',
    'phrase',
    'Туризм',
    'intermediate',
  ],
  [
    'включено в стоимость',
    'входит в цену',
    'other',
    'fixedExpression',
    'Туризм',
    'intermediate',
  ],
  [
    'Если бы у меня было время…',
    'условная конструкция',
    'conjunction',
    'grammarExample',
    'Научная коммуникация',
    'advanced',
  ],
  [
    'Разрешите уточнить…',
    'вежливое уточнение',
    'verb',
    'dialogueReplica',
    'Деловая коммуникация',
    'advanced',
  ],
  [
    'Заявление принято.',
    'официальное сообщение',
    'other',
    'sentence',
    'Деловая коммуникация',
    'intermediate',
  ],
  [
    'подвести итоги',
    'сформулировать результат',
    'verb',
    'collocation',
    'Научная коммуникация',
    'advanced',
  ],
];

function rkiItem(seed: Seed, index: number): VocabularyItem {
  const [
    displayForm,
    translation,
    partOfSpeech,
    lexicalUnitType,
    subtopic,
    lexicalComplexity,
  ] = seed;
  const everyday = ['Знакомство', 'Дом', 'Покупки', 'Транспорт'].includes(
    subtopic,
  );
  const university = ['Учебный процесс', 'Научная коммуникация'].includes(
    subtopic,
  );
  const level: CefrLevel =
    index < 13 ? 'A1' : index < 25 ? 'A2' : index < 38 ? 'B1' : 'B2';
  const torfl = { A1: 'ТЭУ', A2: 'ТБУ', B1: 'ТРКИ-I', B2: 'ТРКИ-II' }[level];
  const topicId = everyday
    ? 'rki-everyday'
    : university
      ? 'rki-university'
      : 'rki-professional';
  const contexts = everyday
    ? (['rki', 'adultEducation'] as const)
    : university
      ? (['rki', 'university', 'academicLanguage'] as const)
      : (['rki', 'professionalLanguage'] as const);
  return {
    id: `rki-${String(index + 1).padStart(3, '0')}`,
    language: 'rki',
    languageProgramTrack: 'rki',
    curriculumId: 'rki-general',
    educationContexts: [...contexts],
    cefrLevels: [level],
    ...(university ? { universityYears: [1 + (index % 4)] } : {}),
    topicId,
    topicFamily: everyday
      ? 'dailyCommunication'
      : university
        ? 'academicCommunication'
        : 'professionalCommunication',
    subtopic,
    lexicalBlock: everyday
      ? 'rki-survival'
      : university
        ? 'rki-academic'
        : 'rki-professional',
    lexicalUnitType,
    lemma: displayForm.replace(/[.!?…]/g, ''),
    displayForm,
    partOfSpeech,
    translationsRu: [translation],
    exampleRu: translation,
    difficulty:
      lexicalComplexity === 'basic'
        ? 1
        : lexicalComplexity === 'intermediate'
          ? 2
          : 3,
    lexicalComplexity,
    languageDomain: everyday
      ? 'general'
      : university
        ? 'academic'
        : 'professional',
    ...(topicId === 'rki-professional'
      ? {
          professionalField:
            subtopic === 'Медицина'
              ? 'medicine'
              : subtopic === 'Туризм'
                ? 'tourism'
                : 'business',
          professionalDepth: 'generalProfessional' as const,
        }
      : {}),
    tags: [topicId],
    methodicalTags: ['contextualUse', 'communication'],
    teachingMaterialSetIds: ['rki-pushkin-open'],
    sourceType: 'systemDemo',
    sourceId: 'system-demo',
    sourceStatus: 'reference',
    sourceRefs: [
      {
        sourceId: 'pushkin-trki',
        teachingMaterialSetId: 'rki-pushkin-open',
        componentType: 'assessment',
        topic: topicId,
        originalContext:
          'Оригинальная demo-единица, связанная с профилем уровня; не цитата из теста.',
      },
    ],
    audioRefs: [],
    imageRefs: [],
    licenseInfo: 'Оригинальный демонстрационный контент LexiCraft AI',
    contentRightsStatus: 'originalDemo',
    learningGoals: ['communicativeCompetence'],
    skills: ['vocabulary', 'grammar'],
    lessonPurposes: ['introduction', 'practice'],
    supportLevels: ['standard'],
    interactionModes: ['individual', 'pair'],
    rkiContext: everyday
      ? 'rki_adult'
      : university
        ? 'rki_university'
        : 'rki_professional',
    torflCode: torfl,
    active: true,
    languageData: { kind: 'rki', communicativeSituation: subtopic },
  };
}

export const GERMAN_VOCABULARY: VocabularyItem[] = [
  ...germanSeeds.map((seed, index) =>
    germanItem(seed, index, 'de_first_foreign'),
  ),
  ...germanSeeds.map((seed, index) =>
    germanItem(seed, index, 'de_second_foreign'),
  ),
];
export const RUSSIAN_VOCABULARY: VocabularyItem[] =
  russianSeeds.map(russianItem);
export const RKI_VOCABULARY: VocabularyItem[] = rkiSeeds.map(rkiItem);
export const VOCABULARY_CATALOG: VocabularyItem[] = [
  ...GERMAN_VOCABULARY,
  ...RUSSIAN_VOCABULARY,
  ...RKI_VOCABULARY,
];
