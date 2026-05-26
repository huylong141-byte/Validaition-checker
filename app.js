// ========================
// UTILS
// ========================
function daysUntil(dateStr) {
  if (!dateStr) return 9999;
  const today = new Date(); today.setHours(0,0,0,0);
  const target = new Date(dateStr);
  return Math.ceil((target - today) / 86400000);
}

function getColor(days, isComplete = false) {
  if (isComplete) return 'complete';
  if (days <= 20) return 'red';
  if (days <= 30) return 'yellow';
  return 'green';
}

function colorLabel(days, isComplete = false) {
  const c = getColor(days, isComplete);
  if (c === 'complete') return `<span class="status-badge" style="background:rgba(59,130,246,.15);color:var(--accent2)">✅ Hoàn thành</span>`;
  if (c === 'red') return `<span class="status-badge status-red">🔴 Cấp bách</span>`;
  if (c === 'yellow') return `<span class="status-badge status-yellow">⚠️ Sắp hết</span>`;
  return `<span class="status-badge status-green">🟢 Còn hạn</span>`;
}

function daysCell(days, isComplete = false) {
  if (isComplete) return `<span class="days-cell" style="color:var(--text-muted)">--</span>`;
  const c = getColor(days);
  const txt = days < 0 ? `Quá hạn ${Math.abs(days)} ngày` : `${days} ngày`;
  return `<span class="days-cell days-${c}">${txt}</span>`;
}

function formatDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  return dt.toLocaleDateString('vi-VN');
}

function genId(arr) {
  return arr.length ? Math.max(...arr.map(x => x.id)) + 1 : 1;
}

// ========================
// NAVIGATION
// ========================
let currentPage = 'dashboard';
let charts = {};

function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  currentPage = page;
  if (page === 'dashboard') renderDashboard();
  if (page === 'charts') renderCharts();
  if (page === 'thietbi') renderThietBi();
  if (page === 'capa') renderCapa();
  if (page === 'thamdinh') renderThamDinh();
}

// ========================
// DASHBOARD
// ========================
function isItemComplete(r) {
  return r.ngayHoan || (r.theoDoi && r.theoDoi.toLowerCase().includes('complete')) || (r.theoDoi && r.theoDoi.toLowerCase().includes('hoàn thành'));
}

function getAllItems() {
  const items = [];
  appData.thietbi.forEach(r => items.push({ name: r.ten, date: r.hanHC, type: 'Thiết bị', cat: 'thietbi' }));
  appData.capa.forEach(r => items.push({ name: r.ma + ' - ' + (r.tonTai || r.hanhDong || r.moTa), date: r.hanDong, type: r.loai, cat: 'capa', isComplete: isItemComplete(r) }));
  appData.thamdinh.forEach(r => items.push({ name: r.ten, date: r.hanTaiTD, type: 'Thẩm định ' + r.loai, cat: 'thamdinh' }));
  return items;
}

