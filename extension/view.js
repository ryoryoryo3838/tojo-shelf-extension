// 本棚はサイトの側で描く。Tulips のページの設定で止められないよう、拡張機能のページをはさんで開く
document.querySelector('iframe').src = 'https://tojo.miya-lis.net/view/' + location.hash;
