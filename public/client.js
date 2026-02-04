// public/client.js
(() => {
  const socket = io();
  const $messages = document.getElementById('messages');
  const $form = document.getElementById('form');
  const $input = document.getElementById('input');
  const $userList = document.getElementById('user-list');
  const $meName = document.getElementById('me-name');
  const $changeName = document.getElementById('change-name');

  // Load or ask for a display name
  function askName(initial = false) {
    const current = localStorage.getItem('displayName') || '';
    const promptText = initial
      ? 'Enter a display name to join the chat:'
      : 'Change your display name:';
    const name = window.prompt(promptText, current || 'Guest') || 'Guest';
    const clean = name.trim() || 'Guest';
    localStorage.setItem('displayName', clean);
    $meName.textContent = clean;
    socket.emit('join', clean);
  }

  $changeName.addEventListener('click', () => askName(false));

  // Initial join
  askName(true);

  // Send a message
  $form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $input.value.trim();
    if (!text) return;
    socket.emit('message', text);
    $input.value = '';
    $input.focus();
  });

  // Render helper
  function addMessage({ cls = '', html = '' }) {
    const li = document.createElement('li');
    if (cls) li.className = cls;
    li.innerHTML = html;
    $messages.appendChild(li);
    // Auto-scroll to bottom
    $messages.parentElement.scrollTop = $messages.parentElement.scrollHeight;
  }

  // Render ISO time as local hh:mm
  function formatTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  // Incoming chat message
  socket.on('message', (msg) => {
    const time = formatTime(msg.time);
    addMessage({
      cls: 'msg',
      html: `<span class="meta">[${time}] <strong>${msg.name}</strong>:</span>
             <span class="text">${msg.text}</span>`
    });
  });

  // System notices (join/leave)
  socket.on('system', (text) => {
    addMessage({ cls: 'system', html: text });
  });

  // Online user list
  socket.on('userlist', (users) => {
    $userList.innerHTML = '';
    for (const u of users) {
      const li = document.createElement('li');
      li.textContent = u;
      $userList.appendChild(li);
    }
  });
})();