function renderDashboard() {
  const all = getAllItems();
  let red = 0, yellow = 0, green = 0, complete = 0;
  all.forEach(i => {
    const d = daysUntil(i.date);
    const c = getColor(d, i.isComplete);
    if (c === 'complete') complete++;
    else if (c === 'red') red++;
    else if (c === 'yellow') yellow++;
    else green++;
  });

  document.getElementById('kpiGrid').innerHTML = `
    <div class="kpi-card"><div class="kpi-label">Tổng mục</div><div class="kpi-value" style="color:var(--accent2)">${all.length}</div><div class="kpi-sub">Tất cả hạng mục</div></div>
    <div class="kpi-card"><div class="kpi-label">🔴 Cấp bách</div><div class="kpi-value" style="color:var(--red)">${red}</div><div class="kpi-sub">≤ 20 ngày</div></div>
    <div class="kpi-card"><div class="kpi-label">⚠️ Sắp hết hạn</div><div class="kpi-value" style="color:var(--yellow)">${yellow}</div><div class="kpi-sub">≤ 30 ngày</div></div>
    <div class="kpi-card"><div class="kpi-label">✅ Còn hạn</div><div class="kpi-value" style="color:var(--green)">${green}</div><div class="kpi-sub">&gt; 30 ngày</div></div>
    <div class="kpi-card"><div class="kpi-label">🔧 Thiết bị</div><div class="kpi-value" style="color:#a78bfa">${appData.thietbi.length}</div><div class="kpi-sub">Thiết bị hiệu chuẩn</div></div>
    <div class="kpi-card"><div class="kpi-label">📋 CAPA/CCF</div><div class="kpi-value" style="color:#f97316">${appData.capa.length}</div><div class="kpi-sub">Mục đang theo dõi</div></div>
  `;

  const sorted = [...all].sort((a, b) => daysUntil(a.date) - daysUntil(b.date)).slice(0, 15);
  document.getElementById('expiringSoon').innerHTML = sorted.map(i => {
    const d = daysUntil(i.date); const c = getColor(d);
    const txt = d < 0 ? `Quá ${Math.abs(d)}n` : `${d} ngày`;
    return `<div class="expire-item ${c}">
      <span class="expire-badge badge-${c}">${i.type}</span>
      <span class="expire-item-name">${i.name}</span>
      <span class="expire-item-days">${txt}</span>
    </div>`;
  }).join('');

  if (charts.pie) charts.pie.destroy();
  const ctx = document.getElementById('statusPieChart').getContext('2d');
  charts.pie = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Cấp bách (≤20n)', 'Sắp hết (≤30n)', 'Còn hạn (>30n)'],
      datasets: [{ data: [red, yellow, green], backgroundColor: ['#ef4444','#f59e0b','#22c55e'], borderWidth: 2, borderColor: '#1a2235' }]
    },
    options: { responsive: true, plugins: { legend: { labels: { color: '#8892a4', font: { size: 11 } } } } }
  });

  const now = new Date();
  const in30 = all.filter(i => { const d = daysUntil(i.date); return d >= 0 && d <= 30; })
    .sort((a,b) => daysUntil(a.date)-daysUntil(b.date));
  document.getElementById('calendarView').innerHTML = in30.length
    ? in30.map(i => {
        const d = daysUntil(i.date); const c = getColor(d);
        return `<div class="cal-item ${c}"><div class="cal-date">📅 ${formatDate(i.date)}</div>
          <div class="cal-name">${i.name}</div>
          <div class="cal-type ${c}">${i.type} — còn ${d} ngày</div></div>`;
      }).join('')
    : '<p style="color:var(--text-muted);font-size:13px">Không có mục nào sắp đến hạn trong 30 ngày tới.</p>';
}

// ========================
// CHARTS
// ========================
function switchChartTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  renderCharts(tab);
}

