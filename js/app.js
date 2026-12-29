(function () {
  var GAME_LABELS = {
    perkalian: 'Perkalian',
    penjumlahan: 'Penjumlahan',
    pengurangan: 'Pengurangan',
    pembagian: 'Pembagian',
    campuran: 'Campuran'
  };

  var state = {
    view: 'home',
    modalNumber: 5,
    setup: {
      gameType: 'perkalian',
      selectedNumbers: [],
      customNumbers: [],
      maxRange: 20,
      timeLimit: 10,
      questionCount: 10
    },
    play: {
      questions: [],
      currentIndex: 0,
      history: [],
      questionStartTime: 0,
      rafId: null,
      transitionTimerId: null,
      isTransitioning: false,
      timeLimitUsed: 10,
      gameTypeUsed: 'perkalian'
    },
    results: {
      chartMode: 'status',
      filter: 'all'
    }
  };

  // DOM helpers
  function $(id) {
    return document.getElementById(id);
  }

  function formatID(num) {
    return Number(num).toLocaleString('id-ID');
  }

  function formatSec(sec) {
    return sec.toFixed(1).replace('.', ',') + ' dtk';
  }

  function isMobileKeypadMode() {
    if (navigator.userAgent && navigator.userAgent.indexOf('LatihHitungAndroid') !== -1) {
      return true;
    }
    if (window.matchMedia) {
      return window.matchMedia('(max-width: 780px)').matches || window.matchMedia('(pointer: coarse)').matches;
    }
    return window.innerWidth <= 780;
  }

  function syncMobileKeypadMode() {
    var enabled = isMobileKeypadMode();
    document.body.classList.toggle('is-mobile-keypad', enabled);
    var input = $('answer-input');
    if (input) {
      if (enabled) {
        input.setAttribute('inputmode', 'none');
        input.readOnly = true;
      } else {
        input.setAttribute('inputmode', 'numeric');
        input.readOnly = false;
      }
    }
  }

  // View navigation
  function showView(name) {
    if (state.view === 'play' && name !== 'play') {
      stopPlayTimers();
    }
    state.view = name;

    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) {
      views[i].classList.remove('view-active');
    }
    var target = $('view-' + name);
    if (target) target.classList.add('view-active');

    var headerHome = $('btn-header-home');
    if (name === 'home') {
      headerHome.classList.add('hidden');
    } else {
      headerHome.classList.remove('hidden');
    }

    var tt = $('chart-tooltip');
    if (tt) tt.classList.add('hidden');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Sound toggle UI
  function syncSoundButton() {
    var muted = window.SoundFX.isMuted();
    var btn = $('btn-sound-toggle');
    btn.classList.toggle('is-muted', muted);
    btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    $('icon-sound-on').classList.toggle('hidden', muted);
    $('icon-sound-off').classList.toggle('hidden', !muted);
    $('label-sound-toggle').textContent = muted ? 'Mati' : 'Suara';
  }

  // ==========================================================
  // KUMPULAN DATA (1..20 + Custom Lookup Pop-up)
  // ==========================================================

  function renderDataGrid() {
    var grid = $('data-grid');
    grid.innerHTML = '';
    for (var n = 1; n <= 20; n++) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'table-card';
      card.setAttribute('data-table-num', String(n));
      card.innerHTML =
        '<span class="table-card-badge tabular">' + n + '</span>' +
        '<span class="table-card-label">Perkalian ' + n + '</span>';
      (function (num) {
        card.addEventListener('click', function () {
          window.SoundFX.click();
          openTableModal(num);
        });
      })(n);
      grid.appendChild(card);
    }
  }

  function openTableModal(num) {
    var n = Math.floor(Number(num));
    if (!Number.isFinite(n) || n < 1 || n > 999999) return;
    state.modalNumber = n;

    $('modal-table-title').textContent = 'Perkalian ' + formatID(n);
    $('btn-modal-prev').disabled = n <= 1;
    $('btn-modal-next').disabled = n >= 999999;
    $('btn-modal-practice').textContent = 'Latih Perkalian ' + formatID(n);

    var body = $('modal-table-body');
    body.innerHTML = '';
    body.classList.toggle('is-wide-num', n >= 10000);
    for (var i = 1; i <= 10; i++) {
      var row = document.createElement('div');
      row.className = 'mult-row';
      row.innerHTML =
        '<span class="mult-row-expr">' + formatID(n) + ' × ' + i + ' =</span>' +
        '<span class="mult-row-result">' + formatID(n * i) + '</span>';
      body.appendChild(row);
    }

    $('modal-table').classList.remove('hidden');
    $('btn-modal-close').focus();
  }

  function closeTableModal() {
    $('modal-table').classList.add('hidden');
  }

  // ==========================================================
  // SETUP TES
  // ==========================================================

  function setGameType(type) {
    state.setup.gameType = type;
    var cards = document.querySelectorAll('#game-type-grid .game-card');
    for (var i = 0; i < cards.length; i++) {
      var active = cards[i].getAttribute('data-game') === type;
      cards[i].classList.toggle('is-active', active);
      cards[i].setAttribute('aria-checked', active ? 'true' : 'false');
    }

    var isTableMode = type === 'perkalian' || type === 'pembagian';
    $('panel-table-picker').classList.toggle('hidden', !isTableMode);
    $('panel-range-picker').classList.toggle('hidden', isTableMode);

    if (type === 'perkalian') {
      $('table-picker-title').textContent = 'Pilih Perkalian yang Masuk Soal';
    } else if (type === 'pembagian') {
      $('table-picker-title').textContent = 'Pilih Pembagian yang Masuk Soal';
    } else {
      $('range-picker-title').textContent = 'Pilih Rentang Angka (' + GAME_LABELS[type] + ')';
    }

    clearSetupError();
    updateSelectedCountPill();
  }

  function getAllTileNumbers() {
    var list = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    for (var i = 0; i < state.setup.customNumbers.length; i++) {
      var num = state.setup.customNumbers[i];
      if (list.indexOf(num) === -1) {
        list.push(num);
      }
    }
    return list;
  }

  function isSelected(num) {
    return state.setup.selectedNumbers.indexOf(num) !== -1;
  }

  function toggleTileSelection(num) {
    var idx = state.setup.selectedNumbers.indexOf(num);
    if (idx === -1) {
      state.setup.selectedNumbers.push(num);
    } else {
      state.setup.selectedNumbers.splice(idx, 1);
    }
    clearSetupError();
    renderNumberTiles();
  }

  function updateSelectedCountPill() {
    var count = state.setup.selectedNumbers.length;
    var noun = state.setup.gameType === 'pembagian' ? 'pembagian' : 'perkalian';
    $('selected-count-pill').textContent = 'Dipilih: ' + count + ' ' + noun;
  }

  function renderNumberTiles(pulseNum) {
    var grid = $('number-tiles-grid');
    grid.innerHTML = '';
    var allNums = getAllTileNumbers();

    for (var i = 0; i < allNums.length; i++) {
      var num = allNums[i];
      var selected = isSelected(num);
      var isCustom = num > 10;

      var wrap = document.createElement('div');
      wrap.className = 'tile-wrap';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'number-tile tabular' + (selected ? ' tile-selected' : '') + (pulseNum === num ? ' tile-pulse' : '');
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
      btn.setAttribute('data-tile-num', String(num));
      btn.innerHTML =
        '<span class="tile-check" aria-hidden="true">✓</span>' +
        '<span>' + formatID(num) + '</span>';

      (function (n) {
        btn.addEventListener('click', function () {
          window.SoundFX.click();
          toggleTileSelection(n);
        });
      })(num);

      wrap.appendChild(btn);

      if (isCustom) {
        var rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'tile-remove-btn';
        rm.setAttribute('aria-label', 'Hapus kotak ' + num);
        rm.title = 'Hapus kotak ' + num;
        rm.textContent = '×';
        (function (n) {
          rm.addEventListener('click', function (ev) {
            ev.stopPropagation();
            window.SoundFX.click();
            state.setup.customNumbers = state.setup.customNumbers.filter(function (x) { return x !== n; });
            state.setup.selectedNumbers = state.setup.selectedNumbers.filter(function (x) { return x !== n; });
            renderNumberTiles();
          });
        })(num);
        wrap.appendChild(rm);
      }

      grid.appendChild(wrap);
    }

    updateSelectedCountPill();
  }

  function addCustomTile(rawVal) {
    var errEl = $('custom-tile-error');
    var n = Math.floor(Number(rawVal));
    if (!rawVal || !Number.isFinite(n) || n < 1 || n > 9999) {
      errEl.textContent = 'Masukkan angka bulat antara 1 sampai 9.999.';
      errEl.classList.remove('hidden');
      return false;
    }
    errEl.classList.add('hidden');

    if (n > 10 && state.setup.customNumbers.indexOf(n) === -1) {
      state.setup.customNumbers.push(n);
    }
    if (!isSelected(n)) {
      state.setup.selectedNumbers.push(n);
    }
    clearSetupError();
    renderNumberTiles(n);
    window.SoundFX.click();
    return true;
  }

  function syncRangeUI(rangeVal) {
    state.setup.maxRange = rangeVal;
    $('input-custom-range').value = String(rangeVal);
    var btns = document.querySelectorAll('#range-tiles-grid .range-tile');
    for (var i = 0; i < btns.length; i++) {
      var val = parseInt(btns[i].getAttribute('data-range'), 10);
      btns[i].classList.toggle('is-selected', val === rangeVal);
    }
  }

  function syncTimeUI(sec) {
    state.setup.timeLimit = sec;
    $('input-custom-time').value = String(sec);
    var btns = document.querySelectorAll('#time-preset-row .preset-pill');
    for (var i = 0; i < btns.length; i++) {
      var val = parseInt(btns[i].getAttribute('data-time'), 10);
      btns[i].classList.toggle('is-active', val === sec);
    }
  }

  function syncCountUI(count) {
    state.setup.questionCount = count;
    $('input-custom-count').value = String(count);
    var btns = document.querySelectorAll('#count-preset-row .preset-pill');
    for (var i = 0; i < btns.length; i++) {
      var val = parseInt(btns[i].getAttribute('data-count'), 10);
      btns[i].classList.toggle('is-active', val === count);
    }
  }

  function showSetupError(msg) {
    var el = $('setup-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function clearSetupError() {
    $('setup-error').classList.add('hidden');
  }

  function startConfiguredGame() {
    clearSetupError();
    var gt = state.setup.gameType;
    var timeVal = Math.max(1, Math.min(120, Math.floor(Number($('input-custom-time').value)) || 10));
    var countVal = Math.max(1, Math.min(100, Math.floor(Number($('input-custom-count').value)) || 10));
    var rangeVal = Math.max(2, Math.min(9999, Math.floor(Number($('input-custom-range').value)) || 20));

    syncTimeUI(timeVal);
    syncCountUI(countVal);
    syncRangeUI(rangeVal);

    if ((gt === 'perkalian' || gt === 'pembagian') && state.setup.selectedNumbers.length === 0) {
      var label = gt === 'pembagian' ? 'pembagian' : 'perkalian';
      showSetupError('Pilih minimal 1 kotak ' + label + ' terlebih dahulu agar bisa mulai!');
      return;
    }

    var questions = window.QuestionGen.generateQuestions({
      gameType: gt,
      selectedNumbers: state.setup.selectedNumbers,
      maxRange: rangeVal,
      questionCount: countVal
    });

    if (questions.length === 0) {
      showSetupError('Gagal membuat soal. Periksa kembali pilihanmu.');
      return;
    }

    beginSession(questions, timeVal, gt);
  }

  // ==========================================================
  // GAMEPLAY ENGINE
  // ==========================================================

  function stopPlayTimers() {
    if (state.play.rafId !== null) {
      cancelAnimationFrame(state.play.rafId);
      state.play.rafId = null;
    }
    if (state.play.transitionTimerId !== null) {
      clearTimeout(state.play.transitionTimerId);
      state.play.transitionTimerId = null;
    }
    $('screen-flash').classList.add('hidden');
    state.play.isTransitioning = false;
  }

  function beginSession(questions, timeLimit, gameType) {
    stopPlayTimers();
    state.play.questions = questions;
    state.play.currentIndex = 0;
    state.play.history = [];
    state.play.timeLimitUsed = timeLimit;
    state.play.gameTypeUsed = gameType;
    state.play.isTransitioning = false;

    $('play-mode-badge').textContent = GAME_LABELS[gameType] || 'Latihan';
    updatePlayHud();
    showView('play');
    loadCurrentQuestion();
  }

  function updatePlayHud() {
    var total = state.play.questions.length;
    var num = Math.min(total, state.play.currentIndex + 1);
    var correctCount = 0;
    var wrongCount = 0;
    for (var i = 0; i < state.play.history.length; i++) {
      if (state.play.history[i].isCorrect) correctCount++;
      else wrongCount++;
    }
    $('play-progress').textContent = 'Soal ' + num + ' / ' + total;
    $('hud-correct').textContent = '✓ ' + correctCount;
    $('hud-wrong').textContent = '✕ ' + wrongCount;
  }

  function loadCurrentQuestion() {
    var q = state.play.questions[state.play.currentIndex];
    if (!q) {
      finishSession();
      return;
    }

    updatePlayHud();
    $('question-expression').textContent = q.text + ' = ?';

    var input = $('answer-input');
    input.value = '';
    input.disabled = false;
    input.classList.remove('is-shake');
    syncMobileKeypadMode();
    if (!document.body.classList.contains('is-mobile-keypad')) {
      setTimeout(function () {
        if (state.view === 'play' && !state.play.isTransitioning) {
          input.focus();
        }
      }, 20);
    }

    // Reset full green timer bar
    var fill = $('timer-bar-fill');
    var secsEl = $('timer-seconds');
    fill.style.width = '100%';
    fill.classList.remove('is-warning', 'is-danger');
    secsEl.classList.remove('is-warning', 'is-danger');
    secsEl.textContent = formatSec(state.play.timeLimitUsed);
    $('timer-progressbar').setAttribute('aria-valuenow', '100');

    state.play.questionStartTime = performance.now();
    state.play.isTransitioning = false;
    runTimerLoop();
  }

  function runTimerLoop() {
    var limitMs = state.play.timeLimitUsed * 1000;
    var fill = $('timer-bar-fill');
    var secsEl = $('timer-seconds');
    var pb = $('timer-progressbar');

    function tick(now) {
      if (state.view !== 'play' || state.play.isTransitioning) return;

      var elapsed = now - state.play.questionStartTime;
      var remainingMs = Math.max(0, limitMs - elapsed);
      var pct = (remainingMs / limitMs) * 100;

      fill.style.width = pct.toFixed(2) + '%';
      pb.setAttribute('aria-valuenow', String(Math.round(pct)));
      secsEl.textContent = formatSec(remainingMs / 1000);

      if (pct <= 25) {
        fill.classList.remove('is-warning');
        fill.classList.add('is-danger');
        secsEl.classList.remove('is-warning');
        secsEl.classList.add('is-danger');
      } else if (pct <= 50) {
        fill.classList.add('is-warning');
        fill.classList.remove('is-danger');
        secsEl.classList.add('is-warning');
        secsEl.classList.remove('is-danger');
      }

      if (remainingMs <= 0) {
        handleTimeout();
        return;
      }

      state.play.rafId = requestAnimationFrame(tick);
    }

    state.play.rafId = requestAnimationFrame(tick);
  }

  function showScreenFlash(isCorrect, title, detail) {
    var flash = $('screen-flash');
    flash.classList.remove('hidden', 'is-correct', 'is-wrong');
    flash.classList.add(isCorrect ? 'is-correct' : 'is-wrong');
    $('flash-icon').textContent = isCorrect ? '✓' : '✕';
    $('flash-title').textContent = title;
    $('flash-detail').textContent = detail || '';
  }

  function recordAndAdvance(isCorrect, timedOut, userAnswer, timeSpent) {
    var q = state.play.questions[state.play.currentIndex];
    state.play.history.push({
      question: q,
      userAnswer: userAnswer,
      isCorrect: isCorrect,
      timedOut: timedOut,
      timeSpent: timeSpent
    });

    state.play.isTransitioning = true;
    $('answer-input').disabled = true;

    if (state.play.rafId !== null) {
      cancelAnimationFrame(state.play.rafId);
      state.play.rafId = null;
    }

    updatePlayHud();

    if (isCorrect) {
      window.SoundFX.correct();
      showScreenFlash(true, 'Benar!', q.text + ' = ' + formatID(q.answer));
    } else if (timedOut) {
      window.SoundFX.wrong();
      showScreenFlash(false, 'Waktu Habis!', 'Jawaban benar: ' + formatID(q.answer));
    } else {
      window.SoundFX.wrong();
      showScreenFlash(false, 'Salah!', 'Jawaban benar: ' + formatID(q.answer));
    }

    var delay = isCorrect ? 420 : 760;
    state.play.transitionTimerId = setTimeout(function () {
      $('screen-flash').classList.add('hidden');
      state.play.currentIndex++;
      if (state.play.currentIndex >= state.play.questions.length) {
        finishSession();
      } else {
        loadCurrentQuestion();
      }
    }, delay);
  }

  function handleAnswerSubmit() {
    if (state.view !== 'play' || state.play.isTransitioning) return;

    var input = $('answer-input');
    var raw = input.value.trim();
    if (raw === '') {
      input.classList.remove('is-shake');
      // Force reflow so shake animation retriggers
      void input.offsetWidth;
      input.classList.add('is-shake');
      input.focus();
      return;
    }

    var userNum = parseInt(raw, 10);
    var q = state.play.questions[state.play.currentIndex];
    var timeSpent = Math.min(state.play.timeLimitUsed, (performance.now() - state.play.questionStartTime) / 1000);
    var isCorrect = userNum === q.answer;

    recordAndAdvance(isCorrect, false, userNum, Math.max(0.1, timeSpent));
  }

  function handleTimeout() {
    if (state.view !== 'play' || state.play.isTransitioning) return;
    $('timer-bar-fill').style.width = '0%';
    $('timer-seconds').textContent = '0,0 dtk';
    recordAndAdvance(false, true, null, state.play.timeLimitUsed);
  }

  // ==========================================================
  // RESULTS & STATISTICS
  // ==========================================================

  function finishSession() {
    stopPlayTimers();
    window.SoundFX.finish();
    state.results.chartMode = 'status';
    state.results.filter = 'all';

    renderResults();
    showView('results');

    // Render chart after view is visible so container width is measured accurately
    setTimeout(function () {
      window.ResultChart.render(
        $('results-chart-container'),
        $('chart-tooltip'),
        state.play.history,
        state.results.chartMode,
        state.play.timeLimitUsed
      );
    }, 30);
  }

  function renderResults() {
    var history = state.play.history;
    var total = history.length;
    var correct = 0;
    var wrong = 0;
    var sumTime = 0;

    for (var i = 0; i < total; i++) {
      if (history[i].isCorrect) correct++;
      else wrong++;
      sumTime += history[i].timeSpent;
    }

    var accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    var avgTime = total > 0 ? sumTime / total : 0;

    $('stat-correct-val').textContent = String(correct);
    $('stat-wrong-val').textContent = String(wrong);
    $('stat-accuracy-val').textContent = accuracy + '%';
    $('stat-avgtime-val').textContent = formatSec(avgTime);

    var title = 'Tetap Semangat!';
    var subtitle = 'Latihan sedikit lagi pasti makin lancar dan cepat.';
    var badge = 'Selesai!';

    if (accuracy === 100) {
      badge = 'Sempurna 100%!';
      title = 'Luar biasa sekali!';
      subtitle = 'Semua ' + total + ' soal berhasil kamu jawab dengan benar.';
    } else if (accuracy >= 80) {
      badge = 'Hebat!';
      title = 'Kerja yang sangat bagus!';
      subtitle = 'Tinggal sedikit lagi untuk mencapai nilai sempurna.';
    } else if (accuracy >= 50) {
      badge = 'Lumayan!';
      title = 'Sudah cukup baik!';
      subtitle = 'Coba perhatikan soal yang salah pada diagram di bawah.';
    }

    $('results-badge').textContent = badge;
    $('results-title').textContent = title;
    $('results-subtitle').textContent = subtitle;

    $('chart-all-correct-note').classList.toggle('hidden', wrong > 0);
    $('btn-retry-wrong').classList.toggle('hidden', wrong === 0);

    // Sync segmented controls
    var modeBtns = document.querySelectorAll('[data-chart-mode]');
    for (var m = 0; m < modeBtns.length; m++) {
      var isActive = modeBtns[m].getAttribute('data-chart-mode') === state.results.chartMode;
      modeBtns[m].classList.toggle('is-active', isActive);
      modeBtns[m].setAttribute('aria-selected', isActive ? 'true' : 'false');
    }

    var filterBtns = document.querySelectorAll('[data-filter]');
    for (var f = 0; f < filterBtns.length; f++) {
      var isFActive = filterBtns[f].getAttribute('data-filter') === state.results.filter;
      filterBtns[f].classList.toggle('is-active', isFActive);
      filterBtns[f].setAttribute('aria-selected', isFActive ? 'true' : 'false');
    }

    renderBreakdownTable();
  }

  function renderBreakdownTable() {
    var tbody = $('breakdown-tbody');
    tbody.innerHTML = '';
    var history = state.play.history;
    var onlyWrong = state.results.filter === 'wrong';
    var shown = 0;

    for (var i = 0; i < history.length; i++) {
      var item = history[i];
      if (onlyWrong && item.isCorrect) continue;
      shown++;

      var tr = document.createElement('tr');
      if (!item.isCorrect) tr.className = 'row-wrong';

      var badgeHtml;
      if (item.isCorrect) {
        badgeHtml = '<span class="status-badge status-correct">✓ Benar</span>';
      } else if (item.timedOut) {
        badgeHtml = '<span class="status-badge status-timeout">⏱ Waktu Habis</span>';
      } else {
        badgeHtml = '<span class="status-badge status-wrong">✕ Salah</span>';
      }

      var userText = item.timedOut ? '—' : formatID(item.userAnswer);

      tr.innerHTML =
        '<td class="tabular">' + (i + 1) + '</td>' +
        '<td class="tabular"><strong>' + item.question.text + '</strong></td>' +
        '<td class="tabular">' + userText + '</td>' +
        '<td class="tabular"><strong>' + formatID(item.question.answer) + '</strong></td>' +
        '<td class="tabular">' + formatSec(item.timeSpent) + '</td>' +
        '<td>' + badgeHtml + '</td>';

      tbody.appendChild(tr);
    }

    $('breakdown-empty').classList.toggle('hidden', shown > 0);
  }

  // ==========================================================
  // EVENT WIRING
  // ==========================================================

  function bindEvents() {
    // Header & Home navigation
    $('btn-brand-home').addEventListener('click', function () {
      window.SoundFX.click();
      showView('home');
    });

    $('btn-header-home').addEventListener('click', function () {
      window.SoundFX.click();
      showView('home');
    });

    $('btn-sound-toggle').addEventListener('click', function () {
      window.SoundFX.toggleMute();
      syncSoundButton();
    });

    $('btn-go-data').addEventListener('click', function () {
      window.SoundFX.click();
      showView('data');
    });

    $('btn-go-test').addEventListener('click', function () {
      window.SoundFX.click();
      showView('setup');
    });

    var backBtns = document.querySelectorAll('[data-nav]');
    for (var i = 0; i < backBtns.length; i++) {
      backBtns[i].addEventListener('click', function () {
        window.SoundFX.click();
        showView(this.getAttribute('data-nav'));
      });
    }

    // Kumpulan Data lookup form
    $('custom-table-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var raw = $('input-custom-table').value.trim();
      var err = $('lookup-error');
      var n = Math.floor(Number(raw));
      if (!raw || !Number.isFinite(n) || n < 1 || n > 999999) {
        err.textContent = 'Masukkan angka bulat antara 1 sampai 999.999.';
        err.classList.remove('hidden');
        return;
      }
      err.classList.add('hidden');
      window.SoundFX.click();
      openTableModal(n);
    });

    var chipBtns = document.querySelectorAll('[data-open-table]');
    for (var c = 0; c < chipBtns.length; c++) {
      chipBtns[c].addEventListener('click', function () {
        var n = parseInt(this.getAttribute('data-open-table'), 10);
        $('input-custom-table').value = String(n);
        $('lookup-error').classList.add('hidden');
        window.SoundFX.click();
        openTableModal(n);
      });
    }

    // Modal controls
    $('btn-modal-close').addEventListener('click', closeTableModal);
    $('btn-modal-close-footer').addEventListener('click', closeTableModal);
    $('modal-table').addEventListener('click', function (ev) {
      if (ev.target === this) closeTableModal();
    });
    $('btn-modal-prev').addEventListener('click', function () {
      if (state.modalNumber > 1) {
        window.SoundFX.click();
        openTableModal(state.modalNumber - 1);
      }
    });
    $('btn-modal-next').addEventListener('click', function () {
      if (state.modalNumber < 999999) {
        window.SoundFX.click();
        openTableModal(state.modalNumber + 1);
      }
    });
    $('btn-modal-practice').addEventListener('click', function () {
      var n = state.modalNumber;
      closeTableModal();
      setGameType('perkalian');
      if (n > 10 && state.setup.customNumbers.indexOf(n) === -1) {
        state.setup.customNumbers.push(n);
      }
      state.setup.selectedNumbers = [n];
      renderNumberTiles(n);
      showView('setup');
      window.SoundFX.click();
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('modal-table').classList.contains('hidden')) {
        closeTableModal();
      }
    });

    // Setup: game type cards
    var gameCards = document.querySelectorAll('#game-type-grid .game-card');
    for (var g = 0; g < gameCards.length; g++) {
      gameCards[g].addEventListener('click', function () {
        window.SoundFX.click();
        setGameType(this.getAttribute('data-game'));
      });
    }

    // Setup: quick selection buttons
    $('btn-select-1-5').addEventListener('click', function () {
      window.SoundFX.click();
      state.setup.selectedNumbers = [1, 2, 3, 4, 5];
      clearSetupError();
      renderNumberTiles();
    });
    $('btn-select-1-10').addEventListener('click', function () {
      window.SoundFX.click();
      state.setup.selectedNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      clearSetupError();
      renderNumberTiles();
    });
    $('btn-clear-selection').addEventListener('click', function () {
      window.SoundFX.click();
      state.setup.selectedNumbers = [];
      renderNumberTiles();
    });

    // Setup: add custom box
    $('add-custom-tile-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var input = $('input-custom-tile');
      if (addCustomTile(input.value.trim())) {
        input.value = '';
        input.focus();
      }
    });

    // Setup: range picker
    var rangeBtns = document.querySelectorAll('#range-tiles-grid .range-tile');
    for (var r = 0; r < rangeBtns.length; r++) {
      rangeBtns[r].addEventListener('click', function () {
        window.SoundFX.click();
        syncRangeUI(parseInt(this.getAttribute('data-range'), 10));
      });
    }
    $('input-custom-range').addEventListener('input', function () {
      var val = parseInt(this.value, 10);
      if (Number.isFinite(val)) {
        syncRangeUI(val);
      }
    });

    // Setup: time presets & custom input
    var timeBtns = document.querySelectorAll('#time-preset-row .preset-pill');
    for (var t = 0; t < timeBtns.length; t++) {
      timeBtns[t].addEventListener('click', function () {
        window.SoundFX.click();
        syncTimeUI(parseInt(this.getAttribute('data-time'), 10));
      });
    }
    $('input-custom-time').addEventListener('input', function () {
      var val = parseInt(this.value, 10);
      if (Number.isFinite(val)) {
        state.setup.timeLimit = val;
        var btns = document.querySelectorAll('#time-preset-row .preset-pill');
        for (var i = 0; i < btns.length; i++) {
          btns[i].classList.toggle('is-active', parseInt(btns[i].getAttribute('data-time'), 10) === val);
        }
      }
    });

    // Setup: count presets & custom input
    var countBtns = document.querySelectorAll('#count-preset-row .preset-pill');
    for (var cnt = 0; cnt < countBtns.length; cnt++) {
      countBtns[cnt].addEventListener('click', function () {
        window.SoundFX.click();
        syncCountUI(parseInt(this.getAttribute('data-count'), 10));
      });
    }
    $('input-custom-count').addEventListener('input', function () {
      var val = parseInt(this.value, 10);
      if (Number.isFinite(val)) {
        state.setup.questionCount = val;
        var btns = document.querySelectorAll('#count-preset-row .preset-pill');
        for (var i = 0; i < btns.length; i++) {
          btns[i].classList.toggle('is-active', parseInt(btns[i].getAttribute('data-count'), 10) === val);
        }
      }
    });

    // Start game
    $('btn-start-game').addEventListener('click', function () {
      window.SoundFX.click();
      startConfiguredGame();
    });

    // Gameplay: numeric filter & submit via Enter / button
    $('answer-input').addEventListener('input', function () {
      var cleaned = this.value.replace(/[^0-9]/g, '');
      if (cleaned !== this.value) {
        this.value = cleaned;
      }
    });

    $('answer-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      handleAnswerSubmit();
    });

    // Built-in mobile numeric keypad
    var keypadBtns = document.querySelectorAll('#mobile-keypad .keypad-btn');
    for (var kp = 0; kp < keypadBtns.length; kp++) {
      keypadBtns[kp].addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        if (state.view !== 'play' || state.play.isTransitioning) return;
        var key = this.getAttribute('data-key');
        var input = $('answer-input');
        if (key === 'submit') {
          handleAnswerSubmit();
        } else if (key === 'backspace') {
          if (input.value.length > 0) {
            input.value = input.value.slice(0, -1);
            window.SoundFX.click();
          }
        } else if (/^[0-9]$/.test(key)) {
          if (input.value.length < 9) {
            input.value += key;
            window.SoundFX.click();
          }
        }
      });
    }

    // Physical/Bluetooth keyboard support while mobile keypad readOnly mode is active
    document.addEventListener('keydown', function (ev) {
      if (state.view !== 'play' || state.play.isTransitioning) return;
      var input = $('answer-input');
      if (!input.readOnly) return;
      if (!$('modal-table').classList.contains('hidden')) return;
      if (ev.key >= '0' && ev.key <= '9') {
        if (input.value.length < 9) {
          input.value += ev.key;
          window.SoundFX.click();
        }
      } else if (ev.key === 'Backspace') {
        if (input.value.length > 0) {
          input.value = input.value.slice(0, -1);
          window.SoundFX.click();
        }
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        handleAnswerSubmit();
      }
    });

    $('btn-exit-game').addEventListener('click', function () {
      window.SoundFX.click();
      stopPlayTimers();
      showView('setup');
    });

    // Results: chart mode toggle
    var chartModeBtns = document.querySelectorAll('[data-chart-mode]');
    for (var cm = 0; cm < chartModeBtns.length; cm++) {
      chartModeBtns[cm].addEventListener('click', function () {
        var mode = this.getAttribute('data-chart-mode');
        state.results.chartMode = mode;
        for (var k = 0; k < chartModeBtns.length; k++) {
          var active = chartModeBtns[k].getAttribute('data-chart-mode') === mode;
          chartModeBtns[k].classList.toggle('is-active', active);
          chartModeBtns[k].setAttribute('aria-selected', active ? 'true' : 'false');
        }
        window.ResultChart.render(
          $('results-chart-container'),
          $('chart-tooltip'),
          state.play.history,
          mode,
          state.play.timeLimitUsed
        );
      });
    }

    // Results: breakdown filter toggle
    var filterBtns = document.querySelectorAll('[data-filter]');
    for (var fb = 0; fb < filterBtns.length; fb++) {
      filterBtns[fb].addEventListener('click', function () {
        var flt = this.getAttribute('data-filter');
        state.results.filter = flt;
        for (var k = 0; k < filterBtns.length; k++) {
          var active = filterBtns[k].getAttribute('data-filter') === flt;
          filterBtns[k].classList.toggle('is-active', active);
          filterBtns[k].setAttribute('aria-selected', active ? 'true' : 'false');
        }
        renderBreakdownTable();
      });
    }

    // Results: actions
    $('btn-retry-wrong').addEventListener('click', function () {
      window.SoundFX.click();
      var missed = state.play.history
        .filter(function (h) { return !h.isCorrect; })
        .map(function (h) { return h.question; });
      if (missed.length > 0) {
        beginSession(window.QuestionGen.shuffle(missed), state.play.timeLimitUsed, state.play.gameTypeUsed);
      }
    });

    $('btn-play-again').addEventListener('click', function () {
      window.SoundFX.click();
      startConfiguredGame();
    });

    $('btn-edit-setup').addEventListener('click', function () {
      window.SoundFX.click();
      showView('setup');
    });

    $('btn-results-home').addEventListener('click', function () {
      window.SoundFX.click();
      showView('home');
    });

    // Re-render chart cleanly on resize while in results view
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      syncMobileKeypadMode();
      if (state.view !== 'results') return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        window.ResultChart.render(
          $('results-chart-container'),
          $('chart-tooltip'),
          state.play.history,
          state.results.chartMode,
          state.play.timeLimitUsed
        );
      }, 150);
    });
  }

  // Native Android back-button handler
  window.handleAndroidBack = function () {
    if (!$('modal-table').classList.contains('hidden')) {
      closeTableModal();
      return true;
    }
    if (state.view === 'play' || state.view === 'results') {
      stopPlayTimers();
      showView('setup');
      return true;
    }
    if (state.view === 'setup' || state.view === 'data') {
      showView('home');
      return true;
    }
    return false;
  };

  function init() {
    syncMobileKeypadMode();
    syncSoundButton();
    renderDataGrid();
    renderNumberTiles();
    setGameType('perkalian');
    syncRangeUI(20);
    syncTimeUI(10);
    syncCountUI(10);
    bindEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
