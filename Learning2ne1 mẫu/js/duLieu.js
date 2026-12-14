/* =========================================================
   duLieu.js - DỮ LIỆU DÙNG CHUNG, PHÂN QUYỀN & TIỆN ÍCH CỐT LÕI
   Khớp 100% với cấu trúc tiếng Việt trong flan.md
   ========================================================= */

const KHOA_LUU = {
    taiKhoan: 'l21_taiKhoan',
    baiViet: 'l21_baiViet',
    taiLieu: 'l21_taiLieu',
    phien: 'l21_phien'
};

const CHU_DE = [
    { ma: 'thongTin', ten: 'Thông tin chung' },
    { ma: 'htmlCss', ten: 'HTML / CSS' },
    { ma: 'js', ten: 'JavaScript' },
    { ma: 'csdl', ten: 'Cơ sở dữ liệu' },
    { ma: 'thuatToan', ten: 'Thuật toán' },
    { ma: 'uiUx', ten: 'UI / UX' },
    { ma: 'khac', ten: 'Khác' }
];

let phien = null;       // { tenDN: 'minh', vaiTro: 'user' | 'admin' } hoặc null (Khách)
let dsTaiKhoan = {};    // object theo khóa tenDN
let dsBaiViet = [];     // mảng bài thảo luận
let dsTaiLieu = [];     // mảng tài liệu

let idCuoi = Date.now() * 1000;
function taoId() {
    idCuoi = Math.max(idCuoi + 1, Date.now() * 1000 + Math.floor(Math.random() * 1000));
    return idCuoi;
}

function docJSON(khoa, macDinh) {
    try {
        const chuoi = localStorage.getItem(khoa);
        return chuoi ? JSON.parse(chuoi) : macDinh;
    } catch (e) {
        return macDinh;
    }
}

function ghiJSON(khoa, duLieu) {
    try {
        localStorage.setItem(khoa, JSON.stringify(duLieu));
        return true;
    } catch (e) {
        hienToast('Không thể lưu dữ liệu vì bộ nhớ trình duyệt đã đầy.', 'loi');
        return false;
    }
}

function luuTaiKhoan() { return ghiJSON(KHOA_LUU.taiKhoan, dsTaiKhoan); }
function luuBaiViet() { return ghiJSON(KHOA_LUU.baiViet, dsBaiViet); }
function luuTaiLieu() { return ghiJSON(KHOA_LUU.taiLieu, dsTaiLieu); }

