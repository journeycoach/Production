import { completeRanking } from './hidden-ceiling-core.js?v=16';
import { escapeHtml } from './hidden-ceiling-presentation.js?v=19';

const labels = { most: 'Most', middle: 'Neutral', least: 'Least' };
const ranks = Object.keys(labels);

export function rankingCards(q) {
    return q.options.map(({text}, i) => `
        <div class="hc-choice">
            <span id="response-${i}">${escapeHtml(text)}</span>
            <div class="hc-ranks" role="group" aria-labelledby="response-${i}">
                ${ranks.map(kind => `
                    <button type="button" data-index="${i}" data-kind="${kind}" aria-describedby="response-${i}" aria-pressed="false">${labels[kind]}</button>
                `).join('')}
            </div>
        </div>`).join('') + '<p role="status" class="hc-rank-status"></p>';
}

export function bindRanking(container, q, pick, onChange) {
    const buttons = container.querySelectorAll('.hc-ranks button');
    // Completed answers keep the existing most/least format for scoring and saved progress.
    function assignments() {
        return completeRanking(q,pick) ? {...pick,middle:3-pick.most-pick.least} : {...pick};
    }
    function refresh() {
        const values = assignments();
        buttons.forEach(b => b.setAttribute('aria-pressed',String(values[b.dataset.kind] === Number(b.dataset.index))));
        const complete = completeRanking(q,pick);
        container.querySelector('.hc-rank-status').textContent = complete
          ? 'All three ranked. Choose another button to swap ranks.'
          : Object.keys(values).length ? 'Choose a different rank for one of the other responses.' : '';
        return complete;
    }
    buttons.forEach(b => {
        b.onclick = () => {
            const kind = b.dataset.kind, i = Number(b.dataset.index);
            const values = assignments();
            const old = ranks.find(k => values[k] === i);
            const previous = values[kind];
            if (old === kind && completeRanking(q,pick)) return;
            if (old) delete values[old];
            if (old !== kind) {
                if (old && previous != null) values[old] = previous;
                values[kind] = i;
            }
            if (Object.keys(values).length === 2) {
                values[ranks.find(k => values[k] == null)] = 3 - Object.values(values).reduce((a,b)=>a+b,0);
            }
            if (Object.keys(values).length === 3) delete values.middle;
            ranks.forEach(k => delete pick[k]);
            Object.assign(pick,values);
            onChange(refresh(),!!old || previous != null);
        };
    });
    return refresh();
}
