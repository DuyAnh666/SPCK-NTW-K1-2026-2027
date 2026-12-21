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
        window.location = "tailieu.html";
    };

    if (currentUser.vaiTro === "admin") {
        document.getElementById("admin-link").style.display = "block";
    }
}

var themTaiLieu = document.getElementById("them-tai-lieu");
var huyForm = document.getElementById("huy-form");
var formThemTaiLieu = document.querySelector(".form-them-tai-lieu");

function hienThiForm() {
    if (currentUser === null){
        alert("Vui lòng đăng nhập để chia sẻ tài liệu");
        return;
    }
    formThemTaiLieu.style.display = "block";  
};
function anForm(){
    formThemTaiLieu.style.display = "none";
    idDangSua = null;
    formTaoTaiLieu.reset();
};

themTaiLieu.addEventListener("click", hienThiForm);
huyForm.addEventListener("click", anForm);

var formTaoTaiLieu = document.getElementById('form-tao-tai-lieu');
var vungDanhSachTaiLieu = document.getElementById('ds-tai-lieu');

var duLieuCu = localStorage.getItem("dsTaiLieu");
var dsTaiLieu = [];
if (duLieuCu !== null){
    dsTaiLieu = JSON.parse(duLieuCu);
}
var idDangSua = null;

// Tạo tài liệu mới
formTaoTaiLieu.addEventListener("submit", function(e) {
    e.preventDefault(); // chặn trình duyệt tải trang

    var tieuDe = document.getElementById("tieu-de-tai-lieu").value.trim();
    var url = document.getElementById('duong-dan-tai-lieu').value;
    var loaiTaiLieu = document.getElementById('loai-tai-lieu').value;
    var phamViTaiLieu = document.getElementById('pham-vi-tai-lieu').value;
    var moTaTaiLieu = document.getElementById('mo-ta-tai-lieu').value.trim(); 

    if(!tieuDe || !url || !moTaTaiLieu){
        alert("Vui lòng nhập đầy đủ tiêu đề, đường dẫn, mô tả");
        return;
    }
    if (idDangSua !== null){
        for (var i = 0; i < dsTaiLieu.length; i++){
            if (dsTaiLieu[i].id === idDangSua) {
                dsTaiLieu[i].tieuDe = tieuDe;
                dsTaiLieu[i].url = url;
                dsTaiLieu[i].danhMuc = loaiTaiLieu;
                dsTaiLieu[i].phamVi = phamViTaiLieu;
                dsTaiLieu[i].moTa = moTaTaiLieu;
                break;
            };

            
        };
        idDangSua = null;
    } else {
            var taiLieuMoi = {
            id: Date.now(),
            tieuDe: tieuDe,
            url: url,
            danhMuc: loaiTaiLieu,
            phamVi: phamViTaiLieu,
            moTa: moTaTaiLieu,
            ngayTao: Date.now(),
            tacGia: currentUser.tenDN,
            tenTacGia: currentUser.hoTen,
            duyet: "daDuyet",
            ghiChuAdmin: "",
            baoCao: {}
            };

            dsTaiLieu.unshift(taiLieuMoi);
        };

    localStorage.setItem("dsTaiLieu", JSON.stringify(dsTaiLieu));

    formTaoTaiLieu.reset();
    anForm();
    veDsTaiLieu();

});

var oTimKiem = document.getElementById('tim-kiem-tai-lieu');
var oLocDanhMuc = document.getElementById('loc-danh-muc');
var oLocPhamVi = document.getElementById('loc-pham-vi');
var oLocSapXep = document.getElementById('loc-sap-xep');

