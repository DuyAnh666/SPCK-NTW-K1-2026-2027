/* =========================================================
   taiKhoan.js - NAVBAR CHUNG, ĐĂNG NHẬP, ĐĂNG KÝ, VALIDATE & QUYỀN
   ========================================================= */

function veNavbar(trangHienTai) {
    const vung = document.getElementById('vung-navbar');
    if (!vung) return;

    const daDN = xacThucPhien() && phien !== null;
    const tk = daDN ? dsTaiKhoan[phien.tenDN] : null;

    vung.innerHTML = `
        <nav class="thanh-dieu-huong">
            <div class="khung-nav">
                <a href="index.html" class="thuong-hieu">Learning2ne1</a>
                <button type="button" class="nut-menu-mobile" id="nut-mo-menu" aria-label="Mở menu">
                    <span></span><span></span><span></span>
                </button>
                <ul class="ds-link-nav" id="ds-link-nav">
                    <li><a href="index.html" class="${trangHienTai === 'thaoluan' ? 'dang-chon' : ''}">Thảo luận</a></li>
                    <li><a href="tailieu.html" class="${trangHienTai === 'tailieu' ? 'dang-chon' : ''}">Tài liệu</a></li>
                    <li><a href="canhan.html" class="${trangHienTai === 'canhan' ? 'dang-chon' : ''}">Cá nhân</a></li>
                    ${laAdmin() ? `<li><a href="admin.html" class="${trangHienTai === 'admin' ? 'dang-chon' : ''}">Quản trị</a></li>` : ''}
                    ${daDN ? `
                        <li class="menu-tai-khoan" id="menu-tai-khoan">
                            <button type="button" class="nut-tai-khoan" id="nut-tai-khoan">
                                ${taoAvatar(tk.hoTen, 'avatar-nho')}
                                <span>${locHTML(tk.hoTen)}</span>
                                ${layNhanVaiTro(tk.tenDN)}
                                <span>▾</span>
                            </button>
                            <div class="hop-menu-tk">
                                <a href="canhan.html?tab=hoSo">Hồ sơ của tôi</a>
                                <button type="button" onclick="moFormSuaHoSo()">Chỉnh sửa hồ sơ</button>
                                <button type="button" onclick="moFormDoiMatKhau()">Đổi mật khẩu</button>
                                <button type="button" class="nut-nguy-hiem" onclick="dangXuat()">Đăng xuất</button>
                            </div>
                        </li>
                    ` : `
                        <li><button type="button" class="nut-chinh nut-nho" onclick="moModalDangNhap()">Đăng nhập</button></li>
                    `}
                </ul>
            </div>
        </nav>

        <div class="nen-modal" id="modal-tai-khoan">
            <div class="hop-modal">
                <button type="button" class="nut-icon nut-dong-modal" onclick="dongModalDangNhap()">×</button>
                <div id="form-dang-nhap">
                    <h3>Đăng nhập</h3>
                    <p class="mo-ta-phu">Đăng nhập để tham gia thảo luận và chia sẻ tài liệu.</p>
                    <p class="goi-y-demo">Demo: <strong>admin</strong> / <strong>admin123</strong> · <strong>minh</strong> / <strong>123456</strong> · <strong>lan</strong> / <strong>123456</strong></p>
                    <form onsubmit="dangNhap(event)">
                        <div class="nhom-form">
                            <label for="dn-ten">Tên đăng nhập</label>
                            <input type="text" id="dn-ten" placeholder="Nhập tên đăng nhập" maxlength="20" autocomplete="username">
                        </div>
                        <div class="nhom-form">
                            <label for="dn-mat-khau">Mật khẩu</label>
                            <input type="password" id="dn-mat-khau" placeholder="Nhập mật khẩu" maxlength="50" autocomplete="current-password">
                        </div>
                        <p class="loi-form" id="loi-dang-nhap"></p>
                        <button type="submit" class="nut-chinh" style="width:100%;">Đăng nhập</button>
                    </form>
                    <p class="chuyen-form-tk">Chưa có tài khoản? <a href="#" onclick="chuyenFormTK('dangKy', event)">Tạo tài khoản</a></p>
                </div>

                <div id="form-dang-ky" style="display:none;">
                    <h3>Tạo tài khoản</h3>
                    <p class="mo-ta-phu">Tham gia cộng đồng học tập Learning2ne1.</p>
                    <form onsubmit="dangKy(event)" style="margin-top:0.8rem;">
                        <div class="nhom-form">
                            <label for="dk-ten">Tên đăng nhập</label>
                            <input type="text" id="dk-ten" placeholder="3–20 ký tự không dấu (a–z, 0–9, _)" maxlength="20">
                        </div>
                        <div class="nhom-form">
                            <label for="dk-ho-ten">Họ và tên</label>
                            <input type="text" id="dk-ho-ten" placeholder="2–50 ký tự" maxlength="50">
                        </div>
                        <div class="nhom-form">
                            <label for="dk-mat-khau">Mật khẩu</label>
                            <input type="password" id="dk-mat-khau" placeholder="6–50 ký tự, không dấu cách" maxlength="50">
                        </div>
                        <div class="nhom-form">
                            <label for="dk-xac-nhan">Nhập lại mật khẩu</label>
                            <input type="password" id="dk-xac-nhan" placeholder="Nhập lại mật khẩu" maxlength="50">
                        </div>
                        <p class="loi-form" id="loi-dang-ky"></p>
                        <button type="submit" class="nut-chinh" style="width:100%;">Đăng ký</button>
                    </form>
                    <p class="chuyen-form-tk">Đã có tài khoản? <a href="#" onclick="chuyenFormTK('dangNhap', event)">Đăng nhập</a></p>
                </div>
            </div>
        </div>

        <div class="nen-modal" id="modal-noi-dung">
            <div class="hop-modal">
                <button type="button" class="nut-icon nut-dong-modal" onclick="dongModal()">×</button>
                <h3 id="tieu-de-modal" style="margin-bottom:0.85rem;"></h3>
                <div id="than-modal"></div>
            </div>
        </div>
    `;

    document.getElementById('nut-mo-menu')?.addEventListener('click', () => {
        document.getElementById('ds-link-nav')?.classList.toggle('mo');
    });

    const menuTK = document.getElementById('menu-tai-khoan');
    document.getElementById('nut-tai-khoan')?.addEventListener('click', e => {
        e.stopPropagation();
        menuTK?.classList.toggle('mo');
    });
    document.addEventListener('click', e => {
        if (menuTK && !menuTK.contains(e.target)) menuTK.classList.remove('mo');
    });

    document.getElementById('modal-tai-khoan')?.addEventListener('click', e => {
        if (e.target.id === 'modal-tai-khoan') dongModalDangNhap();
    });
    document.getElementById('modal-noi-dung')?.addEventListener('click', e => {
        if (e.target.id === 'modal-noi-dung') dongModal();
    });
}

