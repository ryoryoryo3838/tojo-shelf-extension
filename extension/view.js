/* view.html#<NCID> で、その本のある連を開き、本を選んだ状態にする。 */
import { loadIndex } from './shelf.js';

const ren = document.querySelector('shelf-ren'), id = location.hash.slice(1);
const fix = document.createElement('style');
// 説明欄が縮んで下の注意書きに重なるのを防ぎ、ボタンとリンクを Tulips の見た目に寄せる
fix.textContent = `.note{flex:none}.note a{color:#1a73c9}
button{min-height:36px;font-size:13px;border-color:#ed880f;border-radius:3px}button:hover{background:#fff6ea}`;
ren.shadowRoot.append(fix);
const { books } = await (await fetch('books.json')).json();
if (Object.hasOwn(books, id)) {
  const [key, n] = books[id];
  const seen = new MutationObserver(() => {
    const book = ren.shadowRoot.querySelectorAll('.b')[n];
    if (!book) return;
    seen.disconnect();
    book.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    book.scrollIntoView({ block: 'center', inline: 'center' });
  });
  seen.observe(ren.shadowRoot, { childList: true, subtree: true });
  ren.setAttribute('src', 'view/');
  ren.setAttribute('key', key);
  document.getElementById('credit').textContent = (await loadIndex('view/')).credit;
} else ren.replaceWith('この本は、書架のデータにありません。');
