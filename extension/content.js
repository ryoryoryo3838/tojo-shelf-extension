/* 書架にある本が1冊だけ見つかったページに、「本棚を見る」ボタンを出す（検索結果の一覧では出さない）。 */
const api = globalThis.browser ?? chrome;
let data = null, shown = '', timer = 0;

const host = document.createElement('div'), root = host.attachShadow({ mode: 'closed' });
root.innerHTML = `<style>
:host{all:initial}
button{font:13px/1.3 "Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif;color:#222;cursor:pointer;background:#fff;border:1px solid #ed880f;border-radius:3px}
button:hover{background:#fff6ea}
button:focus-visible{outline:3px solid #0a7cc4;outline-offset:2px}
#open{box-sizing:border-box;display:flex;align-items:center;gap:4px;width:180px;height:32px;padding:0 5px;box-shadow:0 1px 2px #0004}
#open svg{width:16px;height:18px;fill:#ed880f}
dialog{padding:0;border:0;border-radius:3px;width:min(1100px,96vw);height:min(900px,94dvh);max-width:none;max-height:none;overflow:hidden;background:#fff}
dialog::backdrop{background:#0008}
dialog[open]{display:flex;flex-direction:column}
header{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#008a9e;color:#fff;font:700 18px/1.3 "Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif}
#close{min-width:80px;min-height:36px}
iframe{flex:1;border:0}
</style><button id="open"><svg viewBox="0 0 16 18" aria-hidden="true"><path d="M1 1h3v12H1zM5 3h3v10H5zM9.2 2.6l2.8-.8 3 10.6-2.8.8zM0 14.5h16V17H0z"/></svg>本棚を見る</button>
<dialog aria-labelledby="name"><header><span id="name">本棚</span><button id="close">閉じる</button></header></dialog>`;
const dialog = root.querySelector('dialog');
root.getElementById('close').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
dialog.onclose = () => dialog.querySelector('iframe')?.remove();
root.getElementById('open').onclick = () => {
  const frame = document.createElement('iframe');
  frame.title = '本棚';
  frame.src = api.runtime.getURL('view.html') + '#' + shown;
  dialog.append(frame);
  dialog.showModal();
};

/** 「ブックマーク追加」ボタンの、いちばん外側の要素。見つからなければ undefined。 */
function bookmark() {
  const label = 'ブックマーク追加', text = e => (e.value || e.textContent).trim();
  let e = [...document.querySelectorAll('a,button,input,span,div')].find(e => text(e) === label && e.getClientRects().length);
  while (e && e.parentElement !== document.body && text(e.parentElement) === label) e = e.parentElement;
  return e;
}

/** ブックマークのボタンの右隣に、高さをそろえて置く。無いページでは右下に出す。 */
function put() {
  const mark = bookmark();
  if (host.isConnected && (mark ? host.previousElementSibling === mark : host.parentNode === document.body)) return;
  if (!mark) {
    host.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:2147483647';
    document.body.append(host);
    return;
  }
  const float = getComputedStyle(mark).float;
  host.style.cssText = `display:inline-block;vertical-align:top;position:relative;float:${float}`;
  mark.after(host);
  // 枠線のある要素が、見えているボタン。間隔と高さはそれに合わせる
  const seen = [mark, ...mark.querySelectorAll('*')].find(e => parseFloat(getComputedStyle(e).borderTopWidth) > 0) ?? mark;
  const a = seen.getBoundingClientRect(), b = host.getBoundingClientRect();
  if (b.top < a.bottom && b.left > a.left) {
    host.style.marginLeft = `${a.right + 7 - b.left}px`;
    host.style.top = `${a.top - b.top}px`;
  }
}

async function look() {
  const text = document.body.innerText, { ncids, isbns } = idsIn(text);
  if (!data && (ncids.length || isbns.length)) data = await (await fetch(api.runtime.getURL('books.json'))).json();
  const found = data ? booksIn(text, data) : [];
  shown = found.length === 1 ? found[0] : '';
  if (!shown) { if (!dialog.open) host.remove(); }
  else if (!dialog.open) put();
}
// 本の情報があとから入るページのために、書き換えが落ち着いたら見直す
new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(look, 500); }).observe(document.body, { childList: true, subtree: true });
look();
