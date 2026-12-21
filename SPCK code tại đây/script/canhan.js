var khoiTongQuan = document.querySelector(".khoi-tong-quan");
var dataCurrentUser = localStorage.getItem("currentUser");
var currentUser = null;
if (dataCurrentUser !== null && dataCurrentUser !== "" && dataCurrentUser !=="undefined"){
    currentUser = JSON.parse(dataCurrentUser);
}

var loginBtn = document.getElementById("login-btn");
if (currentUser === null) {
    loginBtn.onclick = function () {
        window.location = "login.html";
    };
} else {
    loginBtn.style.display = "none";
    document.getElementById("user").style.display = "block";

    var nameUser = document.getElementById("name-user");
    nameUser.textContent = currentUser.hoTen;

    nameUser.onclick = function () {
        var menuUser = document.getElementById("user-content");
        if (menuUser.style.display === "block") {
            menuUser.style.display = "none";
        } else {
            menuUser.style.display = "block";
        }
    };

    document.getElementById("logout-btn").onclick = function () {
        localStorage.removeItem("currentUser");
        window.location = "canhan.html";
    };

    if (currentUser.vaiTro === "admin") {
        document.getElementById("admin-link").style.display = "block";
    }
}
var khoiDaLuu = document.querySelector(".khoi-da-luu");
var khoiBanBe = document.querySelector(".khoi-ban-be");

var tongQuan = document.getElementById("tong-quan");
var daLuu = document.getElementById("da-luu");
var banBe = document.getElementById("ban-be");

function hienThiKhoi(khoiCanHien) {
    khoiTongQuan.style.display = "none";
    khoiDaLuu.style.display = "none";
    khoiBanBe.style.display = "none";

    khoiCanHien.style.display = "block";
}

tongQuan.addEventListener("click", function () {
    hienThiKhoi(khoiTongQuan);
});
daLuu.addEventListener("click", function () {
    hienThiKhoi(khoiDaLuu);
});
banBe.addEventListener("click", function () {
    hienThiKhoi(khoiBanBe);
});

var dsBaiViet = [];
var dataBaiViet = localStorage.getItem("dsBaiViet");
if (dataBaiViet !== null) {
    dsBaiViet = JSON.parse(dataBaiViet);
}

var dsTaiLieu = [];
var dataTaiLieu = localStorage.getItem("dsTaiLieu");
if (dataTaiLieu !== null) {
    dsTaiLieu = JSON.parse(dataTaiLieu);
}

function veTongQuan(){
    var vungChoDuyet = document.getElementById("ds-cho-duyet");

    if (currentUser === null){
        vungChoDuyet.innerHTML = "<p>Vui lòng đăng nhập để xem trang cá nhân.</p>";
        return;
    }

    var demBaiViet = 0;
    for (var i =0; i < dsBaiViet.length; i++){
        if (dsBaiViet[i].tacGia === currentUser.tenDN){
            demBaiViet++;
        }
    }
    var demTaiLieu = 0;
    for (var i =0; i < dsTaiLieu.length; i++){
        if (dsTaiLieu[i].tacGia === currentUser.tenDN){
            demTaiLieu++;
        }
    }

    document.getElementById('so-bai-viet').textContent = demBaiViet;
    document.getElementById('so-tai-lieu').textContent = demTaiLieu;
    document.getElementById('so-da-luu').textContent = currentUser.daLuu.length;

    var htmlChoDuyet = "";
    for (var i =0; i<dsBaiViet.length;i++){
        var bv  = dsBaiViet[i];
        if (bv.tacGia === currentUser.tenDN && (bv.duyet === "choDuyet" || bv.duyet === "canSua")){
            var trangThai = "Chờ duyệt";
            if (bv.duyet==="canSua"){
                trangThai = "Cần chỉnh sửa";
            }
            var ghiChu = "";
            if (bv.ghiChuAdmin){
                ghiChu = "<p>Ghi chú Admin:" + bv.ghiChuAdmin + "</p>";
            }

            htmlChoDuyet +=`
                <div>
                    <p>Bài thảo luận ${bv.tieuDe} - ${trangThai}</p>
                    ${ghiChu}
                </div>
            `;
        }
    }

    for (var i = 0; i<dsTaiLieu.length;i++){
        var tl = dsTaiLieu[i];
        if(tl.tacGia === currentUser.tenDN && (tl.duyet === "choDuyet" || tl.duyet === "canSua")){
            var trangThai = "Chờ duyệt";
            if (tl.duyet === "canSua"){
                trangThai = "Cần chỉnh sửa"
            }
            var ghiChu ="";
            if (tl.ghiChuAdmin){
                ghiChu = "<p>Ghi chú Admin: " + tl.ghiChuAdmin + "</p>";
            }
            htmlChoDuyet +=`
                <div>
                    <p>Tài liệu ${tl.tieuDe} - ${trangThai}</p>
                    ${ghiChu}
                </div>
            `;
        }
    }
    if (htmlChoDuyet ===""){
        htmlChoDuyet = "<p>Không có nội dung nào đang chờ duyệt.</p>"
    }
    vungChoDuyet.innerHTML = htmlChoDuyet;
}


