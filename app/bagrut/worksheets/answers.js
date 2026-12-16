// Options are stored with the correct answer first, then rotated for display.
// Multipart entries also give the number of solution steps for each section.
const answers = {
  'angle-bisectors': {
    35: [{ count: 2, options: ['|5/8|', '|8/5|', '|5/13|'] }, { options: ['|25| סמ״ר', '|64| סמ״ר', '|15| סמ״ר'] }],
    36: [{ options: ['|50| סמ״ר', '|30| סמ״ר', '|48| סמ״ר'] }],
    38: [{ options: ['|45| סמ״ר', '|60| סמ״ר', '|90| סמ״ר'] }]
  },
  'internal-external-bisectors': {
    48: [{ options: ['|15| ס״מ', '|10| ס״מ', '|20| ס״מ'] }],
    49: [{ options: ['|20| ס״מ', '|15| ס״מ', '|30| ס״מ'] }],
    50: [{ options: ['|36| ס״מ', '|24| ס״מ', '|30| ס״מ'] }],
    51: [{ options: ['|20| ס״מ', '|12| ס״מ', '|15| ס״מ'] }]
  },
  'quadratic-parameters': {
    108: [
      { count: 2, options: ['|m < −4| או |m > 8|', '|−4 < m < 8|', '|m ≤ −4| או |m ≥ 8|'] },
      { options: ['|−7 < m < −4| או |8 < m < 9|', '|−7 < m < 9|', '|m < −7| או |m > 9|'] }
    ],
    109: [{ options: ['|5/3 ≤ m < 5|', '|1 < m < 5|', '|5/3 < m ≤ 5|'] }],
    110: [
      { count: 2, options: ['סכום |7|, מכפלה |−13/6|', 'סכום |−7|, מכפלה |−13/6|', 'סכום |7|, מכפלה |13/6|'] },
      {}
    ],
    111: [{ count: 2 }, {}],
    112: [{ count: 2, options: ['|9|', '|18|', '|5|'] }, { options: ['|8|', '|10|', '|√82|'] }],
    113: [{ options: ['|c/(2a)|', '|c/a|', '|−b/(2a)|'] }],
    114: [{ options: ['|−2 < m ≤ 6|', '|−5 ≤ m ≤ 6|', '|−2 ≤ m < 6|'] }],
    31: [{ options: ['|−1/3 < m < 3|', '|−1 < m < 3|', '|−1/3 < m < 5|'] }],
    32: [{ count: 2 }, { options: ['|m < 1|', '|m ≤ 1|', '|m > 1|'] }],
    33: [
      { count: 2 },
      { options: ['|2/3 ≤ m ≤ 2| וגם |m ≠ 1|', '|2/3 ≤ m ≤ 2|', '|2/3 < m < 2| וגם |m ≠ 1|'] }
    ]
  }
};

export function sectionsFor(sheet, exercise) {
  const parts = answers[sheet.id]?.[exercise.number] ?? [{}];
  let start = 0;
  return parts.map(part => {
    const end = part.count ? start + part.count : exercise.steps.length;
    const section = { options: part.options, steps: exercise.steps.slice(start, end), proof: !part.options };
    start = end;
    return section;
  });
}

export function exerciseStatus(sections, attempt) {
  const results = sections.map((_, index) => attempt[index]);
  if (results.every(result => result?.done && !result.helped && !result.wrong?.length)) return 'independent';
  if (results.some(result => result?.helped || result?.wrong?.length)) return 'retry';
  return '';
}

export function worksheetScore(sheet, attempts) {
  let total = 0;
  let finished = 0;
  let independent = 0;
  for (const exercise of sheet.exercises) {
    sectionsFor(sheet, exercise).forEach((_, index) => {
      const result = attempts[exercise.number]?.[index];
      total++;
      if (result?.done) {
        finished++;
        if (!result.helped && !result.wrong?.length) independent++;
      }
    });
  }
  return { total, finished, independent, percent: total ? Math.round(100 * independent / total) : 0 };
}
