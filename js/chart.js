(function () {
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function createEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return el;
  }

  function formatSec(val) {
    return val.toFixed(1).replace('.', ',') + ' dtk';
  }

  function showTooltip(tooltipEl, item, index, anchorRect) {
    var statusLabel = item.isCorrect
      ? '<span class="tooltip-status-correct">✓ Benar</span>'
      : item.timedOut
        ? '<span class="tooltip-status-wrong">⏱ Waktu Habis</span>'
        : '<span class="tooltip-status-wrong">✕ Salah</span>';

    var userAnsText = item.timedOut
      ? 'Tidak sempat menjawab'
      : String(item.userAnswer).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    var rightAnsText = String(item.question.answer).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    tooltipEl.innerHTML =
      '<div class="tooltip-title">Soal #' + (index + 1) + ': ' + item.question.text + ' = ' + rightAnsText + '</div>' +
      '<div>Jawabanmu: <strong>' + userAnsText + '</strong></div>' +
      '<div>Waktu: <strong>' + formatSec(item.timeSpent) + '</strong></div>' +
      '<div>' + statusLabel + '</div>';

    tooltipEl.classList.remove('hidden');

    var ttRect = tooltipEl.getBoundingClientRect();
    var left = anchorRect.left + anchorRect.width / 2 - ttRect.width / 2;
    var top = anchorRect.top - ttRect.height - 12;

    if (left < 10) left = 10;
    if (left + ttRect.width > window.innerWidth - 10) {
      left = window.innerWidth - ttRect.width - 10;
    }
    if (top < 10) {
      top = anchorRect.bottom + 12;
    }

    tooltipEl.style.left = left + 'px';
    tooltipEl.style.top = top + 'px';
  }

  function hideTooltip(tooltipEl) {
    tooltipEl.classList.add('hidden');
  }

  function render(containerEl, tooltipEl, history, mode, timeLimit) {
    containerEl.innerHTML = '';
    hideTooltip(tooltipEl);

    if (!history || history.length === 0) return;

    var count = history.length;
    var containerWidth = containerEl.parentElement ? containerEl.parentElement.clientWidth : 640;
    var minPerPoint = 72;
    var padLeft = 64;
    var padRight = 32;
    var padTop = 30;
    var padBottom = 86;

    var computedWidth = Math.max(containerWidth, padLeft + padRight + Math.max(1, count - 1) * minPerPoint + 40);
    var plotW = computedWidth - padLeft - padRight;
    var plotH = mode === 'time' ? 175 : 138;
    var svgH = padTop + plotH + padBottom;

    var svg = createEl('svg', {
      viewBox: '0 0 ' + computedWidth + ' ' + svgH,
      width: computedWidth,
      height: svgH,
      class: 'chart-svg',
      role: 'img',
      'aria-label': 'Diagram garis hasil soal'
    });

    // Subtle background area for plot
    svg.appendChild(createEl('rect', {
      x: padLeft,
      y: padTop,
      width: plotW,
      height: plotH,
      rx: 12,
      fill: '#FAF8F3',
      stroke: '#EAE2D0',
      'stroke-width': 1.5
    }));

    var yLimit = Math.max(1, Number(timeLimit) || 10);

    function getX(i) {
      if (count === 1) return padLeft + plotW / 2;
      return padLeft + (i / (count - 1)) * plotW;
    }

    function getY(item) {
      if (mode === 'time') {
        var clamped = Math.max(0, Math.min(yLimit, item.timeSpent));
        var usableH = plotH - 28;
        return padTop + 14 + usableH * (1 - clamped / yLimit);
      }
      // Status mode: Top = Benar, Bottom = Salah
      return item.isCorrect ? padTop + 34 : padTop + plotH - 34;
    }

    // Horizontal grid & Y labels
    if (mode === 'status') {
      var yCorrect = padTop + 34;
      var yWrong = padTop + plotH - 34;

      svg.appendChild(createEl('line', {
        x1: padLeft, y1: yCorrect, x2: padLeft + plotW, y2: yCorrect,
        stroke: '#BFE4CE', 'stroke-width': 1.5, 'stroke-dasharray': '5 5'
      }));
      svg.appendChild(createEl('line', {
        x1: padLeft, y1: yWrong, x2: padLeft + plotW, y2: yWrong,
        stroke: '#F2C0C0', 'stroke-width': 1.5, 'stroke-dasharray': '5 5'
      }));

      var lblOk = createEl('text', {
        x: padLeft - 12, y: yCorrect + 5,
        'text-anchor': 'end',
        fill: '#217A44',
        'font-size': 12.5,
        'font-weight': 800
      });
      lblOk.textContent = 'Benar';
      svg.appendChild(lblOk);

      var lblNo = createEl('text', {
        x: padLeft - 12, y: yWrong + 5,
        'text-anchor': 'end',
        fill: '#B93131',
        'font-size': 12.5,
        'font-weight': 800
      });
      lblNo.textContent = 'Salah';
      svg.appendChild(lblNo);
    } else {
      var steps = [0, 0.5, 1];
      for (var s = 0; s < steps.length; s++) {
        var frac = steps[s];
        var val = yLimit * frac;
        var yy = padTop + 14 + (plotH - 28) * (1 - frac);
        svg.appendChild(createEl('line', {
          x1: padLeft, y1: yy, x2: padLeft + plotW, y2: yy,
          stroke: frac === 1 ? '#F2C0C0' : '#E3DBCA',
          'stroke-width': 1.4,
          'stroke-dasharray': frac === 0 ? 'none' : '5 5'
        }));
        var lbl = createEl('text', {
          x: padLeft - 10, y: yy + 4,
          'text-anchor': 'end',
          fill: frac === 1 ? '#B93131' : '#5C6773',
          'font-size': 11.5,
          'font-weight': 700
        });
        lbl.textContent = (val % 1 === 0 ? val : val.toFixed(1).replace('.', ',')) + 's';
        svg.appendChild(lbl);
      }
    }

    // Build path coordinates
    var points = [];
    for (var i = 0; i < count; i++) {
      points.push({ x: getX(i), y: getY(history[i]), item: history[i], idx: i });
    }

    // Soft area fill beneath line
    if (points.length > 1) {
      var baseY = padTop + plotH;
      var areaD = 'M ' + points[0].x + ' ' + baseY;
      for (var a = 0; a < points.length; a++) {
        areaD += ' L ' + points[a].x + ' ' + points[a].y;
      }
      areaD += ' L ' + points[points.length - 1].x + ' ' + baseY + ' Z';
      svg.appendChild(createEl('path', {
        d: areaD,
        fill: mode === 'status' ? 'rgba(46, 158, 91, 0.08)' : 'rgba(29, 122, 133, 0.1)'
      }));

      // Main line connecting points
      var lineD = 'M ' + points[0].x + ' ' + points[0].y;
      for (var p = 1; p < points.length; p++) {
        lineD += ' L ' + points[p].x + ' ' + points[p].y;
      }
      svg.appendChild(createEl('path', {
        d: lineD,
        fill: 'none',
        stroke: mode === 'status' ? '#2E4052' : '#1D7A85',
        'stroke-width': 3,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }));
    }

    // Bottom axis guide + wrong question pills + dots
    for (var k = 0; k < points.length; k++) {
      var pt = points[k];
      var isOk = pt.item.isCorrect;

      // Subtle vertical drop guide for wrong questions to tie dot -> bottom label
      if (!isOk) {
        svg.appendChild(createEl('line', {
          x1: pt.x, y1: pt.y + 8, x2: pt.x, y2: padTop + plotH + 14,
          stroke: '#F2B8B8',
          'stroke-width': 1.5,
          'stroke-dasharray': '3 3'
        }));
      }

      // Bottom X-axis question number
      var numText = createEl('text', {
        x: pt.x,
        y: padTop + plotH + 22,
        'text-anchor': 'middle',
        fill: isOk ? '#7B8794' : '#B93131',
        'font-size': 11.5,
        'font-weight': 800
      });
      numText.textContent = '#' + (k + 1);
      svg.appendChild(numText);

      // Bottom label: highlight WRONG questions in crisp red pill!
      if (!isOk) {
        var expr = pt.item.question.shortText;
        var pillW = Math.max(46, expr.length * 7.8 + 14);
        var pillH = 24;
        var pillY = padTop + plotH + 32;

        svg.appendChild(createEl('rect', {
          x: pt.x - pillW / 2,
          y: pillY,
          width: pillW,
          height: pillH,
          rx: 8,
          fill: '#FDECEC',
          stroke: '#DF4646',
          'stroke-width': 1.6
        }));

        var exprText = createEl('text', {
          x: pt.x,
          y: pillY + 16,
          'text-anchor': 'middle',
          fill: '#B93131',
          'font-size': 11.5,
          'font-weight': 800
        });
        exprText.textContent = expr;
        svg.appendChild(exprText);

        var subLabel = createEl('text', {
          x: pt.x,
          y: pillY + 38,
          'text-anchor': 'middle',
          fill: '#DF4646',
          'font-size': 10,
          'font-weight': 700
        });
        subLabel.textContent = pt.item.timedOut ? 'Habis' : 'Salah';
        svg.appendChild(subLabel);
      } else {
        var okExpr = createEl('text', {
          x: pt.x,
          y: padTop + plotH + 46,
          'text-anchor': 'middle',
          fill: '#8E9AA6',
          'font-size': 10.5,
          'font-weight': 600
        });
        okExpr.textContent = pt.item.question.shortText;
        svg.appendChild(okExpr);
      }

      // Data point circle
      var dot = createEl('circle', {
        cx: pt.x,
        cy: pt.y,
        r: isOk ? 7.5 : 8.5,
        fill: isOk ? '#2E9E5B' : '#DF4646',
        stroke: '#FFFFFF',
        'stroke-width': 2.8,
        class: 'chart-point',
        tabindex: '0',
        'aria-label': 'Soal ' + (k + 1) + ': ' + pt.item.question.text + (isOk ? ' Benar' : ' Salah')
      });

      (function (item, idx, circleEl) {
        circleEl.addEventListener('mouseenter', function () {
          circleEl.setAttribute('r', '10.5');
          showTooltip(tooltipEl, item, idx, circleEl.getBoundingClientRect());
        });
        circleEl.addEventListener('mouseleave', function () {
          circleEl.setAttribute('r', item.isCorrect ? '7.5' : '8.5');
          hideTooltip(tooltipEl);
        });
        circleEl.addEventListener('focus', function () {
          circleEl.setAttribute('r', '10.5');
          showTooltip(tooltipEl, item, idx, circleEl.getBoundingClientRect());
        });
        circleEl.addEventListener('blur', function () {
          circleEl.setAttribute('r', item.isCorrect ? '7.5' : '8.5');
          hideTooltip(tooltipEl);
        });
        circleEl.addEventListener('click', function (ev) {
          ev.stopPropagation();
          showTooltip(tooltipEl, item, idx, circleEl.getBoundingClientRect());
        });
      })(pt.item, pt.idx, dot);

      svg.appendChild(dot);
    }

    containerEl.appendChild(svg);
  }

  document.addEventListener('click', function () {
    var tt = document.getElementById('chart-tooltip');
    if (tt) tt.classList.add('hidden');
  });

  window.ResultChart = {
    render: render
  };
})();