// Hàm vẽ danh sách tài liệu
function veDsTaiLieu(){
    var tuKhoa = oTimKiem.value.trim().toLowerCase();
    var danhMucLoc = oLocDanhMuc.value;
    var phamViLoc = oLocPhamVi.value;
    var sapXep = oLocSapXep.value;

    // Lấy danh sách bạn bè mới nhất của người đang đăng nhập
    var dsBanBeCuaToi = [];
    if (currentUser !== null) {
        var dataTK = localStorage.getItem("dsTaiKhoan");
        if (dataTK !== null) {
            var dsTK = JSON.parse(dataTK);
            for (var j = 0; j < dsTK.length; j++) {
                if (dsTK[j].tenDN === currentUser.tenDN) {
                    dsBanBeCuaToi = dsTK[j].banBe;
                    break;
                }
            }
        }
    }

    // Lọc theo quyền xem, từ khóa, danh mục và phạm vi
    var dsLoc = [];
    for(var i = 0; i<dsTaiLieu.length; i++){
        var tl = dsTaiLieu[i];

        if (tl.phamVi === "riengTu") {
            if (currentUser === null || currentUser.tenDN !== tl.tacGia) {
                continue;
            }
        } else if (tl.phamVi === "banBe") {
            if (currentUser === null) {
                continue;
            }
            if (currentUser.tenDN !== tl.tacGia && !dsBanBeCuaToi.includes(tl.tacGia)) {
                continue;
            }
        }

        if (danhMucLoc !== "Tất cả danh mục" && tl.danhMuc !== danhMucLoc){
            continue;
        }

        if (phamViLoc === "cuaToi") {
            if (currentUser === null || tl.tacGia !== currentUser.tenDN) {
                continue;
            }
        } else if (phamViLoc !== "tatCa" && tl.phamVi !== phamViLoc) {
            continue;
        }

        var chuoiTim = (tl.tieuDe + "  " + tl.moTa).toLowerCase();
        if (tuKhoa !== "" && !chuoiTim.includes(tuKhoa)){
            continue;
        }

        dsLoc.push(tl);
    }

    // Lọc theo thời gian
    if (sapXep ==="Cũ nhất"){
        dsLoc.sort(function(a, b) {return a.ngayTao - b.ngayTao; });
    } else {
        dsLoc.sort(function(a, b) {return b.ngayTao - a.ngayTao; });
    }

    if (dsLoc.length === 0){
        vungDanhSachTaiLieu.innerHTML = "<p>Không có tài liệu nào phù hợp.</p>";
        return;
    }


    // In tài liệu ra giao diện
    var html = "";
    for (var i = 0; i < dsLoc.length; i++){
        var tl = dsLoc[i];
        var chuNutLuu = "Lưu";
        if(kiemTraDaLuu(tl.id) === true){
            chuNutLuu = "Bỏ lưu";
        }
        var tenTG = "Ẩn danh";
        if(tl.tenTacGia){
            tenTG = tl.tenTacGia;
        }

        var nutQuanLy = "";
        if (currentUser !== null && (currentUser.tenDN === tl.tacGia || currentUser.vaiTro === "admin")) {
            nutQuanLy = `
            <button type="button" class="nut-bam" onclick="suaTaiLieu(${tl.id})">Sửa</button>
            <button type="button" class="nut-bam" onclick="xoaTaiLieu(${tl.id})">Xóa</button>
            `
        }
        var tenPhamVi = "Công khai";
        if (tl.phamVi === "banBe") {
            tenPhamVi = "Bạn bè";
        } else if (tl.phamVi === "riengTu") {
            tenPhamVi = "Chỉ mình tôi";
        }
        html += `
        <div>
            <p>Danh mục: ${tl.danhMuc} | Phạm vi: ${tenPhamVi}</p>
            <h3>Tiêu đề: ${tl.tieuDe}</h3>
            <p>Mô tả: ${tl.moTa}</p>
            <a href="${tl.url}" target="_blank">Mở tài liệu</a>
            ${nutQuanLy}
            <button type="button" class="nut-bam" onclick="luuTaiLieu(${tl.id})">${chuNutLuu}</button>
            <p>Tác giả: ${tenTG}</p>
        </div>
        `;
    }
    vungDanhSachTaiLieu.innerHTML = html;
}

oTimKiem.addEventListener("input", veDsTaiLieu);
oLocDanhMuc.addEventListener("change", veDsTaiLieu);
oLocPhamVi.addEventListener("change", veDsTaiLieu);
oLocSapXep.addEventListener("change", veDsTaiLieu);

// Hàm xóa tài liệu
function xoaTaiLieu(id){
    if (confirm("Bạn có chắc muốn xóa tài liệu này không?") === false){
    return;
    };

    for (var i = 0; i<dsTaiLieu.length; i++){
        if (dsTaiLieu[i].id === id){
            dsTaiLieu.splice(i, 1);
            break;
        }
    }
    localStorage.setItem("dsTaiLieu", JSON.stringify(dsTaiLieu));
    veDsTaiLieu();

}
// Hàm sửa tài liệu
function suaTaiLieu(id){
    for (var i = 0; i< dsTaiLieu.length; i++){
        if (dsTaiLieu[i].id === id){
            var tl = dsTaiLieu[i];

            document.getElementById("tieu-de-tai-lieu").value = tl.tieuDe;
            document.getElementById("duong-dan-tai-lieu").value = tl.url;
            document.getElementById("loai-tai-lieu").value = tl.danhMuc;
            document.getElementById("pham-vi-tai-lieu").value = tl.phamVi;
            document.getElementById("mo-ta-tai-lieu").value = tl.moTa;

            idDangSua = id;
            hienThiForm();
            break;
        }
        
        
    }
};

// Hàm kiểm tra tài liệu đã lưu chưa
function kiemTraDaLuu(id){
    if (currentUser === null){
        return false;
    } 
    var maLuu = "tl_" + id;
    for (var i = 0; i<currentUser.daLuu.length; i++){
        if (currentUser.daLuu[i] === maLuu){
            return true;
        }
    }
    return false;
}

// Hàm lưu tài liệu
function luuTaiLieu(id){
    if (currentUser === null){
        alert("Vui lòng đăng nhập để lưu tài liệu");
        return;
    }
    var maLuu ="tl_" +id;
    var viTri = -1;
    for (var i = 0; i< currentUser.daLuu.length; i++){
        if (currentUser.daLuu[i] === maLuu){
            viTri = i;
            break;
        }
    }
    if (viTri !== -1){
        currentUser.daLuu.splice(viTri, 1);
    } else{
        currentUser.daLuu.push(maLuu);
    }
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    var dataTaiKhoan = localStorage.getItem("dsTaiKhoan");
    if (dataTaiKhoan!== null){
        var dsTaiKhoan = JSON.parse(dataTaiKhoan);
        for (var i = 0; i< dsTaiKhoan.length; i++){
            if (dsTaiKhoan[i].tenDN === currentUser.tenDN){
                dsTaiKhoan[i].daLuu = currentUser.daLuu;
                break;
            }
        }
        localStorage.setItem("dsTaiKhoan", JSON.stringify(dsTaiKhoan));
    }
    veDsTaiLieu();
}

veDsTaiLieu();