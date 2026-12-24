(() => {
  'use strict';

  const API = window.HIJAB_API || 'https://throbbing-union-55a1.aliitaaat80.workers.dev';
  const app = document.getElementById('admin-app');
  const session = { code: '', password: '', status: null };

  const escapeHtml = (value) => {
    const el = document.createElement('div');
    el.textContent = String(value);
    return el.innerHTML;
  };

  async function api(path, options = {}) {
    const response = await fetch(API + path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'خطأ في الاتصال');
    return data;
  }

  function loginView() {
    app.innerHTML = `<section class="login panel"><h1>دخول المشرفة</h1><form id="login-form"><label class="field"><span>كلمة المرور</span><input id="password" type="password" autocomplete="current-password" placeholder="اكتبي كلمة المرور" required></label><p id="login-error" class="error"></p><button class="control" type="submit">دخول المشرفة</button></form></section>`;
    document.getElementById('password').focus();
  }

  function setupView() {
    session.code = 'HIJAB';
    dashboard();
  }

  function setupJoinQr() {
    const url = 'https://throbbing-union-55a1.aliitaaat80.workers.dev/?code=' + encodeURIComponent(session.code);
    const box = document.getElementById('join-qr');
    const link = document.getElementById('join-url');
    if (box) {
      box.replaceChildren();
      if (window.QRCode) {
        new QRCode(box, { text: url, width: 160, height: 160, colorDark: '#2d1748', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
      }
    }
    if (link) {
      link.textContent = url;
      document.getElementById('copy-join-url').onclick = async () => {
        try {
          await navigator.clipboard.writeText(url);
          document.getElementById('copy-join-url').textContent = 'تم النسخ';
        } catch {
          document.getElementById('copy-join-url').textContent = 'انسخ الرابط من الصندوق';
        }
      };
    }
  }

  async function dashboard() {
    app.innerHTML = `<div class="admin-top"><h1>لوحة المشرفة</h1><div><b id="session-code-label"></b> <button class="small-btn danger" id="exit-admin">خروج</button></div></div><section class="panel join-qr-panel"><h3>انضمام الطالبات</h3><div class="join-qr-layout"><div id="join-qr" class="join-qr" aria-label="QR code للانضمام"></div><div class="join-url-box"><b>رابط الانضمام</b><code id="join-url"></code><button class="small-btn" id="copy-join-url" type="button">نسخ الرابط</button></div></div></section><div class="stats"><div class="stat"><span>اللاعبات</span><b id="player-count">0</b></div><div class="stat"><span>السؤال</span><b id="question-stat">—</b></div><div class="stat"><span>الحالة</span><b id="status-stat">—</b></div></div><br><div class="admin-grid"><aside class="panel"><h3>المجموعات</h3><div id="teams"></div><button class="small-btn" id="add-team">+ مجموعة</button></aside><aside class="panel"><h3>الطالبات <span id="players-count"></span></h3><div id="players"></div></aside></div><div class="controls" style="margin-top:16px"><button class="control" id="start-game">بدء الكاهوت</button><button class="control" id="next-step">التالي</button><button class="control" id="new-session">بدء جلسة جديدة</button><button class="control" id="stop-session">إيقاف الجلسة</button><button class="control" id="finish-game">إنهاء النتيجة النهائية</button></div>`;

    document.getElementById('session-code-label').textContent = session.code;
    document.getElementById('exit-admin').onclick = () => location.reload();
    setupJoinQr();

    document.getElementById('add-team').onclick = () => adminAction('/api/hijab/admin/team', { name: 'مجموعة جديدة', color: '#a78bfa' });
    document.getElementById('start-game').onclick = () => adminAction('/api/hijab/admin/start', {});
    document.getElementById('next-step').onclick = () => adminAction('/api/hijab/admin/next', {});
    document.getElementById('finish-game').onclick = () => adminAction('/api/hijab/admin/finish', {});
    document.getElementById('new-session').onclick = () => adminAction('/api/hijab/admin/reset', {});
    document.getElementById('stop-session').onclick = () => adminAction('/api/hijab/admin/stop', {});

    pollAdmin();
    setInterval(pollAdmin, 1500);
  }

  async function adminAction(path, payload = {}) {
    try {
      await api(path, { method: 'POST', body: JSON.stringify({ password: session.password, code: session.code, ...payload }) });
      await pollAdmin();
    } catch (error) {
      alert(error.message);
    }
  }

  async function pollAdmin() {
    if (!session.code) return;
    try {
      const data = await api(`/api/hijab/admin/state?code=${encodeURIComponent(session.code)}&password=${encodeURIComponent(session.password)}`);
      renderAdmin(data);
    } catch (error) {
      console.warn(error);
    }
  }

  function renderAdmin(data) {
    session.status = data.status;
    document.getElementById('player-count').textContent = data.players.length;
    document.getElementById('players-count').textContent = `(${data.players.length})`;
    document.getElementById('question-stat').textContent = data.status === 'lobby' ? '—' : `${data.questionIndex + 1}/${data.questionTotal || 20}`;
    document.getElementById('status-stat').textContent = data.status === 'question' ? 'سؤال' : data.status === 'reveal' ? 'كشف الإجابة' : data.status === 'leaderboard' ? 'المتصدرات' : data.status === 'finished' ? 'منتهي' : 'انتظار';
    renderTeams(data.teams || []);
    renderPlayers(data.players || [], data.teams || []);
  }

  function renderTeams(teams) {
    const el = document.getElementById('teams');
    el.replaceChildren();
    teams.forEach((team) => {
      const row = document.createElement('div');
      row.className = 'team-row';
      row.innerHTML = `<span class="team-dot" style="background:${escapeHtml(team.color)}"></span><input value="${escapeHtml(team.name)}" maxlength="24"><input type="color" value="${escapeHtml(team.color)}"><button class="small-btn danger">حذف</button>`;
      const inputs = row.querySelectorAll('input');
      inputs[0].onchange = () => adminAction('/api/hijab/admin/team-update', { teamId: team.id, name: inputs[0].value, color: inputs[1].value });
      inputs[1].onchange = () => adminAction('/api/hijab/admin/team-update', { teamId: team.id, name: inputs[0].value, color: inputs[1].value });
      row.querySelector('button').onclick = () => adminAction('/api/hijab/admin/team-delete', { teamId: team.id });
      el.append(row);
    });
  }

  function renderPlayers(players, teams) {
    const el = document.getElementById('players');
    el.replaceChildren();
    players.forEach((player) => {
      const row = document.createElement('div');
      row.className = 'player-row';
      row.innerHTML = `<input value="${escapeHtml(player.name)}" maxlength="24"><select>${teams.map((team) => `<option value="${team.id}"${player.groupId === team.id ? ' selected' : ''}>${escapeHtml(team.name)}</option>`).join('')}</select><button class="small-btn danger">إخراج</button>`;
      const inputs = row.querySelectorAll('input,select');
      inputs[0].onchange = () => adminAction('/api/hijab/admin/player-update', { playerId: player.id, name: inputs[0].value, groupId: inputs[1].value });
      inputs[1].onchange = () => adminAction('/api/hijab/admin/player-update', { playerId: player.id, name: inputs[0].value, groupId: inputs[1].value });
      row.querySelector('button').onclick = () => adminAction('/api/hijab/admin/player-delete', { playerId: player.id });
      el.append(row);
    });
  }

  loginView();

  app.querySelector('#login-form').onsubmit = async (event) => {
    event.preventDefault();
    const password = document.getElementById('password').value.trim();
    const button = app.querySelector('#login-form button');
    const errorBox = document.getElementById('login-error');
    if (!password) {
      errorBox.textContent = 'اكتبي كلمة المرور';
      document.getElementById('password').focus();
      return;
    }
    button.disabled = true;
    button.textContent = 'جارٍ التحقق...';
    errorBox.textContent = '';
    try {
      await api('/api/hijab/admin/login', { method: 'POST', body: JSON.stringify({ password }) });
      session.password = password;
      setupView();
    } catch (error) {
      errorBox.textContent = error.message || 'كلمة المرور غير صحيحة';
      button.disabled = false;
      button.textContent = 'دخول المشرفة';
      document.getElementById('password').select();
    }
  };
})();
