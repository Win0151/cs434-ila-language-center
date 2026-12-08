let state = {
  user: null,
  courses: [],
  classes: [],
  users: [],
  enrollments: [],
  payments: [],
  overview: null,
  userFilter: 'ALL'
};

const ROLE_TITLES = {
  ADMIN: 'Ban Giám Đốc (Hiệu trưởng)',
  ACADEMIC: 'Phòng Giáo vụ (Đào tạo)',
  STAFF: 'Bộ phận Kế toán & Ghi danh',
  TEACHER: 'Cổng Giảng viên',
  STUDENT: 'Cổng Học viên'
};

const VIEW_META = {
  home: ['Trang chủ', 'Không gian làm việc và thông tin tổng hợp theo vai trò'],
  courses: ['Chương trình Đào tạo', 'Danh mục khóa học ngoại ngữ và học phí niêm yết'],
  classes: ['Lớp học & Thời khóa biểu', 'Thông tin phòng học, giảng viên và lịch học'],
  enrollments: ['Ghi danh học viên', 'Xếp lớp học viên và kiểm tra sĩ số tự động'],
  users: ['Học viên & Nhân sự', 'Quản lý tài khoản và phân quyền hệ thống'],
  timetable: ['Lịch học & Thời khóa biểu', 'Lịch trình theo tuần từ Thứ 2 đến Chủ nhật'],
  academic: ['Điểm danh & Kết quả học tập', 'Theo dõi chuyên cần và bảng điểm 4 kỹ năng'],
  payments: ['Học phí & Biên lai', 'Theo dõi học phí và lịch sử biên lai'],
  reports: ['Báo cáo & Biểu đồ Đánh giá', 'Số liệu tổng hợp dành riêng cho Ban Giám Đốc & Kế toán']
};


function buildWeeklyTimetableHtml(classList, emptyText) {
  const days = [
    { key: '2', label: 'Thứ 2' }, { key: '3', label: 'Thứ 3' }, { key: '4', label: 'Thứ 4' },
    { key: '5', label: 'Thứ 5' }, { key: '6', label: 'Thứ 6' }, { key: '7', label: 'Thứ 7' },
    { key: 'CN', label: 'Chủ nhật' }
  ];
  const cols = days.map(d => {
    const matched = (classList || []).filter(cl => {
      const txt = (cl.scheduleText || '').toUpperCase();
      if (d.key === 'CN') return txt.includes('CN') || txt.includes('CHỦ NHẬT');
      const dayPart = txt.split('(')[0];
      return dayPart.includes(d.key);
    });
    const slots = matched.map(cl => {
      const timeMatch = (cl.scheduleText || '').match(/\(([^)]+)\)/);
      const timeStr = timeMatch ? timeMatch[1] : cl.scheduleText;
      return `<div class="tt-slot">
        <strong>${cl.name}</strong>
        <span>${cl.course?.name || ''}</span>
        <span>Giờ: ${timeStr}</span>
        <span>Phòng: ${cl.room || 'Chưa xếp'}</span>
      </div>`;
    }).join('') || `<div class="tt-empty">${emptyText}</div>`;
    return `<div class="tt-col"><div class="tt-day">${d.label}</div>${slots}</div>`;
  }).join('');
  return `<div class="tt-grid">${cols}</div>`;
}

function getToken() { return localStorage.getItem('token'); }
function fmtMoney(v) { return Number(v || 0).toLocaleString('vi-VN') + ' đ'; }

function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

async function apiFetch(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (getToken()) headers['Authorization'] = 'Bearer ' + getToken();
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401 && getToken()) {
    localStorage.clear();
    location.reload();
    return null;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Thao tác thất bại');
  return data;
}

// =========================================================
// PUBLIC LANDING PAGE (CHƯA ĐĂNG NHẬP)
// =========================================================
async function loadPublicLanding() {
  try {
    const [courses, classes] = await Promise.all([
      apiFetch('/api/courses'),
      apiFetch('/api/classes')
    ]);
    state.courses = courses || [];
    state.classes = classes || [];

    document.getElementById('pub-courses-grid').innerHTML = state.courses.map(c => `
      <div class="pub-course-card">
        <div>
          <span class="badge badge-indigo">${c.language} • ${c.level}</span>
          <h4>${c.name}</h4>
          <p class="muted">${c.description || ''}</p>
        </div>
        <div>
          <div class="muted" style="margin-bottom:4px">Thời lượng: ${c.totalSessions} buổi</div>
          <div class="pub-course-fee">${fmtMoney(c.tuitionFee)}</div>
        </div>
      </div>
    `).join('');

    document.getElementById('pub-classes-tbody').innerHTML = state.classes.map(cl => `
      <tr>
        <td><strong>${cl.name}</strong></td>
        <td>${cl.course?.name || ''}</td>
        <td>${cl.teacher?.fullName || 'Đang sắp xếp'}</td>
        <td>${cl.scheduleText}</td>
        <td>${cl.room || ''}</td>
        <td><span class="badge badge-green">${cl.status === 'OPEN' ? 'Đang nhận học viên' : cl.status}</span></td>
      </tr>
    `).join('');
  } catch (e) { console.error(e); }
}

window.openAuthModal = (mode) => {
  if (mode === 'login') {
    openModal('Đăng nhập Cổng ILA Center', `
      <form id="modal-login-form">
        <div class="form-group"><label>Email</label><input type="email" id="auth-email" placeholder="example@ila-center.edu.vn" required /></div>
        <div class="form-group"><label>Mật khẩu</label><input type="password" id="auth-password" placeholder="Nhập mật khẩu" required /></div>
        <button type="submit" class="btn btn-primary btn-full">Đăng nhập</button>
      </form>
      <p class="muted" style="text-align:center;margin-top:12px">Chưa có tài khoản học viên? <a href="#" onclick="openAuthModal('register');return false;">Đăng ký ngay</a></p>
    `);
    document.getElementById('modal-login-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const data = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: document.getElementById('auth-email').value,
            password: document.getElementById('auth-password').value
          })
        });
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        closeModal();
        initApp();
      } catch (err) { toast(err.message, 'error'); }
    };
  } else {
    openModal('Đăng ký Tài khoản Học viên', `
      <form id="modal-reg-form">
        <div class="form-group"><label>Họ và tên</label><input id="reg-name" placeholder="Nguyễn Văn A" required /></div>
        <div class="form-group"><label>Email</label><input type="email" id="reg-email" placeholder="email@gmail.com" required /></div>
        <div class="form-group"><label>Số điện thoại</label><input id="reg-phone" placeholder="0905..." /></div>
        <div class="form-group"><label>Mật khẩu</label><input type="password" id="reg-pass" minlength="6" required /></div>
        <button type="submit" class="btn btn-primary btn-full">Tạo tài khoản Học viên</button>
      </form>
      <p class="muted" style="text-align:center;margin-top:12px">Đã có tài khoản? <a href="#" onclick="openAuthModal('login');return false;">Đăng nhập</a></p>
    `);
    document.getElementById('modal-reg-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName: document.getElementById('reg-name').value,
            email: document.getElementById('reg-email').value,
            phone: document.getElementById('reg-phone').value,
            password: document.getElementById('reg-pass').value,
            role: 'STUDENT'
          })
        });
        toast('Đăng ký thành công! Vui lòng đăng nhập.');
        openAuthModal('login');
      } catch (err) { toast(err.message, 'error'); }
    };
  }
};

