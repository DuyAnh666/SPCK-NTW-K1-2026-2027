/* =========================================================
   canhan.js - TRANG CÁ NHÂN & HỒ SƠ (canhan.html — duy_anh)
   ========================================================= */

let tenHoSoDangXem = null;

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

    const params = new URLSearchParams(location.search);
    const hoSo = params.get('hoSo');
    const tab = params.get('tab');

    tenHoSoDangXem = (hoSo && dsTaiKhoan[hoSo]) ? hoSo : phien.tenDN;

    veTongQuan();
    veDaLuu();
    veBanBe();
    veHoSo(tenHoSoDangXem);

    if (hoSo) chuyenSubTabCaNhan('hoSo');
    else if (['tongQuan', 'daLuu', 'banBe', 'hoSo'].includes(tab)) chuyenSubTabCaNhan(tab);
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
    if (tenTab === 'hoSo') veHoSo(tenHoSoDangXem || phien.tenDN);
}

/* --- Sub-tab 1: Tổng quan & 2 bảng thống kê chủ đề --- */
function veBangThongKeChuDe(ds, idVung) {
    const vung = document.getElementById(idVung);
    if (!vung) return;
    const dem = {};
    ds.forEach(bai => {
        const ten = layNhanChuDe(bai.chuDe);
        dem[ten] = (dem[ten] || 0) + 1;
    });
    const ketQua = Object.entries(dem).sort((a, b) => b[1] - a[1]);
    if (ketQua.length === 0) {
        vung.innerHTML = '<div class="trang-thai-rong">Chưa có dữ liệu thống kê.</div>';
        return;
    }
    const tong = ds.length || 1;
    vung.innerHTML = `
        <table class="bang-thong-ke">
            <thead><tr><th>Chủ đề</th><th>Số bài</th><th>Tỷ lệ</th></tr></thead>
            <tbody>
                ${ketQua.map(([ten, so]) => {
                    const pt = Math.round((so / tong) * 100);
                    return `<tr>
                        <td>${locHTML(ten)}</td>
                        <td><strong>${so}</strong></td>
                        <td><div class="thanh-ty-le"><span class="cot-ty-le" style="width:${pt}%"></span><small>${pt}%</small></div></td>
                    </tr>`;
                }).join('')}
            </tbody>
        </table>
    `;
}

