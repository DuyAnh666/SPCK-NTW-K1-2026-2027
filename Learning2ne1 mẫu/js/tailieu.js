/* =========================================================
   tailieu.js - TRANG TÀI LIỆU HỌC TẬP (tailieu.html — duy_anh)
   ========================================================= */

let idTaiLieuDangSua = null;

function khoiTaoTrangTaiLieu() {
    veNavbar('tailieu');

    const daDN = phien !== null;
    for (const id of ['loc-tim-tl', 'loc-danh-muc', 'loc-pham-vi', 'loc-sap-xep']) {
        const el = document.getElementById(id);
        if (!el) continue;
        el.disabled = !daDN;
        if (el.tagName === 'INPUT') {
            el.placeholder = daDN ? 'Tìm kiếm tài liệu...' : 'Đăng nhập để tìm kiếm';
            el.addEventListener('input', veDsTaiLieu);
        } else {
            el.addEventListener('change', veDsTaiLieu);
        }
    }

    veDsTaiLieu();

    // Xử lý tham số URL (mở từ Đã lưu hoặc sửa từ Chờ duyệt)
    const params = new URLSearchParams(location.search);
    const idTL = Number(params.get('tl'));
    const idSua = Number(params.get('sua'));
    if (idTL) {
        document.querySelector(`[data-tl-id="${idTL}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (idSua && phien) {
        suaTaiLieu(idSua);
    }
}

function batTatFormTaiLieu() {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để chia sẻ tài liệu.')) return;
    const khung = document.getElementById('khung-form-tl');
    if (khung.style.display === 'none' || !khung.style.display) {
        datLaiFormTaiLieu();
        khung.style.display = 'block';
        khung.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
        khung.style.display = 'none';
    }
}

function datLaiFormTaiLieu() {
    idTaiLieuDangSua = null;
    document.getElementById('tieu-de-form-tl').textContent = 'Chia sẻ tài liệu';
    document.getElementById('nut-luu-tl').textContent = 'Gửi duyệt';
    document.getElementById('form-tai-lieu').reset();
}

function huyFormTaiLieu() {
    datLaiFormTaiLieu();
    document.getElementById('khung-form-tl').style.display = 'none';
}

function luuFormTaiLieu(e) {
    e.preventDefault();
    if (!yeuCauDangNhap('Vui lòng đăng nhập để chia sẻ tài liệu.')) return;

    const tieuDe = document.getElementById('tl-tieu-de').value.trim();
    const url = document.getElementById('tl-url').value.trim();
    const danhMuc = document.getElementById('tl-danh-muc').value;
    const phamVi = document.getElementById('tl-pham-vi').value;
    const moTa = document.getElementById('tl-mo-ta').value.trim();

    if (tieuDe.length < 3 || tieuDe.length > 100) return hienToast('Tiêu đề tài liệu phải từ 3–100 ký tự.', 'loi');
    if (!linkHopLe(url)) return hienToast('Đường dẫn phải bắt đầu bằng http:// hoặc https://.', 'loi');
    if (!['taiLieu', 'video', 'congCu'].includes(danhMuc)) return hienToast('Danh mục không hợp lệ.', 'loi');
    if (!['congKhai', 'banBe', 'riengTu'].includes(phamVi)) return hienToast('Phạm vi không hợp lệ.', 'loi');
    if (moTa.length < 10 || moTa.length > 500) return hienToast('Mô tả ngắn phải từ 10–500 ký tự.', 'loi');

    if (idTaiLieuDangSua !== null) {
        const tl = dsTaiLieu.find(item => item.id === idTaiLieuDangSua);
        if (!tl || !laChuSoHuu(tl.tacGia)) return;
        Object.assign(tl, {
            tieuDe, url, danhMuc, phamVi, moTa,
            duyet: 'choDuyet',
            ghiChuAdmin: '',
            ngaySua: Date.now()
        });
    } else {
        dsTaiLieu.unshift({
            id: taoId(),
            tieuDe, moTa, url, danhMuc, phamVi,
            duyet: 'choDuyet',
            ghiChuAdmin: '',
            baoCao: {},
            tacGia: phien.tenDN,
            ngayTao: Date.now(),
            ngaySua: null
        });
    }

    if (!luuTaiLieu()) return;
    huyFormTaiLieu();
    hienToast('Tài liệu đã được gửi và đang chờ Quản trị viên duyệt.', 'thanhCong');
    veDsTaiLieu();
}

function suaTaiLieu(id) {
    if (!yeuCauDangNhap()) return;
    const tl = dsTaiLieu.find(item => item.id === id);
    if (!tl || !laChuSoHuu(tl.tacGia)) return;
    idTaiLieuDangSua = id;
    document.getElementById('tieu-de-form-tl').textContent = 'Chỉnh sửa tài liệu';
    document.getElementById('nut-luu-tl').textContent = 'Lưu & gửi duyệt lại';
    document.getElementById('tl-tieu-de').value = tl.tieuDe;
    document.getElementById('tl-url').value = tl.url;
    document.getElementById('tl-danh-muc').value = tl.danhMuc;
    document.getElementById('tl-pham-vi').value = tl.phamVi;
    document.getElementById('tl-mo-ta').value = tl.moTa;
    const khung = document.getElementById('khung-form-tl');
    khung.style.display = 'block';
    khung.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function xoaTaiLieu(id) {
    if (!yeuCauDangNhap()) return;
    const tl = dsTaiLieu.find(item => item.id === id);
    if (!tl || !laChuSoHuu(tl.tacGia)) return;
    if (!confirm('Bạn chắc chắn muốn xóa tài liệu này?')) return;
    dsTaiLieu = dsTaiLieu.filter(item => item.id !== id);
    luuTaiLieu();
    veDsTaiLieu();
    hienToast('Đã xóa tài liệu.');
}

function moTaiLieu(id) {
    const tl = dsTaiLieu.find(item => item.id === id);
    if (!tl || !duocXemTaiLieu(tl) || !linkHopLe(tl.url)) return;
    window.open(tl.url, '_blank', 'noopener,noreferrer');
}

function veMenuTaiLieu(tl) {
    if (!phien) return '';
    const daLuu = daLuuChua('taiLieu', tl.id);
    const daBC = daBaoCaoChua(tl);
    const nutChuSoHuu = laChuSoHuu(tl.tacGia) ? `
        <button type="button" onclick="suaTaiLieu(${tl.id})">Sửa tài liệu</button>
        <button type="button" class="nut-nguy-hiem" onclick="xoaTaiLieu(${tl.id})">Xóa tài liệu</button>
    ` : `
        <button type="button" ${daBC ? 'disabled' : ''} onclick="baoCaoNoiDung('taiLieu', ${tl.id}, null, veDsTaiLieu)">${daBC ? 'Đã báo cáo' : 'Báo cáo'}</button>
    `;
    return `
        <div class="menu-ba-cham">
            <button type="button" class="nut-icon" onclick="batTatMenuBaCham('menu-tl-${tl.id}')">⋯</button>
            <div class="hop-menu-con" id="menu-tl-${tl.id}">
                <button type="button" onclick="chuyenLuu('taiLieu', ${tl.id}, veDsTaiLieu)">${daLuu ? 'Bỏ lưu' : 'Lưu tài liệu'}</button>
                ${nutChuSoHuu}
            </div>
        </div>
    `;
}

function veDsTaiLieu() {
    const vung = document.getElementById('ds-tai-lieu');
    if (!vung) return;

    const tuKhoa = (document.getElementById('loc-tim-tl')?.value || '').trim().toLowerCase();
    const danhMuc = document.getElementById('loc-danh-muc')?.value || 'tatCa';
    const phamVi = document.getElementById('loc-pham-vi')?.value || 'tatCa';
    const sapXep = document.getElementById('loc-sap-xep')?.value || 'moiNhat';

    let ds = dsTaiLieu.filter(tl => duocXemTaiLieu(tl));
    ds = ds.filter(tl => {
        if (danhMuc !== 'tatCa' && tl.danhMuc !== danhMuc) return false;
        if (phamVi === 'cuaToi' && (!phien || tl.tacGia !== phien.tenDN)) return false;
        if (phamVi !== 'tatCa' && phamVi !== 'cuaToi' && tl.phamVi !== phamVi) return false;
        if (tuKhoa) {
            const chuoi = `${tl.tieuDe} ${tl.moTa} ${layTenHienThi(tl.tacGia)}`.toLowerCase();
            if (!chuoi.includes(tuKhoa)) return false;
        }
        return true;
    });

    ds.sort((a, b) => sapXep === 'cuNhat' ? a.ngayTao - b.ngayTao : b.ngayTao - a.ngayTao);

    if (ds.length === 0) {
        vung.innerHTML = '<div class="the-hop trang-thai-rong" style="grid-column:1/-1;">Không có tài liệu nào phù hợp với bộ lọc.</div>';
        return;
    }

    vung.innerHTML = ds.map(tl => `
        <article class="the-hop the-tai-lieu" data-tl-id="${tl.id}">
            <div>
                <div class="dau-the-bai">
                    <span class="nhan-chu-de">${locHTML(layNhanDanhMuc(tl.danhMuc))}</span>
                    ${veMenuTaiLieu(tl)}
                </div>
                <h3 class="tieu-de-bai">${locHTML(tl.tieuDe)}</h3>
                <p class="mo-ta-phu">${locHTML(tl.moTa)}${tl.ngaySua ? ' <small>(đã sửa)</small>' : ''}</p>
            </div>
            <div class="chan-tai-lieu">
                <span>${locHTML(layTenHienThi(tl.tacGia))} · ${layNhanPhamVi(tl.phamVi)} · ${new Date(tl.ngayTao).toLocaleDateString('vi-VN')}</span>
                <button type="button" class="nut-chinh nut-nho" onclick="moTaiLieu(${tl.id})">Mở tài liệu ↗</button>
            </div>
        </article>
    `).join('');
}

khoiTaoTrangTaiLieu();
