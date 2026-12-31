import { completeRanking } from './hidden-ceiling-core.js?v=15';
import { escapeHtml } from './hidden-ceiling-presentation.js?v=17';

export function rankingCards(q) {
    return q.options.map(({text}, i) => `
        <div class="hc-choice">
            <span id="response-${i}">${escapeHtml(text)}</span>
            <div class="hc-ranks" role="group" aria-labelledby="response-${i}">
                ${['most','least'].map(kind => `
                    <button type="button" data-index="${i}" data-kind="${kind}" aria-describedby="response-${i}" aria-pressed="false">${kind === 'most' ? 'Most' : 'Least'} natural</button>
                `).join('')}
            </div>
        </div>`).join('') + '<p role="status" class="hc-rank-status"></p>';
}

export function bindRanking(container, q, pick, onChange) {
    const buttons = container.querySelectorAll('.hc-ranks button');
    function refresh() {
        buttons.forEach(b => b.setAttribute('aria-pressed', String(pick[b.dataset.kind] === Number(b.dataset.index))));
        const complete = completeRanking(q, pick);
        container.querySelector('.hc-rank-status').textContent = complete
            ? 'Middle choice: ' + q.options[3 - pick.most - pick.least].text
            : pick.most != null ? 'Now choose the least natural response.'
            : pick.least != null ? 'Now choose the most natural response.' : '';
        return complete;
    }
    buttons.forEach(b => {
        b.onclick = () => {
            const {kind,index} = b.dataset;
            const other = kind === 'most' ? 'least' : 'most';
            const changed = pick[kind] != null || pick[other] === Number(index);
            if (pick[other] === Number(index)) delete pick[other];
            if (pick[kind] === Number(index)) delete pick[kind];
            else pick[kind] = Number(index);
            onChange(refresh(),changed);
        };
    });
    return refresh();
}