// =========================================================
// AUTHENTICATED APP SHELL
// =========================================================
document.getElementById('logout-btn').addEventListener('click', () => {
  localStorage.clear();
  location.reload();
});

document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

window.switchView = (view) => {
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  document.querySelectorAll('.view-section').forEach(s => s.classList.add('hidden'));
  document.getElementById('view-' + view).classList.remove('hidden');
  const [title, sub] = VIEW_META[view];
  document.getElementById('page-title').textContent = title;
  document.getElementById('page-subtitle').textContent = sub;
};

function applyRoleUI() {
  const role = state.user.role;
  document.getElementById('sidebar-role-label').textContent = ROLE_TITLES[role] || role;
  document.querySelectorAll('[data-roles]').forEach(el => {
    const allowed = el.dataset.roles.split(',');
    el.classList.toggle('hidden', !allowed.includes(role));
  });
  if (role === 'TEACHER') {
    document.getElementById('nav-classes-label').textContent = 'Lớp tôi phụ trách';
    document.getElementById('nav-timetable-label').textContent = 'Lịch giảng dạy';
    document.getElementById('nav-academic-label').textContent = 'Điểm danh & Chấm điểm';
    document.getElementById('classes-view-heading').textContent = 'Các lớp tôi đang giảng dạy';
  } else if (role === 'STUDENT') {
    document.getElementById('nav-classes-label').textContent = 'Lịch khai giảng';
    document.getElementById('nav-timetable-label').textContent = 'Lịch học của tôi';
    document.getElementById('nav-academic-label').textContent = 'Bảng điểm của tôi';
    document.getElementById('nav-payments-label').textContent = 'Học phí của tôi';
    document.getElementById('payments-tuition-title').textContent = 'Tình trạng học phí cá nhân';
  }
}

async function initApp() {
  const uStr = localStorage.getItem('user');
  if (!getToken() || !uStr) {
    document.getElementById('public-view').classList.remove('hidden');
    document.getElementById('app-shell').classList.add('hidden');
    loadPublicLanding();
    return;
  }
  state.user = JSON.parse(uStr);
  document.getElementById('public-view').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  document.getElementById('user-name').textContent = state.user.fullName;
  document.getElementById('user-role').textContent = ROLE_TITLES[state.user.role] || state.user.role;
  document.getElementById('user-avatar').textContent = state.user.fullName.charAt(0).toUpperCase();
  applyRoleUI();
  await refreshAllData();
}