/* --- Dữ liệu mẫu khởi tạo lần đầu --- */
function khoiTaoDuLieu() {
    dsTaiKhoan = docJSON(KHOA_LUU.taiKhoan, {});
    if (!dsTaiKhoan || typeof dsTaiKhoan !== 'object' || Array.isArray(dsTaiKhoan)) dsTaiKhoan = {};

    const taiKhoanMau = {
        admin: { tenDN: 'admin', hoTen: 'Quản trị viên', matKhau: 'admin123', gioiThieu: 'Quản trị viên hệ thống Learning2ne1.', vaiTro: 'admin', trangThai: 0, banBe: [], loiMoi: [], daLuu: [] },
        minh: { tenDN: 'minh', hoTen: 'Nguyễn Văn Minh', matKhau: '123456', gioiThieu: 'Sinh viên yêu thích HTML, CSS và JavaScript.', vaiTro: 'user', trangThai: 0, banBe: ['lan'], loiMoi: [], daLuu: [] },
        lan: { tenDN: 'lan', hoTen: 'Trần Thị Lan', matKhau: '123456', gioiThieu: 'Đang học Lập trình mạng và Cơ sở dữ liệu.', vaiTro: 'user', trangThai: 0, banBe: ['minh'], loiMoi: [], daLuu: [] }
    };
    for (const [ten, mau] of Object.entries(taiKhoanMau)) {
        if (!dsTaiKhoan[ten]) dsTaiKhoan[ten] = mau;
    }
    for (const [ten, tk] of Object.entries(dsTaiKhoan)) {
        tk.tenDN = ten;
        tk.vaiTro = tk.vaiTro === 'admin' ? 'admin' : 'user';
        tk.trangThai = tk.trangThai === 1 ? 1 : 0;
        tk.gioiThieu = typeof tk.gioiThieu === 'string' ? tk.gioiThieu : '';
        if (!Array.isArray(tk.banBe)) tk.banBe = [];
        if (!Array.isArray(tk.loiMoi)) tk.loiMoi = [];
        if (!Array.isArray(tk.daLuu)) tk.daLuu = [];
    }

    const baiVietMau = [
        { id: 11, tieuDe: 'Chia sẻ cách học JavaScript cơ bản', noiDung: 'Bắt đầu từ biến, câu lệnh if/else, vòng lặp, mảng và hàm. Nên thực hành làm các dự án nhỏ để nhớ lâu.', tacGia: 'minh', chuDe: 'js', phamVi: 'congKhai', duyet: 'daDuyet', ghiChuAdmin: '', camXuc: { lan: 1 }, baoCao: {}, ngayTao: Date.now() - 500000, ngaySua: null, binhLuan: [] },
        { id: 12, tieuDe: 'Nhóm bạn trao đổi HTML và CSS Responsive', noiDung: 'Bài viết chỉ dành cho bạn bè: cùng thảo luận cách chia bố cục Flexbox và Grid trên màn hình điện thoại.', tacGia: 'lan', chuDe: 'htmlCss', phamVi: 'banBe', duyet: 'daDuyet', ghiChuAdmin: '', camXuc: {}, baoCao: {}, ngayTao: Date.now() - 400000, ngaySua: null, binhLuan: [] },
        { id: 13, tieuDe: 'Ghi chú ôn thi cá nhân của Minh', noiDung: 'Đây là bài viết ở chế độ Chỉ mình tôi, chỉ tác giả mới xem được sau khi đã duyệt.', tacGia: 'minh', chuDe: 'thongTin', phamVi: 'riengTu', duyet: 'daDuyet', ghiChuAdmin: '', camXuc: {}, baoCao: {}, ngayTao: Date.now() - 300000, ngaySua: null, binhLuan: [] },
        { id: 14, tieuDe: 'Bài viết mới đang chờ Quản trị viên duyệt', noiDung: 'Bài này đang có trạng thái choDuyet nên chưa hiển thị ngoài bảng tin cho tới khi Admin duyệt.', tacGia: 'lan', chuDe: 'js', phamVi: 'congKhai', duyet: 'choDuyet', ghiChuAdmin: '', camXuc: {}, baoCao: {}, ngayTao: Date.now() - 200000, ngaySua: null, binhLuan: [] }
    ];
    dsBaiViet = docJSON(KHOA_LUU.baiViet, null);
    if (!Array.isArray(dsBaiViet)) dsBaiViet = baiVietMau;

    const taiLieuMau = [
        { id: 101, tieuDe: 'MDN Web Docs — Hướng dẫn HTML & CSS', moTa: 'Tài liệu chuẩn và đầy đủ nhất về thẻ HTML, bố cục Flexbox, Grid và Responsive.', url: 'https://developer.mozilla.org/vi/', danhMuc: 'taiLieu', phamVi: 'congKhai', duyet: 'daDuyet', ghiChuAdmin: '', baoCao: {}, tacGia: 'admin', ngayTao: Date.now() - 600000, ngaySua: null },
        { id: 102, tieuDe: 'JavaScript.info — Giáo trình JS hiện đại', moTa: 'Học JavaScript thuần từ cơ bản đến thao tác DOM và lưu trữ localStorage.', url: 'https://javascript.info/', danhMuc: 'taiLieu', phamVi: 'congKhai', duyet: 'daDuyet', ghiChuAdmin: '', baoCao: {}, tacGia: 'minh', ngayTao: Date.now() - 500000, ngaySua: null },
        { id: 103, tieuDe: 'W3Schools — Thực hành SQL cơ bản', moTa: 'Tổng hợp các câu lệnh SELECT, JOIN, GROUP BY kèm ví dụ chạy trực tiếp.', url: 'https://www.w3schools.com/sql/', danhMuc: 'congCu', phamVi: 'congKhai', duyet: 'daDuyet', ghiChuAdmin: '', baoCao: {}, tacGia: 'lan', ngayTao: Date.now() - 400000, ngaySua: null },
        { id: 104, tieuDe: 'Video học Flexbox trong 15 phút', moTa: 'Tài liệu chia sẻ riêng cho bạn bè ôn tập nhanh phần dàn trang CSS.', url: 'https://www.youtube.com/results?search_query=css+flexbox+tutorial', danhMuc: 'video', phamVi: 'banBe', duyet: 'daDuyet', ghiChuAdmin: '', baoCao: {}, tacGia: 'minh', ngayTao: Date.now() - 300000, ngaySua: null },
        { id: 105, tieuDe: 'Ghi chú ôn tập thuật toán sắp xếp', moTa: 'Tài liệu riêng tư dùng cho cá nhân lưu trữ trước kỳ thi cuối kỳ.', url: 'https://visualgo.net/en/sorting', danhMuc: 'congCu', phamVi: 'riengTu', duyet: 'daDuyet', ghiChuAdmin: '', baoCao: {}, tacGia: 'minh', ngayTao: Date.now() - 200000, ngaySua: null }
    ];
    dsTaiLieu = docJSON(KHOA_LUU.taiLieu, null);
    if (!Array.isArray(dsTaiLieu)) dsTaiLieu = taiLieuMau;

    luuTaiKhoan();
    luuBaiViet();
    luuTaiLieu();
    xacThucPhien();
}