function renderCharts(tab) {
  // Trend line chart
  if (charts.line) charts.line.destroy();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    months.push(d.toLocaleDateString('vi-VN', { month: 'short', year: '2-digit' }));
  }
  const lineCtx = document.getElementById('trendLineChart').getContext('2d');
  charts.line = new Chart(lineCtx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        { label: 'Cấp bách', data: [2,3,1,4,2,getCountByColor('red')], borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,.1)', tension: .4, fill: true },
        { label: 'Sắp hết', data: [3,2,4,3,5,getCountByColor('yellow')], borderColor: '#f59e0b', backgroundColor: 'rgba(245,158,11,.1)', tension: .4, fill: true },
        { label: 'Còn hạn', data: [10,11,9,10,8,getCountByColor('green')], borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,.1)', tension: .4, fill: true },
      ]
    },
    options: { responsive: true, plugins: { legend: { labels: { color: '#8892a4' } } }, scales: { x: { ticks: { color: '#8892a4' }, grid: { color: '#2a3550' } }, y: { ticks: { color: '#8892a4' }, grid: { color: '#2a3550' } } } }
  });

  // Bar chart by category
  if (charts.bar) charts.bar.destroy();
  const barCtx = document.getElementById('categoryBarChart').getContext('2d');
  charts.bar = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels: ['Thiết bị', 'CAPA', 'CCF', 'Thẩm định'],
      datasets: [
        { label: 'Cấp bách', data: [
            appData.thietbi.filter(r=>getColor(daysUntil(r.hanHC))==='red').length,
            appData.capa.filter(r=>r.loai==='CAPA'&&getColor(daysUntil(r.hanDong), isItemComplete(r))==='red').length,
            appData.capa.filter(r=>r.loai==='CCF'&&getColor(daysUntil(r.hanDong), isItemComplete(r))==='red').length,
            appData.thamdinh.filter(r=>getColor(daysUntil(r.hanTaiTD))==='red').length
          ], backgroundColor: '#ef4444' },
        { label: 'Sắp hết', data: [
            appData.thietbi.filter(r=>getColor(daysUntil(r.hanHC))==='yellow').length,
            appData.capa.filter(r=>r.loai==='CAPA'&&getColor(daysUntil(r.hanDong), isItemComplete(r))==='yellow').length,
            appData.capa.filter(r=>r.loai==='CCF'&&getColor(daysUntil(r.hanDong), isItemComplete(r))==='yellow').length,
            appData.thamdinh.filter(r=>getColor(daysUntil(r.hanTaiTD))==='yellow').length
          ], backgroundColor: '#f59e0b' },
        { label: 'Còn hạn', data: [
            appData.thietbi.filter(r=>getColor(daysUntil(r.hanHC))==='green').length,
            appData.capa.filter(r=>r.loai==='CAPA'&&getColor(daysUntil(r.hanDong), isItemComplete(r))==='green').length,
            appData.capa.filter(r=>r.loai==='CCF'&&getColor(daysUntil(r.hanDong), isItemComplete(r))==='green').length,
            appData.thamdinh.filter(r=>getColor(daysUntil(r.hanTaiTD))==='green').length
          ], backgroundColor: '#22c55e' },
      ]
    },
    options: { responsive: true, plugins: { legend: { labels: { color: '#8892a4' } } }, scales: { x: { stacked: true, ticks: { color: '#8892a4' }, grid: { color: '#2a3550' } }, y: { stacked: true, ticks: { color: '#8892a4' }, grid: { color: '#2a3550' } } } }
  });

  // Progress chart
  if (charts.prog) charts.prog.destroy();
  const total = getAllItems().length;
  const ok = getCountByColor('green');
  const progCtx = document.getElementById('progressChart').getContext('2d');
  charts.prog = new Chart(progCtx, {
    type: 'bar',
    data: {
      labels: ['Tỷ lệ an toàn', 'Cần chú ý', 'Cấp bách'],
      datasets: [{ data: [ok, getCountByColor('yellow'), getCountByColor('red')], backgroundColor: ['#22c55e','#f59e0b','#ef4444'], borderRadius: 6 }]
    },
    options: { indexAxis: 'y', responsive: true, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#8892a4' }, grid: { color: '#2a3550' } }, y: { ticks: { color: '#8892a4' }, grid: { color: '#2a3550' } } } }
  });
}

function getCountByColor(color) {
  return getAllItems().filter(i => getColor(daysUntil(i.date), i.isComplete) === color).length;
}

// ========================
// TABLE: THIET BI
// ========================
function renderThietBi() {
  const q = (document.getElementById('filterThietBi')?.value||'').toLowerCase();
  const st = document.getElementById('filterTBStatus')?.value||'';
  const ph = document.getElementById('filterTBPhong')?.value||'';

  // populate phong filter
  const phongs = [...new Set(appData.thietbi.map(r=>r.phong))];
  const selPhong = document.getElementById('filterTBPhong');
  const curPh = selPhong.value;
  selPhong.innerHTML = '<option value="">-- Phòng ban --</option>' + phongs.map(p=>`<option value="${p}" ${p===curPh?'selected':''}>${p}</option>`).join('');

  const rows = appData.thietbi.filter(r => {
    const d = daysUntil(r.hanHC); const c = getColor(d);
    return (!q || r.ten.toLowerCase().includes(q) || r.ma.toLowerCase().includes(q))
      && (!st || c === st)
      && (!ph || r.phong === ph);
  });

  document.getElementById('tbodyThietBi').innerHTML = rows.map((r, i) => {
    const d = daysUntil(r.hanHC); const c = getColor(d);
    return `<tr class="row-${c}">
      <td>${i+1}</td>
      <td><strong>${r.ten}</strong></td>
      <td><code style="background:rgba(255,255,255,.06);padding:2px 6px;border-radius:4px;font-size:11px">${r.ma}</code></td>
      <td>${r.phong}</td>
      <td>${formatDate(r.ngayHC)}</td>
      <td>${formatDate(r.hanHC)}</td>
      <td>${daysCell(d)}</td>
      <td>${colorLabel(d)}</td>
      <td>${r.linkPDF ? `<a href="${r.linkPDF}" target="_blank" style="color:var(--accent2);text-decoration:none;font-weight:500;font-size:13px">📄 PDF</a>` : ''}</td>
      <td style="color:var(--text-muted);font-size:12px">${r.ghiChu||''}</td>
      <td><div class="action-btns">
        <button class="btn-edit" onclick="editRow('thietbi',${r.id})">✏️</button>
        <button class="btn-del" onclick="deleteRow('thietbi',${r.id})">🗑</button>
      </div></td>
    </tr>`;
  }).join('') || `<tr><td colspan="11" style="text-align:center;color:var(--text-muted);padding:30px">Không có dữ liệu</td></tr>`;
}