async function refreshAllData() {
  try {
    const role = state.user.role;
    const isManagement = ['ADMIN', 'STAFF'].includes(role);
    const isAcademic = role === 'ACADEMIC';

    const [courses, classes, enrollments] = await Promise.all([
      apiFetch('/api/courses'),
      apiFetch('/api/classes'),
      apiFetch('/api/enrollments')
    ]);
    state.courses = courses || [];
    state.classes = classes || [];
    state.enrollments = enrollments || [];

    if (isManagement) {
      const [overview, payments, users] = await Promise.all([
        apiFetch('/api/reports/overview'),
        apiFetch('/api/payments'),
        apiFetch('/api/users')
      ]);
      state.overview = overview;
      state.payments = payments || [];
      state.users = users || [];
    } else if (isAcademic) {
      const [overview, teachers] = await Promise.all([
        apiFetch('/api/reports/overview'),
        apiFetch('/api/users?role=TEACHER')
      ]);
      state.overview = overview;
      state.users = teachers || [];
    } else if (role === 'STUDENT') {
      state.payments = await apiFetch('/api/payments') || [];
    }

    renderRoleHome();
    renderCourses();
    renderClasses();
    if (isManagement) {
      renderEnrollments();
      renderUsers();
      renderReports();
    }
    if (['TEACHER', 'STUDENT'].includes(role)) { renderTimetableView(); renderAcademicSelectors(); }
    if (role !== 'TEACHER' && role !== 'ACADEMIC') renderPayments();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// =========================================================
// ROLE-BASED HOME PAGE (THỰC TẾ CHO TỪNG VAI TRÒ)
// =========================================================

function renderTimetableView() {
  const container = document.getElementById('timetable-dynamic-content');
  if (!container) return;
  const role = state.user.role;
  if (role === 'TEACHER') {
    const myClasses = state.classes.filter(c => c.teacher && c.teacher.id === state.user.id);
    container.innerHTML = `
      <div class="card">
        <h3>Thời khóa biểu Giảng dạy trong tuần</h3>
        ${buildWeeklyTimetableHtml(myClasses, 'Trống lịch')}
      </div>
      <div class="card">
        <h3>Chi tiết các lớp đang giảng dạy</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Lớp</th><th>Khóa học</th><th>Lịch dạy</th><th>Phòng</th><th>Sĩ số</th></tr></thead>
            <tbody>${myClasses.map(c => `<tr><td><strong>${c.name}</strong></td><td>${c.course?.name || ''}</td><td>${c.scheduleText}</td><td>${c.room || ''}</td><td><span class="badge badge-indigo">${c.enrolledCount}/${c.maxStudents}</span></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Chưa có lớp phân công</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    `;
  } else if (role === 'STUDENT') {
    const myEnrolls = state.enrollments;
    container.innerHTML = `
      <div class="card">
        <h3>Thời khóa biểu Học tập trong tuần</h3>
        ${buildWeeklyTimetableHtml(myEnrolls.map(e => e.courseClass), 'Nghỉ')}
      </div>
      <div class="card">
        <div class="card-header"><h3>Các lớp đã đăng ký</h3><button class="btn btn-sm btn-primary" onclick="switchView('classes')">+ Đăng ký thêm lớp</button></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Lớp</th><th>Khóa học</th><th>Giảng viên</th><th>Lịch học</th><th>Phòng</th><th>Học phí</th><th>Thao tác</th></tr></thead>
            <tbody>${myEnrolls.map(e => `
              <tr>
                <td><strong>${e.courseClass?.name}</strong></td>
                <td>${e.courseClass?.course?.name}</td>
                <td>${e.courseClass?.teacher?.fullName || 'Đang cập nhật'}</td>
                <td>${e.courseClass?.scheduleText}</td>
                <td>${e.courseClass?.room || ''}</td>
                <td><span class="badge ${e.paymentStatus === 'PAID' ? 'badge-green' : (e.paymentStatus === 'PARTIAL' ? 'badge-yellow' : 'badge-red')}">${e.paymentStatus}</span></td>
                <td>${e.paymentStatus === 'UNPAID' ? `<button class="btn btn-sm btn-danger" onclick="cancelEnroll(${e.id})">Hủy đăng ký</button>` : '<span class="muted">Đã xác nhận</span>'}</td>
              </tr>
            `).join('') || '<tr><td colspan="7" class="muted">Bạn chưa đăng ký lớp nào</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    `;
  }
}

function renderRoleHome() {
  const role = state.user.role;
  const container = document.getElementById('home-dynamic-content');

  if (role === 'ADMIN' || role === 'STAFF') {
    const o = state.overview;
    if (!o) return;
    const barsHtml = (o.classStats || []).map(c => {
      const pct = Math.min(100, Math.round((c.enrolled / c.maxStudents) * 100));
      return `<div>
        <div class="bar-meta"><span>${c.className} — ${c.courseName}</span><span>${c.enrolled}/${c.maxStudents} HV (${pct}%)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>`;
    }).join('');
    const recentHtml = state.payments.slice(0, 5).map(p => `
      <tr>
        <td><strong>${p.receiptCode}</strong></td>
        <td>${p.enrollment?.student?.fullName || ''}</td>
        <td><strong>${fmtMoney(p.amount)}</strong></td>
        <td><span class="badge badge-indigo">${p.method === 'BANK_TRANSFER' ? 'Chuyển khoản' : 'Tiền mặt'}</span></td>
      </tr>
    `).join('') || '<tr><td colspan="4" class="muted">Chưa có giao dịch</td></tr>';

    container.innerHTML = `
      <div class="welcome-banner">
        <div>
          <h3>Xin chào, ${state.user.fullName}!</h3>
          <p>Tổng quan điều hành ILA Language Center hôm nay (${ROLE_TITLES[role]}).</p>
        </div>
        <button class="btn btn-gold" onclick="switchView('reports')">Mở Báo cáo & Biểu đồ &rarr;</button>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Tổng học viên</span><span class="kpi-tag green">Đang học</span></div><div class="kpi-value">${o.totalStudents}</div><div class="kpi-note">${o.totalEnrollments} lượt ghi danh</div></div>
        <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Lớp đang mở</span><span class="kpi-tag indigo">Hoạt động</span></div><div class="kpi-value">${o.totalClasses}</div><div class="kpi-note">${o.totalCourses} khóa học</div></div>
        <div class="kpi-card accent"><div class="kpi-top"><span class="kpi-label">Doanh thu thực thu</span><span class="kpi-tag light">VNĐ</span></div><div class="kpi-value">${fmtMoney(o.totalRevenue)}</div><div class="kpi-note">Công nợ còn lại: ${fmtMoney(o.totalDebt)}</div></div>
        <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Tỷ lệ Đạt (PASS)</span><span class="kpi-tag gold">Đào tạo</span></div><div class="kpi-value">${o.passRate}%</div><div class="kpi-note">Chuyên cần: ${o.attendanceRate}%</div></div>
      </div>
      <div class="grid-2">
        <div class="card"><div class="card-header"><h3>Tỷ lệ lấp đầy sĩ số lớp học</h3></div><div class="bar-list">${barsHtml}</div></div>
        <div class="card"><div class="card-header"><h3>Giao dịch thu học phí gần đây</h3><button class="btn btn-sm btn-outline" onclick="switchView('payments')">Xem tất cả</button></div>
          <div class="table-wrap"><table><thead><tr><th>Mã biên lai</th><th>Học viên</th><th>Số tiền</th><th>Hình thức</th></tr></thead><tbody>${recentHtml}</tbody></table></div>
        </div>
      </div>
    `;
  } else if (role === 'ACADEMIC') {
    const o = state.overview || {};
    container.innerHTML = `
      <div class="welcome-banner">
        <div>
          <h3>Xin chào Phòng Giáo vụ — ${state.user.fullName}!</h3>
          <p>Điều phối chương trình đào tạo, mở lớp học và phân công giảng viên phụ trách.</p>
        </div>
        <button class="btn btn-gold" onclick="switchView('courses')">Quản lý Khóa học &rarr;</button>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Khóa học đang áp dụng</div><div class="kpi-value">${state.courses.length}</div><div class="kpi-note">Chương trình đào tạo</div></div>
        <div class="kpi-card"><div class="kpi-label">Lớp học đang mở</div><div class="kpi-value">${state.classes.length}</div><div class="kpi-note">Phân công giảng dạy</div></div>
        <div class="kpi-card"><div class="kpi-label">Giảng viên cơ hữu</div><div class="kpi-value">${state.users.length}</div><div class="kpi-note">Sẵn sàng nhận lớp</div></div>
        <div class="kpi-card"><div class="kpi-label">Tỷ lệ Đạt toàn trung tâm</div><div class="kpi-value">${o.passRate || 0}%</div><div class="kpi-note">Chuyên cần: ${o.attendanceRate || 0}%</div></div>
      </div>
      <div class="card">
        <div class="card-header"><h3>Tình hình phân công Giảng viên & Sĩ số lớp</h3><button class="btn btn-sm btn-primary" onclick="switchView('classes')">Mở lớp / Phân công</button></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Lớp học</th><th>Khóa học</th><th>Giảng viên</th><th>Lịch học</th><th>Phòng</th><th>Sĩ số</th></tr></thead>
            <tbody>${state.classes.map(c => `
              <tr><td><strong>${c.name}</strong></td><td>${c.course?.name || ''}</td><td>${c.teacher?.fullName || 'Chưa phân công'}</td><td>${c.scheduleText}</td><td>${c.room}</td><td><span class="badge badge-indigo">${c.enrolledCount}/${c.maxStudents}</span></td></tr>
            `).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
  } else if (role === 'TEACHER') {
    const myClasses = state.classes.filter(c => c.teacher && c.teacher.id === state.user.id);
    const totalMyStudents = myClasses.reduce((s, c) => s + (c.enrolledCount || 0), 0);
    container.innerHTML = `
      <div class="welcome-banner">
        <div>
          <h3>Xin chào Giảng viên ${state.user.fullName}!</h3>
          <p>Bạn đang phụ trách ${myClasses.length} lớp học với tổng số ${totalMyStudents} học viên.</p>
        </div>
        <button class="btn btn-gold" onclick="switchView('academic')">Điểm danh & Nhập điểm ngay &rarr;</button>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Lớp tôi phụ trách</div><div class="kpi-value">${myClasses.length}</div><div class="kpi-note">Học kỳ hiện tại</div></div>
        <div class="kpi-card"><div class="kpi-label">Tổng học viên đang dạy</div><div class="kpi-value">${totalMyStudents}</div><div class="kpi-note">Trong các lớp được phân công</div></div>
        <div class="kpi-card"><div class="kpi-label">Trạng thái giảng dạy</div><div class="kpi-value">Sẵn sàng</div><div class="kpi-note">Cập nhật điểm danh theo buổi</div></div>
      </div>
      <div class="card">
        <h3>Lịch giảng dạy trong tuần (Thời khóa biểu)</h3>
        ${buildWeeklyTimetableHtml(myClasses, 'Trống lịch')}
      </div>
      <div class="card">
        <h3>Danh sách lớp phụ trách</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tên lớp</th><th>Khóa học</th><th>Lịch học</th><th>Phòng</th><th>Sĩ số</th><th>Thao tác</th></tr></thead>
            <tbody>${myClasses.map(c => `
              <tr>
                <td><strong>${c.name}</strong></td>
                <td>${c.course?.name}</td>
                <td>${c.scheduleText}</td>
                <td>${c.room}</td>
                <td><span class="badge badge-indigo">${c.enrolledCount}/${c.maxStudents}</span></td>
                <td><button class="btn btn-sm btn-primary" onclick="switchView('academic')">Điểm danh / Điểm</button></td>
              </tr>
            `).join('') || '<tr><td colspan="6" class="muted">Chưa được phân công lớp nào</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    // STUDENT HOME
    const myEnrolls = state.enrollments;
    const totalFee = myEnrolls.reduce((s, e) => s + Number(e.courseClass?.course?.tuitionFee || 0), 0);
    const totalPaid = myEnrolls.reduce((s, e) => s + Number(e.tuitionPaid || 0), 0);
    const remain = Math.max(0, totalFee - totalPaid);

    container.innerHTML = `
      <div class="welcome-banner">
        <div>
          <h3>Chào mừng học viên ${state.user.fullName}!</h3>
          <p>Theo dõi thời khóa biểu, kết quả 4 kỹ năng và học phí cá nhân của bạn tại ILA.</p>
        </div>
        <button class="btn btn-gold" onclick="switchView('classes')">Đăng ký lớp học mới &rarr;</button>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Lớp đang theo học</div><div class="kpi-value">${myEnrolls.length}</div><div class="kpi-note">Khóa học đã ghi danh</div></div>
        <div class="kpi-card"><div class="kpi-label">Học phí đã đóng</div><div class="kpi-value">${fmtMoney(totalPaid)}</div><div class="kpi-note">Trên tổng ${fmtMoney(totalFee)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Học phí còn lại</div><div class="kpi-value">${fmtMoney(remain)}</div><div class="kpi-note">${remain === 0 ? 'Đã hoàn thành học phí' : 'Vui lòng liên hệ quầy ghi danh'}</div></div>
      </div>
      <div class="card">
        <h3>Lịch học trong tuần (Thời khóa biểu cá nhân)</h3>
        ${buildWeeklyTimetableHtml(myEnrolls.map(e => e.courseClass), 'Nghỉ')}
      </div>
      <div class="card">
        <h3>Các lớp đã đăng ký</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Lớp học</th><th>Khóa học</th><th>Giảng viên</th><th>Lịch học</th><th>Phòng</th><th>Học phí</th><th>Thao tác</th></tr></thead>
            <tbody>${myEnrolls.map(e => `
              <tr>
                <td><strong>${e.courseClass?.name}</strong></td>
                <td>${e.courseClass?.course?.name}</td>
                <td>${e.courseClass?.teacher?.fullName || 'Đang cập nhật'}</td>
                <td>${e.courseClass?.scheduleText}</td>
                <td>${e.courseClass?.room}</td>
                <td><span class="badge ${e.paymentStatus === 'PAID' ? 'badge-green' : (e.paymentStatus === 'PARTIAL' ? 'badge-yellow' : 'badge-red')}">${e.paymentStatus}</span></td>
                <td>${e.paymentStatus === 'UNPAID' ? `<button class="btn btn-sm btn-danger" onclick="cancelEnroll(${e.id})">Hủy đăng ký</button>` : '<span class="muted">Đã xác nhận</span>'}</td>
              </tr>
            `).join('') || '<tr><td colspan="7" class="muted">Bạn chưa ghi danh lớp học nào. Hãy vào mục Lịch khai giảng để đăng ký!</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    `;
  }
}

// =========================================================
// CHARTS & REPORTS (ADMIN, STAFF ONLY)
// =========================================================
function buildBarChartSvg(items) {
  if (!items || items.length === 0) return '<p class="muted">Chưa có dữ liệu</p>';
  const maxVal = Math.max(...items.map(i => Number(i.amount)), 1);
  const w = 460, h = 210, padB = 34, padT = 22, barW = 54;
  const gap = (w - 40) / items.length;
  const bars = items.map((item, idx) => {
    const val = Number(item.amount);
    const barH = Math.max(6, ((h - padB - padT) * val) / maxVal);
    const x = 28 + idx * gap + (gap - barW) / 2;
    const y = h - padB - barH;
    const labelVal = val >= 1000000 ? (val / 1000000).toFixed(1) + 'M' : fmtMoney(val);
    return `<g>
      <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="7" fill="#4f46e5" />
      <text x="${x + barW/2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">${labelVal}</text>
      <text x="${x + barW/2}" y="${h - 12}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#475569">${item.code}</text>
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;"><line x1="20" y1="${h - padB}" x2="${w - 10}" y2="${h - padB}" stroke="#cbd5e1" stroke-width="1.5"/>${bars}</svg>`;
}

function buildDonutChartHtml(segments, centerLabel, centerValue) {
  const total = segments.reduce((s, x) => s + Number(x.value), 0);
  if (total === 0) return '<p class="muted">Chưa có dữ liệu thống kê</p>';
  const r = 54, cx = 74, cy = 74, circ = 2 * Math.PI * r;
  let offset = 0;
  const circles = segments.filter(s => Number(s.value) > 0).map(s => {
    const dash = (Number(s.value) / total) * circ;
    const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="transparent" stroke="${s.color}" stroke-width="18"
      stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})" />`;
    offset += dash;
    return el;
  }).join('');
  const legend = segments.map(s => {
    const pct = Math.round((Number(s.value) / total) * 100);
    return `<div class="legend-item"><div class="legend-left"><span class="legend-dot" style="background:${s.color}"></span><span>${s.label}</span></div><strong>${s.value} (${pct}%)</strong></div>`;
  }).join('');
  return `<div class="donut-wrap"><svg width="148" height="148" viewBox="0 0 148 148"><circle cx="${cx}" cy="${cy}" r="${r}" fill="transparent" stroke="#e2e8f0" stroke-width="18"/>${circles}<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="11" fill="#64748b">${centerLabel}</text><text x="${cx}" y="${cy + 15}" text-anchor="middle" font-size="15" font-weight="800" fill="#141e46">${centerValue}</text></svg><div class="chart-legend">${legend}</div></div>`;
}

function renderReports() {
  const o = state.overview;
  if (!o) return;
  document.getElementById('report-kpi-strip').innerHTML = `
    <div class="mini-stat"><span>Tổng doanh thu thực thu</span><strong>${fmtMoney(o.totalRevenue)}</strong></div>
    <div class="mini-stat"><span>Công nợ học phí còn lại</span><strong>${fmtMoney(o.totalDebt)}</strong></div>
    <div class="mini-stat"><span>Tỷ lệ học viên Đạt (PASS)</span><strong>${o.passRate}%</strong></div>
    <div class="mini-stat"><span>Tỷ lệ chuyên cần chung</span><strong>${o.attendanceRate}%</strong></div>
  `;
  document.getElementById('chart-revenue-course').innerHTML = buildBarChartSvg(o.revenueByCourse || []);
  const ps = o.paymentStatuses || {};
  document.getElementById('chart-payment-status').innerHTML = buildDonutChartHtml([
    { label: 'Đã đóng đủ', value: ps.PAID || 0, color: '#10b981' },
    { label: 'Đóng một phần', value: ps.PARTIAL || 0, color: '#f59e0b' },
    { label: 'Chưa đóng', value: ps.UNPAID || 0, color: '#ef4444' }
  ], 'Ghi danh', o.totalEnrollments);
  const gs = o.gradeStats || {};
  document.getElementById('chart-grade-eval').innerHTML = buildDonutChartHtml([
    { label: 'Đạt (≥ 5.0)', value: gs.PASS || 0, color: '#4f46e5' },
    { label: 'Chưa đạt (< 5.0)', value: gs.FAIL || 0, color: '#f43f5e' }
  ], 'Tỷ lệ Đạt', `${o.passRate}%`);
  const as = o.attendanceStats || {};
  document.getElementById('chart-attendance-eval').innerHTML = buildDonutChartHtml([
    { label: 'Có mặt', value: as.PRESENT || 0, color: '#10b981' },
    { label: 'Đi muộn', value: as.LATE || 0, color: '#f59e0b' },
    { label: 'Vắng mặt', value: as.ABSENT || 0, color: '#ef4444' }
  ], 'Chuyên cần', `${o.attendanceRate}%`);

  document.getElementById('report-class-table').innerHTML = (o.classStats || []).map(c => {
    const pct = Math.min(100, Math.round((c.enrolled / c.maxStudents) * 100));
    const evalText = pct >= 75 ? '<span class="badge badge-green">Tốt</span>'
      : (pct >= 30 ? '<span class="badge badge-indigo">Ổn định</span>' : '<span class="badge badge-yellow">Cần tuyển thêm</span>');
    return `<tr><td><strong>${c.className}</strong></td><td>${c.courseName}</td><td>${c.teacherName}</td><td>${c.enrolled} / ${c.maxStudents}</td><td>${pct}%</td><td>${evalText}</td></tr>`;
  }).join('');
}

// =========================================================
// COURSES, CLASSES, ENROLLMENTS, USERS, ACADEMIC, PAYMENTS
// =========================================================
function renderCourses() {
  const q = document.getElementById('course-search').value.toLowerCase();
  const lang = document.getElementById('course-lang-filter').value;
  const canEdit = state.user.role === 'ACADEMIC';
  const filtered = state.courses.filter(c =>
    (!q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)) &&
    (!lang || c.language === lang)
  );
  document.getElementById('courses-tbody').innerHTML = filtered.map(c => `
    <tr>
      <td><strong>${c.code}</strong></td><td>${c.name}</td><td>${c.language}</td><td>${c.level}</td>
      <td>${c.totalSessions} buổi</td><td><strong>${fmtMoney(c.tuitionFee)}</strong></td>
      <td>${canEdit ? `<button class="btn btn-sm btn-danger" onclick="deleteCourse(${c.id})">Xóa</button>` : '-'}</td>
    </tr>
  `).join('');
}
document.getElementById('course-search').addEventListener('input', renderCourses);
document.getElementById('course-lang-filter').addEventListener('change', renderCourses);

window.deleteCourse = async (id) => {
  try { await apiFetch(`/api/courses/${id}`, { method: 'DELETE' }); toast('Đã xóa khóa học'); refreshAllData(); }
  catch { toast('Không thể xóa khóa học đang có lớp mở', 'error'); }
};

function renderClasses() {
  const role = state.user.role;
  const list = role === 'TEACHER' ? state.classes.filter(c => c.teacher && c.teacher.id === state.user.id) : state.classes;
  const enrollByClass = new Map(state.enrollments.map(e => [e.courseClass?.id, e]));
  document.getElementById('classes-tbody').innerHTML = list.map(cl => {
    let action = '';
    if (role === 'STUDENT') {
      const enr = enrollByClass.get(cl.id);
      if (enr) {
        action = enr.paymentStatus === 'UNPAID'
          ? `<button class="btn btn-sm btn-danger" onclick="cancelEnroll(${enr.id})">Hủy đăng ký</button>`
          : '<span class="badge badge-green">Đã đóng học phí</span>';
      } else {
        action = `<button class="btn btn-sm btn-primary" onclick="selfEnroll(${cl.id})">Đăng ký lớp</button>`;
      }
    }
    return `<tr>
      <td><strong>${cl.name}</strong></td><td>${cl.course?.name || ''}</td><td>${cl.teacher?.fullName || 'Chưa phân công'}</td>
      <td>${cl.scheduleText}</td><td>${cl.room || ''}</td>
      <td><span class="badge badge-indigo">${cl.enrolledCount}/${cl.maxStudents}</span></td>
      <td><span class="badge badge-green">${cl.status}</span></td>
      <td>${action}</td>
    </tr>`;
  }).join('');
}

window.cancelEnroll = async (enrollmentId) => {
    try {
    await apiFetch(`/api/enrollments/${enrollmentId}`, { method: 'DELETE' });
    toast('Đã hủy đăng ký lớp học!');
    refreshAllData();
  } catch (err) { toast(err.message, 'error'); }
};

window.selfEnroll = async (classId) => {
  try {
    await apiFetch('/api/enrollments', { method: 'POST', body: JSON.stringify({ classId }) });
    toast('Đăng ký lớp học thành công!');
    refreshAllData();
  } catch (err) { toast(err.message, 'error'); }
};

function renderEnrollments() {
  const students = state.users.filter(u => u.role === 'STUDENT');
  document.getElementById('enroll-student').innerHTML = students.map(s => `<option value="${s.id}">${s.fullName} (${s.email})</option>`).join('');
  document.getElementById('enroll-class').innerHTML = state.classes.map(c => `<option value="${c.id}">${c.name} — ${c.course?.name} (${c.enrolledCount}/${c.maxStudents})</option>`).join('');
  document.getElementById('enrollments-tbody').innerHTML = state.enrollments.map(e => {
    const fee = e.courseClass?.course?.tuitionFee || 0;
    const badgeCls = e.paymentStatus === 'PAID' ? 'badge-green' : (e.paymentStatus === 'PARTIAL' ? 'badge-yellow' : 'badge-red');
    return `<tr><td><strong>${e.student?.fullName}</strong></td><td>${e.courseClass?.name}</td><td>${fmtMoney(fee)}</td><td>${fmtMoney(e.tuitionPaid)}</td><td><span class="badge ${badgeCls}">${e.paymentStatus}</span></td></tr>`;
  }).join('');
}

document.getElementById('enroll-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/enrollments', {
      method: 'POST',
      body: JSON.stringify({ studentId: Number(document.getElementById('enroll-student').value), classId: Number(document.getElementById('enroll-class').value) })
    });
    toast('Ghi danh học viên thành công!'); refreshAllData();
  } catch (err) { toast(err.message, 'error'); }
});

