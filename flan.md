# KẾ HOẠCH CODE WEBSITE LEARNING2NE1 (NHÓM 2 THÀNH VIÊN — 4 TRANG HTML)

> **Mục tiêu:** Tự code hoàn chỉnh nền tảng cộng đồng học tập **Learning2ne1** bằng **HTML, CSS, JavaScript thuần**, tách rõ **4 trang HTML độc lập** (không gộp SPA 1 file để 2 thành viên code song song không bị conflict Git), đặt **100% tên biến, hàm, trường dữ liệu bằng tiếng Việt không dấu ngắn gọn**, khớp hoàn toàn với bản mẫu trong `Learning2ne1 mẫu/` và đáp ứng đầy đủ [Yêu-cầu-sản-phẩm-cuối-kì-LTM_2026_2027.pdf](file:///d:/HNUE/H%E1%BB%8Dc%20ph%E1%BA%A7n/Year3/KH1/COMP256%20-%20L%E1%BA%ADp%20tr%C3%ACnh%20m%E1%BA%A1ng/SPCK/Y%C3%AAu-c%E1%BA%A7u-s%E1%BA%A3n-ph%E1%BA%A9m-cu%E1%BB%91i-k%C3%AC-LTM_2026_2027.pdf).

---

## 1. Tư duy kiến trúc 4 trang HTML & phân quyền

### 1.1. Tách 4 trang HTML — dùng chung dữ liệu qua `localStorage` & `sessionStorage`

- Chuyển giữa 4 trang bằng thẻ liên kết `<a href="...">` thông thường (không cần viết code ẩn/hiện 4 màn hình lớn trong 1 file).
- Vì cả 4 file `.html` nằm trong cùng một thư mục/origin, **`localStorage` và `sessionStorage` tự động chia sẻ dữ liệu xuyên suốt các trang**.
- Thanh điều hướng (**Navbar**) và **Modal Đăng nhập / Đăng ký** được vẽ dùng chung bởi `js/taiKhoan.js` vào thẻ `<div id="vung-navbar"></div>` trên mỗi trang → không phải copy-paste lặp lại HTML ở 4 file.

### 1.2. Phân quyền 3 tác nhân (1 bảng tài khoản chung)

- Dùng **1 bảng tài khoản chung** (`dsTaiKhoan`), mỗi tài khoản có:
  - `vaiTro`: `'user'` hoặc `'admin'`
  - `trangThai`: **`0`** (bình thường/hoạt động) hoặc **`1`** (bị Admin khóa — không còn tự khóa).
- **Khách thăm** (`phien === null`): xem được bài viết và tài liệu `congKhai` + `daDuyet` trên `index.html` và `tailieu.html`; vào `canhan.html` hoặc `admin.html` hoặc bấm chức năng tương tác sẽ bị chặn và nhắc đăng nhập.
- **Thành viên (`user`)**: dùng đủ 3 trang `index.html`, `tailieu.html`, `canhan.html`; bị ẩn link và chặn truy cập vào `admin.html`.
- **Quản trị viên (`admin`)**: là một User có thêm quyền hiển thị và truy cập `admin.html`.

### 1.3. Sơ đồ tổng thể hệ thống

```mermaid
flowchart TD
    Core["Khung dùng chung (mọi trang đều nhúng)\ncss/chung.css · js/duLieu.js · js/taiKhoan.js"]
    Core --> P1["index.html + js/thaoluan.js\nThảo luận (q_dat)"]
    Core --> P2["admin.html + js/admin.js\nQuản trị - chỉ admin (q_dat)"]
    Core --> P3["tailieu.html + js/tailieu.js\nTài liệu học tập (duy_anh)"]
    Core --> P4["canhan.html + js/canhan.js\nCá nhân & Hồ sơ (duy_anh)"]

    P1 <--> Storage[("localStorage & sessionStorage\ndsTaiKhoan · dsBaiViet · dsTaiLieu · phien")]
    P2 <--> Storage
    P3 <--> Storage
    P4 <--> Storage
```

---

## 2. Cấu trúc thư mục chuẩn (đồng bộ cho cả bản mẫu & bài làm)

```text
Learning2ne1/
├── index.html          # Trang 1: Thảo luận (q_dat)
├── admin.html          # Trang 2: Quản trị - chỉ Admin (q_dat)
├── tailieu.html        # Trang 3: Tài liệu học tập (duy_anh)
├── canhan.html         # Trang 4: Cá nhân & Hồ sơ (duy_anh)
├── css/
│   └── chung.css       # Giao diện tối giản chung (cột 940px, màu Indigo #4f46e5, bảng thống kê, responsive)
└── js/
    ├── duLieu.js       # CHUNG: khóa lưu, CHU_DE, dữ liệu mẫu, đọc/ghi localStorage, kiểm tra quyền, locHTML, toast/modal
    ├── taiKhoan.js     # CHUNG: vẽ Navbar & Modal đăng nhập/đăng ký, validate form, xác thực quyền, đổi mật khẩu, sửa hồ sơ
    ├── thaoluan.js     # Trang index.html: đăng/sửa/xóa bài, Like/Dislike, bình luận 2 cấp, tìm/lọc, lưu & báo cáo
    ├── admin.js        # Trang admin.html: duyệt/yêu cầu sửa/gỡ nội dung, xử lý báo cáo, thống kê, khóa/mở tài khoản (0/1)
    ├── tailieu.js      # Trang tailieu.html: chia sẻ/sửa/xóa tài liệu, tìm/lọc/sắp xếp, mở link, lưu & báo cáo
    └── canhan.js       # Trang canhan.html: Tổng quan + 2 bảng thống kê <table>, Đã lưu, Bạn bè, Hồ sơ
```

> **Thứ tự nhúng `<script>` cuối `<body>` trên mỗi trang:**
> - `index.html`: `js/duLieu.js` → `js/taiKhoan.js` → `js/thaoluan.js`
> - `tailieu.html`: `js/duLieu.js` → `js/taiKhoan.js` → `js/tailieu.js`
> - `canhan.html`: `js/duLieu.js` → `js/taiKhoan.js` → `js/canhan.js`
> - `admin.html`: `js/duLieu.js` → `js/taiKhoan.js` → `js/admin.js`

---

## 3. Quy ước dữ liệu tiếng Việt không dấu (Chốt chung cho cả 2 thành viên)

> **Quy tắc đặt tên:** 100% tiếng Việt không dấu `camelCase` cho biến/hàm/thuộc tính và `IN_HOA` cho hằng số. **Hai thành viên bắt buộc dùng đúng tên trường dưới đây** để dữ liệu lưu từ trang *Tài liệu* / *Thảo luận* hiển thị khớp ngay ở *Cá nhân* và *Quản trị*.

### 3.1. Biến toàn cục & khóa lưu trữ (`js/duLieu.js`)

```js
const KHOA_LUU = {
  taiKhoan: 'l21_taiKhoan',
  baiViet:  'l21_baiViet',
  taiLieu:  'l21_taiLieu',
  phien:    'l21_phien'      // lưu trong sessionStorage
};

// phien === null khi là Khách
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

### 3.2. Cấu trúc JSON mẫu cố định

```js
// 1. Tài khoản trong dsTaiKhoan[tenDN] (tenDN vừa là khóa vừa lưu bên trong)
dsTaiKhoan['minh'] = {
  tenDN: 'minh',
  hoTen: 'Nguyễn Văn Minh',
  matKhau: '123456',
  gioiThieu: 'Sinh viên yêu thích lập trình web.',
  vaiTro: 'user',            // 'user' | 'admin'
  trangThai: 0,              // 0: bình thường | 1: bị Admin khóa
  banBe: ['lan'],            // mảng tenDN bạn bè 2 chiều
  loiMoi: [],                // mảng tenDN đã gửi lời mời cho mình
  daLuu: [                   // mảng bài viết / tài liệu đã lưu
    { khoa: 'baiViet:11', loai: 'baiViet', id: 11, thoiGian: 1734000000000 }
  ]
};

// 2. Bài viết trong dsBaiViet[]
{
  id: 11,
  tieuDe: 'Chia sẻ cách học JavaScript cơ bản',
  noiDung: 'Bắt đầu từ biến, điều kiện if/else, vòng lặp và hàm...',
  tacGia: 'minh',            // tenDN tác giả
  chuDe: 'js',               // mã trong CHU_DE
  phamVi: 'congKhai',        // 'congKhai' | 'banBe' | 'riengTu'
  duyet: 'daDuyet',          // 'choDuyet' | 'daDuyet' | 'canSua'
  ghiChuAdmin: '',           // lý do khi Admin yêu cầu sửa
  camXuc: { lan: 1 },        // { [tenDN]: 1 (Thích) | -1 (Không thích) }
  baoCao: {},                // { [tenDN]: { lyDo, thoiGian, daXuLy } }
  ngayTao: 1734000000000,
  ngaySua: null,
  binhLuan: [                // Bình luận 2 cấp (cấp 1 có traLoi[], cấp 2 không lồng thêm)
    {
      id: 1001,
      nguoiGui: 'lan',
      noiDung: 'Bài viết rất dễ hiểu!',
      tepUrl: '',            // link ảnh/video http(s) tùy chọn
      thoiGian: '13/12/2026 20:00',
      daXoa: false,          // xóa mềm để giữ nguyên traLoi[] bên dưới
      baoCao: {},
      traLoi: [              // cấp 2
        { id: 1002, nguoiGui: 'minh', noiDung: 'Cảm ơn bạn!', tepUrl: '', thoiGian: '13/12/2026 20:05', daXoa: false, baoCao: {} }
      ]
    }
  ]
}

// 3. Tài liệu trong dsTaiLieu[]
{
  id: 101,
  tieuDe: 'Tài liệu MDN về HTML & CSS',
  moTa: 'Tổng hợp kiến thức nền tảng về thẻ HTML và bố cục Flexbox/Grid.',
  url: 'https://developer.mozilla.org/',
  danhMuc: 'taiLieu',        // 'taiLieu' | 'video' | 'congCu'
  phamVi: 'congKhai',        // 'congKhai' | 'banBe' | 'riengTu'
  duyet: 'daDuyet',          // 'choDuyet' | 'daDuyet' | 'canSua'
  ghiChuAdmin: '',
  baoCao: {},                // { [tenDN]: { lyDo, thoiGian, daXuLy } }
  tacGia: 'minh',            // tenDN tác giả
  ngayTao: 1734000000000,
  ngaySua: null
}
```

### 3.3. Danh sách hàm dùng chung (`js/duLieu.js` & `js/taiKhoan.js`)

| Nhóm | Tên hàm ngắn gọn | Chức năng |
| --- | --- | --- |
| **Lưu dữ liệu** | `luuTaiKhoan()`, `luuBaiViet()`, `luuTaiLieu()`, `taoId()` | Ghi JSON vào `localStorage` kèm `try/catch` khi đầy bộ nhớ |
| **Validate & Xác thực** | `kiemTraFormDangKy()`, `kiemTraFormDangNhap()`, `xacThucPhien()`, `yeuCauDangNhap()`, `yeuCauAdmin()` | Kiểm tra hợp lệ dữ liệu đăng ký/đăng nhập, kiểm tra khóa tài khoản (`trangThai === 1`) và chặn truy cập trái phép |
| **Quyền truy cập** | `laAdmin()`, `laChuSoHuu(tacGia)`, `duocXemBai(bai)`, `duocXemTaiLieu(tl)` | Kiểm tra `duyet === 'daDuyet'` và phạm vi `congKhai / banBe / riengTu` |
| **Lưu & Báo cáo** | `daLuuChua(loai, id)`, `chuyenLuu(loai, id)`, `baoCaoNoiDung(loai, id, baiChaId)` | Lưu/bỏ lưu trực tiếp vào danh sách Đã lưu; gửi báo cáo lên hàng chờ Admin |
| **Giao diện** | `hienToast(msg, kieu)`, `moModal(tieuDe, html)`, `dongModal()`, `locHTML(s)`, `taoAvatar(ten)`, `veNavbar(trangHienTai)` | Toast thông báo, modal dùng chung, chống XSS (xác nhận/nhập nhanh dùng `confirm`/`prompt`) |

### 3.4. Kiểm tra Validate Form Đăng ký, Đăng nhập & Xác thực quyền (`js/taiKhoan.js`)

#### A. Validate Form Đăng ký (`kiemTraFormDangKy()` / `dangKy()`)

- **`tenDN`**: Không để trống, viết liền không dấu, chỉ gồm chữ cái/số/gạch dưới (`/^[a-z0-9_]{3,20}$/` sau `.trim().toLowerCase()`); kiểm tra **không trùng** trong `dsTaiKhoan`.
- **`hoTen`**: Không để trống (sau `.trim()`), độ dài **2–50 ký tự**.
- **`matKhau`**: Không để trống, dài **6–50 ký tự**, **không chứa khoảng trắng** (`!/\s/.test(matKhau)`).
- **`xacNhanMK`**: Bắt buộc **trùng khớp** với `matKhau`.
- **Khi hợp lệ**: Tạo tài khoản mới với `vaiTro: 'user'`, `trangThai: 0`, `gioiThieu: ''`, `banBe: []`, `loiMoi: []`, `daLuu: []` và lưu vào `localStorage`.
- **Khi sai**: Chặn submit, hiện lỗi rõ ràng ngay trong modal (`#loi-dang-ky`) và `focus()` vào ô sai đầu tiên.

#### B. Validate Form Đăng nhập (`kiemTraFormDangNhap()` / `dangNhap()`)

- Kiểm tra không bỏ trống `tenDN` và `matKhau`; chuẩn hóa `tenDN = tenDN.trim().toLowerCase()`.
- Kiểm tra tồn tại `dsTaiKhoan[tenDN]` và khớp `matKhau` → sai báo *"Tên đăng nhập hoặc mật khẩu không đúng."*
- **Kiểm tra trạng thái khóa (`tk.trangThai === 1`)**: Chặn đăng nhập và báo *"Tài khoản của bạn đã bị Quản trị viên khóa."*
- **Khi hợp lệ**: Gán `phien = { tenDN, vaiTro: tk.vaiTro }`, lưu vào `sessionStorage` (`KHOA_LUU.phien`), đóng modal và tải lại giao diện trang hiện tại.

#### C. Xác thực quyền truy cập (`xacThucPhien()`, `yeuCauDangNhap()`, `laAdmin()`, `yeuCauAdmin()`)

- **Kiểm tra phiên lúc tải mỗi trang (`xacThucPhien()`)**: Đọc `phien` từ `sessionStorage` và đối chiếu lại `dsTaiKhoan` trong `localStorage`. Nếu tài khoản không tồn tại hoặc `trangThai === 1` → tự động xóa phiên (`phien = null`), đưa về chế độ Khách.
- **Chặn thao tác của Khách (`yeuCauDangNhap()`)**:
  - Trên `canhan.html`: chưa đăng nhập thì hiện thông báo yêu cầu đăng nhập và mở modal.
  - Trên `index.html`, `tailieu.html`: mọi nút tương tác (đăng bài, chia sẻ tài liệu, Like/Dislike, bình luận, lưu, báo cáo) đều gọi `yeuCauDangNhap()`.
- **Kiểm tra quyền chủ sở hữu (`laChuSoHuu(tacGia)`)**: Chỉ tác giả mới được sửa/xóa bài viết, tài liệu, bình luận của mình (riêng Admin có quyền gỡ khi kiểm duyệt).
- **Bảo vệ quyền Quản trị (`laAdmin()` & `yeuCauAdmin()`)**:
  - `laAdmin()` đối chiếu trực tiếp `dsTaiKhoan[phien.tenDN]` phải có `vaiTro === 'admin'` và `trangThai === 0` (chống giả mạo `sessionStorage`).
  - Ngay đầu `admin.js` kiểm tra `if (!laAdmin())` → chặn hiển thị nội dung quản trị và chuyển về `index.html`.
  - Mọi hàm duyệt/gỡ/khóa tài khoản đều gọi `yeuCauAdmin()`; chặn Admin tự khóa tài khoản của chính mình.

---

## 4. Phân chia công việc rõ ràng cho 2 thành viên

### Giai đoạn 0 — Chốt lõi dùng chung (Ngày 1 · ~20% thời gian)

Cả 2 thống nhất và đẩy lên nhánh `main` 3 file dùng chung trước khi tách nhánh làm riêng:
1. `css/chung.css` (navbar, thẻ nội dung, form, modal đăng nhập, bảng thống kê `.bang-thong-ke`, responsive).
2. `js/duLieu.js` (dữ liệu mẫu `admin`/`minh`/`lan`, 4 bài mẫu, 5 tài liệu mẫu, hàm đọc/ghi, kiểm tra quyền, `locHTML`).
3. `js/taiKhoan.js` (vẽ navbar chung, modal đăng nhập/đăng ký có validate, đổi mật khẩu, sửa hồ sơ).

---

### Giai đoạn 1 & 2 — Code song song hoàn toàn độc lập (Ngày 2–4 · ~60% thời gian)

| Thành viên | Trang phụ trách | File sở hữu (không đụng nhau) |
| --- | --- | --- |
| **Thành viên A (`q_dat`)** | **Thảo luận** + **Quản trị** | `index.html`, `js/thaoluan.js`, `admin.html`, `js/admin.js` |
| **Thành viên B (`duy_anh`)** | **Tài liệu học tập** + **Cá nhân & Hồ sơ** | `tailieu.html`, `js/tailieu.js`, `canhan.html`, `js/canhan.js` |

---

#### Phần việc của `q_dat` (Thảo luận + Quản trị)

##### 1. Trang **Thảo luận** (`index.html` + `js/thaoluan.js`)
- [ ] `taoBaiViet()`: Form `tieuDe` (5–100 ký tự), `chuDe` (chọn từ `CHU_DE`), `phamVi` (`congKhai`, `banBe`, `riengTu`), `noiDung` (10–2000 ký tự). Bài mới đặt `duyet = 'choDuyet'`.
- [ ] `veDsBaiViet()`: Chỉ hiện bài thỏa `duocXemBai(bai)`. Thẻ gồm Avatar + Tác giả + Phạm vi + `#chủ đề` + menu `⋯` (ẩn với Khách: `Lưu / Đã lưu`, `Báo cáo`, `Sửa` & `Xóa` nếu là tác giả), tiêu đề, nội dung, chân thẻ (`👍 Thích`, `👎 Không thích`, `Bình luận`).
- [ ] `suaBaiViet(id)` & `xoaBaiViet(id)`: Modal sửa 3 trường (Tiêu đề, Nội dung, Phạm vi hiển thị), sửa xong đặt lại `duyet = 'choDuyet'`; xóa dùng `confirm()`.
- [ ] `bamCamXuc(id, giaTri)` (`1` / `-1`): Bấm lại để hủy, bấm nút kia để đổi.
- [ ] `guiBinhLuan(baiId)`, `guiTraLoi(baiId, blId)`, `xoaBinhLuan(baiId, blId)`: Bình luận **2 cấp**, đính kèm ảnh/video (`http/https`), xóa mềm `daXoa = true` giữ nguyên các câu trả lời cấp 2 bên dưới.
- [ ] Tìm kiếm từ khóa, bấm `#chủ đề` để lọc, 2 nút **Tất cả** (mới nhất) và **Tương tác nhiều nhất** (`Thích + Không thích + Bình luận`).

##### 2. Trang **Quản trị** (`admin.html` + `js/admin.js` — chỉ `laAdmin()`)
- [ ] **Sub-tab 1 — Chờ duyệt & Báo cáo** (`veHangCho()`): Lọc loại (`tatCa`, `baiViet`, `binhLuan`, `taiLieu`), nút `xemChiTiet(...)`, `duyetNoiDung(...)`, `yeuCauSua(...)` (dùng `prompt`), `boQuaBaoCao(...)` (dùng `confirm`), `goNoiDung(...)` (dùng `confirm`).
- [ ] **Sub-tab 2 — Thống kê** (`veThongKeAdmin()`): 6 thẻ số liệu (Tài khoản, Bài đã duyệt, Chờ duyệt, Tài liệu, Bình luận, Báo cáo chưa xử lý).
- [ ] **Sub-tab 3 — Tài khoản** (`veDsTaiKhoan()`, `doiTrangThaiTK(tenDN, trangThaiMoi)`): Tìm kiếm tài khoản, xem vai trò & trạng thái (`0`: Bình thường / `1`: Bị Admin khóa), nút **Khóa / Mở khóa** (chặn Admin tự khóa chính mình).

---

#### Phần việc của `duy_anh` (Tài liệu + Cá nhân & Hồ sơ)

##### 1. Trang **Tài liệu học tập** (`tailieu.html` + `js/tailieu.js`)
- [ ] `luuFormTaiLieu()`, `suaTaiLieu(id)`, `xoaTaiLieu(id)`: Form gồm `tieuDe` (3–100 ký tự), `url` (`http/https`), `danhMuc` (`taiLieu`, `video`, `congCu`), `phamVi` (`congKhai`, `banBe`, `riengTu`), `moTa` (10–500 ký tự). Tạo mới hoặc sửa xong đặt `duyet = 'choDuyet'`.
- [ ] `veDsTaiLieu()`:
  - Tìm kiếm theo tiêu đề / mô tả / tác giả, lọc theo `danhMuc` và `phamVi` (`tatCa`, `congKhai`, `banBe`, `riengTu`, `cuaToi`), sắp xếp `moiNhat / cuNhat`.
  - Lưới 2 cột: nhãn danh mục, menu `⋯` (ẩn với Khách: `Lưu / Đã lưu`, `Báo cáo`, `Sửa` & `Xóa` nếu là tác giả), tiêu đề, mô tả, tác giả · phạm vi · ngày và nút `moTaiLieu(id)` (`Mở tài liệu ↗`).

##### 2. Trang **Cá nhân & Hồ sơ** (`canhan.html` + `js/canhan.js`)
- [ ] **Sub-tab 1 — Tổng quan** (`veTongQuan()`, `veBangThongKeChuDe(ds, idVung)`):
  - 3 thẻ số liệu: *Bài viết riêng tư*, *Bài viết cộng đồng*, *Bình luận đóng góp*.
  - 2 **bảng thống kê chủ đề (`<table>`)** kèm thanh tỷ lệ CSS (*Thống kê chủ đề riêng tư* & *Thống kê chủ đề cộng đồng*).
  - Danh sách *Bài viết riêng tư của tôi*, *Thảo luận đã tham gia* và *Nội dung chờ duyệt / cần chỉnh sửa* (có nút `Xem / sửa`, `Xóa`).
- [ ] **Sub-tab 2 — Đã lưu** (`veDaLuu()`, `boLuu(khoa)`):
  - Danh sách bài viết / tài liệu đã lưu gọn nhẹ (bấm mở chuyển thẳng sang `index.html?bai=ID` hoặc `tailieu.html?tl=ID`, hoặc bấm `Bỏ lưu`).
- [ ] **Sub-tab 3 — Bạn bè** (`veBanBe()`, `timThanhVien()`, `guiLoiMoi(tenDN)`, `xuLyLoiMoi(tenDN, kieu)`, `huyKetBan(tenDN)`):
  - Tìm thành viên theo `tenDN` / `hoTen`, gửi / chấp nhận / từ chối lời mời, hủy kết bạn 2 chiều, bấm **Xem hồ sơ** (`canhan.html?hoSo=tenDN`).
- [ ] **Sub-tab 4 — Hồ sơ** (`veHoSo(tenDN)`):
  - Hiển thị thông tin, giới thiệu, thống kê & hoạt động công khai gần đây (hỗ trợ xem hồ sơ của mình hoặc của bạn bè qua `?hoSo=tenDN`); nếu là hồ sơ của mình thì hiện nút **Sửa hồ sơ** và **Đổi mật khẩu**.

---

### Giai đoạn 3 — Tích hợp, Kiểm thử chéo & Ôn vấn đáp (Ngày 5 · ~20% thời gian)

#### Kịch bản kiểm thử đầu-cuối

1. **Khách (`phien === null`)**: Vào `index.html` và `tailieu.html` chỉ thấy nội dung `congKhai` + `daDuyet`, không thấy link `Quản trị` & menu `⋯`; vào `canhan.html` hoặc `admin.html` bị chặn nhắc đăng nhập.
2. **User 1 (`minh` / `123456`)**: Kiểm tra validate đăng ký (rỗng, sai ký tự `tenDN`, trùng `tenDN`, mật khẩu có dấu cách, không khớp xác nhận); đăng bài ở `index.html` & chia sẻ tài liệu ở `tailieu.html` → sang `canhan.html` thấy nằm ở mục *Chờ duyệt*; đổi mật khẩu rồi đăng nhập lại.
3. **Admin (`admin` / `admin123`)**: Mở `admin.html` duyệt bài/tài liệu, thử *Yêu cầu sửa*, thử khóa `lan` (`trangThai = 1`) → đăng xuất thử đăng nhập `lan` bị chặn → mở khóa lại về `0`.
4. **User 2 (`lan` / `123456`)**: Xem bài `banBe` của `minh` (hủy kết bạn xong là mất quyền xem); bấm `👍 Thích` 2 lần để hủy, đổi sang `👎 Không thích`; bình luận có ảnh/video, trả lời cấp 2 rồi xóa bình luận gốc (câu trả lời con vẫn giữ); lưu bài/tài liệu rồi mở lại ở `canhan.html`; gửi báo cáo lên Admin.
5. **Responsive**: Kiểm tra ở `1280px`, `768px`, `390px` trên cả 4 trang HTML (menu mobile, bảng thống kê không tràn, 0 lỗi Console `F12`).

---

## 5. Checklist chấm điểm & ôn Vấn đáp độc lập (2 thành viên)

> **Lưu ý từ đề thi:** *Vấn đáp độc lập, mỗi thành viên phải hiểu toàn bộ sản phẩm. Không hiểu bản chất khi vấn đáp → 0 điểm.*

### 5.1. Đối chiếu thang điểm trong PDF

- **HTML (0.5đ):** Thẻ ngữ nghĩa (`nav`, `main`, `section`), `form`, `input`/`textarea`/`select`, `ul`/`li`, `img`/`video` trong bình luận, **`table`** thống kê chủ đề, modal.
- **CSS (1.0đ):** Cột chuẩn `940px`, màu sắc hài hòa, sub-tab gọn mắt, responsive đầy đủ.
- **JavaScript (1.5đ):** Đủ 6 nhóm: Đăng ký/Đăng nhập (kèm validate), Chia sẻ tài liệu, Kết nối bạn bè, Thảo luận (Like/Dislike + bình luận 2 cấp), Cá nhân + bảng thống kê, Quản trị kiểm duyệt + xử lý báo cáo + khóa/mở tài khoản.

### 5.2. 8 câu hỏi vấn đáp trọng tâm cả 2 bạn cần nắm rõ

1. **Tách 4 trang HTML thì dữ liệu và trạng thái đăng nhập đồng bộ kiểu gì?** — Dữ liệu lưu trong `localStorage`, phiên đăng nhập `phien` lưu trong `sessionStorage`; vì 4 file nằm cùng thư mục/origin nên mọi trang đều đọc chung được qua `js/duLieu.js` và `js/taiKhoan.js`.
2. **Phân quyền Khách / User / Admin & chống giả mạo quyền làm thế nào?** — `xacThucPhien()` đọc `phien` rồi đối chiếu ngược với `dsTaiKhoan` (`vaiTro` và `trangThai === 0`); trang `admin.html` kiểm tra `laAdmin()` ngay khi tải và đầu mỗi hàm quản trị.
3. **Validate form đăng ký / đăng nhập kiểm tra những gì?** — Kiểm tra rỗng, định dạng `tenDN` (`/^[a-z0-9_]{3,20}$/`), chặn trùng `tenDN`, độ dài `hoTen` (`2–50`), mật khẩu `6–50` ký tự không dấu cách, khớp mật khẩu xác nhận và chặn đăng nhập khi `trangThai === 1`.
4. **Làm sao chống XSS khi hiển thị nội dung người dùng nhập?** — Dùng hàm `locHTML()` gán qua `textContent` trước khi đưa vào `innerHTML`, và kiểm tra mọi link ảnh/video/tài liệu chỉ cho phép `http://` hoặc `https://`.
5. **Bình luận 2 cấp và xóa bình luận giữ câu trả lời con hoạt động thế nào?** — Bình luận cấp 1 chứa mảng `traLoi[]` (cấp 2); khi xóa bình luận gốc dùng xóa mềm `daXoa = true` để ẩn nội dung gốc nhưng vẫn hiển thị `traLoi[]` bên dưới.
6. **Like/Dislike bật-tắt và đổi chiều thế nào?** — Lưu `bai.camXuc[tenDN] = 1 | -1`: bấm trùng thì `delete`, bấm nút kia thì ghi đè.
7. **Vì sao sửa bài viết / tài liệu phải đặt lại `duyet = 'choDuyet'`?** — Ngăn việc đăng nội dung hợp lệ để được duyệt rồi sửa thành nội dung vi phạm.
8. **Bảng thống kê chủ đề tính số liệu thế nào?** — Đếm số bài theo từng chủ đề vào object `dem[tenChuDe]++`, sắp xếp giảm dần, tính phần trăm `Math.round((soBai / tong) * 100)` và render thành thẻ `<table>` kèm thanh tỷ lệ CSS.
