if (currentUser === null || currentUser.vaiTro !== "admin") {
    alert("Bạn không có quyền truy cập trang Quản trị!");
    window.location = "index.html";
}

var tabContent = document.getElementById("tab-content");
var tabStats = document.getElementById("tab-stats");
var tabAccounts = document.getElementById("tab-accounts");

var contentProcess = document.getElementById("content-process");
var contentStat = document.getElementById("content-stat");
var contentAccount = document.getElementById("content-account");

tabContent.onclick = function () {
    tabContent.className = "admin-tab-btn isIn";
    tabStats.className = "admin-tab-btn";
    tabAccounts.className = "admin-tab-btn";

    contentProcess.style.display = "block";
    contentStat.style.display = "none";
    contentAccount.style.display = "none";
};

tabStats.onclick = function () {
    tabContent.className = "admin-tab-btn";
    tabStats.className = "admin-tab-btn isIn";
    tabAccounts.className = "admin-tab-btn";

    contentProcess.style.display = "none";
    contentStat.style.display = "block";
    contentAccount.style.display = "none";
};

tabAccounts.onclick = function () {
    tabContent.className = "admin-tab-btn";
    tabStats.className = "admin-tab-btn";
    tabAccounts.className = "admin-tab-btn isIn";

    contentProcess.style.display = "none";
    contentStat.style.display = "none";
    contentAccount.style.display = "block";
};

var dsBaiViet = [];
var dataBaiViet = localStorage.getItem("dsBaiViet");
if (dataBaiViet != null && dataBaiViet != "" && dataBaiViet != "undefined") {
    dsBaiViet = JSON.parse(dataBaiViet);
}

var pendingList = document.getElementById("pending-list");
function taoTheChoDuyet(baiViet) {
    var htmlItem = `
        <div class="pending-item" id="thaoluan-${baiViet.id}">
            <h3 class="pending-title">Bài thảo luận/Chia sẻ tài liệu</h3>
            <p class="pending-author">Tác giả: ${baiViet.tenTacGia}</p>
            <div class="pending-actions">
                <input type="button" value="Xem chi tiết" class="filter-btn" onclick="xemChiTiet(${baiViet.id}, this)">
                <input type="button" value="Duyệt" class="filter-btn" onclick="duyetBai(${baiViet.id})">
                <input type="button" value="Yêu cầu sửa" class="filter-btn" onclick="moKhungSua(${baiViet.id})">
                <input type="button" value="Gỡ bỏ" class="filter-btn" onclick="goBoBai(${baiViet.id})">
            </div>

            <div class="pending-detail-box" style="display: none;">
                <div class="thaoLuan-card">
                    <div class="card-header">
                        <div class="card-header-content">
                            <p><strong>${baiViet.tenTacGia}</strong></p>
                            <p> · ${baiViet.phamVi} · </p>
                            <p>#${baiViet.chuDe}</p>
                        </div>
                        <p class="thaoLuan-card-action">...</p> 
                    </div>
                    <h3 class="card-title">${baiViet.tieuDe}</h3>
                    <p class="card-body">${baiViet.noiDung}</p>
                </div>
            </div>

            <div class="pending-note-box" style="display: none;">
                <label>Ghi chú của Quản trị viên</label>
                <textarea rows="4" placeholder="Nhập lý do hoặc nội dung cần chỉnh sửa..."></textarea>
                <div class="note-actions">
                    <input type="button" value="Hủy" onclick="dongKhungSua(${baiViet.id})">
                    <input type="button" value="Gửi yêu cầu" onclick="guiYeuCauSua(${baiViet.id})">
                </div>
            </div>
        </div>
    `;
    pendingList.insertAdjacentHTML("beforeend", htmlItem);
}
for (var i = 0; i < dsBaiViet.length; i++) {
    if (dsBaiViet[i].duyet == "choDuyet") {
        taoTheChoDuyet(dsBaiViet[i]);
    }
}

function xemChiTiet(id, btn) {
    var item = document.getElementById("thaoluan-" + id);
    var detailBox = item.querySelector(".pending-detail-box");
    if (detailBox.style.display == "none") {
        detailBox.style.display = "block";
        btn.value = "Ẩn chi tiết";
    } else {
        detailBox.style.display = "none";
        btn.value = "Xem chi tiết";
    }
}
function duyetBai(id) {
    for (var i = 0; i < dsBaiViet.length; i++) {
        if (dsBaiViet[i].id == id) {
            dsBaiViet[i].duyet = "daDuyet";
            break;
        }
    }
    localStorage.setItem("dsBaiViet", JSON.stringify(dsBaiViet));
    var item = document.getElementById("thaoluan-" + id);
    pendingList.removeChild(item);
    alert("Đã duyệt bài viết!");
}
function moKhungSua(id) {
    var item = document.getElementById("thaoluan-" + id);
    item.querySelector(".pending-note-box").style.display = "block";
}

