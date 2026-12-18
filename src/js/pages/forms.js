const t = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en;

function preview(form) {
  if (!form.querySelector('[type=submit]')) {
    form.addEventListener('submit', event => event.preventDefault());
    return;
  }
  const result = document.createElement('div');
  result.className = 'alert alert-secondary mt-3 text-break';
  result.hidden = true;
  result.setAttribute('role', 'status');
  form.append(result);
  function clear() {
    result.hidden = true;
    result.replaceChildren();
    form.classList.remove('was-validated');
  }
  form.addEventListener('reset', clear);
  form.addEventListener('input', clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      form.querySelector(':invalid')?.focus();
      return;
    }
    result.textContent = t(
      'Local preview · Nothing sent',
      'Vista previa local · Sin enviar',
      'معاينة محلية · لم يتم الإرسال'
    );
    for (const field of form.querySelectorAll(
      'input[type=text],input[type=email],select,textarea'
    )) {
      if (!field.value) continue;
      const line = document.createElement('div');
      line.translate = false;
      const value = field.selectedOptions
        ? Array.from(field.selectedOptions, o => o.textContent).join(', ')
        : field.value;
      line.textContent = `${field.labels[0].textContent} — ${value}`;
      result.append(line);
    }
    result.hidden = false;
    result.scrollIntoView({ block: 'nearest' });
  });
}

function sectionSearch(input) {
  const results = document.createElement('div');
  results.className = 'list-group';
  results.setAttribute('aria-live', 'polite');
  const group = input.closest('.input-group');
  group.after(results);
  function search() {
    results.replaceChildren();
    const query = input.value.toLowerCase().trim();
    const headings = document.querySelectorAll('main .card-title, main label[for]');
    for (const heading of headings) {
      const label = heading.textContent.trim();
      if (!label || !label.toLowerCase().includes(query)) continue;
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'list-group-item list-group-item-action';
      link.textContent = label;
      link.onclick = () => {
        const target = heading.control || heading;
        target.scrollIntoView({ block: 'center' });
        if (!heading.control) target.tabIndex = -1;
        target.focus({ preventScroll: true });
        results.replaceChildren();
      };
      results.append(link);
      if (results.childElementCount === 6) break;
    }
    if (!results.childElementCount)
      results.textContent = t('No matches', 'Sin resultados', 'لا نتائج');
  }
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      search();
    }
    if (event.key === 'Escape') results.replaceChildren();
  });
  input.addEventListener('input', () => results.replaceChildren());
  group.querySelector('button').onclick = search;
}

export function initializeFormsPage() {
  document.querySelectorAll('main form').forEach(preview);
  document.querySelectorAll('[data-section-search]').forEach(sectionSearch);
  const eye = document.querySelector('main .fa-eye')?.closest('button');
  if (eye) {
    eye.setAttribute('aria-pressed', 'false');
    eye.onclick = () => {
      const field = eye.closest('.input-group').querySelector('input');
      const show = field.type === 'password';
      field.type = show ? 'text' : 'password';
      eye.setAttribute('aria-pressed', String(show));
      eye.querySelector('i').className = show ? 'fa fa-eye-slash' : 'fa fa-eye';
    };
  }
  const actions = document.querySelectorAll('[data-text-action]');
  function labels() {
    const names = {
      upper: t('Uppercase', 'Mayúsculas', 'أحرف كبيرة'),
      lower: t('Lowercase', 'Minúsculas', 'أحرف صغيرة'),
      clear: t('Clear', 'Borrar', 'مسح'),
    };
    for (const action of actions) action.textContent = names[action.dataset.textAction];
    eye?.setAttribute('aria-label', t('Show password', 'Mostrar contraseña', 'إظهار كلمة المرور'));
    const search = document.querySelector('[data-section-search]');
    const label = t('Find a field or section', 'Buscar campo o sección', 'بحث عن حقل أو قسم');
    search?.setAttribute('aria-label', label);
    search?.nextElementSibling.setAttribute('aria-label', label);
  }
  labels();
  window.addEventListener('legacychange', labels);
  for (const action of actions) {
    action.onclick = () => {
      const field = action.closest('.input-group').querySelector('input');
      const mode = action.dataset.textAction;
      field.value =
        mode === 'upper'
          ? field.value.toUpperCase()
          : mode === 'lower'
            ? field.value.toLowerCase()
            : '';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.focus();
    };
  }
}
