/* =========================================================
   admin.js - TRANG QUẢN TRỊ HỆ THỐNG (admin.html — q_dat)
   ========================================================= */

function khoiTaoTrangAdmin() {
    veNavbar('admin');

    // Chặn tuyệt đối Khách và User thường truy cập trang Quản trị
    if (!xacThucPhien() || !laAdmin()) {
        document.getElementById('noi-dung-admin').innerHTML = `
            <div class="the-hop trang-thai-rong">
                <h2>Không có quyền truy cập</h2>
                <p class="mo-ta-phu" style="margin:0.5rem 0 1rem;">Chỉ Quản trị viên (vaiTro = 'admin', trangThai = 0) mới được phép vào trang này.</p>
                <a href="index.html" class="nut-chinh">Quay về trang Thảo luận</a>
            </div>
        `;
        return;
    }

    document.getElementById('tim-tai-khoan')?.addEventListener('input', veDsTaiKhoan);
    veHangCho();
    veThongKeAdmin();
    veDsTaiKhoan();
}

function chuyenSubTabAdmin(tenTab) {
    if (!yeuCauAdmin()) return;
    document.querySelectorAll('.thanh-subtab [data-tab]').forEach(btn => {
        btn.classList.toggle('dang-chon', btn.dataset.tab === tenTab);
    });
    document.querySelectorAll('.khung-subtab').forEach(el => {
        el.classList.toggle('dang-hien', el.id === `subtab-${tenTab}`);
    });
    if (tenTab === 'hangCho') veHangCho();
    if (tenTab === 'thongKe') veThongKeAdmin();
    if (tenTab === 'taiKhoan') veDsTaiKhoan();
}

function timNoiDungKiemDuyet(loai, id, baiChaId = null) {
    if (loai === 'baiViet') return dsBaiViet.find(b => b.id === id) || null;
    if (loai === 'taiLieu') return dsTaiLieu.find(t => t.id === id) || null;
    const bai = dsBaiViet.find(b => b.id === baiChaId);
    return bai ? timBinhLuan(bai.binhLuan, id) : null;
}

function luuSauKiemDuyet(loai) {
    if (loai === 'taiLieu') luuTaiLieu(); else luuBaiViet();
    veHangCho();
    veThongKeAdmin();
}

/* --- Sub-tab 1: Chờ duyệt & Báo cáo --- */
function veHangCho() {
    if (!laAdmin()) return;
    const vung = document.getElementById('ds-hang-cho');
    const loc = document.getElementById('loc-loai-duyet')?.value || 'tatCa';
    const hangCho = [];

    dsBaiViet.forEach(bai => {
        if (bai.duyet !== 'daDuyet' || layBaoCaoChuaXuLy(bai).length > 0) {
            hangCho.push({ loai: 'baiViet', doiTuong: bai, baiChaId: null, tieuDe: bai.tieuDe, tacGia: bai.tacGia });
        }
        for (const bl of bai.binhLuan || []) {
            if (!bl.daXoa && layBaoCaoChuaXuLy(bl).length > 0) {
                hangCho.push({ loai: 'binhLuan', doiTuong: bl, baiChaId: bai.id, tieuDe: bl.noiDung || 'Bình luận đính kèm tệp', tacGia: bl.nguoiGui });
            }
            for (const tl of bl.traLoi || []) {
                if (!tl.daXoa && layBaoCaoChuaXuLy(tl).length > 0) {
                    hangCho.push({ loai: 'binhLuan', doiTuong: tl, baiChaId: bai.id, tieuDe: tl.noiDung || 'Trả lời đính kèm tệp', tacGia: tl.nguoiGui });
                }
            }
        }
    });

    dsTaiLieu.forEach(tl => {
        if (tl.duyet !== 'daDuyet' || layBaoCaoChuaXuLy(tl).length > 0) {
            hangCho.push({ loai: 'taiLieu', doiTuong: tl, baiChaId: null, tieuDe: tl.tieuDe, tacGia: tl.tacGia });
        }
    });

    const dsLoc = loc === 'tatCa' ? hangCho : hangCho.filter(item => item.loai === loc);
    if (dsLoc.length === 0) {
        vung.innerHTML = '<div class="trang-thai-rong">Hàng chờ kiểm duyệt hiện đang trống.</div>';
        return;
    }

    const nhanLoai = { baiViet: 'Bài thảo luận', binhLuan: 'Bình luận', taiLieu: 'Tài liệu' };
    vung.innerHTML = dsLoc.map(({ loai, doiTuong, baiChaId, tieuDe, tacGia }) => {
        const dsBC = layBaoCaoChuaXuLy(doiTuong);
        const thamSo = `'${loai}', ${doiTuong.id}, ${baiChaId ?? 'null'}`;
        return `
            <div class="the-hop" style="margin-bottom:0.75rem;">
                <div class="hang-tieu-de" style="margin-bottom:0.4rem;">
                    <strong>${nhanLoai[loai]}: ${locHTML(String(tieuDe).slice(0, 100))}</strong>
                    ${doiTuong.duyet ? `<span class="nhan-trang-thai ${doiTuong.duyet}">${layNhanDuyet(doiTuong.duyet)}</span>` : ''}
                </div>
                <p class="mo-ta-phu" style="margin-bottom:0.4rem;">Tác giả: <strong>${locHTML(layTenHienThi(tacGia))}</strong> (@${locHTML(tacGia)})</p>
                ${doiTuong.ghiChuAdmin ? `<p class="ghi-chu-admin">Ghi chú đã gửi: ${locHTML(doiTuong.ghiChuAdmin)}</p>` : ''}
                ${dsBC.length ? `<p class="ghi-chu-admin">Báo cáo (${dsBC.length}): ${dsBC.map(bc => locHTML(bc.lyDo)).join(' · ')}</p>` : ''}
                <div style="display:flex; gap:0.45rem; flex-wrap:wrap; margin-top:0.6rem;">
                    <button type="button" class="nut-phu nut-nho" onclick="xemChiTiet(${thamSo})">Xem chi tiết</button>
                    ${loai !== 'binhLuan' ? `<button type="button" class="nut-chinh nut-nho" onclick="duyetNoiDung(${thamSo})">Duyệt</button>` : ''}
                    ${loai !== 'binhLuan' ? `<button type="button" class="nut-phu nut-nho" onclick="yeuCauSua(${thamSo})">Yêu cầu sửa</button>` : ''}
                    ${dsBC.length ? `<button type="button" class="nut-phu nut-nho" onclick="boQuaBaoCao(${thamSo})">Bỏ qua báo cáo</button>` : ''}
                    <button type="button" class="nut-phu nut-nho nut-nguy-hiem" onclick="goNoiDung(${thamSo})">Gỡ bỏ</button>
                </div>
            </div>
        `;
    }).join('');
}