function moModalDangNhap() {
    xoaLoiFormTK();
    const m = document.getElementById('modal-tai-khoan');
    if (!m) return;
    m.style.display = 'flex';
    document.getElementById('form-dang-nhap').style.display = 'block';
    document.getElementById('form-dang-ky').style.display = 'none';
    document.getElementById('dn-ten')?.focus();
}

function dongModalDangNhap() {
    xoaLoiFormTK();
    const m = document.getElementById('modal-tai-khoan');
    if (m) m.style.display = 'none';
}

function chuyenFormTK(loai, e) {
    if (e) e.preventDefault();
    xoaLoiFormTK();
    document.getElementById('form-dang-nhap').style.display = loai === 'dangNhap' ? 'block' : 'none';
    document.getElementById('form-dang-ky').style.display = loai === 'dangKy' ? 'block' : 'none';
    document.getElementById(loai === 'dangNhap' ? 'dn-ten' : 'dk-ten')?.focus();
}

function xoaLoiFormTK() {
    const l1 = document.getElementById('loi-dang-nhap');
    const l2 = document.getElementById('loi-dang-ky');
    if (l1) l1.textContent = '';
    if (l2) l2.textContent = '';
}

function baoLoiFormTK(idLoi, thongBao, idO) {
    const el = document.getElementById(idLoi);
    if (el) el.textContent = thongBao;
    if (idO) document.getElementById(idO)?.focus();
    return null;
}

