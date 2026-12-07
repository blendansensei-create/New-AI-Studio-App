import {
  CoreStrandId,
  DifficultyLevel,
  MathQuestion,
  ShapeKey,
  StrandId,
  UKCoinValue,
  YearGroup,
} from '../types/maths';

const randInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const shuffle = <T,>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const yearIndex = (y: YearGroup): number => parseInt(y.slice(1), 10); // 1..7

function makeNumericOptions(
  correct: number,
  spread: number,
  allowNegative = false,
  formatFn: (n: number) => string = (n) => String(n)
): string[] {
  const set = new Set<number>([correct]);
  let attempts = 0;
  while (set.size < 4 && attempts < 60) {
    attempts++;
    const delta = randInt(-spread, spread);
    if (delta === 0) continue;
    const candidate = Number((correct + delta).toFixed(2));
    if (!allowNegative && candidate < 0) continue;
    set.add(candidate);
  }
  let fallback = 1;
  while (set.size < 4) {
    set.add(correct + fallback);
    fallback++;
  }
  return shuffle(Array.from(set).map(formatFn));
}

function formatPence(p: number): string {
  if (p >= 100) {
    return `£${(p / 100).toFixed(2)}`;
  }
  return `${p}p`;
}

function formatClockTime(h: number, m: number): string {
  const hr = h === 0 ? 12 : h > 12 ? h - 12 : h;
  if (m === 0) return `${hr} o'clock`;
  if (m === 30) return `half past ${hr}`;
  if (m === 15) return `quarter past ${hr}`;
  if (m === 45) {
    const nextHr = hr === 12 ? 1 : hr + 1;
    return `quarter to ${nextHr}`;
  }
  return `${hr}:${String(m).padStart(2, '0')}`;
}

/* ============================================================================
   STRAND 1: NUMBER
   ============================================================================ */