/* --- Xác thực phiên & Kiểm tra quyền --- */
function xacThucPhien() {
    try {
        const chuoi = sessionStorage.getItem(KHOA_LUU.phien);
        const duLieu = chuoi ? JSON.parse(chuoi) : null;
        if (duLieu && duLieu.tenDN && dsTaiKhoan[duLieu.tenDN] && dsTaiKhoan[duLieu.tenDN].trangThai === 0) {
            phien = { tenDN: duLieu.tenDN, vaiTro: dsTaiKhoan[duLieu.tenDN].vaiTro };
            return true;
        }
    } catch (e) { /* bỏ qua lỗi JSON */ }
    sessionStorage.removeItem(KHOA_LUU.phien);
    phien = null;
    return false;
}

function laAdmin(tenDN = phien?.tenDN) {
    if (!tenDN || !dsTaiKhoan[tenDN]) return false;
    const tk = dsTaiKhoan[tenDN];
    if (tk.vaiTro !== 'admin' || tk.trangThai !== 0) return false;
    if (tenDN === phien?.tenDN) return phien !== null;
    return true;
}

function laChuSoHuu(tacGia) {
    return phien !== null && tacGia === phien.tenDN;
}

function yeuCauDangNhap(thongBao = 'Vui lòng đăng nhập để thực hiện thao tác này.') {
    if (xacThucPhien() && phien) return true;
    hienToast(thongBao, 'loi');
    if (typeof moModalDangNhap === 'function') moModalDangNhap();
    return false;
}

function yeuCauAdmin(thongBao = 'Cần quyền Quản trị viên để thực hiện thao tác này.') {
    if (!xacThucPhien() || !laAdmin()) {
        hienToast(thongBao, 'loi');
        return false;
    }
    return true;
}

function duocXemTheoPhamVi(tacGia, phamVi) {
    if (phamVi === 'congKhai') return true;
    if (!phien || !dsTaiKhoan[phien.tenDN] || dsTaiKhoan[phien.tenDN].trangThai !== 0) return false;
    if (tacGia === phien.tenDN) return true;
    if (phamVi === 'banBe') return Boolean(dsTaiKhoan[tacGia]?.banBe?.includes(phien.tenDN));
    return false;
}

function duocXemBai(bai) {
    return Boolean(bai && bai.duyet === 'daDuyet' && duocXemTheoPhamVi(bai.tacGia, bai.phamVi));
}

function duocXemTaiLieu(tl) {
    return Boolean(tl && tl.duyet === 'daDuyet' && duocXemTheoPhamVi(tl.tacGia, tl.phamVi));
}

/* --- Tiện ích hiển thị & Chống XSS --- */
function locHTML(chuoi = '') {
    const div = document.createElement('div');
    div.textContent = String(chuoi);
    return div.innerHTML;
}