function veTongQuan() {
    const baiRiengTu = dsBaiViet.filter(b => b.tacGia === phien.tenDN && b.phamVi === 'riengTu' && b.duyet === 'daDuyet');
    const baiCongDong = dsBaiViet.filter(b => b.tacGia !== phien.tenDN && duocXemBai(b));
    const soBL = baiCongDong.reduce((tong, b) => tong + demBinhLuanCuaUser(b.binhLuan, phien.tenDN), 0);

    document.getElementById('so-bai-rieng-tu').textContent = baiRiengTu.length;
    document.getElementById('so-bai-cong-dong').textContent = baiCongDong.length;
    document.getElementById('so-bl-dong-gop').textContent = soBL;

    veBangThongKeChuDe(baiRiengTu, 'bang-chu-de-rieng-tu');
    veBangThongKeChuDe(baiCongDong, 'bang-chu-de-cong-dong');

    const dsRT = document.getElementById('ds-bai-rieng-tu');
    dsRT.innerHTML = baiRiengTu.length ? baiRiengTu.map(b => `
        <li>
            <a href="index.html?bai=${b.id}">${locHTML(b.tieuDe)}</a>
            <small class="mo-ta-phu">#${locHTML(layNhanChuDe(b.chuDe))}</small>
        </li>
    `).join('') : '<li class="mo-ta-phu">Chưa có bài viết riêng tư nào.</li>';

    const baiDaThamGia = baiCongDong.filter(b => demBinhLuanCuaUser(b.binhLuan, phien.tenDN) > 0);
    const dsTG = document.getElementById('ds-thao-luan-tham-gia');
    dsTG.innerHTML = baiDaThamGia.length ? baiDaThamGia.map(b => `
        <li>
            <a href="index.html?bai=${b.id}">${locHTML(b.tieuDe)}</a>
            <small class="mo-ta-phu">${locHTML(layTenHienThi(b.tacGia))}</small>
        </li>
    `).join('') : '<li class="mo-ta-phu">Bạn chưa tham gia thảo luận nào.</li>';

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
                    <button type="button" class="nut-phu nut-nho" onclick="xemHoSo('${tk.tenDN}')">Xem hồ sơ</button>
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
                <button type="button" class="nut-phu nut-nho" onclick="xemHoSo('${ten}')">Hồ sơ</button>
                <button type="button" class="nut-phu nut-nho nut-nguy-hiem" onclick="huyKetBan('${ten}')">Hủy kết bạn</button>
            </div>
        </li>
    `).join('') : '<li class="mo-ta-phu">Bạn chưa có bạn bè nào.</li>';
}

/* --- Sub-tab 4: Hồ sơ (xem của mình hoặc bạn bè) --- */
function xemHoSo(tenDN) {
    tenHoSoDangXem = tenDN;
    chuyenSubTabCaNhan('hoSo');
}

function veHoSo(tenDN) {
    const vung = document.getElementById('vung-ho-so');
    const tk = dsTaiKhoan[tenDN];
    if (!vung || !tk) return;

    const laCuaToi = tenDN === phien.tenDN;
    const dsBai = dsBaiViet.filter(b => b.tacGia === tenDN && duocXemBai(b));
    const dsTL = dsTaiLieu.filter(t => t.tacGia === tenDN && duocXemTaiLieu(t));
    const soBL = dsBaiViet.filter(duocXemBai).reduce((t, b) => t + demBinhLuanCuaUser(b.binhLuan, tenDN), 0);

    const hoatDong = [
        ...dsBai.map(b => ({ loai: 'Bài viết', tieuDe: b.tieuDe, link: `index.html?bai=${b.id}`, ngay: b.ngayTao })),
        ...dsTL.map(t => ({ loai: 'Tài liệu', tieuDe: t.tieuDe, link: `tailieu.html?tl=${t.id}`, ngay: t.ngayTao }))
    ].sort((a, b) => b.ngay - a.ngay).slice(0, 8);

    vung.innerHTML = `
        <div class="the-hop">
            <div class="hang-tieu-de" style="flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:0.85rem;">
                    ${taoAvatar(tk.hoTen, 'avatar-lon')}
                    <div>
                        <h2>${locHTML(tk.hoTen)}</h2>
                        <p class="mo-ta-phu">@${locHTML(tk.tenDN)} ${layNhanVaiTro(tk.tenDN)}</p>
                    </div>
                </div>
                <div style="display:flex; gap:0.5rem;">
                    ${laCuaToi ? `
                        <button type="button" class="nut-chinh nut-nho" onclick="moFormSuaHoSo()">Sửa hồ sơ</button>
                        <button type="button" class="nut-phu nut-nho" onclick="moFormDoiMatKhau()">Đổi mật khẩu</button>
                    ` : `<button type="button" class="nut-phu nut-nho" onclick="xemHoSo('${phien.tenDN}')">← Về hồ sơ của tôi</button>`}
                </div>
            </div>
            <p style="margin-top:0.6rem;">${locHTML(tk.gioiThieu || 'Chưa có thông tin giới thiệu.')}</p>
        </div>

        <div class="luoi-the-so">
            <div class="the-so"><strong>${dsBai.length}</strong><span>Bài thảo luận</span></div>
            <div class="the-so"><strong>${dsTL.length}</strong><span>Tài liệu đã chia sẻ</span></div>
            <div class="the-so"><strong>${soBL}</strong><span>Bình luận</span></div>
        </div>

        <div class="the-hop">
            <h3 style="margin-bottom:0.5rem;">Hoạt động gần đây</h3>
            <ul class="ds-gon">
                ${hoatDong.length ? hoatDong.map(hd => `
                    <li><a href="${hd.link}"><strong>[${hd.loai}]</strong> ${locHTML(hd.tieuDe)}</a></li>
                `).join('') : '<li class="mo-ta-phu">Chưa có hoạt động nào.</li>'}
            </ul>
        </div>
    `;
}

khoiTaoTrangCaNhan();