function generateNumberQuestion(yearGroup: YearGroup, level: DifficultyLevel): MathQuestion {
  const y = yearIndex(yearGroup);
  const id = `num_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  // P1-P2: Counting ten-frames, addition/subtraction with dots, number lines
  if (y <= 2) {
    const mode = level <= 2 ? pick(['add_dots', 'sub_dots', 'count_dots']) : pick(['add_dots', 'sub_dots', 'num_line_add']);
    if (mode === 'count_dots') {
      const maxN = y === 1 ? Math.min(10, 4 + level * 2) : Math.min(20, 8 + level * 3);
      const count = randInt(y === 1 ? 3 : 6, maxN);
      return {
        id,
        yearGroup,
        strand: 'number',
        level,
        promptEn: 'How many dots are shown in the ten-frame?',
        translationTemplateKey: 'count_dots',
        translationParams: {},
        vocabKeys: ['count', 'how_many', 'total'],
        visualAid: {
          type: 'counting_dots',
          groupA: count,
          layout: 'ten_frame',
          caption: 'Count carefully across each row of 5.',
        },
        options: makeNumericOptions(count, 3),
        correctAnswer: String(count),
        numericAnswer: count,
        hintEn: count > 10 ? `The first full frame has 10 dots. Count on ${count - 10} more.` : 'Each top row holds 5 dots. Count on from 5.',
        explanationEn: `There are ${count} dots in total inside the ten-frame.`,
        conceptTag: 'Counting & Subitising',
      };
    }

    if (mode === 'add_dots') {
      const maxSum = y === 1 ? Math.min(12, 6 + level * 2) : Math.min(20, 10 + level * 2);
      const a = randInt(2, Math.max(3, maxSum - 3));
      const b = randInt(1, Math.max(2, maxSum - a));
      const ans = a + b;
      return {
        id,
        yearGroup,
        strand: 'number',
        level,
        promptEn: `Work out ${a} + ${b}. How many dots are there altogether?`,
        translationTemplateKey: 'add_dots',
        translationParams: { a, b },
        vocabKeys: ['add', 'altogether', 'total', 'equals'],
        visualAid: {
          type: 'counting_dots',
          groupA: a,
          groupB: b,
          layout: 'ten_frame',
          caption: `${a} forest-green dots + ${b} gold dots`,
        },
        options: makeNumericOptions(ans, 4),
        correctAnswer: String(ans),
        numericAnswer: ans,
        hintEn: `Start at ${a} green dots and count on ${b} gold dots.`,
        explanationEn: `${a} plus ${b} equals ${ans}.`,
        conceptTag: 'Addition within 20',
      };
    }

    if (mode === 'sub_dots') {
      const maxStart = y === 1 ? Math.min(10, 5 + level * 2) : Math.min(18, 9 + level * 2);
      const start = randInt(5, maxStart);
      const take = randInt(1, Math.min(start - 1, 2 + level));
      const ans = start - take;
      return {
        id,
        yearGroup,
        strand: 'number',
        level,
        promptEn: `There were ${start} dots and ${take} were crossed out. Work out ${start} − ${take}.`,
        translationTemplateKey: 'sub_dots',
        translationParams: { a: start, b: take },
        vocabKeys: ['subtract', 'left', 'difference', 'equals'],
        visualAid: {
          type: 'counting_dots',
          groupA: start,
          crossedOut: take,
          layout: 'ten_frame',
          caption: `${start} dots with ${take} crossed out`,
        },
        options: makeNumericOptions(ans, 4),
        correctAnswer: String(ans),
        numericAnswer: ans,
        hintEn: `Count only the dots that are NOT crossed out.`,
        explanationEn: `${start} take away ${take} leaves ${ans}.`,
        conceptTag: 'Subtraction within 20',
      };
    }

    // Number line jump for P2 L3-L5
    const start = randInt(4, 12);
    const jump = randInt(3, 8);
    const ans = start + jump;
    return {
      id,
      yearGroup,
      strand: 'number',
      level,
      promptEn: `Start at ${start} on the number line and jump forward ${jump}. Where do you land?`,
      translationTemplateKey: 'number_line_add',
      translationParams: { start, jump },
      vocabKeys: ['number_line', 'add', 'forward', 'equals'],
      visualAid: {
        type: 'number_line',
        min: 0,
        max: 24,
        step: 2,
        start,
        jump,
      },
      options: makeNumericOptions(ans, 4),
      correctAnswer: String(ans),
      numericAnswer: ans,
      hintEn: `Begin at ${start} and count forward ${jump} steps.`,
      explanationEn: `Jumping forward ${jump} from ${start} lands on ${ans}.`,
      conceptTag: 'Number Line Addition',
    };
  }

  // P3-P4: Multiplication arrays, number line mental arithmetic, fraction bars
  if (y <= 4) {
    const mode = pick(['array_mult', 'fraction_read', 'number_line_jump']);
    if (mode === 'array_mult') {
      const tables = y === 3 ? [2, 3, 4, 5, 10] : [3, 4, 5, 6, 7, 8, 9];
      const rows = pick(tables.slice(0, Math.min(tables.length, 2 + level)));
      const cols = randInt(2, Math.min(8, 3 + level));
      const ans = rows * cols;
      return {
        id,
        yearGroup,
        strand: 'number',
        level,
        promptEn: `This array shows ${rows} rows with ${cols} dots in each row. What is ${rows} × ${cols}?`,
        translationTemplateKey: 'array_mult',
        translationParams: { a: rows, b: cols },
        vocabKeys: ['multiply', 'rows', 'total', 'equals'],
        visualAid: {
          type: 'counting_dots',
          groupA: ans,
          layout: 'array',
          rows,
          cols,
          caption: `${rows} rows × ${cols} columns`,
        },
        options: makeNumericOptions(ans, Math.max(5, rows + 2)),
        correctAnswer: String(ans),
        numericAnswer: ans,
        hintEn: `Skip-count in ${cols}s for ${rows} rows, or count in ${rows}s ${cols} times.`,
        explanationEn: `${rows} groups of ${cols} equals ${ans}.`,
        conceptTag: 'Multiplication Arrays',
      };
    }

    if (mode === 'fraction_read') {
      const dens = level <= 2 ? [2, 3, 4] : [4, 5, 6, 8];
      const den = pick(dens);
      const num = randInt(1, den - 1);
      const ans = `${num}/${den}`;
      const wrongs = new Set<string>([ans]);
      while (wrongs.size < 4) {
        const wDen = pick([2, 3, 4, 5, 6, 8]);
        const wNum = randInt(1, wDen);
        wrongs.add(`${wNum}/${wDen}`);
      }
      return {
        id,
        yearGroup,
        strand: 'number',
        level,
        promptEn: 'What fraction of the bar is shaded in forest green?',
        translationTemplateKey: 'fraction_shaded',
        translationParams: {},
        vocabKeys: ['fraction', 'numerator', 'denominator', 'equal_parts'],
        visualAid: {
          type: 'fraction_bar',
          numerator: num,
          denominator: den,
          label: `The whole bar is split into ${den} equal parts.`,
        },
        options: shuffle(Array.from(wrongs)),
        correctAnswer: ans,
        hintEn: `Count the shaded green parts (top number) out of all ${den} equal parts (bottom number).`,
        explanationEn: `${num} out of ${den} equal parts are shaded, which is ${num}/${den}.`,
        conceptTag: 'Reading Fractions',
      };
    }

    // Number line addition/subtraction up to 100
    const isSub = level >= 3 && Math.random() > 0.5;
    const min = randInt(1, 5) * 10;
    const max = min + 40;
    if (isSub) {
      const start = min + randInt(18, 36);
      const jump = -randInt(6, 15);
      const ans = start + jump;
      return {
        id,
        yearGroup,
        strand: 'number',
        level,
        promptEn: `Use the number line to work out ${start} − ${Math.abs(jump)}.`,
        translationTemplateKey: 'number_line_sub',
        translationParams: { start, jump: Math.abs(jump) },
        vocabKeys: ['number_line', 'subtract', 'difference', 'equals'],
        visualAid: {
          type: 'number_line',
          min,
          max,
          step: 5,
          start,
          jump,
        },
        options: makeNumericOptions(ans, 6),
        correctAnswer: String(ans),
        numericAnswer: ans,
        hintEn: `Start at ${start} and count back ${Math.abs(jump)} along the number line.`,
        explanationEn: `${start} minus ${Math.abs(jump)} lands on ${ans}.`,
        conceptTag: 'Mental Subtraction',
      };
    } else {
      const start = min + randInt(3, 18);
      const jump = randInt(7, 16);
      const ans = start + jump;
      return {
        id,
        yearGroup,
        strand: 'number',
        level,
        promptEn: `Use the number line to work out ${start} + ${jump}.`,
        translationTemplateKey: 'number_line_add',
        translationParams: { start, jump },
        vocabKeys: ['number_line', 'add', 'forward', 'equals'],
        visualAid: {
          type: 'number_line',
          min,
          max,
          step: 5,
          start,
          jump,
        },
        options: makeNumericOptions(ans, 6),
        correctAnswer: String(ans),
        numericAnswer: ans,
        hintEn: `Bridge to the next ten from ${start}, then add the rest of ${jump}.`,
        explanationEn: `${start} plus ${jump} equals ${ans}.`,
        conceptTag: 'Mental Addition',
      };
    }
  }

  // P5-P7: Equivalent fractions / percentages, negative numbers, fraction of an amount
  const mode = pick(['equiv_fraction', 'negative_line', 'fraction_of_amount', 'percent_bar']);
  if (mode === 'equiv_fraction') {
    const pairs = [
      { n1: 1, d1: 2, n2: 3, d2: 6 },
      { n1: 1, d1: 2, n2: 4, d2: 8 },
      { n1: 1, d1: 3, n2: 2, d2: 6 },
      { n1: 2, d1: 3, n2: 4, d2: 6 },
      { n1: 1, d1: 4, n2: 2, d2: 8 },
      { n1: 3, d1: 4, n2: 6, d2: 8 },
      { n1: 2, d1: 5, n2: 4, d2: 10 },
      { n1: 3, d1: 5, n2: 6, d2: 10 },
    ];
    const p = pick(pairs);
    return {
      id,
      yearGroup,
      strand: 'number',
      level,
      promptEn: `Look at the two fraction bars. ${p.n1}/${p.d1} is equivalent to ?/${p.d2}. Find the missing numerator.`,
      translationTemplateKey: 'equiv_fraction',
      translationParams: { n1: p.n1, d1: p.d1, d2: p.d2 },
      vocabKeys: ['fraction', 'equivalent', 'numerator', 'denominator'],
      visualAid: {
        type: 'fraction_bar',
        numerator: p.n1,
        denominator: p.d1,
        compareNumerator: p.n2,
        compareDenominator: p.d2,
        label: 'Compare the shaded lengths of both bars.',
      },
      options: makeNumericOptions(p.n2, 3),
      correctAnswer: String(p.n2),
      numericAnswer: p.n2,
      hintEn: `Count how many 1/${p.d2} gold parts line up with the ${p.n1}/${p.d1} green bar.`,
      explanationEn: `Multiply top and bottom of ${p.n1}/${p.d1} by ${p.d2 / p.d1} to get ${p.n2}/${p.d2}.`,
      conceptTag: 'Equivalent Fractions',
    };
  }

  if (mode === 'percent_bar') {
    const cases = [
      { n: 1, d: 2, pct: 50 },
      { n: 1, d: 4, pct: 25 },
      { n: 3, d: 4, pct: 75 },
      { n: 1, d: 5, pct: 20 },
      { n: 2, d: 5, pct: 40 },
      { n: 3, d: 5, pct: 60 },
      { n: 4, d: 5, pct: 80 },
      { n: 3, d: 10, pct: 30 },
      { n: 7, d: 10, pct: 70 },
    ];
    const c = pick(cases);
    return {
      id,
      yearGroup,
      strand: 'number',
      level,
      promptEn: `What percentage of the whole bar is shaded (${c.n}/${c.d})?`,
      translationTemplateKey: 'fraction_to_percent',
      translationParams: { n: c.n, d: c.d },
      vocabKeys: ['percentage', 'fraction', 'equal_parts'],
      visualAid: {
        type: 'fraction_bar',
        numerator: c.n,
        denominator: c.d,
        label: `The full bar equals 100%.`,
      },
      options: makeNumericOptions(c.pct, 25, false, (v) => `${v}%`),
      correctAnswer: `${c.pct}%`,
      numericAnswer: c.pct,
      unitSuffix: '%',
      hintEn: `Divide 100% by ${c.d} to find one part (${100 / c.d}%), then multiply by ${c.n}.`,
      explanationEn: `Each 1/${c.d} part is ${100 / c.d}%, so ${c.n}/${c.d} is ${c.pct}%.`,
      conceptTag: 'Fractions & Percentages',
    };
  }

  if (mode === 'fraction_of_amount') {
    const den = pick([3, 4, 5, 6, 8]);
    const num = randInt(1, den - 1);
    const mult = randInt(2 + level, 5 + level * 2);
    const whole = den * mult;
    const ans = num * mult;
    return {
      id,
      yearGroup,
      strand: 'number',
      level,
      promptEn: `Work out ${num}/${den} of ${whole}.`,
      translationTemplateKey: 'fraction_of_amount',
      translationParams: { n: num, d: den, whole },
      vocabKeys: ['fraction', 'divide', 'multiply', 'equal_parts'],
      visualAid: {
        type: 'fraction_bar',
        numerator: num,
        denominator: den,
        label: `The whole bar represents ${whole}.`,
      },
      options: makeNumericOptions(ans, Math.max(6, mult * 2)),
      correctAnswer: String(ans),
      numericAnswer: ans,
      hintEn: `First divide ${whole} by ${den} to find 1/${den} (${mult}), then multiply by ${num}.`,
      explanationEn: `1/${den} of ${whole} is ${mult}, so ${num}/${den} of ${whole} is ${num} × ${mult} = ${ans}.`,
      conceptTag: 'Fraction of an Amount',
    };
  }

  // Negative number line (P5-P7)
  const start = randInt(2, 6);
  const drop = randInt(start + 1, start + 4 + level);
  const ans = start - drop;
  return {
    id,
    yearGroup,
    strand: 'number',
    level,
    promptEn: `The temperature starts at ${start}°C and drops by ${drop}°C. Use the number line to find the new temperature.`,
    translationTemplateKey: 'negative_temp',
    translationParams: { start, drop },
    vocabKeys: ['number_line', 'subtract', 'negative', 'temperature'],
    visualAid: {
      type: 'number_line',
      min: -12,
      max: 8,
      step: 2,
      start,
      jump: -drop,
    },
    options: makeNumericOptions(ans, 4, true, (n) => `${n}°C`),
    correctAnswer: `${ans}°C`,
    numericAnswer: ans,
    unitSuffix: '°C',
    hintEn: `Go back ${start} steps to reach 0°C, then go back ${drop - start} more steps below zero.`,
    explanationEn: `${start} − ${drop} = ${ans}°C.`,
    conceptTag: 'Negative Numbers',
  };
}

/* ============================================================================
   STRAND 2: MEASURES (UK Coins, Clocks, Perimeter/Area)
   ============================================================================ */
function generateMeasuresQuestion(yearGroup: YearGroup, level: DifficultyLevel): MathQuestion {
  const y = yearIndex(yearGroup);
  const id = `mea_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const mode = y <= 2 ? pick(['coins_total', 'clock_read']) : pick(['coins_total', 'coins_change', 'clock_read', 'perimeter_area']);

  if (mode === 'coins_total') {
    const pool: UKCoinValue[] =
      y <= 2
        ? level <= 2
          ? [1, 2, 5, 10]
          : [2, 5, 10, 20]
        : y <= 4
        ? [5, 10, 20, 50, 100]
        : [10, 20, 50, 100, 200];
    const count = randInt(3, Math.min(6, 3 + Math.ceil(level / 2)));
    const coins = Array.from({ length: count }, () => pick(pool)).sort((a, b) => b - a);
    const total = coins.reduce((s, c) => s + c, 0);
    return {
      id,
      yearGroup,
      strand: 'measures',
      level,
      promptEn: 'How much money is shown in these UK coins altogether?',
      translationTemplateKey: 'coins_total',
      translationParams: {},
      vocabKeys: ['coin', 'pound', 'pence', 'total'],
      visualAid: {
        type: 'uk_coins',
        coins,
      },
      options: makeNumericOptions(total, total >= 100 ? 30 : 12, false, formatPence),
      correctAnswer: formatPence(total),
      numericAnswer: total >= 100 ? Number((total / 100).toFixed(2)) : total,
      hintEn: 'Add the largest coins first, then count on the smaller coins.',
      explanationEn: `Adding ${coins.map(formatPence).join(' + ')} gives ${formatPence(total)}.`,
      conceptTag: 'UK Coins & Money',
    };
  }

  if (mode === 'coins_change') {
    const paidOptions: UKCoinValue[] = y <= 4 ? [50, 100] : [100, 200];
    const paidCoin = pick(paidOptions);
    const price = paidCoin === 50 ? randInt(12, 42) : paidCoin === 100 ? randInt(25, 85) : randInt(65, 175);
    const change = paidCoin - price;
    return {
      id,
      yearGroup,
      strand: 'measures',
      level,
      promptEn: `You pay with a ${formatPence(paidCoin)} coin for an item costing ${formatPence(price)}. How much change should you get?`,
      translationTemplateKey: 'coins_change',
      translationParams: { paid: formatPence(paidCoin), price: formatPence(price) },
      vocabKeys: ['coin', 'change', 'subtract', 'pence', 'pound'],
      visualAid: {
        type: 'uk_coins',
        coins: [paidCoin],
        itemPricePence: price,
      },
      options: makeNumericOptions(change, 15, false, formatPence),
      correctAnswer: formatPence(change),
      numericAnswer: change >= 100 ? Number((change / 100).toFixed(2)) : change,
      hintEn: `Count on from ${formatPence(price)} up to ${formatPence(paidCoin)}.`,
      explanationEn: `${formatPence(paidCoin)} − ${formatPence(price)} = ${formatPence(change)} change.`,
      conceptTag: 'Giving Change (UK)',
    };
  }

  if (mode === 'clock_read') {
    const hr = randInt(1, 12);
    // Elapsed time for P5-P7 L3+
    if (y >= 5 && level >= 3) {
      const startMin = pick([0, 15, 30, 45]);
      const addMins = pick([20, 25, 35, 40, 45, 50, 75]);
      const totalMins = hr * 60 + startMin + addMins;
      const endH = ((Math.floor(totalMins / 60) - 1) % 12) + 1;
      const endM = totalMins % 60;
      return {
        id,
        yearGroup,
        strand: 'measures',
        level,
        promptEn: 'How many minutes pass from the start clock to the finish clock?',
        translationTemplateKey: 'clock_elapsed',
        translationParams: {},
        vocabKeys: ['clock', 'hour', 'minute', 'time'],
        visualAid: {
          type: 'clock_face',
          hours: hr,
          minutes: startMin,
          secondClock: { hours: endH, minutes: endM },
        },
        options: makeNumericOptions(addMins, 15, false, (m) => `${m} mins`),
        correctAnswer: `${addMins} mins`,
        numericAnswer: addMins,
        unitSuffix: ' mins',
        hintEn: `Start clock shows ${hr}:${String(startMin).padStart(2, '0')} and finish clock shows ${endH}:${String(endM).padStart(2, '0')}.`,
        explanationEn: `From ${hr}:${String(startMin).padStart(2, '0')} to ${endH}:${String(endM).padStart(2, '0')} is ${addMins} minutes.`,
        conceptTag: 'Elapsed Time',
      };
    }

    const minChoices =
      y === 1 ? [0] : y === 2 ? [0, 30] : y === 3 ? [0, 15, 30, 45] : [5, 10, 20, 25, 35, 40, 50, 55];
    const min = pick(minChoices);
    const correct = formatClockTime(hr, min);
    const distractorSet = new Set<string>([correct]);
    while (distractorSet.size < 4) {
      const dHr = randInt(1, 12);
      const dMin = pick(minChoices.length > 1 ? minChoices : [0, 30]);
      distractorSet.add(formatClockTime(dHr, dMin));
    }
    return {
      id,
      yearGroup,
      strand: 'measures',
      level,
      promptEn: 'What time is shown on the clock face?',
      translationTemplateKey: 'clock_read',
      translationParams: {},
      vocabKeys: ['clock', 'hour', 'minute', 'oclock', 'half_past'],
      visualAid: {
        type: 'clock_face',
        hours: hr,
        minutes: min,
      },
      options: shuffle(Array.from(distractorSet)),
      correctAnswer: correct,
      hintEn: 'The shorter forest-green hand points to the hour; the longer gold hand points to the minutes.',
      explanationEn: `The hour hand and minute hand show ${correct}.`,
      conceptTag: 'Telling Time',
    };
  }

  // Perimeter or Area of a rectangle (P3-P7)
  const w = randInt(3, 5 + level * 2);
  const h = randInt(2, 4 + level);
  const askArea = y >= 5 && Math.random() > 0.45;
  const ans = askArea ? w * h : 2 * (w + h);
  const unit = askArea ? 'cm²' : 'cm';
  return {
    id,
    yearGroup,
    strand: 'measures',
    level,
    promptEn: askArea
      ? `Find the area of this rectangle (${w} cm by ${h} cm).`
      : `Find the perimeter all the way around this rectangle (${w} cm by ${h} cm).`,
    translationTemplateKey: askArea ? 'rect_area' : 'rect_perimeter',
    translationParams: { w, h },
    vocabKeys: askArea ? ['area', 'rectangle', 'centimetre', 'multiply'] : ['perimeter', 'rectangle', 'centimetre', 'add'],
    visualAid: {
      type: 'shape_diagram',
      shape: 'rectangle',
      widthLabel: `${w} cm`,
      heightLabel: `${h} cm`,
    },
    options: makeNumericOptions(ans, 8, false, (n) => `${n} ${unit}`),
    correctAnswer: `${ans} ${unit}`,
    numericAnswer: ans,
    unitSuffix: ` ${unit}`,
    hintEn: askArea
      ? `Multiply length by width: ${w} × ${h}.`
      : `Add all four sides: ${w} + ${h} + ${w} + ${h}.`,
    explanationEn: askArea
      ? `Area = ${w} cm × ${h} cm = ${ans} cm².`
      : `Perimeter = ${w} + ${h} + ${w} + ${h} = ${ans} cm.`,
    conceptTag: askArea ? 'Area of Rectangles' : 'Perimeter',
  };
}

