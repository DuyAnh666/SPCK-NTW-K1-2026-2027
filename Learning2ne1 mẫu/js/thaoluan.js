/* =========================================================
   thaoluan.js - TRANG THẢO LUẬN (index.html — q_dat)
   ========================================================= */

let chuDeDangLoc = '';
let tuKhoaTim = '';
let kieuSapXep = 'moiNhat'; // 'moiNhat' | 'tuongTac'
let idBaiDangMoBL = null;

function khoiTaoTrangThaoLuan() {
    veNavbar('thaoluan');

    // Đổ danh sách chủ đề vào select tạo bài
    const oChuDe = document.getElementById('bai-chu-de');
    if (oChuDe) {
        oChuDe.innerHTML = CHU_DE.map(c => `<option value="${c.ma}">${locHTML(c.ten)}</option>`).join('');
    }

    // Khóa tìm kiếm / bộ lọc nếu là Khách
    const daDN = phien !== null;
    const oTim = document.getElementById('o-tim-bai');
    if (oTim) {
        oTim.disabled = !daDN;
        oTim.placeholder = daDN ? 'Tìm kiếm bài thảo luận...' : 'Đăng nhập để tìm kiếm';
        oTim.addEventListener('input', e => {
            if (!phien) return;
            tuKhoaTim = e.target.value.trim().toLowerCase();
            veDsBaiViet();
        });
    }
    document.getElementById('nut-loc-tat-ca').disabled = !daDN;
    document.getElementById('nut-loc-tuong-tac').disabled = !daDN;

    // Xử lý tham số URL (mở bài từ Đã lưu hoặc sửa bài từ Chờ duyệt)
    const params = new URLSearchParams(location.search);
    const idBai = Number(params.get('bai'));
    const idSua = Number(params.get('sua'));
    if (idBai) idBaiDangMoBL = idBai;

    veDsBaiViet();

    if (idBai) {
        document.querySelector(`[data-bai-id="${idBai}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (idSua && phien) {
        suaBaiViet(idSua);
    }
}

function batTatFormBaiViet() {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để tạo bài thảo luận.')) return;
    const khung = document.getElementById('khung-tao-bai');
    const seMo = khung.style.display === 'none' || !khung.style.display;
    khung.style.display = seMo ? 'block' : 'none';
    if (seMo) khung.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function taoBaiViet(e) {
    e.preventDefault();
    if (!yeuCauDangNhap('Vui lòng đăng nhập để đăng bài.')) return;

    const tieuDe = document.getElementById('bai-tieu-de').value.trim();
    const noiDung = document.getElementById('bai-noi-dung').value.trim();
    const chuDe = document.getElementById('bai-chu-de').value;
    const phamVi = document.getElementById('bai-pham-vi').value;

    if (tieuDe.length < 5 || tieuDe.length > 100) return hienToast('Tiêu đề phải từ 5–100 ký tự.', 'loi');
    if (noiDung.length < 10 || noiDung.length > 2000) return hienToast('Nội dung phải từ 10–2000 ký tự.', 'loi');
    if (!CHU_DE.some(c => c.ma === chuDe)) return hienToast('Chủ đề không hợp lệ.', 'loi');
    if (!['congKhai', 'banBe', 'riengTu'].includes(phamVi)) return hienToast('Phạm vi không hợp lệ.', 'loi');

    dsBaiViet.unshift({
        id: taoId(),
        tieuDe,
        noiDung,
        tacGia: phien.tenDN,
        chuDe,
        phamVi,
        duyet: 'choDuyet',
        ghiChuAdmin: '',
        camXuc: {},
        baoCao: {},
        ngayTao: Date.now(),
        ngaySua: null,
        binhLuan: []
    });

    if (!luuBaiViet()) return;
    document.getElementById('form-tao-bai').reset();
    document.getElementById('khung-tao-bai').style.display = 'none';
    hienToast('Bài viết đã được gửi và đang chờ Quản trị viên duyệt.', 'thanhCong');
    veDsBaiViet();
}

function demCamXuc(bai) {
    const ds = Object.values(bai.camXuc || {});
    const thich = ds.filter(v => v === 1).length;
    const khongThich = ds.filter(v => v === -1).length;
    return { thich, khongThich, tong: thich + khongThich };
}

function tongTuongTac(bai) {
    return demCamXuc(bai).tong + demBinhLuan(bai.binhLuan);
}

function veMenuBaiViet(bai) {
    if (!phien) return '';
    const daLuu = daLuuChua('baiViet', bai.id);
    const daBC = daBaoCaoChua(bai);
    const nutChuSoHuu = laChuSoHuu(bai.tacGia) ? `
        <button type="button" onclick="suaBaiViet(${bai.id})">Sửa bài viết</button>
        <button type="button" class="nut-nguy-hiem" onclick="xoaBaiViet(${bai.id})">Xóa bài viết</button>
    ` : `
        <button type="button" ${daBC ? 'disabled' : ''} onclick="baoCaoNoiDung('baiViet', ${bai.id}, null, veDsBaiViet)">${daBC ? 'Đã báo cáo' : 'Báo cáo'}</button>
    `;
    return `
        <div class="menu-ba-cham">
            <button type="button" class="nut-icon" onclick="batTatMenuBaCham('menu-bai-${bai.id}')">⋯</button>
            <div class="hop-menu-con" id="menu-bai-${bai.id}">
                <button type="button" onclick="chuyenLuu('baiViet', ${bai.id}, veDsBaiViet)">${daLuu ? 'Bỏ lưu' : 'Lưu bài viết'}</button>
                ${nutChuSoHuu}
            </div>
        </div>
    `;
}

function veBinhLuanHTML(bl, baiId, laCap2 = false) {
    const tenNguoiGui = layTenHienThi(bl.nguoiGui);
    const duocTraLoi = !laCap2 && !bl.daXoa && phien !== null;
    const duocXoa = !bl.daXoa && (laChuSoHuu(bl.nguoiGui) || laAdmin());
    const daBC = daBaoCaoChua(bl);
    const dsConHTML = laCap2 ? '' : (bl.traLoi || []).map(tl => veBinhLuanHTML(tl, baiId, true)).join('');

    return `
        <div class="muc-binh-luan">
            <div class="dau-binh-luan">
                <span><strong>${locHTML(tenNguoiGui)}</strong> ${layNhanVaiTro(bl.nguoiGui)}</span>
                <span>${locHTML(bl.thoiGian || '')}</span>
            </div>
            <div>
                ${bl.daXoa ? '<span class="bl-da-xoa">Bình luận đã được xóa</span>' : `<div>${locHTML(bl.noiDung)}</div>${taoMediaHTML(bl.tepUrl)}`}
            </div>
            <div class="hanh-dong-bl">
                ${duocTraLoi ? `<button type="button" class="nut-chu" onclick="batTatOTraLoi(${bl.id})">Trả lời</button>` : ''}
                ${duocXoa ? `<button type="button" class="nut-chu nguy-hiem" onclick="xoaBinhLuan(${baiId}, ${bl.id})">Xóa</button>` : ''}
                ${!bl.daXoa && phien && !laChuSoHuu(bl.nguoiGui) ? `<button type="button" class="nut-chu" ${daBC ? 'disabled' : ''} onclick="baoCaoNoiDung('binhLuan', ${bl.id}, ${baiId}, veDsBaiViet)">${daBC ? 'Đã báo cáo' : 'Báo cáo'}</button>` : ''}
            </div>
            ${duocTraLoi ? `
                <div class="o-nhap-binh-luan" id="hop-tra-loi-${bl.id}" style="display:none;">
                    <input type="text" id="tl-noi-dung-${bl.id}" placeholder="Trả lời ${locHTML(tenNguoiGui)}..." maxlength="1000">
                    <input type="url" id="tl-tep-${bl.id}" placeholder="Link ảnh/video (tùy chọn)" maxlength="500">
                    <button type="button" class="nut-chinh nut-nho" onclick="guiTraLoi(${baiId}, ${bl.id})">Gửi</button>
                </div>
            ` : ''}
            ${dsConHTML ? `<div class="ds-tra-loi">${dsConHTML}</div>` : ''}
        </div>
    `;
}

function veDsBaiViet() {
    const vung = document.getElementById('ds-bai-viet');
    if (!vung) return;

    let ds = dsBaiViet.filter(bai => duocXemBai(bai));
    if (chuDeDangLoc) ds = ds.filter(b => b.chuDe === chuDeDangLoc);
    if (tuKhoaTim) {
        ds = ds.filter(b => `${b.tieuDe} ${b.noiDung} ${layTenHienThi(b.tacGia)}`.toLowerCase().includes(tuKhoaTim));
    }

    if (kieuSapXep === 'tuongTac') {
        ds.sort((a, b) => tongTuongTac(b) - tongTuongTac(a) || b.ngayTao - a.ngayTao);
    } else {
        ds.sort((a, b) => b.ngayTao - a.ngayTao);
    }

    document.getElementById('nut-loc-tat-ca')?.classList.toggle('dang-chon', kieuSapXep === 'moiNhat' && !chuDeDangLoc);
    document.getElementById('nut-loc-tuong-tac')?.classList.toggle('dang-chon', kieuSapXep === 'tuongTac');

    if (ds.length === 0) {
        vung.innerHTML = '<div class="the-hop trang-thai-rong">Không có bài thảo luận nào phù hợp.</div>';
        return;
    }

    vung.innerHTML = ds.map(bai => {
        const cx = demCamXuc(bai);
        const cxCuaToi = phien ? (bai.camXuc?.[phien.tenDN] || 0) : 0;
        const soBL = demBinhLuan(bai.binhLuan);
        const tenTacGia = layTenHienThi(bai.tacGia);
        const dsBLHTML = [...(bai.binhLuan || [])].reverse().map(bl => veBinhLuanHTML(bl, bai.id, false)).join('');
        const dangMo = idBaiDangMoBL === bai.id;

        return `
            <article class="the-hop" data-bai-id="${bai.id}">
                <div class="dau-the-bai">
                    <div class="thong-tin-tac-gia">
                        ${taoAvatar(tenTacGia, 'avatar-nho')}
                        <strong>${locHTML(tenTacGia)}</strong>
                        ${layNhanVaiTro(bai.tacGia)}
                        <span>· ${layNhanPhamVi(bai.phamVi)} ·</span>
                        <span class="nhan-chu-de" onclick="locTheoChuDe('${bai.chuDe}')">#${locHTML(layNhanChuDe(bai.chuDe))}</span>
                    </div>
                    ${veMenuBaiViet(bai)}
                </div>

                <h3 class="tieu-de-bai">${locHTML(bai.tieuDe)}</h3>
                <p class="noi-dung-bai">${locHTML(bai.noiDung)}${bai.ngaySua ? ' <small class="mo-ta-phu">(đã sửa)</small>' : ''}</p>

                <div class="chan-the-bai">
                    <button type="button" class="nut-phu nut-cam-xuc ${cxCuaToi === 1 ? 'da-bam' : ''}" onclick="bamCamXuc(${bai.id}, 1)">👍 Thích (${cx.thich})</button>
                    <button type="button" class="nut-phu nut-cam-xuc ${cxCuaToi === -1 ? 'da-bam' : ''}" onclick="bamCamXuc(${bai.id}, -1)">👎 Không thích (${cx.khongThich})</button>
                    <button type="button" class="nut-phu" onclick="batTatKhungBL(${bai.id})">Bình luận (${soBL})</button>
                </div>

                <div class="khung-binh-luan ${dangMo ? 'mo' : ''}" id="khung-bl-${bai.id}">
                    <div>${dsBLHTML || '<p class="mo-ta-phu" style="font-size:0.85rem;">Chưa có bình luận nào.</p>'}</div>
                    ${phien ? `
                        <div class="o-nhap-binh-luan">
                            <input type="text" id="bl-noi-dung-${bai.id}" placeholder="Viết bình luận..." maxlength="1000">
                            <input type="url" id="bl-tep-${bai.id}" placeholder="Link ảnh/video (tùy chọn)" maxlength="500">
                            <button type="button" class="nut-chinh nut-nho" onclick="guiBinhLuan(${bai.id})">Gửi</button>
                        </div>
                    ` : `
                        <p class="mo-ta-phu" style="margin-top:0.6rem; font-size:0.86rem;">
                            <button type="button" class="nut-chu" onclick="moModalDangNhap()">Đăng nhập</button> để bình luận hoặc tương tác bài viết này.
                        </p>
                    `}
                </div>
            </article>
        `;
    }).join('');
}

function bamCamXuc(baiId, giaTri) {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để tương tác bài viết.')) return;
    const bai = dsBaiViet.find(b => b.id === baiId);
    if (!bai || !duocXemBai(bai)) return;
    if (!bai.camXuc) bai.camXuc = {};
    if (bai.camXuc[phien.tenDN] === giaTri) delete bai.camXuc[phien.tenDN];
    else bai.camXuc[phien.tenDN] = giaTri;
    luuBaiViet();
    veDsBaiViet();
}

function batTatKhungBL(baiId) {
    idBaiDangMoBL = idBaiDangMoBL === baiId ? null : baiId;
    veDsBaiViet();
}

function batTatOTraLoi(blId) {
    const hop = document.getElementById(`hop-tra-loi-${blId}`);
    if (hop) hop.style.display = hop.style.display === 'none' ? 'flex' : 'none';
}

function guiBinhLuan(baiId) {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để bình luận.')) return;
    const bai = dsBaiViet.find(b => b.id === baiId);
    if (!bai || !duocXemBai(bai)) return;
    const noiDung = document.getElementById(`bl-noi-dung-${baiId}`).value.trim();
    const tepUrl = document.getElementById(`bl-tep-${baiId}`).value.trim();
    if (tepUrl && !linkHopLe(tepUrl)) return hienToast('Liên kết ảnh/video phải bắt đầu bằng http:// hoặc https://.', 'loi');
    if (!noiDung && !tepUrl) return hienToast('Vui lòng nhập nội dung hoặc liên kết đính kèm.', 'loi');

    bai.binhLuan.push({
        id: taoId(),
        nguoiGui: phien.tenDN,
        noiDung,
        tepUrl,
        thoiGian: new Date().toLocaleString('vi-VN'),
        daXoa: false,
        baoCao: {},
        traLoi: []
    });
    idBaiDangMoBL = baiId;
    luuBaiViet();
    veDsBaiViet();
}

function guiTraLoi(baiId, blChaId) {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để trả lời bình luận.')) return;
    const bai = dsBaiViet.find(b => b.id === baiId);
    const blCha = bai?.binhLuan.find(bl => bl.id === blChaId);
    if (!blCha || blCha.daXoa) return;
    const noiDung = document.getElementById(`tl-noi-dung-${blChaId}`).value.trim();
    const tepUrl = document.getElementById(`tl-tep-${blChaId}`).value.trim();
    if (tepUrl && !linkHopLe(tepUrl)) return hienToast('Liên kết ảnh/video phải bắt đầu bằng http:// hoặc https://.', 'loi');
    if (!noiDung && !tepUrl) return hienToast('Vui lòng nhập nội dung trả lời.', 'loi');

    if (!Array.isArray(blCha.traLoi)) blCha.traLoi = [];
    blCha.traLoi.push({
        id: taoId(),
        nguoiGui: phien.tenDN,
        noiDung,
        tepUrl,
        thoiGian: new Date().toLocaleString('vi-VN'),
        daXoa: false,
        baoCao: {}
    });
    idBaiDangMoBL = baiId;
    luuBaiViet();
    veDsBaiViet();
}

function xoaBinhLuan(baiId, blId) {
    if (!yeuCauDangNhap()) return;
    const bai = dsBaiViet.find(b => b.id === baiId);
    const bl = bai ? timBinhLuan(bai.binhLuan, blId) : null;
    if (!bl || bl.daXoa || (!laChuSoHuu(bl.nguoiGui) && !laAdmin())) return hienToast('Không có quyền xóa bình luận này.', 'loi');
    if (!confirm('Xóa bình luận này? Các câu trả lời bên dưới (nếu có) vẫn được giữ nguyên.')) return;
    bl.daXoa = true;
    bl.noiDung = '';
    bl.tepUrl = '';
    bl.baoCao = {};
    luuBaiViet();
    veDsBaiViet();
    hienToast('Đã xóa bình luận.');
}

function suaBaiViet(baiId) {
    if (!yeuCauDangNhap()) return;
    const bai = dsBaiViet.find(b => b.id === baiId);
    if (!bai || !laChuSoHuu(bai.tacGia)) return;
    moModal('Sửa bài thảo luận', `
        <form id="form-sua-bai">
            <div class="nhom-form">
                <label for="sb-tieu-de">Tiêu đề (5–100 ký tự)</label>
                <input type="text" id="sb-tieu-de" value="${locHTML(bai.tieuDe)}" maxlength="100" required>
            </div>
            <div class="nhom-form">
                <label for="sb-noi-dung">Nội dung (10–2000 ký tự)</label>
                <textarea id="sb-noi-dung" rows="4" maxlength="2000" required>${locHTML(bai.noiDung)}</textarea>
            </div>
            <div class="nhom-form">
                <label for="sb-pham-vi">Phạm vi hiển thị</label>
                <select id="sb-pham-vi">
                    <option value="congKhai" ${bai.phamVi === 'congKhai' ? 'selected' : ''}>Công khai (Mọi người)</option>
                    <option value="banBe" ${bai.phamVi === 'banBe' ? 'selected' : ''}>Chỉ bạn bè</option>
                    <option value="riengTu" ${bai.phamVi === 'riengTu' ? 'selected' : ''}>Chỉ mình tôi</option>
                </select>
            </div>
            <div class="hanh-dong-form">
                <button type="button" class="nut-phu" onclick="dongModal()">Hủy</button>
                <button type="submit" class="nut-chinh">Lưu &amp; gửi duyệt lại</button>
            </div>
        </form>
    `);
    document.getElementById('form-sua-bai').addEventListener('submit', e => {
        e.preventDefault();
        const tieuDe = document.getElementById('sb-tieu-de').value.trim();
        const noiDung = document.getElementById('sb-noi-dung').value.trim();
        const phamVi = document.getElementById('sb-pham-vi').value;
        if (tieuDe.length < 5 || tieuDe.length > 100) return hienToast('Tiêu đề phải từ 5–100 ký tự.', 'loi');
        if (noiDung.length < 10 || noiDung.length > 2000) return hienToast('Nội dung phải từ 10–2000 ký tự.', 'loi');
        bai.tieuDe = tieuDe;
        bai.noiDung = noiDung;
        bai.phamVi = phamVi;
        bai.ngaySua = Date.now();
        bai.duyet = 'choDuyet';
        bai.ghiChuAdmin = '';
        luuBaiViet();
        dongModal();
        hienToast('Đã cập nhật và gửi bài chờ Quản trị viên duyệt lại.', 'thanhCong');
        veDsBaiViet();
    });
}

function xoaBaiViet(baiId) {
    if (!yeuCauDangNhap()) return;
    const bai = dsBaiViet.find(b => b.id === baiId);
    if (!bai || !laChuSoHuu(bai.tacGia)) return;
    if (!confirm('Bạn chắc chắn muốn xóa bài viết này?')) return;
    dsBaiViet = dsBaiViet.filter(b => b.id !== baiId);
    luuBaiViet();
    veDsBaiViet();
    hienToast('Đã xóa bài viết.');
}

function datLocMacDinh() {
    if (!yeuCauDangNhap('Đăng nhập để sử dụng bộ lọc.')) return;
    chuDeDangLoc = '';
    kieuSapXep = 'moiNhat';
    veDsBaiViet();
}

function locTheoChuDe(maChuDe) {
    if (!yeuCauDangNhap('Đăng nhập để lọc theo chủ đề.')) return;
    chuDeDangLoc = chuDeDangLoc === maChuDe ? '' : maChuDe;
    veDsBaiViet();
}

function sapXepTuongTac() {
    if (!yeuCauDangNhap('Đăng nhập để sắp xếp theo tương tác.')) return;
    kieuSapXep = kieuSapXep === 'tuongTac' ? 'moiNhat' : 'tuongTac';
    veDsBaiViet();
}

khoiTaoTrangThaoLuan();
