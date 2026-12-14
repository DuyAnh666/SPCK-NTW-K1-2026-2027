var themTaiLieu = document.getElementById("them-tai-lieu");
var huyForm = document.getElementById("huy-form");
var formThemTaiLieu = document.querySelector(".form-them-tai-lieu");

function hienThiForm() {
    formThemTaiLieu.style.display = "block";  
};
function anForm(){
    formThemTaiLieu.style.display = "none";
};

themTaiLieu.addEventListener("click", hienThiForm);
huyForm.addEventListener("click", anForm);

var formTaoTaiLieu = document.getElementById('form-tao-tai-lieu');
var vungDanhSachTaiLieu = document.getElementById('ds-tai-lieu');

var duLieuCu = localStorage.getItem("l21_taiLieu");
var dsTaiLieu = [];
if (duLieuCu !== null){
    dsTaiLieu = JSON.parse(duLieuCu);
}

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

    var taiLieuMoi = {
        id: Date.now(),
        tieuDe: tieuDe,
        url: url,
        loaiTaiLieu: loaiTaiLieu,
        phamViTaiLieu: phamViTaiLieu,
        moTaTaiLieu: moTaTaiLieu,
        ngayTao: Date.now()
    };

    dsTaiLieu.unshift(taiLieuMoi);
    localStorage.setItem("l21_taiLieu", JSON.stringify(dsTaiLieu));

    formTaoTaiLieu.reset();
    anForm();
    veDsTaiLieu();

});

var oTimKiem = document.getElementById('tim-kiem-tai-lieu');
var oLocDanhMuc = document.getElementById('loc-danh-muc');
var oLocPhamVi = document.getElementById('loc-pham-vi');
var oLocSapXep = document.getElementById('loc-sap-xep');

function veDsTaiLieu(){
    var tuKhoa = oTimKiem.value.trim().toLowerCase();
    var danhMucLoc = oLocDanhMuc.value;
    var phamViLoc = oLocPhamVi.value;
    var sapXep = oLocSapXep.value;

    // Lọc theo từ khóa, danh mục và phạm vi
    var dsLoc = [];
    for(var i = 0; i<dsTaiLieu.length; i++){
        var tl = dsTaiLieu[i];

        if (danhMucLoc !== "Tất cả danh mục" && tl.loaiTaiLieu !== danhMucLoc){
            continue;
        }

        if (phamViLoc !== "Tất cả phạm vi" && tl.phamViTaiLieu !== phamViLoc){
            continue;
        }

        var chuoiTim = (tl.tieuDe + "  " + tl.moTaTaiLieu).toLowerCase();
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
        html += `
        <div>
            <p>Danh mục: ${tl.loaiTaiLieu} | Phạm vi: ${tl.phamViTaiLieu}</p>
            <h3>Tiêu đề: ${tl.tieuDe}</h3>
            <p>Mô tả: ${tl.moTaTaiLieu}</p>
            <a href="${tl.url}" target="_blank">Mở tài liệu</a>
        </div>
        `;
    }
    vungDanhSachTaiLieu.innerHTML = html;
}

oTimKiem.addEventListener("input", veDsTaiLieu);
oLocDanhMuc.addEventListener("change", veDsTaiLieu);
oLocPhamVi.addEventListener("change", veDsTaiLieu);
oLocSapXep.addEventListener("change", veDsTaiLieu);

veDsTaiLieu();