/* ============================================================================
   STRAND 3: SHAPE & SPACE (2D, 3D, Angles)
   ============================================================================ */
const SHAPE_2D_BANK: { key: ShapeKey; name: string; sides: number }[] = [
  { key: 'triangle', name: 'Triangle', sides: 3 },
  { key: 'square', name: 'Square', sides: 4 },
  { key: 'rectangle', name: 'Rectangle', sides: 4 },
  { key: 'pentagon', name: 'Pentagon', sides: 5 },
  { key: 'hexagon', name: 'Hexagon', sides: 6 },
  { key: 'octagon', name: 'Octagon', sides: 8 },
  { key: 'circle', name: 'Circle', sides: 1 },
];

const SHAPE_3D_BANK: { key: ShapeKey; name: string; faces: number; edges: number; vertices: number }[] = [
  { key: 'cube', name: 'Cube', faces: 6, edges: 12, vertices: 8 },
  { key: 'cuboid', name: 'Cuboid', faces: 6, edges: 12, vertices: 8 },
  { key: 'cylinder', name: 'Cylinder', faces: 3, edges: 2, vertices: 0 },
  { key: 'cone', name: 'Cone', faces: 2, edges: 1, vertices: 1 },
  { key: 'square_pyramid', name: 'Square-based pyramid', faces: 5, edges: 8, vertices: 5 },
  { key: 'triangular_prism', name: 'Triangular prism', faces: 5, edges: 9, vertices: 6 },
];