function xemChiTiet(loai, id, baiChaId) {
    if (!yeuCauAdmin()) return;
    const dt = timNoiDungKiemDuyet(loai, id, baiChaId);
    if (!dt) return;
    const dsBC = layBaoCaoChuaXuLy(dt);
    let noiDungHTML = '';
    if (loai === 'baiViet') {
        noiDungHTML = `<p><strong>Tiêu đề:</strong> ${locHTML(dt.tieuDe)}</p><p><strong>Chủ đề:</strong> ${locHTML(layNhanChuDe(dt.chuDe))} · <strong>Phạm vi:</strong> ${layNhanPhamVi(dt.phamVi)}</p><p style="margin-top:0.6rem; white-space:pre-wrap;">${locHTML(dt.noiDung)}</p>`;
    } else if (loai === 'taiLieu') {
        noiDungHTML = `<p><strong>Tiêu đề:</strong> ${locHTML(dt.tieuDe)}</p><p><strong>Danh mục:</strong> ${locHTML(layNhanDanhMuc(dt.danhMuc))} · <strong>Phạm vi:</strong> ${layNhanPhamVi(dt.phamVi)}</p><p style="margin-top:0.5rem;">${locHTML(dt.moTa)}</p><p style="margin-top:0.5rem;"><a class="nut-chu" href="${locHTML(dt.url)}" target="_blank" rel="noopener noreferrer">${locHTML(dt.url)} ↗</a></p>`;
    } else {
        noiDungHTML = `<p><strong>Nội dung bình luận:</strong></p><p>${locHTML(dt.noiDung || '(chỉ có tệp đính kèm)')}</p>${taoMediaHTML(dt.tepUrl)}`;
    }
    moModal('Chi tiết nội dung kiểm duyệt', `
        ${noiDungHTML}
        ${dsBC.length ? `<div style="margin-top:0.85rem;"><strong>Danh sách báo cáo:</strong><ul class="ds-gon">${dsBC.map(bc => `<li>${locHTML(bc.lyDo)}</li>`).join('')}</ul></div>` : ''}
    `);
}

function duyetNoiDung(loai, id, baiChaId) {
    if (!yeuCauAdmin()) return;
    const dt = timNoiDungKiemDuyet(loai, id, baiChaId);
    if (!dt) return;
    dt.duyet = 'daDuyet';
    dt.ghiChuAdmin = '';
    layBaoCaoChuaXuLy(dt).forEach(bc => { bc.daXuLy = true; });
    luuSauKiemDuyet(loai);
    hienToast('Đã duyệt nội dung.', 'thanhCong');
}

function yeuCauSua(loai, id, baiChaId) {
    if (!yeuCauAdmin()) return;
    const dt = timNoiDungKiemDuyet(loai, id, baiChaId);
    if (!dt) return;
    const ghiChu = prompt('Nhập nội dung yêu cầu tác giả chỉnh sửa:');
    if (!ghiChu || !ghiChu.trim()) return;
    dt.duyet = 'canSua';
    dt.ghiChuAdmin = ghiChu.trim().slice(0, 300);
    luuSauKiemDuyet(loai);
    hienToast('Đã gửi yêu cầu chỉnh sửa.');
}