/* --- Validate Form Đăng nhập (Mục 3.4B trong flan.md) --- */
function kiemTraFormDangNhap() {
    xoaLoiFormTK();
    const tenDN = document.getElementById('dn-ten').value.trim().toLowerCase();
    const matKhau = document.getElementById('dn-mat-khau').value;

    if (!tenDN) return baoLoiFormTK('loi-dang-nhap', 'Vui lòng nhập tên đăng nhập.', 'dn-ten');
    if (!matKhau) return baoLoiFormTK('loi-dang-nhap', 'Vui lòng nhập mật khẩu.', 'dn-mat-khau');
    if (!Object.prototype.hasOwnProperty.call(dsTaiKhoan, tenDN)) {
        return baoLoiFormTK('loi-dang-nhap', 'Tên đăng nhập hoặc mật khẩu không đúng.', 'dn-ten');
    }
    const tk = dsTaiKhoan[tenDN];
    if (tk.matKhau !== matKhau) {
        return baoLoiFormTK('loi-dang-nhap', 'Tên đăng nhập hoặc mật khẩu không đúng.', 'dn-mat-khau');
    }
    if (tk.trangThai === 1) {
        return baoLoiFormTK('loi-dang-nhap', 'Tài khoản của bạn đã bị Quản trị viên khóa.', 'dn-ten');
    }
    return { tenDN, tk };
}

/* --- Validate Form Đăng ký (Mục 3.4A trong flan.md) --- */
function kiemTraFormDangKy() {
    xoaLoiFormTK();
    const tenDN = document.getElementById('dk-ten').value.trim().toLowerCase();
    const hoTen = document.getElementById('dk-ho-ten').value.trim();
    const matKhau = document.getElementById('dk-mat-khau').value;
    const xacNhan = document.getElementById('dk-xac-nhan').value;

    if (!tenDN) return baoLoiFormTK('loi-dang-ky', 'Vui lòng nhập tên đăng nhập.', 'dk-ten');
    if (!/^[a-z0-9_]{3,20}$/.test(tenDN)) {
        return baoLoiFormTK('loi-dang-ky', 'Tên đăng nhập dài 3–20 ký tự, chỉ gồm chữ thường không dấu, số và dấu gạch dưới (_).', 'dk-ten');
    }
    if (Object.prototype.hasOwnProperty.call(dsTaiKhoan, tenDN)) {
        return baoLoiFormTK('loi-dang-ky', 'Tên đăng nhập này đã tồn tại.', 'dk-ten');
    }
    if (!hoTen) return baoLoiFormTK('loi-dang-ky', 'Vui lòng nhập họ và tên.', 'dk-ho-ten');
    if (hoTen.length < 2 || hoTen.length > 50) {
        return baoLoiFormTK('loi-dang-ky', 'Họ và tên phải từ 2–50 ký tự.', 'dk-ho-ten');
    }
    if (!matKhau) return baoLoiFormTK('loi-dang-ky', 'Vui lòng nhập mật khẩu.', 'dk-mat-khau');
    if (matKhau.length < 6 || matKhau.length > 50 || /\s/.test(matKhau)) {
        return baoLoiFormTK('loi-dang-ky', 'Mật khẩu phải từ 6–50 ký tự và không chứa khoảng trắng.', 'dk-mat-khau');
    }
    if (!xacNhan) return baoLoiFormTK('loi-dang-ky', 'Vui lòng nhập lại mật khẩu xác nhận.', 'dk-xac-nhan');
    if (matKhau !== xacNhan) {
        return baoLoiFormTK('loi-dang-ky', 'Mật khẩu xác nhận không khớp.', 'dk-xac-nhan');
    }
    return { tenDN, hoTen, matKhau };
}

function dangNhap(e) {
    e.preventDefault();
    const ketQua = kiemTraFormDangNhap();
    if (!ketQua) return;
    phien = { tenDN: ketQua.tenDN, vaiTro: ketQua.tk.vaiTro };
    sessionStorage.setItem(KHOA_LUU.phien, JSON.stringify(phien));
    dongModalDangNhap();
    hienToast(`Chào mừng ${ketQua.tk.hoTen}!`, 'thanhCong');
    setTimeout(() => location.reload(), 250);
}