function veDaLuu(){
    var vungDaLuu = document.getElementById('ds-da-luu');
    if (currentUser === null){
        vungDaLuu.innerHTML = "<p>Vui lòng đăng nhập để xem nội dung đã lưu.</p>";
        return;
    }

    var html ="";

    for (var i = 0; i< dsTaiLieu.length; i++){
        var tl = dsTaiLieu[i];
        var maLuu = "tl_" +tl.id;
        if (currentUser.daLuu.includes(maLuu)){
            html += `
                <div>
                    <p>Tài liệu: ${tl.tieuDe} (${tl.danhMuc})</p>
                    <p>Mô tả: ${tl.moTa}</p>
                    <a href="${tl.url}" target="_blank">Mở tài liệu</a>
                    <button type="button" onclick="boLuu('${maLuu}')">Bỏ lưu</button>
                </div>
            `;
        }
    }

    for (var i = 0; i< dsBaiViet.length; i++){
        var bv = dsBaiViet[i];
        var maLuu = "bv_" +bv.id;
        if (currentUser.daLuu.includes(maLuu)){
            html += `
                <div>
                    <p>Bài thảo luận: ${bv.tieuDe}</p>
                    <p>Mô tả: ${bv.noiDung}</p>
                    <button type="button" onclick="boLuu('${maLuu}')">Bỏ lưu</button>
                </div>
            `;
        }
    }

    if (html === ""){
        html = "<p>Bạn chưa lưu nội dung nào.</p>";
    }

    vungDaLuu.innerHTML = html;
    
}

function boLuu(maLuu){
    for (var i=0; i<currentUser.daLuu.length; i++){
        if (currentUser.daLuu[i] === maLuu){
            currentUser.daLuu.splice(i, 1);
            break;
        }
    }
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    
    var dataTaiKhoan = localStorage.getItem("dsTaiKhoan");
    if (dataTaiKhoan !== null){
        var dsTaiKhoan = JSON.parse(dataTaiKhoan);
        for (var i = 0; i<dsTaiKhoan.length; i++){
            if (dsTaiKhoan[i].tenDN === currentUser.tenDN){
                dsTaiKhoan[i].daLuu = currentUser.daLuu;
                break;
            }
        }
        localStorage.setItem("dsTaiKhoan", JSON.stringify(dsTaiKhoan));
    }
    veDaLuu();
    veTongQuan();
}

var dsTaiKhoan = [];
var dataTaiKhoan = localStorage.getItem("dsTaiKhoan");
if (dataTaiKhoan !== null){
    dsTaiKhoan = JSON.parse(dataTaiKhoan);
}

function timTaiKhoan(tenDN){
    for (var i = 0; i<dsTaiKhoan.length; i++){
        if (dsTaiKhoan[i].tenDN === tenDN){
            return dsTaiKhoan[i];
        }
    }
    return null;
}

function luuTaiKhoan(){
    localStorage.setItem("dsTaiKhoan", JSON.stringify(dsTaiKhoan));
    if (currentUser !== null){
        currentUser = timTaiKhoan(currentUser.tenDN);
        localStorage.setItem("currentUser", JSON.stringify(currentUser));
    }
}

function veBanBe(){
    var vungLoiMoi = document.getElementById("ds-loi-moi");
    var vungBanBe = document.getElementById("ds-ban-be");

    if (currentUser=== null){
        vungLoiMoi.innerHTML = "<p>Vui lòng đăng nhập.</p>";
        vungBanBe.innerHTML = "<p>Vui lòng đăng nhập.</p>";
        return;
    }

    var toi = timTaiKhoan(currentUser.tenDN);

    var htmlLoiMoi = "";
    for (var i =0; i< toi.loiMoi.length; i++){
        var tenGui = toi.loiMoi[i];
        var nguoiGui = timTaiKhoan(tenGui);
        if (nguoiGui !== null){
            htmlLoiMoi += `
                <div>
                    <p>${nguoiGui.hoTen}</p>
                    <button type="button" onclick="chapNhan('${tenGui}')">Chấp nhận</button>
                    <button type="button" onclick="tuChoi('${tenGui}')">Từ chối</button>
                </div>
            `;
        }
    }
    if (htmlLoiMoi ===""){
        htmlLoiMoi = "<p>Không có lời mời nào.</p>";
    }
    vungLoiMoi.innerHTML = htmlLoiMoi;
    

    var htmlBanBe ="";
    for (var i = 0; i< toi.banBe.length; i++){
        var tenBan = toi.banBe[i];
        var ban = timTaiKhoan(tenBan);
        if (ban !==null){
            htmlBanBe +=`
                <div>
                    <p>${ban.hoTen}</p>
                    <button type="button" onclick="huyKetBan('${tenBan}')">Hủy kết bạn</button>
                </div>
            `;
        }
    }
    if (htmlBanBe ===""){
        htmlBanBe = "<p>Bạn chưa kết bạn với ai.</p>";
    }
    vungBanBe.innerHTML=htmlBanBe;
}

