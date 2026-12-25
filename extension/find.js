/* ページの文字から本を見つける。Tulips の画面の作りには頼らず、書誌ID（NCID）と ISBN だけを探す。 */
function isbn13(s) {
  s = s.replace(/-/g, '').toUpperCase();
  if (/^97[89]\d{10}$/.test(s)) return s;
  if (!/^\d{9}[\dX]$/.test(s)) return '';
  const sum = [...s].reduce((a, c, i) => a + (10 - i) * (c === 'X' ? 10 : +c), 0);
  if (sum % 11) return ''; // 電話番号などを除く
  const body = '978' + s.slice(0, 9);
  return body + (10 - [...body].reduce((a, c, i) => a + c * (i % 2 ? 3 : 1), 0) % 10) % 10;
}

/** {ncids, isbns}。どちらも重複なし。 */
function idsIn(text) {
  const ncids = text.match(/(?<![A-Z0-9])[AB][A-Z]\d{7}[\dX](?![A-Z0-9])/g) ?? [];
  const isbns = (text.match(/(?<![\d-])\d(?:-?\d){8,11}-?[\dX](?![\dX-])/g) ?? []).map(isbn13).filter(Boolean);
  return { ncids: [...new Set(ncids)], isbns: [...new Set(isbns)] };
}

/** 書架にある本の NCID の列。NCID で見つかれば、ISBN は見ない。 */
function booksIn(text, data) {
  const { ncids, isbns } = idsIn(text);
  const found = ncids.filter(id => Object.hasOwn(data.books, id));
  return found.length ? found : [...new Set(isbns.filter(i => Object.hasOwn(data.isbns, i)).map(i => data.isbns[i]))];
}
