import { months as labels, sales, revenue } from './sales-data.js';
import Chart from 'chart.js/auto';
import { formatNumber, formatCurrency } from '../main.js';

// Dashboard module loaded

// Dashboard initialization - run immediately and on DOM ready
function initializeDashboard() {
  // Initialize dashboard components

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    Chart.defaults.animation = false;
  // Read the active palette when drawing axes and legend text.
  function syncChartColors() {
    Chart.defaults.color = getComputedStyle(document.body).color;
    for (const chart of Object.values(Chart.instances)) chart.update('none');
  }
  syncChartColors();
  const observer = new MutationObserver(syncChartColors);
  observer.observe(document.documentElement, { attributeFilter: ['data-bs-theme'] });
  initializeSalesChart();
  initializeTrafficChart();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) initializeCounters();
}

// Run now if DOM is already loaded, otherwise wait
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeDashboard);
} else {
  initializeDashboard();
}

// Initialize sales chart
function initializeSalesChart() {
  const ctx = document.getElementById('sales-chart');
  if (!ctx) {
    // Sales chart element not found
    return;
  }
  // Initialize sales chart

  // Destroy existing chart if it exists
  const existingChart = Chart.getChart(ctx);
  if (existingChart) {
    // Destroy existing chart
    existingChart.destroy();
  }

  const chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Sales',
          data: sales,
          borderColor: '#03a9f3',
          backgroundColor: 'rgba(3, 169, 243, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: true,
        },
        {
          label: 'Revenue',
          data: revenue,
          borderColor: '#00c292',
          backgroundColor: 'rgba(0, 194, 146, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: true,
        },
      ],
    },
    options: {
      onClick(_event, points) {
        if (!points.length) return;
        const point = months.length - Number(period.value) + points[0].index;
        location.assign(
          `index.html?${new URLSearchParams({ tool: 'report', scope: period.value, point })}`
        );
      },
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            padding: 20,
            usePointStyle: true,
          },
        },
        tooltip: {
          mode: 'index',
          intersect: false,
          callbacks: {
            label(context) {
              let label = context.dataset.label || '';
              if (label) {
                label += ': ';
              }
              label += formatCurrency(context.parsed.y);
              return label;
            },
          },
        },
      },
      scales: {
        x: {
          grid: {
            display: false,
          },
        },
        y: {
          beginAtZero: true,
          ticks: {
            callback(value) {
              return formatCurrency(value);
            },
          },
        },
      },
      interaction: {
        mode: 'nearest',
        axis: 'x',
        intersect: false,
      },
    },
  });

  const period = document.getElementById('sales-period');
  const summary = document.getElementById('sales-summary');
  if (!period || !summary) return;
  const months = [...chart.data.labels];
  const series = chart.data.datasets.map(item => [...item.data]);

  const requested = new URLSearchParams(location.search);
  let monthIndex = Number(requested.get('month')) - 1;
  if (!Number.isInteger(monthIndex) || monthIndex >= months.length || monthIndex < 0)
    monthIndex = -1;
  function updatePeriod() {
    const count = Number(period.value);
    const lang = document.documentElement.lang;
    const date = new Intl.DateTimeFormat(lang, { month: 'short' });
    const labels = months
      .map((month, i) => (lang === 'en' ? month : date.format(new Date(2026, i, 1))))
      .slice(-count);
    const names = {
      en: ['Sales', 'Revenue'],
      es: ['Ventas', 'Ingresos'],
      ar: ['المبيعات', 'الإيرادات'],
    };
    const currency = new Intl.NumberFormat(lang, { style: 'currency', currency: 'USD' });
    chart.data.labels = labels;
    const totals = chart.data.datasets.map((item, index) => {
      item.label = (names[lang] || names.en)[index];
      item.data = series[index].slice(-count);
      return `${item.label} ${currency.format(item.data.reduce((sum, amount) => sum + amount, 0))}`;
    });
    summary.textContent = [`${labels[0]}–${labels.at(-1)}`, ...totals].join(' · ');
    if (monthIndex >= 0) {
      const index = monthIndex - months.length + count;
      chart.setActiveElements(series.map((_, datasetIndex) => ({ datasetIndex, index })));
      summary.textContent = [
        labels[index],
        ...series.map(
          (values, i) => `${chart.data.datasets[i].label} ${currency.format(values[monthIndex])}`
        ),
      ].join(' · ');
    }
    chart.update();
  }

  const periodKey = 'elaadmin.sales-period.v1';
  const rows = months.map((month, i) => ({ month, sales: series[0][i], revenue: series[1][i] }));
  function publish() {
    try {
      localStorage.setItem(periodKey, period.value);
      localStorage.setItem('elaadmin.dashboard.v1', JSON.stringify({ filter: period.value, rows }));
    } catch {
      // The report and CSV export also work without storage.
    }
  }

  function restore() {
    try {
      const value = localStorage.getItem(periodKey);
      period.value = ['12', '6', '3'].includes(value) ? value : '12';
    } catch {
      // Use the current selection.
    }
    if (monthIndex >= 0) period.value = '12';
    updatePeriod();
  }

  window.addEventListener('legacychange', updatePeriod);
  period.addEventListener('change', () => {
    monthIndex = -1;
    chart.setActiveElements([]);
    updatePeriod();
    publish();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  });
  window.addEventListener('storage', event => {
    if (event.key === periodKey || event.key === null) restore();
  });
  restore();
  if (monthIndex < 0) publish();
  period.disabled = false;
  const target =
    monthIndex >= 0 ? summary : document.getElementById(`product-${requested.get('product')}`);
  if (target) {
    target.tabIndex = -1;
    const highlight = monthIndex >= 0 ? 'fw-bold' : 'table-active';
    target.classList.add(highlight);
    target.addEventListener('blur', () => target.classList.remove(highlight), { once: true });
    requestAnimationFrame(() => {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
    });
  }
  document.getElementById('sales-download')?.addEventListener('click', () => {
    const { labels, datasets } = chart.data;
    const rows = labels.map((month, i) => [month, ...datasets.map(item => item.data[i])]);
    rows.unshift([
      { es: 'Mes', ar: 'الشهر' }[document.documentElement.lang] || 'Month',
      ...datasets.map(item => item.label),
    ]);
    const csv = rows.map(row => row.join(',')).join('\r\n');
    const href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = href;
    link.download = `sales-${period.value}-months.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  });
}

// Initialize traffic chart
function initializeTrafficChart() {
  const ctx = document.getElementById('doughnut-chart');
  if (!ctx) {
    // Traffic chart element not found
    return;
  }
  // Initialize traffic chart

  // Destroy existing chart if it exists
  const existingChart = Chart.getChart(ctx);
  if (existingChart) {
    // Destroy existing chart
    existingChart.destroy();
  }

  const chart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Direct', 'Social', 'Referral', 'Organic', 'Email'],
      datasets: [
        {
          data: [35, 25, 20, 15, 5],
          backgroundColor: ['#03a9f3', '#00c292', '#fb9678', '#ab8ce4', '#66bb6a'],
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label(context) {
              return `${context.label}: ${context.parsed}%`;
            },
          },
        },
      },
      cutout: '70%',
    },
  });

  const legend = document.getElementById('traffic-legend');
  if (!legend) return;
  const channels = chart.data.datasets[0];
  const items = chart.data.labels.map((name, i) => {
    const item = document.createElement('span');
    item.className = 'legend-item';
    const swatch = document.createElement('span');
    swatch.className = 'legend-color';
    swatch.style.backgroundColor = channels.backgroundColor[i];
    item.append(swatch, `${name} ${channels.data[i]}%`);
    return item;
  });
  legend.replaceChildren(...items);
}

// Initialize animated counters
function initializeCounters() {
  const counters = document.querySelectorAll('.stat-value');

  const observerOptions = {
    threshold: 0.5,
    rootMargin: '0px',
  };

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  counters.forEach(counter => {
    observer.observe(counter);
  });
}

// Animate counter
function animateCounter(element) {
  const text = element.innerText;
  const isPercentage = text.includes('%');
  const isCurrency = text.includes('$');

  // Extract number from text
  const target = parseFloat(text.replace(/[^0-9.]/g, ''));
  if (isNaN(target)) return;

  const duration = 2000;
  const increment = target / (duration / 16);
  let current = 0;

  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }

    const displayValue = isPercentage ? current : Math.floor(current);
    if (isPercentage) {
      element.innerText = `${displayValue.toFixed(1)}%`;
    } else if (isCurrency) {
      element.innerText = formatCurrency(displayValue);
    } else {
      element.innerText = formatNumber(displayValue);
    }
  }, 16);
}