function dongKhungSua(id) {
    var item = document.getElementById("thaoluan-" + id);
    var noteBox = item.querySelector(".pending-note-box");
    noteBox.style.display = "none";
    noteBox.querySelector("textarea").value = "";
}

function guiYeuCauSua(id) {
    var item = document.getElementById("thaoluan-" + id);
    var noiDungSua = item.querySelector("textarea").value;
    if (noiDungSua == "") {
        alert("Vui lòng nhập nội dung ghi chú yêu cầu sửa!");
        return;
    }
    for (var i = 0; i < dsBaiViet.length; i++) {
        if (dsBaiViet[i].id == id) {
            dsBaiViet[i].duyet = "canSua";
            dsBaiViet[i].ghiChuAdmin = noiDungSua;
            break;
        }
    }
    localStorage.setItem("dsBaiViet", JSON.stringify(dsBaiViet));
    pendingList.removeChild(item);
    alert("Đã gửi yêu cầu chỉnh sửa!");
}

function goBoBai(id) {
    for (var i = 0; i < dsBaiViet.length; i++) {
        if (dsBaiViet[i].id == id) {
            dsBaiViet.splice(i, 1);  
            break;
        }
    }
    localStorage.setItem("dsBaiViet", JSON.stringify(dsBaiViet));
    var item = document.getElementById("thaoluan-" + id);
    pendingList.removeChild(item);
    alert("Đã gỡ bỏ bài viết!");
}

var dsTaiKhoan = JSON.parse(localStorage.getItem("dsTaiKhoan"));
var statUsers = document.getElementById("stat-users");
statUsers.textContent = dsTaiKhoan.length;

var soBaiDaDuyet = 0;
var soBaiChoDuyet = 0;
var soComment = 0;
for (var i = 0; i < dsBaiViet.length; i++) {
    if (dsBaiViet[i].duyet == "daDuyet") {
        soBaiDaDuyet++;
    } else if (dsBaiViet[i].duyet == "choDuyet") {
        soBaiChoDuyet++;
    }
    soComment += dsBaiViet[i].binhLuan.length;
}
document.getElementById("stat-approved").textContent = soBaiDaDuyet;
document.getElementById("stat-pending").textContent = soBaiChoDuyet;
document.getElementById("stat-comments").textContent = soComment;

var dsTaiLieu = JSON.parse(localStorage.getItem("dsTaiLieu")) || [];
document.getElementById("stat-docs").textContent = dsTaiLieu.length;

function TKTK(){
    var accountList = document.getElementById("account-list");
    accountList.innerHTML = "";

    var html = "";
    for (var i=0; i<dsTaiKhoan.length; i++){
        if (dsTaiKhoan[i].trangThai == 0) {
            html += `
            <div>
                <p><b>${dsTaiKhoan[i].hoTen}:</b> <input type="button" onclick="lockTK('${dsTaiKhoan[i].tenDN}')" value="Khóa tài khoản"></p>
            </div>
        `}
        else{
            html += `
            <div>
                <p><b>${dsTaiKhoan[i].hoTen}:</b> <input type="button" onclick="lockTK('${dsTaiKhoan[i].tenDN}')" value="Mở tài khoản"></p>
            </div>
        `}
    }
    accountList.insertAdjacentHTML("afterbegin", html);
}
TKTK();
function lockTK(id){
    if (id == currentUser.tenDN) {
        alert("Không thể tự khóa tài khoản đang sử dụng!");
        return;
    }

    for (var i = 0; i < dsTaiKhoan.length; i++) {
        if (dsTaiKhoan[i].tenDN == id) {
            if (dsTaiKhoan[i].trangThai == 0) {
                dsTaiKhoan[i].trangThai = 1;
            } 
            else {
                dsTaiKhoan[i].trangThai = 0;
            }
            break;
        }
    }
    localStorage.setItem("dsTaiKhoan", JSON.stringify(dsTaiKhoan));
    TKTK();
}