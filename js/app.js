/* ============================================================
   app.js - تشغيل التطبيق
   ============================================================ */
applySettings();
buildNav();

window.addEventListener('hashchange', route);
$('#menu-btn').addEventListener('click', () => document.body.classList.toggle('menu-open'));
$('#view').addEventListener('click', () => document.body.classList.remove('menu-open'));
$('#theme-btn').addEventListener('click', () => {
  const order = ['light', 'sepia', 'dark'];
  settings.theme = order[(order.indexOf(settings.theme) + 1) % 3]; saveSettings();
});
const searchBox = $('#global-search');
searchBox.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && searchBox.value.trim().length > 1) location.hash = '#/search/' + encodeURIComponent(searchBox.value.trim());
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key.toLowerCase() === 'k') { e.preventDefault(); searchBox.focus(); searchBox.select(); }
  if (e.ctrlKey && e.key.toLowerCase() === 'd') { e.preventDefault(); $('#theme-btn').click(); }
});

/* تذكير الصلاة */
let lastReminder = '';
function checkReminders() {
  if (!settings.reminders) return;
  const now = new Date(), key = todayKey(now) + now.getHours();
  const h = AGPEYA_HOURS.find(x => (x.start % 24) === now.getHours());
  if (h && now.getMinutes() < 2 && lastReminder !== key) {
    lastReminder = key;
    toast('🕯 حان موعد ' + h.name);
    if ('Notification' in window && Notification.permission === 'granted') {
      const n = new Notification('حان موعد صلاة ' + h.name, { body: h.mystery });
      n.onclick = () => { window.focus(); location.hash = '#/agpeya/' + h.id; };
    }
  }
}
setInterval(checkReminders, 30000);

if (!Views[(location.hash.replace(/^#\/?/, '') || 'home').split('/')[0]]) location.hash = '#/home';
route();
