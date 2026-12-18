/* =========================================================
   canhan.js - TRANG CÁ NHÂN (canhan.html — duy_anh)
   ========================================================= */

function khoiTaoTrangCaNhan() {
    veNavbar('canhan');

    if (!xacThucPhien() || !phien) {
        document.getElementById('noi-dung-ca-nhan').innerHTML = `
            <div class="the-hop trang-thai-rong">
                <h2>Vui lòng đăng nhập</h2>
                <p class="mo-ta-phu" style="margin:0.5rem 0 1rem;">Bạn cần đăng nhập để xem không gian cá nhân, mục đã lưu và quản lý bạn bè.</p>
                <button type="button" class="nut-chinh" onclick="moModalDangNhap()">Đăng nhập ngay</button>
            </div>
        `;
        return;
    }

    document.getElementById('o-tim-ban')?.addEventListener('input', timThanhVien);

    veThongTinCaNhan();
    veTongQuan();
    veDaLuu();
    veBanBe();

    const tab = new URLSearchParams(location.search).get('tab');
    if (['tongQuan', 'daLuu', 'banBe'].includes(tab)) chuyenSubTabCaNhan(tab);
}

function veThongTinCaNhan() {
    var tk = dsTaiKhoan[phien.tenDN];
    var vung = document.getElementById('thong-tin-ca-nhan');
    if (!tk || !vung) return;
    vung.innerHTML = `
        <div class="the-hop">
            <div class="hang-tieu-de" style="margin-bottom:0.4rem; flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:0.85rem;">
                    ${taoAvatar(tk.hoTen, 'avatar-lon')}
                    <div>
                        <h2>${locHTML(tk.hoTen)}</h2>
                        <p class="mo-ta-phu">@${locHTML(tk.tenDN)} ${layNhanVaiTro(tk.tenDN)}</p>
                    </div>
                </div>
                <div style="display:flex; gap:0.5rem;">
                    <button type="button" class="nut-chinh nut-nho" onclick="moFormSuaHoSo()">Sửa hồ sơ</button>
                    <button type="button" class="nut-phu nut-nho" onclick="moFormDoiMatKhau()">Đổi mật khẩu</button>
                </div>
            </div>
            <p class="mo-ta-phu">${locHTML(tk.gioiThieu || 'Chưa có thông tin giới thiệu.')}</p>
        </div>
    `;
}

function chuyenSubTabCaNhan(tenTab) {
    document.querySelectorAll('.thanh-subtab [data-tab]').forEach(btn => {
        btn.classList.toggle('dang-chon', btn.dataset.tab === tenTab);
    });
    document.querySelectorAll('.khung-subtab').forEach(el => {
        el.classList.toggle('dang-hien', el.id === `subtab-${tenTab}`);
    });
    if (tenTab === 'tongQuan') veTongQuan();
    if (tenTab === 'daLuu') veDaLuu();
    if (tenTab === 'banBe') veBanBe();
}

/* --- Sub-tab 1: Tổng quan (3 thẻ số + 1 bảng thống kê chủ đề) --- */
function veBangThongKeChuDe(ds, idVung) {
    var vung = document.getElementById(idVung);
    if (!vung) return;
    if (ds.length === 0) {
        vung.innerHTML = '<div class="trang-thai-rong">Chưa có bài viết nào để thống kê.</div>';
        return;
    }

    var dem = {};
    for (var i = 0; i < ds.length; i++) {
        var ten = layNhanChuDe(ds[i].chuDe);
        if (!dem[ten]) dem[ten] = 0;
        dem[ten]++;
    }

    var html = '<table class="bang-thong-ke"><thead><tr><th>Chủ đề</th><th>Số bài</th><th>Tỷ lệ</th></tr></thead><tbody>';
    for (var tenChuDe in dem) {
        var so = dem[tenChuDe];
        var pt = Math.round((so / ds.length) * 100);
        html += `<tr>
            <td>${locHTML(tenChuDe)}</td>
            <td><strong>${so}</strong></td>
            <td><div class="thanh-ty-le"><span class="cot-ty-le" style="width:${pt}%"></span><small>${pt}%</small></div></td>
        </tr>`;
    }
    html += '</tbody></table>';
    vung.innerHTML = html;
}