function linkHopLe(url) {
    try {
        const u = new URL(url);
        return u.protocol === 'http:' || u.protocol === 'https:';
    } catch (e) {
        return false;
    }
}

function taoMediaHTML(url) {
    if (!url || !linkHopLe(url)) return '';
    const duongDan = new URL(url).pathname.toLowerCase();
    const anToan = locHTML(url);
    if (/\.(png|jpe?g|gif|webp|avif|svg)$/.test(duongDan)) {
        return `<img src="${anToan}" class="tep-dinh-kem" alt="Ảnh đính kèm" loading="lazy">`;
    }
    if (/\.(mp4|webm|ogg|mov)$/.test(duongDan)) {
        return `<video src="${anToan}" controls preload="metadata" class="tep-dinh-kem"></video>`;
    }
    return `<div><a class="nut-chu" href="${anToan}" target="_blank" rel="noopener noreferrer">Mở liên kết đính kèm ↗</a></div>`;
}

function taoAvatar(ten = '', co = 'avatar-nho') {
    const kyTu = (ten || '?').trim().split(/\s+/).map(t => t[0]).join('').slice(0, 2).toUpperCase();
    return `<span class="avatar ${co}">${locHTML(kyTu)}</span>`;
}

function layTenHienThi(tenDN) {
    return dsTaiKhoan[tenDN]?.hoTen || tenDN || 'Ẩn danh';
}

function layNhanVaiTro(tenDN) {
    return dsTaiKhoan[tenDN]?.vaiTro === 'admin' ? '<span class="nhan-vai-tro">QUẢN TRỊ</span>' : '';
}

function layNhanChuDe(ma) {
    return CHU_DE.find(c => c.ma === ma)?.ten || 'Khác';
}

function layNhanPhamVi(pv) {
    return ({ congKhai: 'Công khai', banBe: 'Bạn bè', riengTu: 'Chỉ mình tôi' })[pv] || pv;
}

function layNhanDanhMuc(dm) {
    return ({ taiLieu: 'Tài liệu đọc', video: 'Video hướng dẫn', congCu: 'Công cụ / Phần mềm' })[dm] || dm;
}

function layNhanDuyet(tt) {
    return ({ choDuyet: 'Chờ duyệt', daDuyet: 'Đã duyệt', canSua: 'Cần chỉnh sửa' })[tt] || tt;
}

function hienToast(noiDung, kieu = 'thongTin') {
    let vung = document.getElementById('vung-toast');
    if (!vung) {
        vung = document.createElement('div');
        vung.id = 'vung-toast';
        vung.className = 'vung-toast';
        document.body.appendChild(vung);
    }
    const the = document.createElement('div');
    the.className = `toast ${kieu}`;
    the.textContent = String(noiDung);
    vung.appendChild(the);
    setTimeout(() => the.remove(), 3200);
}

function moModal(tieuDe, html) {
    const nen = document.getElementById('modal-noi-dung');
    if (!nen) return;
    document.getElementById('tieu-de-modal').textContent = tieuDe;
    document.getElementById('than-modal').innerHTML = html;
    nen.style.display = 'flex';
}

function dongModal() {
    const nen = document.getElementById('modal-noi-dung');
    if (nen) nen.style.display = 'none';
}

/* --- Bình luận 2 cấp dùng chung --- */
function demBinhLuan(dsBL = []) {
    let tong = 0;
    for (const bl of dsBL) {
        if (!bl.daXoa) tong++;
        for (const tl of bl.traLoi || []) {
            if (!tl.daXoa) tong++;
        }
    }
    return tong;
}

function demBinhLuanCuaUser(dsBL = [], tenDN) {
    let tong = 0;
    for (const bl of dsBL) {
        if (!bl.daXoa && bl.nguoiGui === tenDN) tong++;
        for (const tl of bl.traLoi || []) {
            if (!tl.daXoa && tl.nguoiGui === tenDN) tong++;
        }
    }
    return tong;
}

function timBinhLuan(dsBL = [], id) {
    for (const bl of dsBL) {
        if (bl.id === id) return bl;
        const tl = (bl.traLoi || []).find(item => item.id === id);
        if (tl) return tl;
    }
    return null;
}