window.filterUsers = (role, btn) => {
  state.userFilter = role;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderUsers();
};

function renderUsers() {
  const list = state.userFilter === 'ALL' ? state.users : state.users.filter(u => u.role === state.userFilter);
  document.getElementById('users-tbody').innerHTML = list.map(u => `
    <tr><td><strong>${u.fullName}</strong></td><td>${u.email}</td><td>${u.phone || '-'}</td><td><span class="badge badge-indigo">${u.role}</span></td><td><span class="badge badge-green">${u.status}</span></td></tr>
  `).join('');
}

function renderAcademicSelectors() {
  const role = state.user.role;
  let visibleClasses = state.classes;
  if (role === 'TEACHER') visibleClasses = state.classes.filter(c => c.teacher && c.teacher.id === state.user.id);
  if (role === 'STUDENT') {
    const myIds = new Set(state.enrollments.map(e => e.courseClass?.id));
    visibleClasses = state.classes.filter(c => myIds.has(c.id));
  }
  const sel = document.getElementById('academic-class-select');
  sel.innerHTML = visibleClasses.map(c => `<option value="${c.id}">${c.name} — ${c.course?.name}</option>`).join('') || '<option value="">Không có lớp</option>';
  if (visibleClasses.length > 0) loadClassAcademicData();
}
document.getElementById('academic-class-select').addEventListener('change', loadClassAcademicData);
document.getElementById('academic-session-select').addEventListener('change', loadAttendancesForSession);

