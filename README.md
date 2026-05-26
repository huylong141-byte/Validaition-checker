# QA Tracker - Hệ Thống Theo Dõi Thẩm Định & Hiệu Chuẩn

Hệ thống quản lý, theo dõi lịch thẩm định thiết bị, kế hoạch CAPA/CCF trực quan, tự động tính toán thời hạn và cảnh báo trực quan.

## 🌐 Link Web-App (GitHub Pages)

Sau khi deploy, link của bạn sẽ có định dạng:
`https://<username>.github.io/<repo-name>/`

## ⚙️ Cơ Chế Hoạt Động & Quản Lý Dữ Liệu

Ứng dụng hoạt động hoàn toàn ở phía client (trình duyệt web), không cần cơ sở dữ liệu server phức tạp:
1. **Lưu trữ dữ liệu:** Dữ liệu được lưu trữ tự động trong `localStorage` của trình duyệt trên máy của bạn.
2. **Không mất dữ liệu:** Khi bạn thêm, sửa, xóa, dữ liệu sẽ ngay lập tức được cập nhật và lưu trữ. Dữ liệu vẫn được giữ nguyên ngay cả khi bạn tắt trình duyệt hoặc tải lại trang.
3. **Sao lưu dữ liệu (Backup):** 
   - Sử dụng chức năng **Xuất Sao Lưu JSON** ở sidebar để tải về file dữ liệu hiện tại của bạn dưới dạng file `.json`.
   - Lưu trữ file này ở một nơi an toàn làm bản sao dự phòng.
4. **Đồng bộ / Khôi phục:**
   - Để đồng bộ dữ liệu sang máy tính khác hoặc phục hồi dữ liệu từ bản sao lưu cũ, chọn **Nhập Dữ Liệu JSON** ở sidebar và chọn file `.json` đã tải về.

## 🚀 Hướng Dẫn Kích Hoạt GitHub Pages

Sau khi push mã nguồn này lên repo GitHub của bạn:
1. Vào tab **Settings** của repository trên GitHub.
2. Tại menu bên trái, chọn mục **Pages**.
3. Tại phần **Build and deployment -> Source**, chọn **Deploy from a branch**.
4. Tại phần **Branch**, chọn nhánh `main` (hoặc `master`) và thư mục gốc `/ (root)`, sau đó nhấn **Save**.
5. Đợi khoảng 1-2 phút, GitHub sẽ cung cấp link truy cập trực tiếp ở phần trên cùng của trang Settings Pages.