function xoaHanBinhLuan(dsBL = [], id) {
    const vt = dsBL.findIndex(bl => bl.id === id);
    if (vt >= 0) { dsBL.splice(vt, 1); return true; }
    for (const bl of dsBL) {
        const vtCon = (bl.traLoi || []).findIndex(tl => tl.id === id);
        if (vtCon >= 0) { bl.traLoi.splice(vtCon, 1); return true; }
    }
    return false;
}

/* --- Lưu nội dung & Báo cáo dùng chung --- */
function layBaoCaoChuaXuLy(doiTuong) {
    return Object.values(doiTuong?.baoCao || {}).filter(bc => !bc.daXuLy);
}

function daBaoCaoChua(doiTuong) {
    return Boolean(phien && doiTuong?.baoCao?.[phien.tenDN]);
}

function daLuuChua(loai, id) {
    if (!phien || !dsTaiKhoan[phien.tenDN]) return false;
    return dsTaiKhoan[phien.tenDN].daLuu.some(m => m.khoa === `${loai}:${id}`);
}

function chuyenLuu(loai, id, hamVeLai) {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để lưu nội dung.')) return;
    const tk = dsTaiKhoan[phien.tenDN];
    const khoa = `${loai}:${id}`;
    const vt = tk.daLuu.findIndex(m => m.khoa === khoa);
    if (vt >= 0) {
        tk.daLuu.splice(vt, 1);
        hienToast('Đã bỏ lưu nội dung.');
    } else {
        tk.daLuu.unshift({ khoa, loai, id, thoiGian: Date.now() });
        hienToast('Đã lưu vào trang Cá nhân.', 'thanhCong');
    }
    luuTaiKhoan();
    if (typeof hamVeLai === 'function') hamVeLai();
}

function baoCaoNoiDung(loai, id, baiChaId = null, hamVeLai) {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để báo cáo nội dung.')) return;
    let doiTuong = null;
    if (loai === 'baiViet') doiTuong = dsBaiViet.find(b => b.id === id);
    else if (loai === 'taiLieu') doiTuong = dsTaiLieu.find(t => t.id === id);
    else if (loai === 'binhLuan') {
        const bai = dsBaiViet.find(b => b.id === baiChaId);
        doiTuong = bai ? timBinhLuan(bai.binhLuan, id) : null;
    }
    if (!doiTuong) return hienToast('Nội dung không tồn tại.', 'loi');
    const tacGia = loai === 'binhLuan' ? doiTuong.nguoiGui : doiTuong.tacGia;
    if (tacGia === phien.tenDN) return hienToast('Bạn không thể tự báo cáo nội dung của mình.', 'loi');
    if (daBaoCaoChua(doiTuong)) return hienToast('Bạn đã báo cáo nội dung này rồi.', 'loi');

    const lyDo = prompt('Nhập lý do báo cáo nội dung không phù hợp (tối thiểu 3 ký tự):');
    if (lyDo === null) return;
    if (lyDo.trim().length < 3) return hienToast('Lý do báo cáo phải từ 3 ký tự trở lên.', 'loi');

    if (!doiTuong.baoCao) doiTuong.baoCao = {};
    doiTuong.baoCao[phien.tenDN] = { lyDo: lyDo.trim().slice(0, 200), thoiGian: Date.now(), daXuLy: false };
    if (loai === 'taiLieu') luuTaiLieu(); else luuBaiViet();
    hienToast('Đã gửi báo cáo tới Quản trị viên.', 'thanhCong');
    if (typeof hamVeLai === 'function') hamVeLai();
}

function batTatMenuBaCham(idMenu) {
    document.querySelectorAll('.hop-menu-con.mo').forEach(m => {
        if (m.id !== idMenu) m.classList.remove('mo');
    });
    document.getElementById(idMenu)?.classList.toggle('mo');
}

document.addEventListener('click', e => {
    if (!e.target.closest('.menu-ba-cham')) {
        document.querySelectorAll('.hop-menu-con.mo').forEach(m => m.classList.remove('mo'));
    }
});

khoiTaoDuLieu();
