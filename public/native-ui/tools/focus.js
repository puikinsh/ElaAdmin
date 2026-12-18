import { render as list, grid, metric, el, link, field, url } from './focus-common.js';
import { report } from './data/dashboard-report.js';
import { money, number } from './data/report-tools.js';

export function render(ctx) {
  const data = report('12').rows;
  const months = data.map((item,i)=>[String(i),item.cells[0]]);
  const from = field('Baseline','baseline','0',months);
  const to = field('Compare with','comparison','11',months);
  const model = {
    title:'Revenue comparison',columns:[...report('12').columns,'Change'],filters:[from,to],
    rows() {
      const base = data[Number(from.querySelector('select').value)].weight;
      return [from,to].map((field,index)=>{
        const id = field.querySelector('select').value;
        const {cells,weight} = data[Number(id)];
        const change = base ? `${number(100*(weight-base)/base)}%` : '—';
        return {id,weight,change,cells:[...cells,index?change:'—']};
      });
    },
    summary(rows) {
      if(rows.length!==2) return [];
      const [a,b]=rows;
      const scale = Math.max(a.weight,b.weight,1);
      const chart = el('div','focus-compare',...rows.map(item=>{
        const bar = el('progress');
        bar.max = scale;
        bar.value = item.weight;
        bar.setAttribute('aria-label',item.cells[0]);
        return el('div','',item.cells[0],bar);
      }));
      return [grid(metric(a.cells[0],money(a.weight)),metric(b.cells[0],money(b.weight)),
        metric('Change',money(b.weight-a.weight),b.change)),chart];
    },
    controls:({id})=>[link('View records',url('report',{scope:12,point:id}))],
  };
  list(ctx,model);
}