function timThanhVien(){
    if (currentUser === null){
        alert("Vui lòng đăng nhập để tìm bạn");
        return;
    }
    var tuKhoa = document.getElementById("o-tim-ban").value.trim().toLowerCase();
    var vungKetQua = document.getElementById("ket-qua-tim-ban");
    var toi = timTaiKhoan(currentUser.tenDN);
    var html ="";
    for(var i =0; i<dsTaiKhoan.length; i++){
        var tk = dsTaiKhoan[i];
        if (tk.tenDN === toi.tenDN){
            continue;
        }
        var chuoiTim = (tk.hoTen + " " + tk.tenDN).toLowerCase();
        if (tuKhoa !== "" && !chuoiTim.includes(tuKhoa)){
            continue;
        }

        var nut = `<button type="button" onclick="guiLoiMoi('${tk.tenDN}')">Kết bạn</button>`;

        if (toi.banBe.includes(tk.tenDN)){
            nut = "<span>Đã là bạn bè</span>";
        } else if (tk.loiMoi.includes(toi.tenDN)){
            nut = "<span>Đã gửi lời mời</span>";
        }
        html +=`
            <div>
                <p>${tk.hoTen} ${nut}</p>
            </div>
        `;
    }
    if (html===""){
        html = "<p>Không tìm thấy thành viên phù hợp</p>";
    }
    vungKetQua.innerHTML = html;

}

document.getElementById("nut-tim-ban").addEventListener("click", timThanhVien);

function guiLoiMoi(tenNhan){
    var nguoiNhan = timTaiKhoan(tenNhan);
    if (nguoiNhan === null ) return;

    if (!nguoiNhan.loiMoi.includes(currentUser.tenDN)){
        nguoiNhan.loiMoi.push(currentUser.tenDN);
    }
    luuTaiKhoan();
    alert("Đã gửi lời mời kết bạn!");
    timThanhVien();
}

function chapNhan(tenGui){
    var toi = timTaiKhoan(currentUser.tenDN);
    var nguoiGui = timTaiKhoan(tenGui);
    if (toi === null || nguoiGui === null) return;

    for (var i =0; i<toi.loiMoi.length; i++){
        if (toi.loiMoi[i] === tenGui){
            toi.loiMoi.splice(i, 1);
            break;
        }
        
    }
    if (!toi.banBe.includes(tenGui)){
        toi.banBe.push(tenGui);
    }
    if (!nguoiGui.banBe.includes(toi.tenDN)){
        nguoiGui.banBe.push(toi.tenDN);
    }
    luuTaiKhoan();
    veBanBe();
}

function tuChoi(tenGui){
    var toi = timTaiKhoan(currentUser.tenDN);
    if (toi === null) return;

    for (var i =0; i< toi.loiMoi.length; i++){
        if (toi.loiMoi[i] === tenGui){
            toi.loiMoi.splice(i,1);
            break;
        }
    }
    luuTaiKhoan();
    veBanBe();
}

function huyKetBan(tenBan){
    if (confirm("Bạn có chắc muốn hủy kết bạn không?")===false) {
        return;
    }
    var toi = timTaiKhoan(currentUser.tenDN);
    var ban = timTaiKhoan(tenBan);
    if (toi === null || ban === null) return;
    for (var i = 0; i< toi.banBe.length; i++){
        if (toi.banBe[i] === tenBan){
            toi.banBe.splice(i, 1);
            break;
        }
    }
    for (var i = 0; i< ban.banBe.length; i++){
        if (ban.banBe[i] === toi.tenDN){
            ban.banBe.splice(i, 1);
            break;
        }
    }
    luuTaiKhoan();
    veBanBe();
}

veTongQuan();
veDaLuu();
veBanBe();