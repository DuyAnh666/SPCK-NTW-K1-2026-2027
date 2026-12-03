# KẾ HOẠCH CODE LẠI WEBSITE LEARNING2NE1 (NHÓM 2 THÀNH VIÊN)

> **Mục tiêu:** Tự code lại hoàn chỉnh nền tảng cộng đồng học tập **Learning2ne1** bằng **HTML, CSS, JavaScript thuần** dựa trên bản mẫu giao diện tối giản trong `Learning2ne1 copy/`, dùng **tên biến & hàm tiếng Việt không dấu ngắn gọn** để cả 2 thành viên dễ đọc, dễ nhớ và trả lời trôi chảy khi vấn đáp độc lập theo [Yêu-cầu-sản-phẩm-cuối-kì-LTM_2026_2027.pdf](file:///d:/Download_2/Learning2ne1_Du_an_DEMO_day_du/Y%C3%AAu-c%E1%BA%A7u-s%E1%BA%A3n-ph%E1%BA%A9m-cu%E1%BB%91i-k%C3%AC-LTM_2026_2027.pdf).

---

## 1. Tư duy kiến trúc & phân quyền

### 1.1. Không chia code theo Role — chỉ ẩn/hiện tab theo quyền
- Hệ thống dùng **1 bảng tài khoản chung** (`dsTaiKhoan`), mỗi tài khoản có `vaiTro` (`'user'` hoặc `'admin'`) và `trangThai` (`0`: hoạt động, `1`: tự khóa, `2`: bị Admin khóa).
- **Admin cũng là một User** dùng đủ 3 tab **Thảo luận**, **Tài liệu**, **Cá nhân**, chỉ khác là được **hiển thị và truy cập thêm tab Quản trị**.
- **Khách thăm** là trạng thái chưa đăng nhập (`phien === null`): chỉ xem được nội dung `'congKhai'` đã duyệt (`'daDuyet'`); bấm tính năng cần tài khoản sẽ mở hộp thoại đăng nhập.

### 1.2. Sơ đồ tổng thể hệ thống

```mermaid
flowchart TD
    Core["Nền dùng chung\nduLieu.js · giaoDien.js · taiKhoan.js · style.css"]
    Core --> Forum["Tab 1: Thảo luận\n(thaoLuan.js)"]
    Core --> Resources["Tab 2: Tài liệu\n(taiLieu.js)"]
    Core --> Personal["Tab 3: Cá nhân & Hồ sơ\n(caNhan.js)"]
    Core --> Admin["Tab 4: Quản trị (chỉ vaiTro admin)\n(quanTri.js)"]

    Forum <--> Storage[("localStorage\ndsTaiKhoan · dsBaiViet · dsTaiLieu")]
    Resources <--> Storage
    Personal <--> Storage
    Admin <--> Storage
```

---

## 2. Cấu trúc thư mục (tách file theo 4 Tab, ít xung đột khi 2 người code)

```text
Learning2ne1-New/
├── index.html          # Khung giao diện chung (navbar, 4 section tab, modal đăng nhập & hộp thoại)
├── style.css           # Giao diện tối giản (cột 940px, màu trung tính + Indigo #4f46e5, responsive)
└── js/
    ├── duLieu.js       # Khóa localStorage, dữ liệu mẫu, CHU_DE, hàm lưu/đọc & kiểm tra quyền xem
    ├── giaoDien.js     # Toast, hộp thoại xác nhận/nhập liệu, modal, locHTML, taoAvatar
    ├── taiKhoan.js     # Đăng ký, đăng nhập, đăng xuất, đổi mật khẩu, tự khóa, biến phien, chuyenTab
    ├── thaoLuan.js     # Tab Thảo luận (đăng/sửa/xóa bài, Like/Dislike, bình luận lồng nhau, tìm/lọc, báo cáo)
    ├── taiLieu.js      # Tab Tài liệu (chia sẻ/sửa/xóa, lọc danh mục/phạm vi, sắp xếp, mở liên kết, báo cáo)
    ├── caNhan.js       # Tab Cá nhân (Tổng quan + 2 biểu đồ Canvas, Đã lưu, Bạn bè, Hồ sơ, Thông báo)
    ├── quanTri.js      # Tab Quản trị (Chờ duyệt & Báo cáo, Thống kê cộng đồng, Quản lý tài khoản)
    └── khoiTao.js      # Gắn sự kiện điều hướng & render trang lần đầu
```

> **Thứ tự nhúng `<script>` cuối `<body>`:** `duLieu.js` → `giaoDien.js` → `taiKhoan.js` → `thaoLuan.js` → `taiLieu.js` → `caNhan.js` → `quanTri.js` → `khoiTao.js`.

---

## 3. Quy ước tên biến & cấu trúc dữ liệu (Chốt ở Giai đoạn 0)

> **Quy tắc đặt tên:** Tiếng Việt không dấu, ngắn gọn theo chuẩn `camelCase` cho biến/hàm và `IN_HOA` cho hằng số (ví dụ: `dsBaiViet`, `phamVi`, `bamCamXuc`, `CHU_DE`).

### 3.1. Biến toàn cục & khóa lưu trữ (`js/duLieu.js`)
```js
const KHOA_LUU = {
  taiKhoan: 'l21_taiKhoan',
  baiViet:  'l21_baiViet',
  taiLieu:  'l21_taiLieu',
  phien:    'l21_phien'      // lưu trong sessionStorage
};

// phien === null khi là Khách (tương đương biến tạm A)
let phien = null;            // { tenDN: 'minh', vaiTro: 'user' | 'admin' }
let dsTaiKhoan = {};         // object theo khóa tenDN
let dsBaiViet = [];          // mảng bài thảo luận
let dsTaiLieu = [];          // mảng tài liệu

const CHU_DE = [
  { ma: 'thongTin',  ten: 'Thông tin chung' },
  { ma: 'htmlCss',   ten: 'HTML / CSS' },
  { ma: 'js',        ten: 'JavaScript' },
  { ma: 'csdl',      ten: 'Cơ sở dữ liệu' },
  { ma: 'thuatToan', ten: 'Thuật toán' },
  { ma: 'uiUx',      ten: 'UI / UX' },
  { ma: 'khac',      ten: 'Khác' }
];
```

### 3.2. Cấu trúc các đối tượng dữ liệu

| Đối tượng | Các trường ngắn gọn |
|---|---|
| **Tài khoản** (`dsTaiKhoan[tenDN]`) | `hoTen`, `email`, `matKhau`, `gioiThieu`, `vaiTro` (`'user'\|'admin'`), `trangThai` (`0\|1\|2`), `banBe[]`, `loiMoi[]`, `thongBao[]`, `daLuu[]`, `thuMucLuu[]` (mặc định `['Đã lưu']`) |
| **Bài viết** (`dsBaiViet[]`) | `id`, `tieuDe`, `noiDung`, `tacGia`, `chuDe` (mã trong `CHU_DE`), `phamVi` (`'congKhai'\|'banBe'\|'riengTu'`), `duyet` (`'choDuyet'\|'daDuyet'\|'canSua'`), `ghiChuAdmin`, `camXuc: { [tenDN]: 1\|-1 }`, `baoCao: { [tenDN]: { lyDo, thoiGian, daXuLy } }`, `ngayTao`, `ngaySua`, `binhLuan[]` |
| **Bình luận** (`binhLuan[]` & `traLoi[]`) | `id`, `nguoiGui`, `noiDung`, `tepUrl`, `thoiGian`, `daXoa` (`true/false`), `ngaySua`, `baoCao`, `traLoi[]` |
| **Tài liệu** (`dsTaiLieu[]`) | `id`, `tieuDe`, `moTa`, `url`, `danhMuc` (`'taiLieu'\|'video'\|'congCu'`), `phamVi`, `duyet` (`'choDuyet'\|'daDuyet'\|'canSua'`), `ghiChuAdmin`, `baoCao`, `tacGia`, `ngayTao`, `ngaySua` |
| **Thông báo** (`thongBao[]`) | `id`, `loai`, `noiDung`, `dich` (`{ loai, id, baiChaId }`), `daDoc` (`true/false`), `thoiGian` |
| **Mục đã lưu** (`daLuu[]`) | `khoa` (`"baiViet:11"` / `"taiLieu:101"`), `loai` (`'baiViet'\|'taiLieu'`), `id`, `thuMuc`, `thoiGian` |

### 3.3. Danh sách hàm dùng chung (Core API)

| Nhóm | Tên hàm ngắn gọn | Chức năng |
|---|---|---|
| **Lưu dữ liệu** | `luuBaiViet()`, `luuTaiKhoan()`, `luuTaiLieu()` | Ghi JSON vào `localStorage` kèm `try/catch` khi đầy bộ nhớ |
| **Quyền truy cập** | `laAdmin()`, `duocXemBai(bai)`, `duocXemTaiLieu(tl)` | Kiểm tra `duyet === 'daDuyet'` và phạm vi `congKhai / banBe / riengTu` |
| **Tương tác chung** | `guiThongBao(tenDN, loai, noiDung, dich)`, `baoAdmin(...)` | Thêm thông báo cho user hoặc tất cả admin & cập nhật số chưa đọc |
| **Lưu & Báo cáo** | `chuyenLuu(loai, id)`, `baoCaoNoiDung(loai, id, baiChaId)` | Lưu/bỏ lưu vào thư mục; gửi báo cáo lên hàng chờ Admin |
| **Giao diện** | `hienToast(msg, kieu)`, `hoiXacNhan(...)`, `hoiNhap(...)`, `moModal(tieuDe, html)`, `locHTML(s)`, `taoAvatar(ten)` | Thay thế `alert/confirm/prompt` mặc định, chống XSS |
| **Điều hướng** | `chuyenTab(tenTab)`, `chuyenTabCon(nhom, tab)` | Chuyển 4 tab chính và các tab con trong Cá nhân / Quản trị |

---

## 4. Phân chia công việc cho 2 thành viên (theo 4 Tab)

### Giai đoạn 0 — Làm chung (Ngày 1 · ~20% thời gian)
Cả 2 người cùng dựng xong khung lõi trước khi tách việc:
1. Tạo khung `index.html` (Navbar `940px`, 4 section tab, modal đăng nhập/đăng ký, hộp thoại dùng chung, vùng `toast`).
2. Viết `style.css` tối giản (biến màu `:root`, thẻ, form 2 cột, sub-tab, responsive 3 mốc `860px / 680px / 480px`).
3. Viết xong `js/duLieu.js` (dữ liệu mẫu `admin`/`minh`/`lan`, 4 bài mẫu, 5 tài liệu mẫu), `js/giaoDien.js` và `js/taiKhoan.js` (đăng ký, đăng nhập, đăng xuất, đổi mật khẩu, tự khóa tài khoản, `chuyenTab`).

---

### Giai đoạn 1 & 2 — Code song song theo 4 Tab (Ngày 2–4 · ~60% thời gian)

| Thành viên | Tab phụ trách | File chính | Lý do ghép cặp |
|---|---|---|---|
| **Thành viên A** | **Tab Thảo luận** + **Tab Quản trị** | `js/thaoLuan.js`, `js/quanTri.js` | Đăng/sửa/báo cáo bài ở Thảo luận đi thẳng vào hàng chờ ở Quản trị → tự kiểm thử vòng khép kín nhanh. |
| **Thành viên B** | **Tab Tài liệu** + **Tab Cá nhân** (+ Hồ sơ & Thông báo) | `js/taiLieu.js`, `js/caNhan.js` | Tài liệu gắn trực tiếp với **Đã lưu**, quyền xem **Bạn bè**, **Thông báo** và **Thống kê cá nhân**. |

---

#### Phần việc của Thành viên A

##### 1. Tab **Thảo luận** (`js/thaoLuan.js`)
- [ ] `taoBaiViet()`: Form gồm `tieuDe` (5–100 ký tự), `chuDe` (chọn từ `CHU_DE`), `phamVi` (`congKhai`, `banBe`, `riengTu`), `noiDung` (10–2000 ký tự). Bài mới có `duyet = 'choDuyet'` và gọi `baoAdmin(...)`.
- [ ] `veBaiViet()`:
  - Chỉ hiển thị bài thỏa `duocXemBai(bai)`.
  - Thẻ bài tối giản: dòng đầu (`Avatar` + Tác giả + Phạm vi + `#chủ đề` + nút `⋯`), tiêu đề, nội dung, chân thẻ (`👍 Thích (N)`, `👎 Không thích (M)`, `Bình luận (N)`).
  - Menu `⋯` (ẩn khi là Khách): `Lưu / Đã lưu`, `Báo cáo` (nếu không phải tác giả), `Sửa bài viết` & `Xóa bài viết` (nếu là tác giả).
- [ ] `suaBaiViet(id)` & `xoaBaiViet(id)`:
  - Hộp thoại sửa có đủ 3 trường: Tiêu đề, Nội dung mô tả, **Phạm vi hiển thị** (không đặt select bên ngoài menu `⋯`). Sửa xong đặt lại `duyet = 'choDuyet'`.
- [ ] `bamCamXuc(id, giaTri)` (`1` = Thích, `-1` = Không thích):
  - Toàn trang chỉ giữ 2 icon `👍` và `👎`.
  - Nhấn lần nữa để hủy; nhấn nút còn lại để đổi; Khách bấm vào nhắc đăng nhập.
- [ ] `guiBinhLuan(baiId)`, `guiTraLoi(baiId, blId)`, `suaBinhLuan(...)`, `xoaBinhLuan(...)`:
  - Hỗ trợ đính kèm liên kết ảnh/video (`http/https`).
  - Vẽ bình luận lồng nhau đệ quy (`veBinhLuanDeQuy`); khi xóa đặt `daXoa = true` (hiện *"Bình luận đã được xóa"* và **giữ nguyên các câu trả lời bên dưới**).
- [ ] `locBaiViet()` & `sapXepTuongTac()`:
  - 2 nút: **Tất cả** (mới nhất, bỏ lọc `#chủ đề`) và **Tương tác nhiều nhất** (tổng `Thích + Không thích + Bình luận hiển thị`).
  - Tìm theo từ khóa & bấm vào `#chủ đề` để lọc (chỉ mở khi đã đăng nhập).

##### 2. Tab **Quản trị** (`js/quanTri.js` — chỉ hiện khi `laAdmin()`)
- [ ] **Sub-tab 1 — Chờ duyệt & Báo cáo** (`veHangCho()`):
  - Lọc theo loại (`tatCa`, `baiViet`, `binhLuan`, `taiLieu`).
  - Các nút xử lý: `xemChiTiet(...)`, `duyetNoiDung(...)`, `yeuCauSua(...)`, `boQuaBaoCao(...)`, `goNoiDung(...)`.
- [ ] **Sub-tab 2 — Thống kê** (`veThongKeAdmin()`):
  - 6 thẻ số liệu: Tài khoản, Bài đã duyệt, Nội dung chờ duyệt, Tài liệu, Bình luận, Báo cáo chưa xử lý.
- [ ] **Sub-tab 3 — Quản lý tài khoản** (`veDsTaiKhoan()`, `doiTrangThaiTK(tenDN, trangThaiMoi)`):
  - Tìm kiếm tài khoản, xem vai trò & trạng thái (`0/1/2`), nút **Khóa / Mở khóa** (không cho tự khóa tài khoản đang dùng).

---

#### Phần việc của Thành viên B

##### 1. Tab **Tài liệu** (`js/taiLieu.js`)
- [ ] `luuFormTaiLieu()`, `suaTaiLieu(id)`, `xoaTaiLieu(id)`:
  - Form gồm `tieuDe` (3–100 ký tự), `url` (`http/https`), `danhMuc` (`taiLieu`, `video`, `congCu`), `phamVi`, `moTa` (10–500 ký tự). Tạo mới/sửa xong đặt `duyet = 'choDuyet'` và gọi `baoAdmin(...)`.
- [ ] `veTaiLieu()`:
  - Tìm kiếm theo tiêu đề/mô tả/tác giả, lọc theo `danhMuc` và `phamVi` (`tatCa`, `congKhai`, `banBe`, `riengTu`, `cuaToi`), sắp xếp `moiNhat / cuNhat`.
  - Lưới 2 cột gọn: nhãn danh mục, menu `⋯` (ẩn với Khách), tiêu đề, mô tả, dòng tác giả · phạm vi · ngày và nút `moTaiLieu(id)` (`Mở tài liệu ↗`).

##### 2. Tab **Cá nhân** + **Hồ sơ** + **Thông báo** (`js/caNhan.js`)
- [ ] **Sub-tab 1 — Tổng quan** (`veCaNhan()`, `veBieuDo(ds, canvasId)`):
  - 3 thẻ số liệu: *Bài viết riêng tư*, *Bài viết cộng đồng*, *Bình luận đóng góp*.
  - 2 biểu đồ cột bằng Canvas thuần (*Chủ đề riêng tư* & *Chủ đề cộng đồng*), nhân `devicePixelRatio` và khóa CSS `width: 100%; height: 100%` tránh tràn khung.
  - Danh sách *Bài viết riêng tư của tôi*, *Thảo luận đã tham gia* và *Nội dung chờ duyệt / cần chỉnh sửa* (`Xem / sửa`, `Xóa`).
- [ ] **Sub-tab 2 — Đã lưu** (`veDaLuu()`, `themThuMucLuu()`, `boLuu(khoa)`, `moModalDaLuu()`):
  - Toàn chiều ngang (không lặp hộp Thông báo), tạo thư mục (tối đa 10), mở nhanh bài/tài liệu đã lưu, lọc trong modal **Xem tất cả**.
- [ ] **Sub-tab 3 — Bạn bè** (`veBanBe()`, `timBan()`, `guiLoiMoi(ten)`, `xuLyLoiMoi(ten, kieu)`, `huyKetBan(ten)`, `hienMaQR()`):
  - Tìm thành viên, gửi/chấp nhận/từ chối lời mời, hủy kết bạn 2 chiều, xem hồ sơ bạn bè, chia sẻ mã QR demo.
- [ ] **Trang Hồ sơ** (`veHoSo(tenDN)`, `suaHoSo()`):
  - Xem thông tin + thống kê + hoạt động công khai gần đây; chủ tài khoản có nút **Sửa hồ sơ** và **Tự khóa tài khoản** (chỉ hiện với User thường).
- [ ] **Thông báo trên menu tài khoản** (`veThongBaoNhanh()`, `moThongBao(id)`, `docTatCaTB()`, `moModalThongBao()`):
  - Badge số chưa đọc trên góc phải, popover xem nhanh, modal xem tất cả.
  - Bấm thông báo điều hướng đúng đích (`binhLuan` → mở bài viết cha; `duyet/baoCao` của Admin → mở **Quản trị → Chờ duyệt**; `ketBan` → mở **Cá nhân → Bạn bè**).

---

### Giai đoạn 3 — Tích hợp, Kiểm thử chéo & Ôn vấn đáp (Ngày 5 · ~20% thời gian)

#### Kịch bản kiểm thử đầu-cuối
1. **Khách (`phien === null`)**: Chỉ thấy bài/tài liệu `congKhai` + `daDuyet`; không thấy tab Quản trị & menu `⋯`; bấm `Thích / Không thích` hoặc `Tạo bài viết` sẽ mở form đăng nhập.
2. **User 1 (`minh` / `123456`)**: Đăng bài mới → nằm ở mục chờ duyệt trong **Cá nhân → Tổng quan**; sửa bài kèm đổi `phamVi` ngay trong modal sửa; thử Tự khóa (`trangThai = 1`) rồi đăng nhập lại để tự mở.
3. **Admin (`admin` / `admin123`)**: Dùng được đủ 3 tab của User + tab **Quản trị**; bấm thông báo nhảy thẳng vào hàng chờ duyệt; duyệt bài, yêu cầu sửa tài liệu, khóa/mở khóa tài khoản `lan` (`trangThai = 2` chặn đăng nhập).
4. **User 2 (`lan` / `123456`)**: Xem bài `banBe` của `minh` (hủy kết bạn xong là mất quyền xem); bấm `👍 Thích` 2 lần để hủy, đổi sang `👎 Không thích`; bình luận có ảnh/video, trả lời lồng nhau rồi xóa bình luận cha (con vẫn giữ); gửi báo cáo lên Admin.
5. **Responsive**: Kiểm tra ở `1280px`, `768px`, `390px` (menu mobile, 2 biểu đồ Canvas không tràn, 0 lỗi trên Console `F12`).

---

## 5. Checklist chấm điểm & ôn Vấn đáp độc lập (2 thành viên)

> **Lưu ý từ đề thi:** *Vấn đáp độc lập, mỗi thành viên phải hiểu toàn bộ sản phẩm. Không hiểu bản chất khi vấn đáp → 0 điểm.*

### 5.1. Đối chiếu thang điểm trong PDF
- **HTML (0.5đ):** Thẻ ngữ nghĩa (`nav`, `main`, `section`, `footer`), `form`, `input`/`textarea`/`select`, `ul`/`li`, `img`/`video` trong bình luận, `canvas` biểu đồ, modal/dialog.
- **CSS (1.0đ):** Cột chuẩn `940px`, bảng màu tối giản đồng bộ, sub-tab gọn mắt, responsive đầy đủ.
- **JavaScript (1.5đ):** Đủ 6 nhóm nghiệp vụ: Đăng ký/Đăng nhập, Tài liệu, Kết nối bạn bè, Thảo luận (Like/Dislike + bình luận đệ quy), Cá nhân + biểu đồ, Quản trị kiểm duyệt + xử lý báo cáo + khóa/mở tài khoản.

### 5.2. Câu hỏi vấn đáp trọng tâm cả 2 bạn cần nắm rõ
1. **Phân quyền Khách / User / Admin làm thế nào?** — Giải thích biến `phien` trong `sessionStorage`, `laAdmin()`, `duocXemBai()`, `duocXemTaiLieu()`.
2. **Khác nhau giữa `localStorage` và `sessionStorage`?** — `localStorage` giữ dữ liệu lâu dài; `sessionStorage` chỉ giữ phiên đăng nhập theo tab trình duyệt.
3. **Làm sao chống XSS khi in dữ liệu người dùng nhập?** — Hàm `locHTML()` gán qua `textContent` và kiểm tra link chỉ cho phép `http://`, `https://`.
4. **Bình luận nhiều cấp và xóa bình luận giữ câu trả lời con hoạt động thế nào?** — Hàm đệ quy `veBinhLuanDeQuy()` và xóa mềm `daXoa = true`.
5. **Like/Dislike bật-tắt và đổi chiều thế nào?** — Lưu trong `bai.camXuc[tenDN] = 1 | -1`: bấm trùng thì `delete`, bấm nút kia thì ghi đè.
6. **Vì sao sửa bài viết / tài liệu phải chuyển về `choDuyet`?** — Tránh đăng nội dung sạch rồi sửa thành nội dung vi phạm sau khi đã được duyệt.
7. **3 trạng thái tài khoản (`0 / 1 / 2`) khác nhau thế nào?** — `0`: bình thường; `1`: tự khóa (đăng nhập đúng mật khẩu tự mở); `2`: Admin khóa (chặn đăng nhập cho tới khi Admin mở).
8. **Biểu đồ Canvas vẽ thế nào để không vỡ trên màn hình phóng to (HiDPI)?** — Nhân kích thước vẽ với `window.devicePixelRatio` và khóa kích thước hiển thị CSS `width: 100%; height: 100%`.
