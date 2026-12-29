(function () {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function makeMultiplicationQuestion(id, a, b) {
    return {
      id: id,
      a: a,
      b: b,
      op: '×',
      text: a + ' × ' + b,
      shortText: a + '×' + b,
      answer: a * b
    };
  }

  function makeDivisionQuestion(id, divisor, quotient) {
    var dividend = divisor * quotient;
    return {
      id: id,
      a: dividend,
      b: divisor,
      op: '÷',
      text: dividend + ' ÷ ' + divisor,
      shortText: dividend + '÷' + divisor,
      answer: quotient
    };
  }

  function makeAdditionQuestion(id, maxRange) {
    var a = randInt(1, maxRange);
    var b = randInt(1, maxRange);
    return {
      id: id,
      a: a,
      b: b,
      op: '+',
      text: a + ' + ' + b,
      shortText: a + '+' + b,
      answer: a + b
    };
  }

  function makeSubtractionQuestion(id, maxRange) {
    var a = randInt(1, maxRange);
    var b = randInt(1, maxRange);
    if (b > a) {
      var tmp = a;
      a = b;
      b = tmp;
    }
    return {
      id: id,
      a: a,
      b: b,
      op: '−',
      text: a + ' − ' + b,
      shortText: a + '−' + b,
      answer: a - b
    };
  }

  function makeMixedQuestion(id, maxRange) {
    var ops = ['+', '−', '×', '÷'];
    var op = ops[randInt(0, ops.length - 1)];
    if (op === '+') return makeAdditionQuestion(id, maxRange);
    if (op === '−') return makeSubtractionQuestion(id, maxRange);
    if (op === '×') {
      var mulMax = Math.max(2, Math.min(maxRange, 12));
      return makeMultiplicationQuestion(id, randInt(1, mulMax), randInt(1, 10));
    }
    var divMax = Math.max(2, Math.min(maxRange, 12));
    return makeDivisionQuestion(id, randInt(1, divMax), randInt(1, 10));
  }

  function buildFairPairPool(numbers, isDivision) {
    var pool = [];
    var uniqueNums = numbers.filter(function (n, idx, arr) {
      return Number.isFinite(n) && n > 0 && arr.indexOf(n) === idx;
    });
    for (var i = 0; i < uniqueNums.length; i++) {
      for (var k = 1; k <= 10; k++) {
        pool.push({ base: uniqueNums[i], factor: k });
      }
    }
    return shuffle(pool);
  }

  function generateQuestions(config) {
    var gameType = config.gameType || 'perkalian';
    var count = Math.max(1, Math.min(100, parseInt(config.questionCount, 10) || 10));
    var maxRange = Math.max(2, Math.min(9999, parseInt(config.maxRange, 10) || 20));
    var selectedNumbers = Array.isArray(config.selectedNumbers) ? config.selectedNumbers.slice() : [];
    var questions = [];

    if (gameType === 'perkalian' || gameType === 'pembagian') {
      var isDiv = gameType === 'pembagian';
      var pool = buildFairPairPool(selectedNumbers, isDiv);
      if (pool.length === 0) return [];

      var poolIndex = 0;
      var lastKey = '';

      for (var i = 0; i < count; i++) {
        if (poolIndex >= pool.length) {
          pool = shuffle(pool);
          poolIndex = 0;
        }
        var pair = pool[poolIndex++];
        var key = pair.base + 'x' + pair.factor;
        // Avoid immediate duplicate if pool has more than 1 unique pair
        if (pool.length > 1 && key === lastKey) {
          if (poolIndex < pool.length) {
            var alt = pool[poolIndex];
            pool[poolIndex] = pair;
            pair = alt;
            poolIndex++;
            key = pair.base + 'x' + pair.factor;
          }
        }
        lastKey = key;

        if (isDiv) {
          questions.push(makeDivisionQuestion(i + 1, pair.base, pair.factor));
        } else {
          questions.push(makeMultiplicationQuestion(i + 1, pair.base, pair.factor));
        }
      }
      return questions;
    }

    var prevText = '';
    for (var j = 0; j < count; j++) {
      var q;
      var tries = 0;
      do {
        if (gameType === 'penjumlahan') {
          q = makeAdditionQuestion(j + 1, maxRange);
        } else if (gameType === 'pengurangan') {
          q = makeSubtractionQuestion(j + 1, maxRange);
        } else {
          q = makeMixedQuestion(j + 1, maxRange);
        }
        tries++;
      } while (tries < 6 && q.text === prevText);
      prevText = q.text;
      questions.push(q);
    }

    return questions;
  }

  window.QuestionGen = {
    generateQuestions: generateQuestions,
    shuffle: shuffle
  };
})();