async function loadClassAcademicData() {
  const classId = document.getElementById('academic-class-select').value;
  if (!classId) return;
  const [sessions, enrolls, grades] = await Promise.all([
    apiFetch(`/api/academic/classes/${classId}/sessions`),
    apiFetch(`/api/enrollments?classId=${classId}`),
    apiFetch(`/api/academic/classes/${classId}/grades`)
  ]);
  const sessSel = document.getElementById('academic-session-select');
  sessSel.innerHTML = (sessions || []).map(s => `<option value="${s.id}">Buổi ${s.sessionNumber} (${s.sessionDate}) - ${s.topic || ''}</option>`).join('') || '<option value="">Chưa có buổi học</option>';

  const filteredEnrolls = state.user.role === 'STUDENT'
    ? (enrolls || []).filter(e => e.student.id === state.user.id && e.courseClass.id == classId)
    : (enrolls || []);
  await loadAttendancesForSession(filteredEnrolls);

  const canGrade = state.user.role === 'TEACHER';
  const gradeMap = new Map((grades || []).map(g => [g.enrollment.id, g]));
  document.getElementById('grades-tbody').innerHTML = filteredEnrolls.map(e => {
    const g = gradeMap.get(e.id) || { listening: 0, speaking: 0, reading: 0, writing: 0, finalScore: 0, result: '-' };
    const badgeCls = g.result === 'PASS' ? 'badge-green' : (g.result === 'FAIL' ? 'badge-red' : 'badge-yellow');
    return `<tr>
      <td><strong>${e.student.fullName}</strong></td>
      <td><input type="number" step="0.5" min="0" max="10" id="g-l-${e.id}" value="${g.listening}" style="width:60px" ${canGrade ? '' : 'disabled'}/></td>
      <td><input type="number" step="0.5" min="0" max="10" id="g-s-${e.id}" value="${g.speaking}" style="width:60px" ${canGrade ? '' : 'disabled'}/></td>
      <td><input type="number" step="0.5" min="0" max="10" id="g-r-${e.id}" value="${g.reading}" style="width:60px" ${canGrade ? '' : 'disabled'}/></td>
      <td><input type="number" step="0.5" min="0" max="10" id="g-w-${e.id}" value="${g.writing}" style="width:60px" ${canGrade ? '' : 'disabled'}/></td>
      <td><strong>${g.finalScore}</strong> <span class="badge ${badgeCls}">${g.result || '-'}</span></td>
      <td>${canGrade ? `<button class="btn btn-sm btn-primary" onclick="saveGrade(${e.id})">Lưu</button>` : ''}</td>
    </tr>`;
  }).join('');
}

