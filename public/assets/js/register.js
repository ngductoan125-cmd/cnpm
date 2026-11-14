// register.js - Registration via POST /api/auth/register
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('registerForm');
    const alertBox = document.getElementById('registerAlert');

    function showAlert(msg, isError = true) {
      if (!alertBox) return;
      alertBox.textContent = msg;
      alertBox.style.display = 'block';
      alertBox.style.background = isError ? '#f8d7da' : '#d4edda';
      alertBox.style.color = isError ? '#721c24' : '#155724';
    }

    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (alertBox) alertBox.style.display = 'none';

      const fullname = document.getElementById('fullname').value.trim();
      const username = document.getElementById('username').value.trim();
      const email = document.getElementById('email').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const address = document.getElementById('address').value.trim();
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;

      if (password !== confirmPassword) {
        showAlert('Mật khẩu xác nhận không khớp.', true);
        return;
      }

      try {
        await window.ShoeApi.post('/api/auth/register', {
          fullname,
          username,
          email,
          phone,
          address,
          password,
        });
        showAlert('Đăng ký thành công! Đang chuyển đến trang đăng nhập...', false);
        setTimeout(() => {
          window.location.href = '/login';
        }, 1000);
      } catch (err) {
        showAlert(err.message || 'Đăng ký thất bại', true);
      }
    });
  });
})();