// ========================
// TABLE: CAPA / CCF
// ========================
function renderCapa() {
  const q = (document.getElementById('filterCapa')?.value||'').toLowerCase();
  const tp = document.getElementById('filterCapaType')?.value||'';
  const st = document.getElementById('filterCapaStatus')?.value||'';

  const rows = appData.capa.filter(r => {
    const isComplete = isItemComplete(r);
    const d = daysUntil(r.hanDong); const c = getColor(d, isComplete);
    return (!q || r.ma.toLowerCase().includes(q) || (r.tonTai||'').toLowerCase().includes(q) || (r.hanhDong||'').toLowerCase().includes(q) || (r.nguyenNhan||'').toLowerCase().includes(q))
      && (!tp || r.loai === tp)
      && (!st || c === st);
  });

  document.getElementById('tbodyCapa').innerHTML = rows.map((r, i) => {
    const isComplete = isItemComplete(r);
    const d = daysUntil(r.hanDong); const c = getColor(d, isComplete);
    return `<tr class="row-${c}">
      <td>${i+1}</td>
      <td><code style="background:rgba(255,255,255,.06);padding:2px 6px;border-radius:4px;font-size:11px">${r.ma}</code></td>
      <td><span class="status-badge" style="background:${r.loai==='CAPA'?'rgba(168,85,247,.15)':'rgba(59,130,246,.15)'};color:${r.loai==='CAPA'?'#a855f7':'#3b82f6'}">${r.loai}</span></td>
      <td>${r.nguyenNhan||''}</td>
      <td>${r.phanLoai||''}</td>
      <td>${r.tonTai||''}</td>
      <td>${r.hanhDong||''}</td>
      <td>${r.nguoiPT||''}</td>
      <td>${formatDate(r.hanDong)}</td>
      <td>${formatDate(r.ngayHoan)}</td>
      <td>${r.theoDoi||''}</td>
      <td>${colorLabel(d, isComplete)}</td>
      <td style="color:var(--text-muted);font-size:12px">${r.ghiChu||''}</td>
      <td><div class="action-btns">
        <button class="btn-edit" onclick="editRow('capa',${r.id})">✏️</button>
        <button class="btn-del" onclick="deleteRow('capa',${r.id})">🗑</button>
      </div></td>
    </tr>`;
  }).join('') || `<tr><td colspan="14" style="text-align:center;color:var(--text-muted);padding:30px">Không có dữ liệu</td></tr>`;
}

// ========================
// TABLE: THAM DINH
// ========================
function renderThamDinh() {
  const q = (document.getElementById('filterThamDinh')?.value||'').toLowerCase();
  const loai = document.getElementById('filterTDLoai')?.value||'';
  const st = document.getElementById('filterTDStatus')?.value||'';

  const rows = appData.thamdinh.filter(r => {
    const d = daysUntil(r.hanTaiTD); const c = getColor(d);
    return (!q || r.ten.toLowerCase().includes(q) || r.doiTuong.toLowerCase().includes(q))
      && (!loai || r.loai === loai)
      && (!st || c === st);
  });

  document.getElementById('tbodyThamDinh').innerHTML = rows.map((r, i) => {
    const d = daysUntil(r.hanTaiTD); const c = getColor(d);
    return `<tr class="row-${c}">
      <td>${i+1}</td>
      <td><strong>${r.ten}</strong></td>
      <td><span class="status-badge" style="background:rgba(6,182,212,.15);color:#06b6d4">${r.loai}</span></td>
      <td>${r.doiTuong}</td>
      <td>${r.nguoiPT}</td>
      <td>${formatDate(r.ngayTD)}</td>
      <td>${formatDate(r.hanTaiTD)}</td>
      <td>${daysCell(d)}</td>
      <td>${colorLabel(d)}</td>
      <td style="color:var(--text-muted);font-size:12px">${r.ghiChu||''}</td>
      <td><div class="action-btns">
        <button class="btn-edit" onclick="editRow('thamdinh',${r.id})">✏️</button>
        <button class="btn-del" onclick="deleteRow('thamdinh',${r.id})">🗑</button>
      </div></td>
    </tr>`;
  }).join('') || `<tr><td colspan="11" style="text-align:center;color:var(--text-muted);padding:30px">Không có dữ liệu</td></tr>`;
}

