// ========================
// DATA LOADER
// Đọc từ data_live.json (tạo bởi convert_data.py)
// Fallback về dữ liệu mẫu nếu không tìm thấy file
// ========================

const STORAGE_KEY = 'qa_tracker_data';

// Dữ liệu mẫu fallback
const fallbackData = {
  thietbi: [
    { id: 1, ten: "Logtag HAXO-8", ma: "1010218316", phong: "EDLM 01", ngayHC: "", hanHC: "2026-11-18", ghiChu: "Còn hạn" },
    { id: 2, ten: "Cân phân tích", ma: "TB-002", phong: "QC Lab", ngayHC: "2025-09-01", hanHC: "2026-06-01", ghiChu: "" },
  ],
  capa: [
    { id: 1, ma: "CAPA-SUP-001", loai: "CAPA", moTa: "Mục CAPA mẫu", nguoiPT: "Team QA", ngayMo: "", hanDong: "2026-06-30", ghiChu: "" },
  ],
  thamdinh: [
    { id: 1, ten: "Thẩm định phân bố nhiệt kho mát", loai: "OQ", doiTuong: "Kho mát", nguoiPT: "", ngayTD: "2026-03-01", hanTaiTD: "2027-03-28", ghiChu: "" },
  ]
};

let appData = null;
let liveDataLoaded = false;
let lastUpdated = '';

// Tải dữ liệu: Ưu tiên localStorage -> Sau đó đến data_live.json -> Cuối cùng fallbackData
async function loadLiveData() {
  const localVal = localStorage.getItem(STORAGE_KEY);
  if (localVal) {
    try {
      appData = JSON.parse(localVal);
      liveDataLoaded = true;
      lastUpdated = new Date().toISOString();
      console.log('✅ Đã tải dữ liệu từ localStorage');
      return;
    } catch (e) {
      console.error('Lỗi parse localStorage:', e);
    }
  }

  // Nếu localStorage trống, thử tải từ file JSON
  try {
    const resp = await fetch('data_live.json?t=' + Date.now());
    if (!resp.ok) throw new Error('Không tìm thấy data_live.json');
    const json = await resp.json();
    appData = {
      thietbi: json.thietbi || [],
      capa: json.capa || [],
      thamdinh: json.thamdinh || []
    };
    lastUpdated = json.lastUpdated || new Date().toISOString();
    liveDataLoaded = true;
    // Lưu vào localStorage luôn để lần sau dùng
    saveData(appData);
    console.log('✅ Đã tải dữ liệu từ file data_live.json và lưu vào localStorage');
  } catch (e) {
    console.warn('⚠️ Không tải được data_live.json, sử dụng dữ liệu mẫu:', e.message);
    appData = JSON.parse(JSON.stringify(fallbackData));
    liveDataLoaded = false;
  }
}

// Lưu chỉnh sửa vào localStorage
function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// Hàm export dữ liệu JSON
function exportBackupData() {
  if (!appData) {
    alert('Không có dữ liệu để xuất!');
    return;
  }
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appData, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `qa_tracker_backup_${new Date().toISOString().slice(0,10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

// Hàm import dữ liệu JSON từ file
function importBackupData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const importedData = JSON.parse(e.target.result);
      if (importedData.thietbi && importedData.capa && importedData.thamdinh) {
        if (confirm('Bạn có chắc chắn muốn ghi đè toàn bộ dữ liệu hiện tại bằng dữ liệu từ file backup này không?')) {
          appData = importedData;
          saveData(appData);
          alert('✅ Đã nhập dữ liệu thành công! Trang web sẽ tự động làm mới.');
          window.location.reload();
        }
      } else {
        alert('❌ Định dạng file backup không đúng cấu trúc (cần có thietbi, capa, thamdinh)!');
      }
    } catch (err) {
      alert('❌ Lỗi khi đọc file JSON: ' + err.message);
    }
  };
  reader.readAsText(file);
}

function genId(arr) {
  return arr.length ? Math.max(...arr.map(x => x.id)) + 1 : 1;
}
