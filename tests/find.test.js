// node --test tests/
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), vm = require('node:vm');
const run = (code, vars = {}) => JSON.parse(vm.runInNewContext(fs.readFileSync(__dirname + '/../extension/find.js', 'utf8') + `;JSON.stringify(${code})`, vars));
const data = { books: { BA65049701: ['x-1', 0], BN0979272X: ['x-1', 1] }, isbns: { 9780321179364: 'BA65049701' } };
const find = text => run('booksIn(text,data)', { text, data });

test('NCID で見つける', () => assert.deepEqual(find('書誌ID：BN0979272X'), ['BN0979272X']));
test('ISBN は10桁でも、ハイフンがあっても見つける', () => {
  for (const s of ['ISBN 0321179366', 'ISBN: 0-321-17936-6', '978-0-321-17936-4', '9780321179364']) assert.deepEqual(find(s), ['BA65049701'], s);
});
test('NCID があれば ISBN より優先する', () => assert.deepEqual(find('BN0979272X 9780321179364'), ['BN0979272X']));
test('書架に無い本、電話番号、桁の多い番号は拾わない', () => {
  assert.deepEqual(find('BA00000000 029-853-2111 97803211793640 XBA65049701'), []);
});
test('一覧では何冊も見つかる', () => assert.equal(find('BA65049701 BN0979272X').length, 2));