function generateShapeQuestion(yearGroup: YearGroup, level: DifficultyLevel): MathQuestion {
  const y = yearIndex(yearGroup);
  const id = `shp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  if (y <= 2) {
    const askSides = level >= 2 && Math.random() > 0.45;
    if (askSides) {
      const target = pick(SHAPE_2D_BANK.filter((s) => s.key !== 'circle'));
      return {
        id,
        yearGroup,
        strand: 'shape_space',
        level,
        promptEn: `How many straight sides does this ${target.name.toLowerCase()} have?`,
        translationTemplateKey: 'shape_sides',
        translationParams: { shape: target.name },
        vocabKeys: ['shape', 'sides', 'vertices', target.key],
        visualAid: {
          type: 'shape_diagram',
          shape: target.key,
          showVertices: true,
        },
        options: makeNumericOptions(target.sides, 3),
        correctAnswer: String(target.sides),
        numericAnswer: target.sides,
        hintEn: 'Count each straight line around the outside of the shape.',
        explanationEn: `A ${target.name.toLowerCase()} has ${target.sides} straight sides.`,
        conceptTag: '2D Shape Properties',
      };
    }

    const pool = level <= 2 ? SHAPE_2D_BANK.slice(0, 5) : SHAPE_2D_BANK;
    const target = pick(pool);
    const distractors = shuffle(pool.filter((s) => s.key !== target.key)).slice(0, 3).map((s) => s.name);
    return {
      id,
      yearGroup,
      strand: 'shape_space',
      level,
      promptEn: 'What is the name of this 2D shape?',
      translationTemplateKey: 'shape_name_2d',
      translationParams: {},
      vocabKeys: ['shape', 'sides', target.key],
      visualAid: {
        type: 'shape_diagram',
        shape: target.key,
        showVertices: true,
      },
      options: shuffle([target.name, ...distractors]),
      correctAnswer: target.name,
      hintEn: target.key === 'circle' ? 'This shape has 1 continuous curved side.' : `Count its sides: it has ${target.sides} sides.`,
      explanationEn: `This shape is a ${target.name}.`,
      conceptTag: 'Naming 2D Shapes',
    };
  }

  // P3-P7: 3D shapes, faces/edges/vertices, angles
  const mode = pick(['solid_prop', 'angle_type', 'solid_name', ...(y >= 5 ? ['missing_angle'] : [])]);

  if (mode === 'solid_name') {
    const target = pick(SHAPE_3D_BANK);
    const distractors = shuffle(SHAPE_3D_BANK.filter((s) => s.key !== target.key)).slice(0, 3).map((s) => s.name);
    return {
      id,
      yearGroup,
      strand: 'shape_space',
      level,
      promptEn: 'What is the mathematical name of this 3D shape?',
      translationTemplateKey: 'shape_name_3d',
      translationParams: {},
      vocabKeys: ['shape', 'faces', 'edges', 'vertices', target.key],
      visualAid: {
        type: 'shape_diagram',
        shape: target.key,
      },
      options: shuffle([target.name, ...distractors]),
      correctAnswer: target.name,
      hintEn: `Look closely at the shape of its faces. It has ${target.faces} faces.`,
      explanationEn: `This 3D solid is a ${target.name}.`,
      conceptTag: '3D Solids',
    };
  }

  if (mode === 'solid_prop') {
    const target = pick(SHAPE_3D_BANK.filter((s) => s.key !== 'cylinder' && s.key !== 'cone'));
    const prop = pick(['faces', 'edges', 'vertices'] as const);
    const ans = target[prop];
    return {
      id,
      yearGroup,
      strand: 'shape_space',
      level,
      promptEn: `How many ${prop} does a ${target.name.toLowerCase()} have?`,
      translationTemplateKey: `solid_${prop}`,
      translationParams: { shape: target.name },
      vocabKeys: ['faces', 'edges', 'vertices', target.key],
      visualAid: {
        type: 'shape_diagram',
        shape: target.key,
      },
      options: makeNumericOptions(ans, 4),
      correctAnswer: String(ans),
      numericAnswer: ans,
      hintEn:
        prop === 'faces'
          ? 'Count the flat surfaces, including the hidden back and bottom faces.'
          : prop === 'edges'
          ? 'Count every straight line where two faces meet (including dashed hidden edges).'
          : 'Count every corner point (vertex) where edges meet.',
      explanationEn: `A ${target.name.toLowerCase()} has ${target.faces} faces, ${target.edges} edges, and ${target.vertices} vertices.`,
      conceptTag: '3D Shape Properties',
    };
  }

  if (mode === 'missing_angle') {
    const isStraight = level >= 3;
    const totalDeg = isStraight ? 180 : 90;
    const known = isStraight ? randInt(35, 145) : randInt(20, 70);
    const ans = totalDeg - known;
    return {
      id,
      yearGroup,
      strand: 'shape_space',
      level,
      promptEn: isStraight
        ? `Two angles sit on a straight line (180°). One angle measures ${known}°. What is the other angle?`
        : `Two angles make a right angle (90°). One angle measures ${known}°. What is the missing angle?`,
      translationTemplateKey: isStraight ? 'angle_straight_line' : 'angle_right_missing',
      translationParams: { known },
      vocabKeys: ['angle', 'right_angle', 'degrees', 'subtract'],
      visualAid: {
        type: 'shape_diagram',
        shape: known < 90 ? 'acute_angle' : 'obtuse_angle',
        angleDegrees: known,
      },
      options: makeNumericOptions(ans, 20, false, (n) => `${n}°`),
      correctAnswer: `${ans}°`,
      numericAnswer: ans,
      unitSuffix: '°',
      hintEn: `Subtract ${known}° from ${totalDeg}°.`,
      explanationEn: `${totalDeg}° − ${known}° = ${ans}°.`,
      conceptTag: 'Calculating Angles',
    };
  }

  // Angle classification
  const angleCase = pick([
    { shape: 'right_angle' as ShapeKey, label: 'Right angle', deg: 90, desc: 'exactly 90°' },
    { shape: 'acute_angle' as ShapeKey, label: 'Acute angle', deg: pick([35, 45, 55, 65]), desc: 'less than 90°' },
    { shape: 'obtuse_angle' as ShapeKey, label: 'Obtuse angle', deg: pick([110, 125, 135, 145]), desc: 'between 90° and 180°' },
  ]);
  return {
    id,
    yearGroup,
    strand: 'shape_space',
    level,
    promptEn: `Look at this ${angleCase.deg}° angle. What type of angle is it?`,
    translationTemplateKey: 'angle_classify',
    translationParams: { deg: angleCase.deg },
    vocabKeys: ['angle', 'right_angle', 'acute', 'obtuse'],
    visualAid: {
      type: 'shape_diagram',
      shape: angleCase.shape,
      angleDegrees: angleCase.deg,
    },
    options: shuffle(['Right angle', 'Acute angle', 'Obtuse angle', 'Straight angle']),
    correctAnswer: angleCase.label,
    hintEn: 'Compare the opening to a 90° square corner: smaller is acute, larger (under 180°) is obtuse.',
    explanationEn: `${angleCase.deg}° is ${angleCase.desc}, so it is a ${angleCase.label.toLowerCase()}.`,
    conceptTag: 'Classifying Angles',
  };
}

/* ============================================================================
   STRAND 4: HANDLING DATA (Bar Charts, Totals, Differences, Range & Mean)
   ============================================================================ */
const DATA_THEMES = [
  { title: 'Books Read This Week', yAxisLabel: 'Books', labels: ['Mon', 'Tue', 'Wed', 'Thu'] },
  { title: 'Favourite School Sports', yAxisLabel: 'Pupils', labels: ['Gaelic', 'Soccer', 'Netball', 'Running'] },
  { title: 'House Points Earned', yAxisLabel: 'Points', labels: ['Oak', 'Ash', 'Birch', 'Rowan'] },
  { title: 'Travel to St. Kieran\'s', yAxisLabel: 'Pupils', labels: ['Walk', 'Car', 'Bus', 'Cycle'] },
];

function generateHandlingDataQuestion(yearGroup: YearGroup, level: DifficultyLevel): MathQuestion {
  const y = yearIndex(yearGroup);
  const id = `dat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const theme = pick(DATA_THEMES);

  // Generate clean bar values (ensure distinct max/min)
  const scale = y <= 2 ? 1 : y <= 4 ? 2 : 4;
  let values: number[] = [];
  if (y >= 6 && level >= 3) {
    // Ensure whole-number mean for 4 bars
    const baseMean = randInt(5, 14);
    const d1 = randInt(1, 3);
    const d2 = randInt(2, 4);
    values = shuffle([baseMean - d1, baseMean + d1, baseMean - d2, baseMean + d2]).map((v) => Math.max(2, v));
    // Re-balance sum to exact multiple of 4
    const rem = values.reduce((a, b) => a + b, 0) % 4;
    if (rem !== 0) values[0] += 4 - rem;
  } else {
    const used = new Set<number>();
    while (used.size < 4) {
      used.add(randInt(2, 7 + level) * scale);
    }
    values = shuffle(Array.from(used));
  }

  const bars = theme.labels.map((label, idx) => ({ label, value: values[idx] }));
  const maxVal = Math.max(...values);
  const minVal = Math.min(...values);
  const stepY = maxVal <= 10 ? 2 : maxVal <= 20 ? 4 : maxVal <= 40 ? 5 : 10;
  const maxY = Math.ceil((maxVal + stepY) / stepY) * stepY;

  const modes =
    y <= 2
      ? ['most', 'fewest', 'read_single']
      : y <= 4
      ? ['difference', 'total_two', 'most']
      : level >= 3
      ? ['mean', 'range', 'total_all']
      : ['range', 'total_all', 'difference'];
  const mode = pick(modes);

  if (mode === 'most' || mode === 'fewest') {
    const targetBar = bars.reduce((best, b) =>
      mode === 'most' ? (b.value > best.value ? b : best) : b.value < best.value ? b : best
    );
    return {
      id,
      yearGroup,
      strand: 'handling_data',
      level,
      promptEn:
        mode === 'most'
          ? `Look at the bar chart "${theme.title}". Which category has the most?`
          : `Look at the bar chart "${theme.title}". Which category has the fewest?`,
      translationTemplateKey: mode === 'most' ? 'chart_most' : 'chart_fewest',
      translationParams: { title: theme.title },
      vocabKeys: ['bar_chart', mode === 'most' ? 'most' : 'fewest', 'data'],
      visualAid: {
        type: 'bar_chart',
        title: theme.title,
        yAxisLabel: theme.yAxisLabel,
        bars,
        maxY,
        stepY,
      },
      options: shuffle(bars.map((b) => b.label)),
      correctAnswer: targetBar.label,
      hintEn: mode === 'most' ? 'Find the tallest bar on the chart.' : 'Find the shortest bar on the chart.',
      explanationEn: `${targetBar.label} has ${targetBar.value}, which is the ${mode === 'most' ? 'highest' : 'lowest'} bar.`,
      conceptTag: 'Reading Bar Charts',
    };
  }

  if (mode === 'read_single') {
    const chosen = pick(bars);
    return {
      id,
      yearGroup,
      strand: 'handling_data',
      level,
      promptEn: `How many are shown for "${chosen.label}" on the bar chart?`,
      translationTemplateKey: 'chart_read_single',
      translationParams: { label: chosen.label },
      vocabKeys: ['bar_chart', 'how_many', 'data'],
      visualAid: {
        type: 'bar_chart',
        title: theme.title,
        yAxisLabel: theme.yAxisLabel,
        bars,
        maxY,
        stepY,
      },
      options: makeNumericOptions(chosen.value, 4),
      correctAnswer: String(chosen.value),
      numericAnswer: chosen.value,
      hintEn: `Find "${chosen.label}" along the bottom and read the number at the top of its bar.`,
      explanationEn: `The bar for ${chosen.label} reaches ${chosen.value}.`,
      conceptTag: 'Reading Scales',
    };
  }

  if (mode === 'total_two') {
    const [b1, b2] = shuffle(bars).slice(0, 2);
    const ans = b1.value + b2.value;
    return {
      id,
      yearGroup,
      strand: 'handling_data',
      level,
      promptEn: `What is the combined total of "${b1.label}" and "${b2.label}"?`,
      translationTemplateKey: 'chart_total_two',
      translationParams: { a: b1.label, b: b2.label },
      vocabKeys: ['bar_chart', 'total', 'add', 'altogether'],
      visualAid: {
        type: 'bar_chart',
        title: theme.title,
        yAxisLabel: theme.yAxisLabel,
        bars,
        maxY,
        stepY,
      },
      options: makeNumericOptions(ans, 6),
      correctAnswer: String(ans),
      numericAnswer: ans,
      hintEn: `Add ${b1.label} (${b1.value}) and ${b2.label} (${b2.value}).`,
      explanationEn: `${b1.value} + ${b2.value} = ${ans}.`,
      conceptTag: 'Interpreting Totals',
    };
  }

  if (mode === 'difference' || mode === 'range') {
    const ans = maxVal - minVal;
    const isRange = mode === 'range';
    return {
      id,
      yearGroup,
      strand: 'handling_data',
      level,
      promptEn: isRange
        ? 'Calculate the range of the data shown in this bar chart.'
        : 'What is the difference between the highest bar and the lowest bar?',
      translationTemplateKey: isRange ? 'chart_range' : 'chart_difference',
      translationParams: {},
      vocabKeys: ['bar_chart', isRange ? 'range' : 'difference', 'subtract'],
      visualAid: {
        type: 'bar_chart',
        title: theme.title,
        yAxisLabel: theme.yAxisLabel,
        bars,
        maxY,
        stepY,
      },
      options: makeNumericOptions(ans, 6),
      correctAnswer: String(ans),
      numericAnswer: ans,
      hintEn: `Subtract the smallest value (${minVal}) from the largest value (${maxVal}).`,
      explanationEn: `${maxVal} − ${minVal} = ${ans}.`,
      conceptTag: isRange ? 'Range of Data' : 'Comparing Data',
    };
  }

  if (mode === 'mean') {
    const sum = values.reduce((a, b) => a + b, 0);
    const mean = sum / bars.length;
    return {
      id,
      yearGroup,
      strand: 'handling_data',
      level,
      promptEn: 'Calculate the mean (average) of the four bars in this chart.',
      translationTemplateKey: 'chart_mean',
      translationParams: {},
      vocabKeys: ['bar_chart', 'mean', 'total', 'divide'],
      visualAid: {
        type: 'bar_chart',
        title: theme.title,
        yAxisLabel: theme.yAxisLabel,
        bars,
        maxY,
        stepY,
      },
      options: makeNumericOptions(mean, 4),
      correctAnswer: String(mean),
      numericAnswer: mean,
      hintEn: `Add all 4 bars (${values.join(' + ')} = ${sum}), then divide by 4.`,
      explanationEn: `Total is ${sum}. Dividing ${sum} by 4 gives a mean of ${mean}.`,
      conceptTag: 'Mean (Average)',
    };
  }

  // total_all
  const total = values.reduce((a, b) => a + b, 0);
  return {
    id,
    yearGroup,
    strand: 'handling_data',
    level,
    promptEn: 'What is the grand total across all four bars on the chart?',
    translationTemplateKey: 'chart_total_all',
    translationParams: {},
    vocabKeys: ['bar_chart', 'total', 'add', 'altogether'],
    visualAid: {
      type: 'bar_chart',
      title: theme.title,
      yAxisLabel: theme.yAxisLabel,
      bars,
      maxY,
      stepY,
    },
    options: makeNumericOptions(total, 10),
    correctAnswer: String(total),
    numericAnswer: total,
    hintEn: `Add all four bar values: ${values.join(' + ')}.`,
    explanationEn: `${values.join(' + ')} = ${total}.`,
    conceptTag: 'Total Frequency',
  };
}

