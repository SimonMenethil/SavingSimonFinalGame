export interface QuizQuestion {
  id: number;
  question: string;
  multiSelect: boolean;
  options: string[];
  correctAnswers: string[];
  runeSymbol: string;
}

export const ENTRANCE_QUIZ: QuizQuestion[] = [
  {
    id: 1,
    question: 'Когда мы стали парой?',
    multiSelect: false,
    options: [
      '12 июля 2025 года',
      '16 августа 2025 года',
      '1 сентября 2025 года',
      '24 августа 2025 года',
    ],
    correctAnswers: ['16 августа 2025 года'],
    runeSymbol: 'I',
  },
  {
    id: 2,
    question: 'Когда мы планировали увидеться в первый раз?',
    multiSelect: false,
    options: ['Весной', 'Летом', 'Осенью', 'Зимой'],
    correctAnswers: ['Летом'],
    runeSymbol: 'II',
  },
  {
    id: 3,
    question: 'Сколько ты думала мне лет, до раскрытия правды?',
    multiSelect: false,
    options: ['17 лет', '18 лет', '19 лет', '21 год'],
    correctAnswers: ['19 лет'],
    runeSymbol: 'III',
  },
  {
    id: 4,
    question: 'К кому я тебя ревновал?',
    multiSelect: true,
    options: [
      'Крассикс',
      'Мышь',
      'Мужлан',
      'Дима',
      'Чума',
      'Бэтмен',
      'Креветка',
      'Бонзай',
      'Амакед',
      'Бензи',
    ],
    correctAnswers: ['Мышь', 'Чума', 'Амакед'],
    runeSymbol: 'IV',
  },
  {
    id: 5,
    question: 'Первое, что ты сказала, когда признавалась?',
    multiSelect: false,
    options: [
      'Ты мне очень нравишься',
      'Давай будем вместе',
      'Как же я тебя люблю',
      'Я скучала по тебе',
    ],
    correctAnswers: ['Как же я тебя люблю'],
    runeSymbol: 'V',
  },
];

export function validateQuizAnswer(
  question: QuizQuestion,
  selected: string[]
): boolean {
  if (selected.length !== question.correctAnswers.length) {
    return false;
  }
  const expected = new Set(question.correctAnswers);
  return selected.every((choice) => expected.has(choice));
}