function veTongQuan() {
    var baiCuaToi = [];
    for (var i = 0; i < dsBaiViet.length; i++) {
        if (dsBaiViet[i].tacGia === phien.tenDN && dsBaiViet[i].duyet === 'daDuyet') {
            baiCuaToi.push(dsBaiViet[i]);
        }
    }

    var taiLieuCuaToi = [];
    for (var j = 0; j < dsTaiLieu.length; j++) {
        if (dsTaiLieu[j].tacGia === phien.tenDN && dsTaiLieu[j].duyet === 'daDuyet') {
            taiLieuCuaToi.push(dsTaiLieu[j]);
        }
    }

    var soDaLuu = dsTaiKhoan[phien.tenDN]?.daLuu?.length || 0;

    document.getElementById('so-bai-cua-toi').textContent = baiCuaToi.length;
    document.getElementById('so-tl-cua-toi').textContent = taiLieuCuaToi.length;
    document.getElementById('so-da-luu').textContent = soDaLuu;

    veBangThongKeChuDe(baiCuaToi, 'bang-thong-ke-chu-de');

    // Nội dung chờ duyệt / cần chỉnh sửa của tôi
    const baiCho = dsBaiViet.filter(b => b.tacGia === phien.tenDN && b.duyet !== 'daDuyet')
        .map(b => ({ loai: 'baiViet', muc: b }));
    const tlCho = dsTaiLieu.filter(t => t.tacGia === phien.tenDN && t.duyet !== 'daDuyet')
        .map(t => ({ loai: 'taiLieu', muc: t }));
    const tatCaCho = [...baiCho, ...tlCho];

    const vungCho = document.getElementById('ds-cho-duyet-cua-toi');
    vungCho.innerHTML = tatCaCho.length ? tatCaCho.map(({ loai, muc }) => {
        const linkSua = loai === 'baiViet' ? `index.html?sua=${muc.id}` : `tailieu.html?sua=${muc.id}`;
        return `
            <div class="hang-muc">
                <div>
                    <span class="nhan-trang-thai ${muc.duyet}">${layNhanDuyet(muc.duyet)}</span>
                    <strong>${loai === 'baiViet' ? 'Bài viết' : 'Tài liệu'}:</strong> ${locHTML(muc.tieuDe)}
                    ${muc.ghiChuAdmin ? `<div class="mo-ta-phu" style="font-size:0.82rem;">Ghi chú Admin: ${locHTML(muc.ghiChuAdmin)}</div>` : ''}
                </div>
                <div style="display:flex; gap:0.4rem;">
                    <a href="${linkSua}" class="nut-phu nut-nho">Xem / sửa</a>
                    <button type="button" class="nut-phu nut-nho nut-nguy-hiem" onclick="xoaNoiDungCho('${loai}', ${muc.id})">Xóa</button>
                </div>
            </div>
        `;
    }).join('') : '<div class="trang-thai-rong">Không có nội dung nào đang chờ duyệt hoặc cần sửa.</div>';
}

function xoaNoiDungCho(loai, id) {
    if (!confirm('Xóa nội dung này?')) return;
    if (loai === 'baiViet') {
        dsBaiViet = dsBaiViet.filter(b => !(b.id === id && b.tacGia === phien.tenDN));
        luuBaiViet();
    } else {
        dsTaiLieu = dsTaiLieu.filter(t => !(t.id === id && t.tacGia === phien.tenDN));
        luuTaiLieu();
    }
    veTongQuan();
    hienToast('Đã xóa nội dung.');
}

/* --- Sub-tab 2: Đã lưu (1 danh sách gọn nhẹ) --- */
function veDaLuu() {
    const vung = document.getElementById('ds-da-luu');
    const dsLuu = dsTaiKhoan[phien.tenDN]?.daLuu || [];

    if (dsLuu.length === 0) {
        vung.innerHTML = '<div class="trang-thai-rong">Bạn chưa lưu bài viết hoặc tài liệu nào.</div>';
        return;
    }

    vung.innerHTML = dsLuu.map(m => {
        const doiTuong = m.loai === 'baiViet'
            ? dsBaiViet.find(b => b.id === m.id && duocXemBai(b))
            : dsTaiLieu.find(t => t.id === m.id && duocXemTaiLieu(t));
        const link = m.loai === 'baiViet' ? `index.html?bai=${m.id}` : `tailieu.html?tl=${m.id}`;
        const nhan = m.loai === 'baiViet' ? 'Thảo luận' : 'Tài liệu';
        return `
            <div class="hang-muc">
                ${doiTuong
                    ? `<a href="${link}"><strong>[${nhan}]</strong> ${locHTML(doiTuong.tieuDe)}</a>`
                    : `<span class="mo-ta-phu">[${nhan}] Nội dung không còn khả dụng</span>`}
                <button type="button" class="nut-phu nut-nho" onclick="boLuu('${m.khoa}')">Bỏ lưu</button>
            </div>
        `;
    }).join('');
}

function boLuu(khoa) {
    const tk = dsTaiKhoan[phien.tenDN];
    tk.daLuu = tk.daLuu.filter(m => m.khoa !== khoa);
    luuTaiKhoan();
    veDaLuu();
    hienToast('Đã bỏ lưu nội dung.');
}

