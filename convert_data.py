# -*- coding: utf-8 -*-
"""
convert_data.py
---------------
Chuyển đổi dữ liệu từ các file Excel trong thư mục 'imput'
thành file JSON để app web đọc tự động.

Cách dùng: 
  - Double-click vào file này, hoặc chạy: python convert_data.py
  - Mỗi khi cập nhật Excel, chạy lại script này để app cập nhật theo.
"""

import openpyxl
import json
import os
import sys
from datetime import datetime, date

sys.stdout.reconfigure(encoding='utf-8')

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INPUT_DIR = os.path.join(BASE_DIR, 'imput')
OUTPUT_FILE = os.path.join(BASE_DIR, 'data_live.json')

def fmt_date(val):
    """Chuyển datetime/date sang chuỗi YYYY-MM-DD"""
    if val is None:
        return ''
    if isinstance(val, (datetime, date)):
        return val.strftime('%Y-%m-%d')
    if isinstance(val, str):
        # Thử parse dd/mm/yyyy
        for fmt in ('%d/%m/%Y', '%Y-%m-%d', '%d-%m-%Y'):
            try:
                return datetime.strptime(val.strip(), fmt).strftime('%Y-%m-%d')
            except:
                pass
    return str(val) if val else ''

def clean(val):
    if val is None:
        return ''
    s = str(val).strip().replace('\n', ' ')
    return s

# ================================================
# 1. ĐỌC DANH MỤC THIẾT BỊ (sheet: DS TB TD)
# ================================================
PDF_BASE = 'P:/7. LONG HAU/23. HIEU CHUAN - KIEM DINH/8. GHC update file/2026/'

def read_thietbi():
    path = os.path.join(INPUT_DIR, '0. Danh muc thiet bị update.xlsx')
    # Dùng data_only=True để lấy giá trị tính toán (hạn HC)
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb['DS TB TD']
    rows = []
    idx = 1
    for i, row in enumerate(ws.iter_rows(values_only=True)):
        if i == 0:  # skip header
            continue
        stt, ten, ma, vitri, chieu_cao, han_hc, link, trang_thai = (list(row) + [None]*8)[:8]
        if not ten or str(ten).strip() == '' or ten == 'Tên thiết bị sử dụng':
            continue
        # Xây link PDF từ mã số (theo công thức HYPERLINK trong Excel)
        ma_str = clean(ma)
        link_pdf = f'{PDF_BASE}{ma_str}.pdf' if ma_str else ''
        rows.append({
            'id': idx,
            'ten': clean(ten),
            'ma': ma_str,
            'phong': clean(vitri),
            'ngayHC': '',
            'hanHC': fmt_date(han_hc),
            'linkPDF': link_pdf,
            'ghiChu': clean(trang_thai)
        })
        idx += 1
    print(f'  ✅ Thiết bị: {len(rows)} dòng')
    return rows

# ================================================
# 2. ĐỌC CAPA (sheet: validation)
# ================================================
def read_capa():
    path = os.path.join(INPUT_DIR, '5.Danh sach theo doi CAPA TEAM VALIDATION.xlsx')
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb['validation']
    rows = []
    idx = 1
    current_ma = ''
    for i, row in enumerate(ws.iter_rows(values_only=True)):
        if i < 3:  # skip header rows
            continue
        vals = list(row) + [None]*11
        col0, col1, phan_loai, ton_tai, hanh_dong, trach_nhiem, han_dong, ngay_hoan, theo_doi, ghi_chu = vals[:10]
        
        # Mã số (cột đầu)
        if col0 and str(col0).strip():
            current_ma = clean(col0)
        
        if not hanh_dong and not ton_tai:
            continue
        
        # Xác định loại CAPA hay CCF
        loai = 'CAPA'
        if current_ma and 'CCF' in str(current_ma).upper():
            loai = 'CCF'

        # Trạng thái
        status = clean(theo_doi)
        
        rows.append({
            'id': idx,
            'ma': current_ma or f'CAPA-{idx:03d}',
            'loai': loai,
            'nguyenNhan': clean(col1),
            'phanLoai': clean(phan_loai),
            'tonTai': clean(ton_tai),
            'hanhDong': clean(hanh_dong),
            'nguoiPT': clean(trach_nhiem),
            'hanDong': fmt_date(han_dong),
            'ngayHoan': fmt_date(ngay_hoan),
            'theoDoi': status,
            'ghiChu': clean(ghi_chu)
        })
        idx += 1
    print(f'  ✅ CAPA/CCF: {len(rows)} dòng')
    return rows