/* ============================================================================
   PUBLIC GENERATOR ENTRYPOINT
   ============================================================================ */
export function generateQuestion(
  yearGroup: YearGroup,
  strand: StrandId,
  level: DifficultyLevel
): MathQuestion {
  const resolvedStrand: CoreStrandId =
    strand === 'mixed'
      ? pick(['number', 'measures', 'shape_space', 'handling_data'])
      : strand;

  switch (resolvedStrand) {
    case 'number':
      return generateNumberQuestion(yearGroup, level);
    case 'measures':
      return generateMeasuresQuestion(yearGroup, level);
    case 'shape_space':
      return generateShapeQuestion(yearGroup, level);
    case 'handling_data':
      return generateHandlingDataQuestion(yearGroup, level);
  }
}

export function buildPersonalisedFeedback(
  pupilName: string,
  isCorrect: boolean,
  streak: number,
  question: MathQuestion,
  levelChange: 'up' | 'down' | null
): string {
  const name = pupilName.trim() || 'Scholar';
  if (isCorrect) {
    if (levelChange === 'up') {
      return `Outstanding work, ${name} — you have unlocked the next adaptive difficulty level! ${question.explanationEn}`;
    }
    if (streak >= 5) {
      return `Superb focus, ${name} (${streak} in a row)! ${question.explanationEn}`;
    }
    if (streak >= 3) {
      return `Well done, ${name} — that is ${streak} accurate answers running. ${question.explanationEn}`;
    }
    return `Well done, ${name}! ${question.explanationEn}`;
  } else {
    if (levelChange === 'down') {
      return `Good try, ${name}. We have stepped the difficulty down slightly to build confidence. ${question.explanationEn}`;
    }
    return `Nearly there, ${name}. ${question.explanationEn}`;
  }
}
