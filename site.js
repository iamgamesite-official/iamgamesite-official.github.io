// 12月20日、ゲーム本体と配布ZIPを配置してから true に変更します。
const RELEASED = false;
if (RELEASED) {
  document.querySelectorAll('[data-trial-date]').forEach(el => el.textContent = '体験版 公開中');
}
// 公開時のリンクはここで変更します。
const links = {
  play: 'play/index.html',
  download: 'https://github.com/iamgamesite-official/iamgamesite-official.github.io/releases/download/v0.1/SonoKeiyaku_Trial_v0.1_Windows.zip',
  contact: 'https://github.com/iamgamesite-official/iamgamesite-official.github.io/issues',
  scan: ''
};
for (const [key, url] of Object.entries(links)) {
  if (!url || (!RELEASED && (key === 'play' || key === 'download'))) continue;
  document.querySelectorAll('[data-' + key + ']').forEach(a => {
    a.removeAttribute('aria-disabled');
    a.removeAttribute('role');
    a.querySelector('.soon')?.remove();
    a.href = url;
    a.hidden = false;
  });
}
if (location.protocol !== 'file:') {
  document.querySelectorAll('a[href$="index.html"]').forEach(a => {
    const href = a.getAttribute('href');
    a.href = href.slice(0,-10) || './';
  });
}