# ================================================
# 3. ĐỌC KẾ HOẠCH THẨM ĐỊNH (sheet: Sheet2)
# ================================================
def read_thamdinh():
    path = os.path.join(INPUT_DIR, 'SUM_ke hoach tham dinh 2026.xlsx')
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb['Sheet2']
    rows = []
    idx = 1
    for i, row in enumerate(ws.iter_rows(values_only=True)):
        if i < 4:
            continue
        vals = list(row) + [None]*22
        _, stt, noi_dung, _, ke_hoach = vals[:5]
        months = vals[5:17]   # cột T1-T12
        ghi_chu = vals[17] if len(vals) > 17 else ''

        # Chỉ lấy dòng có kế hoạch
        if not noi_dung or str(noi_dung).strip() == '':
            continue
        if ke_hoach and 'kế hoạch' not in str(ke_hoach).lower() and 'plan' not in str(ke_hoach).lower():
            continue

        # Tìm tháng thực hiện (có ký hiệu 'V')
        thang_thuc_hien = []
        for m, val in enumerate(months, start=1):
            if val and str(val).strip() in ['V', 'v', 'x', 'X', '✓']:
                thang_thuc_hien.append(m)

        # Hạn tái thẩm định = tháng cuối + 12 tháng
        han_tai_td = ''
        if thang_thuc_hien:
            last_m = max(thang_thuc_hien)
            try:
                han_tai_td = datetime(2027, last_m, 28).strftime('%Y-%m-%d')
            except:
                han_tai_td = ''

        # Xác định loại thẩm định
        nd = str(noi_dung).lower()
        loai = 'OQ'
        if 'iq' in nd: loai = 'IQ'
        elif 'pq' in nd: loai = 'PQ'
        elif 'csv' in nd or 'phần mềm' in nd: loai = 'CSV'
        elif 'quy trình' in nd: loai = 'Quy trình'

        rows.append({
            'id': idx,
            'ten': clean(noi_dung)[:120],
            'loai': loai,
            'doiTuong': '',
            'nguoiPT': '',
            'ngayTD': f'2026-{(thang_thuc_hien[0] if thang_thuc_hien else 1):02d}-01',
            'hanTaiTD': han_tai_td,
            'ghiChu': clean(ghi_chu)[:200] if ghi_chu else ''
        })
        idx += 1

    print(f'  ✅ Thẩm định: {len(rows)} dòng')
    return rows

# ================================================
# MAIN
# ================================================
if __name__ == '__main__':
    print('\n🔄 Đang đọc dữ liệu từ file Excel...\n')
    
    try:
        thietbi = read_thietbi()
    except Exception as e:
        print(f'  ⚠️  Lỗi đọc thiết bị: {e}')
        thietbi = []
    
    try:
        capa = read_capa()
    except Exception as e:
        print(f'  ⚠️  Lỗi đọc CAPA: {e}')
        capa = []
    
    try:
        thamdinh = read_thamdinh()
    except Exception as e:
        print(f'  ⚠️  Lỗi đọc thẩm định: {e}')
        thamdinh = []
    
    output = {
        'lastUpdated': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'thietbi': thietbi,
        'capa': capa,
        'thamdinh': thamdinh
    }
    
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    
    print(f'\n✅ Đã tạo file: data_live.json')
    print(f'   Thiết bị: {len(thietbi)} mục')
    print(f'   CAPA/CCF: {len(capa)} mục')
    print(f'   Thẩm định: {len(thamdinh)} mục')
    print(f'   Cập nhật lúc: {output["lastUpdated"]}')
    print('\n👉 Mở app (index.html) để xem dữ liệu mới.\n')
    if '--auto' not in sys.argv:
        input('Nhấn Enter để đóng...')