function dangKy(e) {
    e.preventDefault();
    const ketQua = kiemTraFormDangKy();
    if (!ketQua) return;
    dsTaiKhoan[ketQua.tenDN] = {
        tenDN: ketQua.tenDN,
        hoTen: ketQua.hoTen,
        matKhau: ketQua.matKhau,
        gioiThieu: '',
        vaiTro: 'user',
        trangThai: 0,
        banBe: [],
        loiMoi: [],
        daLuu: []
    };
    if (!luuTaiKhoan()) return;
    hienToast('Đăng ký thành công! Vui lòng đăng nhập.', 'thanhCong');
    chuyenFormTK('dangNhap');
    document.getElementById('dn-ten').value = ketQua.tenDN;
    document.getElementById('dn-mat-khau').focus();
}

function dangXuat() {
    phien = null;
    sessionStorage.removeItem(KHOA_LUU.phien);
    location.href = 'index.html';
}

function moFormSuaHoSo() {
    if (!yeuCauDangNhap()) return;
    const tk = dsTaiKhoan[phien.tenDN];
    moModal('Chỉnh sửa hồ sơ', `
        <form id="form-sua-ho-so">
            <div class="nhom-form">
                <label for="sua-ho-ten">Họ và tên hiển thị</label>
                <input type="text" id="sua-ho-ten" value="${locHTML(tk.hoTen)}" maxlength="50" required>
            </div>
            <div class="nhom-form">
                <label for="sua-gioi-thieu">Giới thiệu ngắn</label>
                <textarea id="sua-gioi-thieu" rows="3" maxlength="300">${locHTML(tk.gioiThieu || '')}</textarea>
            </div>
            <div class="hanh-dong-form">
                <button type="button" class="nut-phu" onclick="dongModal()">Hủy</button>
                <button type="submit" class="nut-chinh">Lưu hồ sơ</button>
            </div>
        </form>
    `);
    document.getElementById('form-sua-ho-so').addEventListener('submit', e => {
        e.preventDefault();
        const hoTen = document.getElementById('sua-ho-ten').value.trim();
        if (hoTen.length < 2 || hoTen.length > 50) return hienToast('Họ và tên phải từ 2–50 ký tự.', 'loi');
        tk.hoTen = hoTen;
        tk.gioiThieu = document.getElementById('sua-gioi-thieu').value.trim().slice(0, 300);
        if (!luuTaiKhoan()) return;
        dongModal();
        hienToast('Đã cập nhật hồ sơ.', 'thanhCong');
        setTimeout(() => location.reload(), 250);
    });
}

function moFormDoiMatKhau() {
    if (!yeuCauDangNhap()) return;
    moModal('Đổi mật khẩu', `
        <form id="form-doi-mk">
            <div class="nhom-form">
                <label for="mk-cu">Mật khẩu hiện tại</label>
                <input type="password" id="mk-cu" maxlength="50" required>
            </div>
            <div class="nhom-form">
                <label for="mk-moi">Mật khẩu mới (6–50 ký tự, không dấu cách)</label>
                <input type="password" id="mk-moi" maxlength="50" required>
            </div>
            <div class="nhom-form">
                <label for="mk-xac-nhan">Xác nhận mật khẩu mới</label>
                <input type="password" id="mk-xac-nhan" maxlength="50" required>
            </div>
            <div class="hanh-dong-form">
                <button type="button" class="nut-phu" onclick="dongModal()">Hủy</button>
                <button type="submit" class="nut-chinh">Đổi mật khẩu</button>
            </div>
        </form>
    `);
    document.getElementById('form-doi-mk').addEventListener('submit', e => {
        e.preventDefault();
        const tk = dsTaiKhoan[phien.tenDN];
        const cu = document.getElementById('mk-cu').value;
        const moi = document.getElementById('mk-moi').value;
        const xn = document.getElementById('mk-xac-nhan').value;
        if (tk.matKhau !== cu) return hienToast('Mật khẩu hiện tại không đúng.', 'loi');
        if (moi.length < 6 || moi.length > 50 || /\s/.test(moi)) return hienToast('Mật khẩu mới phải từ 6–50 ký tự và không chứa khoảng trắng.', 'loi');
        if (moi !== xn) return hienToast('Mật khẩu mới xác nhận không khớp.', 'loi');
        tk.matKhau = moi;
        if (!luuTaiKhoan()) return;
        dongModal();
        hienToast('Đổi mật khẩu thành công!', 'thanhCong');
    });
}
