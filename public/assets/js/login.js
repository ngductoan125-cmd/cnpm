// login.js - Session-based login via POST /api/auth/login
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const alertBox = document.getElementById('loginAlert');
    const toggleBtn = document.getElementById('togglePasswordBtn');
    const passwordInput = document.getElementById('password');

    if (toggleBtn && passwordInput) {
      toggleBtn.addEventListener('click', () => {
        const isPass = passwordInput.type === 'password';
        passwordInput.type = isPass ? 'text' : 'password';
        toggleBtn.classList.toggle('fa-eye', !isPass);
        toggleBtn.classList.toggle('fa-eye-slash', isPass);
      });
    }

    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (alertBox) alertBox.style.display = 'none';

      const email = document.getElementById('email').value.trim();
      const password = passwordInput.value;

      try {
        const data = await window.ShoeApi.post('/api/auth/login', {
          email,
          username: email,
          password,
        });
        const user = (data && data.user) || data;
        if (user && user.role === 'admin') {
          window.location.href = '/admin';
        } else {
          window.location.href = '/';
        }
      } catch (err) {
        if (alertBox) {
          alertBox.textContent = err.message || 'Đăng nhập thất bại';
          alertBox.style.display = 'block';
        }
      }
    });
  });
})();