async function loadAttendancesForSession(enrollsArg) {
  const classId = document.getElementById('academic-class-select').value;
  const sessionId = document.getElementById('academic-session-select').value;
  const canEdit = state.user.role === 'TEACHER';
  let enrolls = Array.isArray(enrollsArg) ? enrollsArg : await apiFetch(`/api/enrollments?classId=${classId}`);
  if (state.user.role === 'STUDENT') enrolls = (enrolls || []).filter(e => e.student.id === state.user.id && e.courseClass.id == classId);
  const atts = sessionId ? await apiFetch(`/api/academic/sessions/${sessionId}/attendances`) : [];
  const attMap = new Map((atts || []).map(a => [a.student.id, a]));
  document.getElementById('attendance-tbody').innerHTML = (enrolls || []).map(e => {
    const a = attMap.get(e.student.id);
    const st = a ? a.status : 'PRESENT';
    return `<tr data-student-id="${e.student.id}">
      <td><strong>${e.student.fullName}</strong></td>
      <td><select class="att-status" ${canEdit ? '' : 'disabled'}>
        <option value="PRESENT" ${st === 'PRESENT' ? 'selected' : ''}>Có mặt</option>
        <option value="LATE" ${st === 'LATE' ? 'selected' : ''}>Đi muộn</option>
        <option value="ABSENT" ${st === 'ABSENT' ? 'selected' : ''}>Vắng</option>
      </select></td>
      <td><input type="text" class="att-note" value="${a?.note || ''}" placeholder="Ghi chú..." ${canEdit ? '' : 'disabled'} /></td>
    </tr>`;
  }).join('');
}

