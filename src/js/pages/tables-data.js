const t = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en;
function element(type, classes, parent, text) {
  const node = document.createElement(type);
  node.className = classes;
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}

// Keep the original cells and their listeners intact, including off-page rows.
export function enableSorting(table, update) {
  const rows = Array.from(table.tBodies[0].rows);
  const headers = Array.from(table.tHead.rows[0].cells);
  const natural = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  headers.forEach((header, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bg-transparent text-reset p-0 border-0 text-uppercase fw-semibold';
    button.append(...header.childNodes);
    const icon = element('i', 'fa fa-sort ms-1', button);
    header.append(button);
    button.onclick = () => {
      const asc = header.getAttribute('aria-sort') !== 'ascending';
      for (const h of headers) {
        h.removeAttribute('aria-sort');
        h.querySelector('button i:last-child').className = 'fa fa-sort ms-1';
      }
      header.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
      icon.className = asc ? 'fa fa-sort-up ms-1' : 'fa fa-sort-down ms-1';
      const value = row => row.cells[index].textContent.trim().replace(/[$,]/g, '');
      rows.sort((a, b) => (asc ? 1 : -1) * natural.compare(value(a), value(b)));
      update(rows);
    };
  });
  return rows;
}

function download(table, rows) {
  const line = row =>
    Array.from(row.cells, cell => {
      const value = cell.textContent
        .trim()
        .replace(/^[=+\-@]/, "'$&")
        .replace(/"/g, '""');
      return `"${value}"`;
    }).join(',');
  const data = [...table.tHead.rows, ...rows].map(line).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
  link.download = 'products.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function enhance(table) {
  const wrapper = document.createElement('div');
  wrapper.className = 'datatable-wrapper';
  table.before(wrapper);
  const controls = element(
    'div',
    'd-flex flex-wrap gap-2 justify-content-between align-items-center mb-3',
    wrapper
  );
  const count = element('select', 'form-select form-select-sm w-auto', controls);
  for (const size of [5, 10, 25, 50]) count.add(new Option(String(size), String(size)));
  count.value = table.id === 'exportTable' ? '5' : '10';
  const search = element('input', 'form-control form-control-sm', controls);
  search.type = 'search';
  search.style.maxWidth = '15rem';
  const scroller = element('div', 'table-responsive', wrapper);
  scroller.append(table);
  const footer = element(
    'div',
    'd-flex flex-wrap gap-2 justify-content-between align-items-center mt-3',
    wrapper
  );
  const status = element('span', 'small datatable-info', footer);
  status.setAttribute('role', 'status');
  const pagination = element('div', 'btn-group btn-group-sm', footer);
  const prev = element('button', 'btn btn-outline-secondary', pagination, '‹');
  const next = element('button', 'btn btn-outline-secondary', pagination, '›');
  let downloadButton;
  let page = 0,
    filtered = [];
  const rows = enableSorting(table, () => render(0));
  if (table.id === 'exportTable') {
    const header = table.closest('.card').querySelector('.card-header');
    header.classList.add(
      'd-flex',
      'flex-wrap',
      'gap-2',
      'align-items-center',
      'justify-content-between'
    );
    downloadButton = element('button', 'btn btn-sm btn-primary', header);
    downloadButton.onclick = () => download(table, filtered);
  }
  function render(number) {
    const size = Number(count.value);
    const term = search.value.toLowerCase().trim();
    filtered = rows.filter(row => row.textContent.toLowerCase().includes(term));
    page = Math.max(0, Math.min(number, Math.ceil(filtered.length / size) - 1));
    const start = page * size;
    table.tBodies[0].replaceChildren(...filtered.slice(start, start + size));
    prev.disabled = page === 0;
    next.disabled = start + size >= filtered.length;
    status.textContent = filtered.length
      ? `${[start + 1, Math.min(start + size, filtered.length)].join('–')} / ${filtered.length}`
      : t('No results', 'Sin resultados', 'لا نتائج');
    if (downloadButton) downloadButton.disabled = !filtered.length;
  }
  function labels() {
    search.placeholder = t('Search…', 'Buscar…', 'بحث…');
    search.setAttribute('aria-label', search.placeholder);
    count.setAttribute('aria-label', t('Rows per page', 'Filas por página', 'صفوف لكل صفحة'));
    prev.setAttribute('aria-label', t('Previous', 'Anterior', 'السابق'));
    next.setAttribute('aria-label', t('Next', 'Siguiente', 'التالي'));
    if (downloadButton) downloadButton.textContent = t('Export CSV', 'Exportar CSV', 'تصدير CSV');
    render(page);
  }
  search.oninput = count.onchange = () => render(0);
  prev.onclick = () => render(page - 1);
  next.onclick = () => render(page + 1);
  labels();
  window.addEventListener('legacychange', labels);
}

export function initializeDataTables() {
  document.querySelectorAll('main table.datatable').forEach(enhance);
}