// ========================
// MODAL
// ========================
let modalMode = { action: 'add', cat: 'thietbi', id: null };

const modalFields = {
  thietbi: [
    { key:'ten', label:'Tên thiết bị', type:'text', full:true },
    { key:'ma', label:'Mã thiết bị', type:'text' },
    { key:'phong', label:'Phòng ban', type:'text' },
    { key:'ngayHC', label:'Ngày hiệu chuẩn', type:'date' },
    { key:'hanHC', label:'Hạn hiệu chuẩn', type:'date' },
    { key:'ghiChu', label:'Ghi chú', type:'textarea', full:true },
  ],
  capa: [
    { key:'ma', label:'Mã số', type:'text' },
    { key:'loai', label:'Loại', type:'select', options:['CAPA','CCF'] },
    { key:'nguyenNhan', label:'Nguyên nhân gốc', type:'text', full:true },
    { key:'phanLoai', label:'Phân loại', type:'text' },
    { key:'tonTai', label:'Tồn tại', type:'text', full:true },
    { key:'hanhDong', label:'Hành động khắc phục', type:'text', full:true },
    { key:'nguoiPT', label:'Người phụ trách', type:'text' },
    { key:'hanDong', label:'Hạn đóng', type:'date' },
    { key:'ngayHoan', label:'Ngày hoàn tất', type:'date' },
    { key:'theoDoi', label:'Theo dõi', type:'text' },
    { key:'ghiChu', label:'Ghi chú', type:'textarea', full:true },
  ],
  thamdinh: [
    { key:'ten', label:'Tên thẩm định', type:'text', full:true },
    { key:'loai', label:'Loại', type:'select', options:['IQ','OQ','PQ','CSV','Quy trình'] },
    { key:'doiTuong', label:'Đối tượng', type:'text' },
    { key:'nguoiPT', label:'Người phụ trách', type:'text' },
    { key:'ngayTD', label:'Ngày thẩm định', type:'date' },
    { key:'hanTaiTD', label:'Hạn tái thẩm định', type:'date' },
    { key:'ghiChu', label:'Ghi chú', type:'textarea', full:true },
  ]
};

function openAddModal() {
  modalMode = { action:'add', cat: currentPage === 'dashboard' ? 'thietbi' : currentPage, id:null };
  buildModal({});
}

function addRow(cat) { modalMode = { action:'add', cat, id:null }; buildModal({}); }

function editRow(cat, id) {
  modalMode = { action:'edit', cat, id };
  const row = appData[cat].find(r => r.id === id);
  buildModal(row || {});
}

function buildModal(data) {
  const fields = modalFields[modalMode.cat];
  document.getElementById('modalTitle').textContent = (modalMode.action==='add'?'Thêm':'Chỉnh sửa') + ' — ' + {thietbi:'Thiết bị',capa:'CAPA/CCF',thamdinh:'Thẩm định'}[modalMode.cat];
  document.getElementById('modalBody').innerHTML = fields.map(f => {
    const cls = f.full ? 'modal-field full' : 'modal-field';
    let inp = '';
    if (f.type==='textarea') inp = `<textarea id="mf_${f.key}" rows="2">${data[f.key]||''}</textarea>`;
    else if (f.type==='select') inp = `<select id="mf_${f.key}">${f.options.map(o=>`<option ${data[f.key]===o?'selected':''}>${o}</option>`).join('')}</select>`;
    else inp = `<input type="${f.type}" id="mf_${f.key}" value="${data[f.key]||''}">`;
    return `<div class="${cls}"><label>${f.label}</label>${inp}</div>`;
  }).join('');
  document.getElementById('modal').classList.add('open');
  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
  document.getElementById('modalOverlay').classList.remove('open');
}

