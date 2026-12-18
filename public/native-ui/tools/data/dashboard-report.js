import { choice, label, money, month, number, peak, persist, read, record, total } from './report-tools.js';

const key = 'elaadmin.sales-period.v1';
const sales = [12500, 15000, 14500, 18200, 19500, 22100, 24500, 23500, 25000, 26500, 27800, 29000];
const revenue = [8500, 10200, 9800, 12500, 13200, 15100, 16800, 16200, 17500, 18200, 19100, 20000];
export const title = () => label('Sales performance', 'Rendimiento de ventas', 'أداء المبيعات');
export const question = () => label('Which month had the highest revenue?', '¿Qué mes tuvo mayores ingresos?', 'أي شهر حقق أعلى إيرادات؟');
export const matches = text => /^(?:show |compare |summarize )?(?:monthly sales|best month|peak month|monthly revenue|highest revenue month)[?.!]*$/i.test(text.trim());

export function changeFilter(value) {
  return persist(key, value);
}

export function report(filter) {
  const options = ['12', '6', '3'].map(n => [n, label(`${n} months`, `${n} meses`, `${number(n)} أشهر`)]);
  const selected = choice(filter ?? (read(key)), options);
  const snapshot = record('elaadmin.dashboard.v1', {});
  const valid = row => Number.isFinite(row?.revenue) && row.revenue >= 0 && Number.isFinite(row.sales) && row.sales > 0;
  const series = Array.isArray(snapshot.rows) && snapshot.rows.length === 12 && snapshot.rows.every(valid)
    ? snapshot.rows : sales.map((amount, i) => ({ sales: amount, revenue: revenue[i] }));
  const items = series.map((row, i) => ({ ...row, name: month(i) })).slice(-Number(selected));
  const sum = total(items, 'revenue');
  const volume = total(items, 'sales');
  const best = peak(items, 'revenue');
  const scope = options.find(([id]) => id === selected)[1];
  const summary = label(
    `${best.name} led with ${money(best.revenue)} out of ${money(sum)} revenue over ${scope}.`,
    `${best.name} lideró con ${money(best.revenue)} de ${money(sum)} en ingresos en ${scope}.`,
    `تصدر ${best.name} بإيرادات ${money(best.revenue)} من إجمالي ${money(sum)} خلال ${scope}.`
  );
  const amount = label('Revenue', 'Ingresos', 'الإيرادات');
  const gross = label('Sales', 'Ventas', 'المبيعات');
  return {
    options, selected, summary,
    stats: [
      [amount, money(sum), scope], [gross, money(volume), scope],
      [label('Monthly average', 'Promedio mensual', 'المتوسط الشهري'), money(sum / items.length), amount],
      [label('Peak revenue', 'Máximo de ingresos', 'أعلى إيرادات'), money(best.revenue), best.name],
    ],
    columns: [label('Month', 'Mes', 'الشهر'), gross, amount],
    rows: items.map(row => ({ cells: [row.name, money(row.sales), money(row.revenue)], weight: row.revenue })),
  };
}