function boQuaBaoCao(loai, id, baiChaId) {
    if (!yeuCauAdmin()) return;
    const dt = timNoiDungKiemDuyet(loai, id, baiChaId);
    if (!dt || !confirm('Đánh dấu các báo cáo này là đã xử lý và giữ nguyên nội dung?')) return;
    layBaoCaoChuaXuLy(dt).forEach(bc => { bc.daXuLy = true; });
    luuSauKiemDuyet(loai);
    hienToast('Đã bỏ qua báo cáo.');
}

function goNoiDung(loai, id, baiChaId) {
    if (!yeuCauAdmin()) return;
    if (!confirm('Gỡ bỏ vĩnh viễn nội dung này khỏi hệ thống?')) return;
    if (loai === 'baiViet') dsBaiViet = dsBaiViet.filter(b => b.id !== id);
    else if (loai === 'taiLieu') dsTaiLieu = dsTaiLieu.filter(t => t.id !== id);
    else {
        const bai = dsBaiViet.find(b => b.id === baiChaId);
        if (bai) xoaHanBinhLuan(bai.binhLuan, id);
    }
    luuSauKiemDuyet(loai);
    hienToast('Đã gỡ bỏ nội dung.');
}

/* --- Sub-tab 2: Thống kê 6 thẻ --- */
function veThongKeAdmin() {
    if (!laAdmin()) return;
    const soBaiDuyet = dsBaiViet.filter(b => b.duyet === 'daDuyet').length;
    const soChoDuyet = dsBaiViet.filter(b => b.duyet !== 'daDuyet').length + dsTaiLieu.filter(t => t.duyet !== 'daDuyet').length;
    const soBinhLuan = dsBaiViet.reduce((t, b) => t + demBinhLuan(b.binhLuan), 0);

    let soBaoCao = [...dsBaiViet, ...dsTaiLieu].reduce((t, dt) => t + layBaoCaoChuaXuLy(dt).length, 0);
    for (const bai of dsBaiViet) {
        for (const bl of bai.binhLuan || []) {
            soBaoCao += layBaoCaoChuaXuLy(bl).length;
            for (const tl of bl.traLoi || []) soBaoCao += layBaoCaoChuaXuLy(tl).length;
        }
    }

    const the = [
        ['Tài khoản', Object.keys(dsTaiKhoan).length],
        ['Bài đã duyệt', soBaiDuyet],
        ['Nội dung chờ duyệt', soChoDuyet],
        ['Tài liệu', dsTaiLieu.length],
        ['Bình luận', soBinhLuan],
        ['Báo cáo chưa xử lý', soBaoCao]
    ];
    document.getElementById('the-thong-ke-admin').innerHTML = the.map(([nhan, so]) => `
        <div class="the-so"><strong>${so}</strong><span>${nhan}</span></div>
    `).join('');
}

/* --- Sub-tab 3: Quản lý tài khoản (0 = Bình thường, 1 = Admin khóa) --- */
function veDsTaiKhoan() {
    if (!laAdmin()) return;
    const vung = document.getElementById('ds-tai-khoan-admin');
    const tuKhoa = (document.getElementById('tim-tai-khoan')?.value || '').trim().toLowerCase();
    const ds = Object.values(dsTaiKhoan).filter(tk => `${tk.tenDN} ${tk.hoTen}`.toLowerCase().includes(tuKhoa));

    vung.innerHTML = ds.length ? ds.map(tk => {
        const laMinh = tk.tenDN === phien.tenDN;
        const nhanTT = tk.trangThai === 1 ? 'Bị Admin khóa (1)' : 'Bình thường (0)';
        const nut = tk.trangThai === 1
            ? `<button type="button" class="nut-phu nut-nho" onclick="doiTrangThaiTK('${tk.tenDN}', 0)">Mở khóa</button>`
            : `<button type="button" class="nut-phu nut-nho nut-nguy-hiem" onclick="doiTrangThaiTK('${tk.tenDN}', 1)">Khóa</button>`;
        return `
            <div class="hang-muc">
                <div>
                    <strong>${locHTML(tk.hoTen)}</strong>
                    <div class="mo-ta-phu" style="font-size:0.84rem;">@${locHTML(tk.tenDN)} · ${tk.vaiTro === 'admin' ? 'Quản trị viên' : 'Thành viên'} · ${nhanTT}</div>
                </div>
                ${laMinh ? '<small class="mo-ta-phu">Tài khoản đang dùng</small>' : nut}
            </div>
        `;
    }).join('') : '<div class="trang-thai-rong">Không tìm thấy tài khoản nào.</div>';
}

function doiTrangThaiTK(tenDN, trangThaiMoi) {
    if (!yeuCauAdmin()) return;
    if (!dsTaiKhoan[tenDN] || tenDN === phien.tenDN || ![0, 1].includes(trangThaiMoi)) return;
    const nhan = trangThaiMoi === 1 ? 'Khóa' : 'Mở khóa';
    if (!confirm(`${nhan} tài khoản @${tenDN}?`)) return;
    dsTaiKhoan[tenDN].trangThai = trangThaiMoi;
    if (!luuTaiKhoan()) return;
    veDsTaiKhoan();
    hienToast(`Đã ${nhan.toLowerCase()} tài khoản @${tenDN}.`, 'thanhCong');
}

khoiTaoTrangAdmin();