document.getElementById('btn-create-session').addEventListener('click', async () => {
  const classId = document.getElementById('academic-class-select').value;
  const topic = prompt('Nhập chủ đề buổi học hôm nay:', 'Luyện tập kỹ năng giao tiếp');
  if (topic === null) return;
  try {
    await apiFetch(`/api/academic/classes/${classId}/sessions`, { method: 'POST', body: JSON.stringify({ sessionNumber: 3, topic }) });
    toast('Đã tạo buổi học mới'); loadClassAcademicData();
  } catch (err) { toast(err.message, 'error'); }
});

document.getElementById('btn-save-attendance').addEventListener('click', async () => {
  const sessionId = document.getElementById('academic-session-select').value;
  if (!sessionId) return toast('Vui lòng tạo buổi học trước', 'error');
  const items = Array.from(document.querySelectorAll('#attendance-tbody tr')).map(tr => ({
    studentId: Number(tr.dataset.studentId),
    status: tr.querySelector('.att-status').value,
    note: tr.querySelector('.att-note').value
  }));
  await apiFetch(`/api/academic/sessions/${sessionId}/attendances`, { method: 'POST', body: JSON.stringify(items) });
  toast('Đã lưu điểm danh thành công!'); refreshAllData();
});

window.saveGrade = async (enrollmentId) => {
  try {
    await apiFetch('/api/academic/grades', {
      method: 'POST',
      body: JSON.stringify({
        enrollmentId,
        listening: Number(document.getElementById(`g-l-${enrollmentId}`).value),
        speaking: Number(document.getElementById(`g-s-${enrollmentId}`).value),
        reading: Number(document.getElementById(`g-r-${enrollmentId}`).value),
        writing: Number(document.getElementById(`g-w-${enrollmentId}`).value)
      })
    });
    toast('Đã cập nhật điểm số!'); refreshAllData();
  } catch (err) { toast(err.message, 'error'); }
};

function renderPayments() {
  const canCollect = state.user.role === 'STAFF';
  const isStudent = state.user.role === 'STUDENT';
  document.getElementById('tuition-tbody').innerHTML = state.enrollments.map(e => {
    const fee = Number(e.courseClass?.course?.tuitionFee || 0);
    const paid = Number(e.tuitionPaid || 0);
    const remain = Math.max(0, fee - paid);
    const badgeCls = e.paymentStatus === 'PAID' ? 'badge-green' : (e.paymentStatus === 'PARTIAL' ? 'badge-yellow' : 'badge-red');
    let actionBtn = '-';
    if (remain > 0) {
      if (canCollect) actionBtn = `<button class="btn btn-sm btn-primary" onclick="openPayModal(${e.id}, ${remain}, '${e.student?.fullName}')">Thu tiền</button>`;
      else if (isStudent) actionBtn = `<button class="btn btn-sm btn-primary" onclick="openPayModal(${e.id}, ${remain}, '${e.courseClass?.name}')">Nộp học phí</button>`;
    } else {
      actionBtn = '<span class="badge badge-green">Hoàn tất</span>';
    }
    return `<tr>
      <td><strong>${e.student?.fullName}</strong></td><td>${e.courseClass?.name}</td>
      <td>${fmtMoney(fee)}</td><td>${fmtMoney(paid)}</td><td><strong>${fmtMoney(remain)}</strong></td>
      <td><span class="badge ${badgeCls}">${e.paymentStatus}</span></td>
      <td>${actionBtn}</td>
    </tr>`;
  }).join('');

  document.getElementById('payments-tbody').innerHTML = state.payments.map((p, idx) => `
    <tr>
      <td><strong>${p.receiptCode}</strong></td><td>${p.enrollment?.student?.fullName || ''}</td><td>${p.enrollment?.courseClass?.name || ''}</td>
      <td><strong>${fmtMoney(p.amount)}</strong></td><td><span class="badge badge-indigo">${p.method === 'BANK_TRANSFER' ? 'Chuyển khoản' : 'Tiền mặt'}</span></td>
      <td>${new Date(p.paidAt).toLocaleString('vi-VN')}</td>
      <td><button class="btn btn-sm btn-outline" onclick="openReceiptModal(${idx})">${state.user.role === 'STUDENT' ? 'Xem chi tiết' : 'Xem & In'}</button></td>
    </tr>
  `).join('');
}

window.openReceiptModal = (idx) => {
  const p = state.payments[idx];
  if (!p) return;
  openModal(`Biên lai thu học phí — ${p.receiptCode}`, `
    <div class="receipt-box">
      <div style="text-align:center;font-weight:800;font-size:16px;color:#141e46">ILA LANGUAGE CENTER</div>
      <div style="text-align:center;font-size:12px;color:#64748b;margin-bottom:12px">PHIẾU THU HỌC PHÍ ĐIỆN TỬ</div>
      <div><strong>Mã biên lai:</strong> ${p.receiptCode}</div>
      <div><strong>Học viên:</strong> ${p.enrollment?.student?.fullName}</div>
      <div><strong>Lớp học:</strong> ${p.enrollment?.courseClass?.name}</div>
      <div><strong>Số tiền thu:</strong> ${fmtMoney(p.amount)}</div>
      <div><strong>Hình thức:</strong> ${p.method === 'BANK_TRANSFER' ? 'Chuyển khoản ngân hàng' : 'Tiền mặt tại quầy'}</div>
      <div><strong>Ngày lập:</strong> ${new Date(p.paidAt).toLocaleString('vi-VN')}</div>
    </div>
    ${state.user.role !== 'STUDENT' ? '<button class="btn btn-primary btn-full mt-12" onclick="window.print()">In biên lai</button>' : ''}
  `);
};