/* --- Sub-tab 3: Bạn bè --- */
function timThanhVien() {
    const tuKhoa = document.getElementById('o-tim-ban').value.trim().toLowerCase();
    const vung = document.getElementById('ket-qua-tim-ban');
    if (!tuKhoa) { vung.innerHTML = ''; return; }

    const toi = dsTaiKhoan[phien.tenDN];
    const ketQua = Object.values(dsTaiKhoan)
        .filter(tk => tk.tenDN !== phien.tenDN && `${tk.tenDN} ${tk.hoTen}`.toLowerCase().includes(tuKhoa))
        .slice(0, 8);

    vung.innerHTML = ketQua.length ? ketQua.map(tk => {
        const laBan = toi.banBe.includes(tk.tenDN);
        const daNhan = toi.loiMoi.includes(tk.tenDN);
        const daGui = tk.loiMoi.includes(phien.tenDN);
        const nut = laBan ? '<span class="nhan-trang-thai daDuyet">Bạn bè</span>'
            : daNhan ? `<button class="nut-chinh nut-nho" onclick="xuLyLoiMoi('${tk.tenDN}', 'chapNhan')">Chấp nhận</button> <button class="nut-phu nut-nho" onclick="xuLyLoiMoi('${tk.tenDN}', 'tuChoi')">Từ chối</button>`
            : daGui ? '<span class="mo-ta-phu">Đã gửi lời mời</span>'
            : `<button class="nut-chinh nut-nho" onclick="guiLoiMoi('${tk.tenDN}')">Kết bạn</button>`;

        return `
            <div class="hang-muc">
                <span><strong>${locHTML(tk.hoTen)}</strong> <small class="mo-ta-phu">@${locHTML(tk.tenDN)}</small> ${layNhanVaiTro(tk.tenDN)}</span>
                <div style="display:flex; gap:0.4rem; align-items:center;">
                    ${nut}
                </div>
            </div>
        `;
    }).join('') : '<div class="trang-thai-rong">Không tìm thấy thành viên nào.</div>';
}

function guiLoiMoi(tenDich) {
    const dich = dsTaiKhoan[tenDich];
    const toi = dsTaiKhoan[phien.tenDN];
    if (!dich || tenDich === phien.tenDN) return;
    if (toi.banBe.includes(tenDich)) return hienToast('Hai bạn đã là bạn bè.');
    if (dich.loiMoi.includes(phien.tenDN)) return hienToast('Đã gửi lời mời trước đó.');
    dich.loiMoi.push(phien.tenDN);
    luuTaiKhoan();
    hienToast(`Đã gửi lời mời kết bạn tới ${dich.hoTen}.`, 'thanhCong');
    timThanhVien();
}

function xuLyLoiMoi(tenGui, kieu) {
    const toi = dsTaiKhoan[phien.tenDN];
    const nguoiGui = dsTaiKhoan[tenGui];
    if (!nguoiGui) return;
    toi.loiMoi = toi.loiMoi.filter(u => u !== tenGui);
    if (kieu === 'chapNhan') {
        if (!toi.banBe.includes(tenGui)) toi.banBe.push(tenGui);
        if (!nguoiGui.banBe.includes(phien.tenDN)) nguoiGui.banBe.push(phien.tenDN);
        nguoiGui.loiMoi = nguoiGui.loiMoi.filter(u => u !== phien.tenDN);
        hienToast(`Bạn và ${nguoiGui.hoTen} đã trở thành bạn bè!`, 'thanhCong');
    } else {
        hienToast('Đã từ chối lời mời.');
    }
    luuTaiKhoan();
    veBanBe();
    timThanhVien();
}

function huyKetBan(tenBan) {
    if (!confirm(`Hủy kết bạn với ${layTenHienThi(tenBan)} (@${tenBan})?`)) return;
    const toi = dsTaiKhoan[phien.tenDN];
    const ban = dsTaiKhoan[tenBan];
    toi.banBe = toi.banBe.filter(u => u !== tenBan);
    if (ban) ban.banBe = ban.banBe.filter(u => u !== phien.tenDN);
    luuTaiKhoan();
    veBanBe();
    hienToast('Đã hủy kết bạn.');
}

function veBanBe() {
    const toi = dsTaiKhoan[phien.tenDN];
    const vungLoiMoi = document.getElementById('ds-loi-moi');
    vungLoiMoi.innerHTML = toi.loiMoi.length ? toi.loiMoi.map(ten => `
        <li>
            <span><strong>${locHTML(layTenHienThi(ten))}</strong> <small class="mo-ta-phu">@${locHTML(ten)}</small></span>
            <div style="display:flex; gap:0.35rem;">
                <button type="button" class="nut-chinh nut-nho" onclick="xuLyLoiMoi('${ten}', 'chapNhan')">Chấp nhận</button>
                <button type="button" class="nut-phu nut-nho nut-nguy-hiem" onclick="xuLyLoiMoi('${ten}', 'tuChoi')">Từ chối</button>
            </div>
        </li>
    `).join('') : '<li class="mo-ta-phu">Không có lời mời nào đang chờ.</li>';

    const vungBan = document.getElementById('ds-ban-be');
    vungBan.innerHTML = toi.banBe.length ? toi.banBe.map(ten => `
        <li>
            <span><strong>${locHTML(layTenHienThi(ten))}</strong> <small class="mo-ta-phu">@${locHTML(ten)}</small></span>
            <div style="display:flex; gap:0.35rem;">
                <button type="button" class="nut-phu nut-nho nut-nguy-hiem" onclick="huyKetBan('${ten}')">Hủy kết bạn</button>
            </div>
        </li>
    `).join('') : '<li class="mo-ta-phu">Bạn chưa có bạn bè nào.</li>';
}

khoiTaoTrangCaNhan();
