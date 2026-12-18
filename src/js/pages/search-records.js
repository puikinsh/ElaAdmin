import { months, sales, revenue } from './sales-data.js';

const products = [
  ['Premium Widget', '245', '$12,250', 'In Stock'],
  ['Standard Package', '189', '$9,450', 'In Stock'],
  ['Basic Module', '156', '$4,680', 'Low Stock'],
  ['Pro Bundle', '98', '$19,600', 'In Stock'],
];

function matching(rows, query = '') {
  const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const terms = normalize(query).trim().split(/\s+/);
  return rows.filter(row => {
    const text = normalize([row.group, row.title, row.detail, row.keywords].join(' '));
    return terms.every(term => text.includes(term));
  });
}

export function records(query) {
  const language = document.documentElement.lang;
  const [productGroup, salesGroup, income] = {
    es: ['Productos', 'Ventas', 'Ingresos'],
    ar: ['منتجات', 'المبيعات', 'الإيرادات'],
  }[language] || ['Products', 'Sales', 'Revenue'];
  const currency = new Intl.NumberFormat(language, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  const dates = new Intl.DateTimeFormat(language, { month: 'long' });
  const productRows = products.map(([name, count, amount, status]) => ({
    group: productGroup,
    title: name,
    detail: [`${count} ${salesGroup}`, amount, status].join(' · '),
    href: `index.html?product=${name.toLowerCase().replaceAll(' ', '-')}`,
  }));
  const monthly = months.map((month, index) => ({
    group: salesGroup,
    title: dates.format(new Date(2026, index, 1)),
    detail: `${salesGroup} ${currency.format(sales[index])} · ${income} ${currency.format(
      revenue[index]
    )}`,
    keywords: `${month} ${sales[index]} ${revenue[index]}`,
    href: `index.html?month=${index + 1}`,
  }));
  return matching([...productRows, ...monthly], query);
}