function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal-backdrop').classList.remove('hidden');
}
window.closeModal = () => document.getElementById('modal-backdrop').classList.add('hidden');

document.getElementById('btn-open-course-modal').addEventListener('click', () => {
  openModal('Thêm khóa học mới', `
    <form id="m-course-form">
      <div class="form-group"><label>Mã khóa</label><input id="mc-code" required /></div>
      <div class="form-group"><label>Tên khóa học</label><input id="mc-name" required /></div>
      <div class="form-group"><label>Ngôn ngữ</label><input id="mc-lang" value="Tiếng Anh" required /></div>
      <div class="form-group"><label>Trình độ</label><input id="mc-level" value="Trung cấp" required /></div>
      <div class="form-group"><label>Số buổi</label><input type="number" id="mc-sessions" value="30" required /></div>
      <div class="form-group"><label>Học phí (VNĐ)</label><input type="number" id="mc-fee" value="5000000" required /></div>
      <button type="submit" class="btn btn-primary btn-full">Lưu khóa học</button>
    </form>
  `);
  document.getElementById('m-course-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/courses', { method: 'POST', body: JSON.stringify({
        code: document.getElementById('mc-code').value, name: document.getElementById('mc-name').value,
        language: document.getElementById('mc-lang').value, level: document.getElementById('mc-level').value,
        totalSessions: Number(document.getElementById('mc-sessions').value), tuitionFee: Number(document.getElementById('mc-fee').value)
      })});
      closeModal(); toast('Đã thêm khóa học mới'); refreshAllData();
    } catch (err) { toast(err.message, 'error'); }
  };
});

document.getElementById('btn-open-class-modal').addEventListener('click', () => {
  const teachers = state.users.filter(u => u.role === 'TEACHER');
  openModal('Mở lớp học mới', `
    <form id="m-class-form">
      <div class="form-group"><label>Khóa học</label><select id="mcl-course">${state.courses.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select></div>
      <div class="form-group"><label>Giảng viên</label><select id="mcl-teacher">${teachers.map(t => `<option value="${t.id}">${t.fullName}</option>`).join('')}</select></div>
      <div class="form-group"><label>Tên lớp</label><input id="mcl-name" required /></div>
      <div class="form-group"><label>Lịch học</label><input id="mcl-schedule" required /></div>
      <div class="form-group"><label>Phòng học</label><input id="mcl-room" value="P.301" required /></div>
      <div class="form-group"><label>Sĩ số tối đa</label><input type="number" id="mcl-max" value="20" required /></div>
      <button type="submit" class="btn btn-primary btn-full">Mở lớp</button>
    </form>
  `);
  document.getElementById('m-class-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/classes', { method: 'POST', body: JSON.stringify({
        courseId: Number(document.getElementById('mcl-course').value), teacherId: Number(document.getElementById('mcl-teacher').value),
        name: document.getElementById('mcl-name').value, scheduleText: document.getElementById('mcl-schedule').value,
        room: document.getElementById('mcl-room').value, maxStudents: Number(document.getElementById('mcl-max').value)
      })});
      closeModal(); toast('Đã mở lớp học mới'); refreshAllData();
    } catch (err) { toast(err.message, 'error'); }
  };
});

document.getElementById('btn-open-user-modal').addEventListener('click', () => {
  openModal('Thêm tài khoản mới', `
    <form id="m-user-form">
      <div class="form-group"><label>Họ và tên</label><input id="mu-name" required /></div>
      <div class="form-group"><label>Email</label><input type="email" id="mu-email" required /></div>
      <div class="form-group"><label>Số điện thoại</label><input id="mu-phone" /></div>
      <div class="form-group"><label>Vai trò</label><select id="mu-role">${state.user.role === 'ADMIN' ? '<option value="ACADEMIC">Phòng Giáo vụ</option><option value="STAFF">Kế toán / Ghi danh</option><option value="TEACHER">Giảng viên</option><option value="STUDENT">Học viên</option>' : '<option value="STUDENT">Học viên</option>'}</select></div>
      <button type="submit" class="btn btn-primary btn-full">Tạo tài khoản (MK mặc định: 123456)</button>
    </form>
  `);
  document.getElementById('m-user-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/users', { method: 'POST', body: JSON.stringify({
        fullName: document.getElementById('mu-name').value, email: document.getElementById('mu-email').value,
        phone: document.getElementById('mu-phone').value, role: document.getElementById('mu-role').value
      })});
      closeModal(); toast('Đã tạo tài khoản mới'); refreshAllData();
    } catch (err) { toast(err.message, 'error'); }
  };
});

window.openPayModal = (enrollmentId, remain, labelName) => {
  const isStudent = state.user.role === 'STUDENT';
  const title = isStudent ? `Nộp học phí trực tuyến — ${labelName}` : `Thu học phí tại quầy — ${labelName}`;
  const methodOptions = isStudent
    ? '<option value="BANK_TRANSFER">Chuyển khoản ngân hàng / VietQR</option>'
    : '<option value="BANK_TRANSFER">Chuyển khoản</option><option value="CASH">Tiền mặt</option>';
  const bankInfo = isStudent ? `
    <div class="receipt-box" style="margin-bottom:14px">
      <div><strong>Ngân hàng:</strong> Vietcombank — CN Đà Nẵng</div>
      <div><strong>Số tài khoản:</strong> 0041 0009 88888 (ILA Language Center)</div>
      <div><strong>Nội dung CK:</strong> HP ${labelName} - ${state.user.fullName}</div>
    </div>` : '';

  openModal(title, `
    ${bankInfo}
    <form id="m-pay-form">
      <div class="form-group"><label>Số tiền thanh toán (VNĐ)</label><input type="number" id="mp-amount" value="${remain}" max="${remain}" min="1000" required /></div>
      <div class="form-group"><label>Phương thức</label><select id="mp-method">${methodOptions}</select></div>
      <button type="submit" class="btn btn-primary btn-full">${isStudent ? 'Xác nhận nộp học phí' : 'Xác nhận thu & Xuất biên lai'}</button>
    </form>
  `);
  document.getElementById('m-pay-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/payments', { method: 'POST', body: JSON.stringify({
        enrollmentId, amount: Number(document.getElementById('mp-amount').value), method: document.getElementById('mp-method').value
      })});
      closeModal(); toast(isStudent ? 'Nộp học phí thành công!' : 'Thu học phí thành công!'); refreshAllData();
    } catch (err) { toast(err.message, 'error'); }
  };
};

initApp();
