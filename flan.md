# KẾ HOẠCH CODE LẠI WEBSITE LEARNING2NE1 

> **Mục tiêu:** Tự code lại hoàn chỉnh nền tảng cộng đồng học tập **Learning2ne1** bằng **HTML, CSS, JavaScript thuần** dựa trên bản mẫu giao diện tối giản trong `Learning2ne1 copy/`, dùng **tên biến & hàm tiếng Việt không dấu ngắn gọn** để cả 2 thành viên dễ đọc, dễ nhớ và trả lời trôi chảy khi vấn đáp độc lập theo 
> [Yêu-cầu-sản-phẩm-cuối-kì-LTM_2026_2027.pdf](file:///d:/Download_2/Learning2ne1_Du_an_DEMO_day_du/Y%C3%AAu-c%E1%BA%A7u-s%E1%BA%A3n-ph%E1%BA%A9m-cu%E1%BB%91i-k%C3%AC-LTM_2026_2027.pdf).

---

## 1. Tư duy kiến trúc & phân quyền

### 1.1. Không chia code theo Role — chỉ ẩn/hiện tab theo quyền

- Hệ thống dùng **1 bảng tài khoản chung** (`dsTaiKhoan`), mỗi tài khoản có `vaiTro` (`'user'` hoặc `'admin'`) và `trangThai` (`0`: bình thường/hoạt động, `1`: bị Admin khóa).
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
    ├── giaoDien.js     # Toast, modal nội dung, locHTML, taoAvatar (xác nhận/nhập nhanh dùng confirm/prompt)
    ├── taiKhoan.js     # Đăng ký, đăng nhập, validate form, xác thực quyền, đăng xuất, đổi mật khẩu, biến phien, chuyenTab
    ├── thaoLuan.js     # Tab Thảo luận (đăng/sửa/xóa bài, Like/Dislike, bình luận 2 cấp, tìm/lọc, báo cáo)
    ├── taiLieu.js      # Tab Tài liệu (chia sẻ/sửa/xóa, lọc danh mục/phạm vi, sắp xếp, mở liên kết, báo cáo)
    ├── caNhan.js       # Tab Cá nhân (Tổng quan + bảng thống kê chủ đề, Đã lưu, Bạn bè, Hồ sơ)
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

| Đối tượng                                         | Các trường ngắn gọn                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tài khoản** (`dsTaiKhoan[tenDN]`)         | `hoTen`, `matKhau`, `vaiTro` (`'user'\|'admin'`), `trangThai` (`0`: bình thường \| `1`: Admin khóa), `banBe[]`, `loiMoi[]`, `daLuu[]` |
| **Bài viết** (`dsBaiViet[]`)                | `id`, `tieuDe`, `noiDung`, `tacGia`, `chuDe` (mã trong `CHU_DE`), `phamVi` (`'congKhai'\|'banBe'\|'riengTu'`), `duyet` (`'choDuyet'\|'daDuyet'\|'canSua'`), `ghiChuAdmin`, `camXuc: { [tenDN]: 1\|-1 }`, `baoCao: { [tenDN]: { lyDo, thoiGian, daXuLy } }`, `ngayTao`, `ngaySua`, `binhLuan[]` |
| **Bình luận** (`binhLuan[]` & `traLoi[]` 2 cấp) | `id`, `nguoiGui`, `noiDung`, `tepUrl`, `thoiGian`, `daXoa` (`true/false`), `baoCao`, `traLoi[]` (chỉ có ở cấp 1) |
| **Tài liệu** (`dsTaiLieu[]`)                | `id`, `tieuDe`, `moTa`, `url`, `danhMuc` (`'taiLieu'\|'video'\|'congCu'`), `phamVi`, `duyet` (`'choDuyet'\|'daDuyet'\|'canSua'`), `ghiChuAdmin`, `baoCao`, `tacGia`, `ngayTao`, `ngaySua` |
| **Mục đã lưu** (`daLuu[]`)                | `khoa` (`"baiViet:11"` / `"taiLieu:101"`), `loai` (`'baiViet'\|'taiLieu'`), `id`, `thoiGian` |

### 3.3. Danh sách hàm dùng chung (Core API)

| Nhóm                           | Tên hàm ngắn gọn                                                                                                           | Chức năng                                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Lưu dữ liệu**        | `luuBaiViet()`, `luuTaiKhoan()`, `luuTaiLieu()`                                                                          | Ghi JSON vào `localStorage` kèm `try/catch` khi đầy bộ nhớ                                                                    |
| **Validate & Xác thực** | `kiemTraFormDangKy()`, `kiemTraFormDangNhap()`, `xacThucPhien()`, `yeuCauDangNhap()`, `yeuCauAdmin()`                | Kiểm tra hợp lệ dữ liệu đăng ký/đăng nhập, kiểm tra khóa tài khoản (`trangThai === 1`) và chặn truy cập trái phép |
| **Quyền truy cập**      | `laAdmin()`, `duocXemBai(bai)`, `duocXemTaiLieu(tl)`                                                                     | Kiểm tra `duyet === 'daDuyet'` và phạm vi `congKhai / banBe / riengTu`                                                           |
| **Lưu & Báo cáo**      | `chuyenLuu(loai, id)`, `baoCaoNoiDung(loai, id, baiChaId)` | Lưu/bỏ lưu trực tiếp vào danh sách Đã lưu; gửi báo cáo lên hàng chờ Admin |
| **Giao diện**            | `hienToast(msg, kieu)`, `moModal(tieuDe, html)`, `locHTML(s)`, `taoAvatar(ten)` | Hiển thị thông báo toast, modal form/chi tiết, chống XSS (xác nhận/nhập nhanh dùng `confirm`/`prompt`) |
| **Điều hướng**        | `chuyenTab(tenTab)`, `chuyenTabCon(nhom, tab)`                                                                             | Chuyển 4 tab chính và các tab con trong Cá nhân / Quản trị                                                                      |

### 3.4. Kiểm tra Validate Form Đăng ký, Đăng nhập & Xác thực quyền (`js/taiKhoan.js`)

#### A. Validate Form Đăng ký (`kiemTraFormDangKy()` / `dangKy()`)

- **`hoTen`**: Không được để trống (sau `.trim()`), độ dài từ **2–50 ký tự**.
- **`tenDN`**: Không để trống, viết liền không dấu, chỉ gồm chữ cái/số/gạch dưới (`^[a-zA-Z0-9_]{3,20}$`), chuẩn hóa bằng `.trim().toLowerCase()`; kiểm tra **không trùng** khóa đã tồn tại trong `dsTaiKhoan`.
- **`matKhau`**: Không để trống, tối thiểu **6 ký tự**, không chứa khoảng trắng.
- **`xacNhanMatKhau`** *(Nhập lại mật khẩu)*: Bắt buộc **trùng khớp** với `matKhau`.
- **Xử lý khi hợp lệ**: Tạo tài khoản mới mặc định `vaiTro: 'user'`, `trangThai: 0`, các mảng rỗng (`banBe: []`, `loiMoi: []`, `daLuu: []`) và lưu vào `localStorage`.
- **Xử lý khi sai**: Chặn submit (`e.preventDefault()`), hiển thị thông báo lỗi cụ thể ngay tại trường bị sai (hoặc qua `hienToast(..., 'loi')`) và `focus()` vào ô lỗi đầu tiên.

#### B. Validate Form Đăng nhập (`kiemTraFormDangNhap()` / `dangNhap()`)

- Kiểm tra không bỏ trống `tenDN` và `matKhau`; chuẩn hóa `tenDN = tenDN.trim().toLowerCase()`.
- Kiểm tra tồn tại `dsTaiKhoan[tenDN]` và khớp `matKhau` → nếu sai báo *"Tên đăng nhập hoặc mật khẩu không đúng"*.
- **Kiểm tra trạng thái tài khoản (`tk.trangThai === 1`)**: Chặn đăng nhập và báo *"Tài khoản đã bị Quản trị viên khóa"*.
- **Khi hợp lệ**: Tạo `phien = { tenDN, vaiTro: tk.vaiTro }`, lưu vào `sessionStorage` (`KHOA_LUU.phien`), đóng modal và cập nhật giao diện theo vai trò.

#### C. Xác thực quyền truy cập (`xacThucPhien()`, `yeuCauDangNhap()`, `laAdmin()`, `yeuCauAdmin()`)

- **Kiểm tra phiên khi tải trang (`xacThucPhien()`)**: Đọc `phien` từ `sessionStorage` rồi đối chiếu lại với `dsTaiKhoan` trong `localStorage`. Nếu tài khoản không tồn tại hoặc đã bị Admin khóa (`trangThai === 1`) → tự động hủy phiên (`phien = null`), xóa `sessionStorage` và đưa về chế độ Khách.
- **Chặn thao tác của Khách (`yeuCauDangNhap()`)**: Khách (`phien === null`) chỉ xem được nội dung `congKhai` + `daDuyet`. Mọi hành động tương tác (đăng/sửa/xóa bài, chia sẻ tài liệu, Like/Dislike, bình luận, lưu, báo cáo, kết bạn, mở tab **Cá nhân**) đều phải đi qua `yeuCauDangNhap()` → nếu chưa đăng nhập sẽ chặn và mở modal đăng nhập.
- **Kiểm tra quyền chủ sở hữu**: Chỉ tác giả (`tacGia === phien.tenDN`) mới được sửa/xóa bài viết, tài liệu, bình luận của mình (riêng Admin có quyền gỡ nội dung khi kiểm duyệt).
- **Bảo vệ quyền Quản trị (`laAdmin()` & `yeuCauAdmin()`)**:
  - `laAdmin()` chỉ trả về `true` khi `phien !== null`, tài khoản gốc trong `dsTaiKhoan` có `vaiTro === 'admin'` và `trangThai === 0` (tránh trường hợp người dùng tự sửa `sessionStorage` để giả quyền).
  - Không chỉ ẩn nút tab **Quản trị** trên giao diện, mà còn gọi `yeuCauAdmin()` đầu hàm `chuyenTab('quanTri')` và các hàm duyệt bài / xử lý báo cáo / khóa tài khoản.
  - Khi khóa tài khoản (`doiTrangThaiTK(tenDN, 1)`): chặn Admin tự khóa tài khoản của chính mình đang đăng nhập.

---

## 4. Phân chia công việc cho 2 thành viên (theo 4 Tab)

### Giai đoạn 0 — Làm chung (Ngày 1 · ~20% thời gian)

Cả 2 người cùng dựng xong khung lõi trước khi tách việc:

1. Tạo khung `index.html` (Navbar `940px`, 4 section tab, modal đăng nhập/đăng ký, hộp thoại dùng chung, vùng `toast`).
2. Viết `style.css` tối giản (biến màu `:root`, thẻ, form 2 cột, sub-tab, responsive 3 mốc `860px / 680px / 480px`).
3. Viết xong `js/duLieu.js` (dữ liệu mẫu `admin`/`minh`/`lan`, 4 bài mẫu, 5 tài liệu mẫu), `js/giaoDien.js` và `js/taiKhoan.js` (đăng ký, đăng nhập kèm validate dữ liệu, xác thực quyền, đăng xuất, đổi mật khẩu, `chuyenTab`).

---

### Giai đoạn 1 & 2 — Code song song theo 4 Tab (Ngày 2–4 · ~60% thời gian)

| Thành viên             | Tab phụ trách                                                              | File chính                           | Lý do ghép cặp                                                                                                                              |
| ------------------------ | ---------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Thành viên A** | **Tab Thảo luận** + **Tab Quản trị**                         | `js/thaoLuan.js`, `js/quanTri.js` | Đăng/sửa/báo cáo bài ở Thảo luận đi thẳng vào hàng chờ ở Quản trị → tự kiểm thử vòng khép kín nhanh.                   |
| **Thành viên B** | **Tab Tài liệu** + **Tab Cá nhân** (+ Hồ sơ) | `js/taiLieu.js`, `js/caNhan.js`   | Tài liệu gắn trực tiếp với **Đã lưu**, quyền xem **Bạn bè** và **Thống kê cá nhân**. |

---

#### Phần việc của Thành viên A

##### 1. Tab **Thảo luận** (`js/thaoLuan.js`)

- [ ] `taoBaiViet()`: Form gồm `tieuDe` (5–100 ký tự), `chuDe` (chọn từ `CHU_DE`), `phamVi` (`congKhai`, `banBe`, `riengTu`), `noiDung` (10–2000 ký tự). Bài mới có `duyet = 'choDuyet'`.
- [ ] `veBaiViet()`:
  - Chỉ hiển thị bài thỏa `duocXemBai(bai)`.
  - Thẻ bài tối giản: dòng đầu (`Avatar` + Tác giả + Phạm vi + `#chủ đề` + nút `⋯`), tiêu đề, nội dung, chân thẻ (`👍 Thích (N)`, `👎 Không thích (M)`, `Bình luận (N)`).
  - Menu `⋯` (ẩn khi là Khách): `Lưu / Đã lưu`, `Báo cáo` (nếu không phải tác giả), `Sửa bài viết` & `Xóa bài viết` (nếu là tác giả).
- [ ] `suaBaiViet(id)` & `xoaBaiViet(id)`:
  - Hộp thoại sửa có đủ 3 trường: Tiêu đề, Nội dung mô tả, **Phạm vi hiển thị** (không đặt select bên ngoài menu `⋯`). Sửa xong đặt lại `duyet = 'choDuyet'`.
- [ ] `bamCamXuc(id, giaTri)` (`1` = Thích, `-1` = Không thích):
  - Toàn trang chỉ giữ 2 icon `👍` và `👎`.
  - Nhấn lần nữa để hủy; nhấn nút còn lại để đổi; Khách bấm vào nhắc đăng nhập.
- [ ] `guiBinhLuan(baiId)`, `guiTraLoi(baiId, blId)`, `xoaBinhLuan(...)`:
  - Hỗ trợ đính kèm liên kết ảnh/video (`http/https`).
  - Bình luận gọn **2 cấp** (bình luận gốc → trả lời, bỏ sửa bình luận); khi xóa đặt `daXoa = true` (hiện *"Bình luận đã được xóa"* và **giữ nguyên các câu trả lời bên dưới**).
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
  - Tìm kiếm tài khoản, xem vai trò & trạng thái (`0`: Bình thường / `1`: Đã khóa), nút **Khóa / Mở khóa** (không cho Admin tự khóa tài khoản của chính mình đang đăng nhập).

---

#### Phần việc của Thành viên B

##### 1. Tab **Tài liệu** (`js/taiLieu.js`)

- [ ] `luuFormTaiLieu()`, `suaTaiLieu(id)`, `xoaTaiLieu(id)`:
  - Form gồm `tieuDe` (3–100 ký tự), `url` (`http/https`), `danhMuc` (`taiLieu`, `video`, `congCu`), `phamVi`, `moTa` (10–500 ký tự). Tạo mới/sửa xong đặt `duyet = 'choDuyet'`.
- [ ] `veTaiLieu()`:
  - Tìm kiếm theo tiêu đề/mô tả/tác giả, lọc theo `danhMuc` và `phamVi` (`tatCa`, `congKhai`, `banBe`, `riengTu`, `cuaToi`), sắp xếp `moiNhat / cuNhat`.
  - Lưới 2 cột gọn: nhãn danh mục, menu `⋯` (ẩn với Khách), tiêu đề, mô tả, dòng tác giả · phạm vi · ngày và nút `moTaiLieu(id)` (`Mở tài liệu ↗`).

##### 2. Tab **Cá nhân** + **Hồ sơ** (`js/caNhan.js`)

- [ ] **Sub-tab 1 — Tổng quan** (`veCaNhan()`, `veBangThongKeChuDe(ds, containerId)`):
  - 3 thẻ số liệu: *Bài viết riêng tư*, *Bài viết cộng đồng*, *Bình luận đóng góp*.
  - 2 **bảng thống kê chủ đề (`<table>`)** kèm thanh phần trăm CSS (*Thống kê chủ đề riêng tư* & *Thống kê chủ đề cộng đồng*).
  - Danh sách *Bài viết riêng tư của tôi*, *Thảo luận đã tham gia* và *Nội dung chờ duyệt / cần chỉnh sửa* (`Xem / sửa`, `Xóa`).
- [ ] **Sub-tab 2 — Đã lưu** (`veDaLuu()`, `boLuu(khoa)`):
  - Danh sách bài viết / tài liệu đã lưu gọn nhẹ (bấm mở nhanh hoặc `Bỏ lưu`, không phân thư mục).
- [ ] **Sub-tab 3 — Bạn bè** (`veBanBe()`, `timBan()`, `guiLoiMoi(ten)`, `xuLyLoiMoi(ten, kieu)`, `huyKetBan(ten)`):
  - Tìm thành viên, gửi/chấp nhận/từ chối lời mời, hủy kết bạn 2 chiều, xem hồ sơ bạn bè.
- [ ] **Trang Hồ sơ** (`veHoSo(tenDN)`, `suaHoSo()`):
  - Xem thông tin + thống kê + hoạt động công khai gần đây; chủ tài khoản có nút **Sửa hồ sơ** (đổi họ tên, giới thiệu; đổi mật khẩu từ menu tài khoản).

---

### Giai đoạn 3 — Tích hợp, Kiểm thử chéo & Ôn vấn đáp (Ngày 5 · ~20% thời gian)

#### Kịch bản kiểm thử đầu-cuối

1. **Khách (`phien === null`)**: Chỉ thấy bài/tài liệu `congKhai` + `daDuyet`; không thấy tab Quản trị & menu `⋯`; bấm `Thích / Không thích` hoặc `Tạo bài viết` sẽ mở form đăng nhập.
2. **User 1 (`minh` / `123456`)**: Thử đăng ký sai định dạng / trùng `tenDN` / mật khẩu không khớp để kiểm tra validate; đăng bài mới → nằm ở mục chờ duyệt trong **Cá nhân → Tổng quan**; sửa bài kèm đổi `phamVi` ngay trong modal sửa; thử đổi mật khẩu rồi đăng nhập lại.
3. **Admin (`admin` / `admin123`)**: Dùng được đủ 3 tab của User + tab **Quản trị**; mở hàng chờ duyệt, duyệt bài, yêu cầu sửa tài liệu, khóa/mở khóa tài khoản `lan` (`trangThai = 1` chặn đăng nhập; không cho khóa tài khoản Admin đang dùng).
4. **User 2 (`lan` / `123456`)**: Xem bài `banBe` của `minh` (hủy kết bạn xong là mất quyền xem); bấm `👍 Thích` 2 lần để hủy, đổi sang `👎 Không thích`; bình luận có ảnh/video, trả lời bình luận (2 cấp) rồi xóa bình luận cha (câu trả lời con vẫn giữ); gửi báo cáo lên Admin.
5. **Responsive**: Kiểm tra ở `1280px`, `768px`, `390px` (menu mobile, bảng thống kê chủ đề không tràn, 0 lỗi trên Console `F12`).

---

## 5. Checklist chấm điểm & ôn Vấn đáp độc lập (2 thành viên)

> **Lưu ý từ đề thi:** *Vấn đáp độc lập, mỗi thành viên phải hiểu toàn bộ sản phẩm. Không hiểu bản chất khi vấn đáp → 0 điểm.*

### 5.1. Đối chiếu thang điểm trong PDF

- **HTML (0.5đ):** Thẻ ngữ nghĩa (`nav`, `main`, `section`, `footer`), `form`, `input`/`textarea`/`select`, `ul`/`li`, `img`/`video` trong bình luận, `table` thống kê chủ đề, modal.
- **CSS (1.0đ):** Cột chuẩn `940px`, bảng màu tối giản đồng bộ, sub-tab gọn mắt, responsive đầy đủ.
- **JavaScript (1.5đ):** Đủ 6 nhóm nghiệp vụ: Đăng ký/Đăng nhập, Tài liệu, Kết nối bạn bè, Thảo luận (Like/Dislike + bình luận 2 cấp), Cá nhân + bảng thống kê, Quản trị kiểm duyệt + xử lý báo cáo + khóa/mở tài khoản.

### 5.2. Câu hỏi vấn đáp trọng tâm cả 2 bạn cần nắm rõ

1. **Phân quyền Khách / User / Admin & xác thực quyền làm thế nào?** — Giải thích biến `phien` trong `sessionStorage`, đối chiếu lại `dsTaiKhoan` bằng `xacThucPhien()`, `yeuCauDangNhap()`, `laAdmin()`, `yeuCauAdmin()`, `duocXemBai()`, `duocXemTaiLieu()`.
2. **Khác nhau giữa `localStorage` và `sessionStorage`?** — `localStorage` giữ dữ liệu lâu dài; `sessionStorage` chỉ giữ phiên đăng nhập theo tab trình duyệt.
3. **Làm sao chống XSS khi in dữ liệu người dùng nhập?** — Hàm `locHTML()` gán qua `textContent` và kiểm tra link chỉ cho phép `http://`, `https://`.
4. **Bình luận 2 cấp và xóa bình luận giữ câu trả lời con hoạt động thế nào?** — Bình luận cấp 1 chứa mảng `traLoi[]` (cấp 2); khi xóa bình luận gốc đặt xóa mềm `daXoa = true` để ẩn nội dung gốc nhưng vẫn vẽ mảng `traLoi[]` bên dưới.
5. **Like/Dislike bật-tắt và đổi chiều thế nào?** — Lưu trong `bai.camXuc[tenDN] = 1 | -1`: bấm trùng thì `delete`, bấm nút kia thì ghi đè.
6. **Vì sao sửa bài viết / tài liệu phải chuyển về `choDuyet`?** — Tránh đăng nội dung sạch rồi sửa thành nội dung vi phạm sau khi đã được duyệt.
7. **2 trạng thái tài khoản (`0 / 1`) và kiểm tra validate đăng ký/đăng nhập hoạt động thế nào?** — `0`: bình thường (hoạt động); `1`: bị Admin khóa (chặn đăng nhập và tự hủy phiên nếu đang đăng nhập, chỉ vào lại được khi Admin mở khóa về `0`). Form đăng ký/đăng nhập kiểm tra rỗng, định dạng `tenDN`, trùng `tenDN`, độ dài mật khẩu và khớp mật khẩu xác nhận trước khi lưu/tạo phiên.
8. **Bảng thống kê chủ đề tính số liệu thế nào?** — Đếm số bài theo từng chủ đề vào một object (`counts[tenChuDe]++`), sắp xếp giảm dần, tính phần trăm `Math.round((count / total) * 100)` và render thành thẻ `<table>` kèm thanh tỷ lệ CSS.
