/* でんしとじょとしょに並んでいる本の一覧を持ち、content.js からの問い合わせに答える。見ている本の情報は外へ送らない。 */
const LIST = 'https://tojo.miya-lis.net/books.json', DAY = 86400e3;

/** 並んでいる本の NCID の列。NCID で見つかれば、ISBN は見ない。 */
function booksIn({ ncids, isbns }, { books, isbns: known }) {
  const all = new Set(books), found = ncids.filter(id => all.has(id));
  return found.length ? found : [...new Set(isbns.filter(i => Object.hasOwn(known, i)).map(i => known[i]))];
}

/** 一覧は1日ごとに取り直す。取れなければ、前の一覧を使う。 */
async function list() {
  const { saved } = await chrome.storage.local.get('saved');
  if (saved && Date.now() - saved.at < DAY) return saved.data;
  try {
    const r = await fetch(LIST);
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    await chrome.storage.local.set({ saved: { at: Date.now(), data } });
    return data;
  } catch (e) {
    if (saved) return saved.data;
    throw e;
  }
}

globalThis.chrome?.runtime.onMessage.addListener((ids, _, answer) => {
  list().then(data => answer(booksIn(ids, data)), e => { console.warn('本の一覧を読めませんでした', e); answer([]); });
  return true;
});