function saveModal() {
  const fields = modalFields[modalMode.cat];
  const obj = {};
  fields.forEach(f => { obj[f.key] = document.getElementById('mf_' + f.key)?.value || ''; });
  if (modalMode.action === 'add') {
    obj.id = genId(appData[modalMode.cat]);
    appData[modalMode.cat].push(obj);
  } else {
    const idx = appData[modalMode.cat].findIndex(r => r.id === modalMode.id);
    if (idx >= 0) { obj.id = modalMode.id; appData[modalMode.cat][idx] = obj; }
  }
  saveData(appData);
  closeModal();
  navigate(modalMode.cat === 'thietbi' ? 'thietbi' : modalMode.cat === 'capa' ? 'capa' : 'thamdinh');
}

function deleteRow(cat, id) {
  if (!confirm('Xóa mục này?')) return;
  appData[cat] = appData[cat].filter(r => r.id !== id);
  saveData(appData);
  navigate(currentPage);
}

// ========================
// EXPORT CSV
// ========================
function exportCSV(cat) {
  const headers = { thietbi:'STT,Tên thiết bị,Mã thiết bị,Phòng ban,Ngày HC,Hạn HC,Ghi chú', capa:'STT,Mã số,Loại,Mô tả,Người PT,Ngày mở,Hạn đóng,Ghi chú', thamdinh:'STT,Tên,Loại,Đối tượng,Người PT,Ngày TD,Hạn tái TD,Ghi chú' };
  const rows = appData[cat].map((r,i) => {
    if (cat==='thietbi') return [i+1,r.ten,r.ma,r.phong,r.ngayHC,r.hanHC,r.ghiChu].join(',');
    if (cat==='capa') return [i+1,r.ma,r.loai,r.moTa,r.nguoiPT,r.ngayMo,r.hanDong,r.ghiChu].join(',');
    return [i+1,r.ten,r.loai,r.doiTuong,r.nguoiPT,r.ngayTD,r.hanTaiTD,r.ghiChu].join(',');
  });
  const blob = new Blob(['\uFEFF'+headers[cat]+'\n'+rows.join('\n')], { type:'text/csv;charset=utf-8;' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `${cat}_${new Date().toISOString().slice(0,10)}.csv`; a.click();
}

// ========================
// GLOBAL SEARCH
// ========================
function globalSearchFn() {
  const q = document.getElementById('globalSearch').value.toLowerCase();
  if (!q) return;
  if (currentPage === 'thietbi') { document.getElementById('filterThietBi').value = q; renderThietBi(); }
  else if (currentPage === 'capa') { document.getElementById('filterCapa').value = q; renderCapa(); }
  else if (currentPage === 'thamdinh') { document.getElementById('filterThamDinh').value = q; renderThamDinh(); }
}

// ========================
// INIT
// ========================
document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('currentDate').textContent = new Date().toLocaleDateString('vi-VN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  // Hiện loading
  document.getElementById('page-dashboard').innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;height:300px;flex-direction:column;gap:14px">
      <div style="width:40px;height:40px;border:3px solid var(--border);border-top-color:var(--accent);border-radius:50%;animation:spin 1s linear infinite"></div>
      <span style="color:var(--text-muted)">Đang tải dữ liệu từ file Excel...</span>
    </div>`;
  const style = document.createElement('style');
  style.textContent = '@keyframes spin{to{transform:rotate(360deg)}}';
  document.head.appendChild(style);

  await loadLiveData();

  // Khôi phục cấu trúc dashboard
  document.getElementById('page-dashboard').innerHTML = `
    <div class="page-title">Dashboard Tổng Thể</div>
    <div class="kpi-grid" id="kpiGrid"></div>
    <div class="dashboard-grid">
      <div class="card"><div class="card-header">⚠️ Sắp hết hạn (≤ 30 ngày)</div><div id="expiringSoon" class="expire-list"></div></div>
      <div class="card"><div class="card-header">📊 Phân bố trạng thái</div><canvas id="statusPieChart" height="220"></canvas></div>
    </div>
    <div class="card" style="margin-top:18px"><div class="card-header">🗓️ Lịch sắp đến hạn (30 ngày tới)</div><div id="calendarView"></div></div>`;

  // Cập nhật badge nguồn dữ liệu
  const badge = document.querySelector('.system-status');
  if (badge) {
    badge.innerHTML = liveDataLoaded
      ? `<span class="dot green"></span> DỮ LIỆU THỰC${lastUpdated ? ' · ' + lastUpdated.slice(0,16) : ''}`
      : `<span class="dot" style="background:var(--yellow)"></span> DỮ LIỆU MẪU`;
  }

  renderDashboard();
});

async function refreshAll() {
  await loadLiveData();
  navigate(currentPage);
}
