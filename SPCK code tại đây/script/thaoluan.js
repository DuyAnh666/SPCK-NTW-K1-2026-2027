var dataCurrentUser = localStorage.getItem("currentUser");
var currentUser = null;
if (dataCurrentUser != null && dataCurrentUser != "" && dataCurrentUser != "undefined") {
    currentUser = JSON.parse(dataCurrentUser);
}
var dsBaiViet = [];
var dataBaiViet = localStorage.getItem("dsBaiViet");
if (dataBaiViet != null && dataBaiViet != "" && dataBaiViet != "undefined") {
    dsBaiViet = JSON.parse(dataBaiViet);
}

function veDsBaiViet() {
    var questionContent = document.getElementById("question-content");
    questionContent.innerHTML = "";

    for (var i = 0; i < dsBaiViet.length; i++) {
        var bv = dsBaiViet[i];
        var hienThi = "none";

        if (bv.duyet == "daDuyet") {
            if (bv.phamVi == "congKhai") {
                hienThi = "block";
            }
            else if (bv.phamVi == "banBe" && currentUser != null) {
                if (currentUser.tenDN == bv.tacGia) {
                    hienThi = "block";
                } 
                else {
                    var dsBanBe = currentUser.banBe;
                    for (var k = 0; k < dsBanBe.length; k++) {
                        if (dsBanBe[k] == bv.tacGia) {
                            hienThi = "block";
                            break;
                        }
                    }
                }
            }
            else if (bv.phamVi == "riengTu" && currentUser != null) {
                if (currentUser.tenDN == bv.tacGia) {
                    hienThi = "block";
                }
            }
        }

        var htmlBinhLuan = "";
        var bl = bv.binhLuan;
        for (var b = 0; b < bl.length; b++) {
            htmlBinhLuan += `
                <div class="comment-item">
                    <strong>${bl[b].tenTacGia}:</strong> ${bl[b].noiDung}
                </div>
            `;
        }

        var htmlBaiViet = `
            <div class="thaoLuan-card" id="thaoluan-${bv.id}" style="display: ${hienThi};">
                <div class="card-header">
                    <div class="card-header-content">
                        <p><strong>${bv.tenTacGia}</strong></p>
                        <p> · ${bv.phamVi} · </p>
                        <p>#${bv.chuDe}</p>
                    </div>
                </div>
                <h3 class="card-title">${bv.tieuDe}</h3>
                <p class="card-body">${bv.noiDung}</p>

                <div class="card-reaction">
                    <input type="button" value="Like (${bv.camXuc.like})" class="filter-btn" id="like-${bv.id}" onclick="bamLike(${bv.id})">
                    <input type="button" value="Dislike (${bv.camXuc.dislike})" class="filter-btn" id="dislike-${bv.id}" onclick="bamDislike(${bv.id})">
                </div>

                <div class="card-comment">
                    <div class="comment-input-box">
                        <input type="text" placeholder="Viết bình luận..." id="comment-input-${bv.id}">
                        <input type="button" value="Bình luận" class="filter-btn" id="comment-btn-${bv.id}" onclick="guiBinhLuan(${bv.id})">
                    </div>
                    <div class="comment-list" id="comment-list-${bv.id}">
                        ${htmlBinhLuan}
                    </div>
                </div>
            </div>
        `;
        questionContent.insertAdjacentHTML("afterbegin", htmlBaiViet);
    }
}
veDsBaiViet();

if (currentUser==null) {
    var loginBtn = document.getElementById("login-btn");
    loginBtn.onclick = function () {
        window.location = "login.html";
    };
    var questionBtn = document.getElementById("question-btn");
    questionBtn.onclick = function(){
        alert("Vui lòng đăng nhập để đặt câu hỏi!");
    }
    var filterBtns = document.querySelectorAll(".filter-btn");
    for (var i = 0; i < filterBtns.length; i++) {
        filterBtns[i].onclick = function(){
            alert("Vui lòng đăng nhập để sử dụng tính năng này!");
        }
    }
}
else {
    var loginBtn = document.getElementById("login-btn");
    loginBtn.style.display = "none";
    var nameUser = document.getElementById("name-user");
    nameUser.textContent = currentUser.hoTen;
    document.getElementById("user").style.display = "block";

    nameUser.onclick = function () {
        if (document.getElementById("user-content").style.display == "block") {
            document.getElementById("user-content").style.display = "none";
        }
        else {
            document.getElementById("user-content").style.display = "block";
        }
    }

    var logoutBtn = document.getElementById("logout-btn");
    logoutBtn.onclick = function () {
        localStorage.removeItem("currentUser");
        window.location = "index.html";
    }

    var profileBtn = document.querySelector(".profile > input");
    var preProfile = document.querySelector(".pre-profile");
    profileBtn.onclick = function () {
        if (preProfile.style.display == "block") {
            preProfile.style.display = "none";
        } else {
            preProfile.style.display = "block";
        }
    };

    var linkTenDN = document.getElementById("change-tenDN");
    var boxTenDN = document.querySelector(".change-tenDN");
    var linkHoTen = document.getElementById("change-hoTen");
    var inputHoTen = document.querySelector(".change-hoTen");
    var linkMatKhau = document.getElementById("change-matKhau");
    var boxMatKhau = document.querySelector(".change-matKhau");
    linkTenDN.onclick = function () {
        if (boxTenDN.style.display == "block") {
            boxTenDN.style.display = "none";
        } else {
            boxTenDN.style.display = "block";
        }
        inputHoTen.style.display = "none";
        boxMatKhau.style.display = "none";
    };
    linkHoTen.onclick = function () {
        if (inputHoTen.style.display == "block") {
            inputHoTen.style.display = "none";
        } else {
            inputHoTen.style.display = "block";
        }
        boxTenDN.style.display = "none";
        boxMatKhau.style.display = "none";
    };
    linkMatKhau.onclick = function () {
        if (boxMatKhau.style.display == "block") {
            boxMatKhau.style.display = "none";
        } else {
            boxMatKhau.style.display = "block";
        }
        boxTenDN.style.display = "none";
        inputHoTen.style.display = "none";
    };

    var btnAcceptTenDN = document.getElementById("accept-change-tenDN");
    btnAcceptTenDN.onclick = function () {
        var inputsTenDN = boxTenDN.querySelectorAll("input");
        var cu = inputsTenDN[0].value;
        var moi = inputsTenDN[1].value;

        if (cu == "" || moi == "") {
            alert("Vui lòng nhập đầy đủ tên đăng nhập cũ và mới!");
            return;
        }
        if (cu != currentUser.tenDN) {
            alert("Tên đăng nhập cũ không đúng!");
            return;
        }

        var dsTaiKhoan = JSON.parse(localStorage.getItem("dsTaiKhoan"));
        for (var i = 0; i < dsTaiKhoan.length; i++) {
            if (dsTaiKhoan[i].tenDN == moi) {
                alert("Tên đăng nhập mới đã tồn tại!");
                return;
            }
        }

        for (var i = 0; i < dsTaiKhoan.length; i++) {
            if (dsTaiKhoan[i].tenDN == cu) {
                dsTaiKhoan[i].tenDN = moi;
                currentUser = dsTaiKhoan[i];
                break;
            }
        }
        localStorage.setItem("dsTaiKhoan", JSON.stringify(dsTaiKhoan));
        localStorage.setItem("currentUser", JSON.stringify(currentUser));

        inputsTenDN[0].value = "";
        inputsTenDN[1].value = "";
        boxTenDN.style.display = "none";
        alert("Đổi tên đăng nhập thành công!");
    };

    var btnAcceptHoTen = document.getElementById("accept-change-hoTen");
    btnAcceptHoTen.onclick = function () {
        var hoTenMoi = inputHoTen.querySelector("input").value;
        if (hoTenMoi == "") {
            alert("Vui lòng nhập họ tên mới!");
            return;
        }

        var dsTaiKhoan = JSON.parse(localStorage.getItem("dsTaiKhoan"));
        for (var i = 0; i < dsTaiKhoan.length; i++) {
            if (dsTaiKhoan[i].tenDN == currentUser.tenDN) {
                dsTaiKhoan[i].hoTen = hoTenMoi;
                currentUser = dsTaiKhoan[i];
                break;
            }
        }
        localStorage.setItem("dsTaiKhoan", JSON.stringify(dsTaiKhoan));
        localStorage.setItem("currentUser", JSON.stringify(currentUser));

        nameUser.textContent = currentUser.hoTen;
        inputHoTen.querySelector("input").value = "";
        inputHoTen.style.display = "none";
        alert("Đổi họ tên hiển thị thành công!");
    };

    var btnAcceptMatKhau = document.getElementById("accept-change-matKhau");
    btnAcceptMatKhau.onclick = function () {
        var inputsMK = boxMatKhau.querySelectorAll("input");
        var mkCu = inputsMK[0].value;
        var mkMoi = inputsMK[1].value;
        var mkXacNhan = inputsMK[2].value;

        if (mkCu == "" || mkMoi == "" || mkXacNhan == "") {
            alert("Vui lòng nhập đầy đủ thông tin mật khẩu!");
            return;
        }
        if (mkCu != currentUser.matKhau) {
            alert("Mật khẩu cũ không đúng!");
            return;
        }
        if (mkMoi != mkXacNhan) {
            alert("Mật khẩu xác nhận không khớp!");
            return;
        }

        var dsTaiKhoan = JSON.parse(localStorage.getItem("dsTaiKhoan"));
        for (var i = 0; i < dsTaiKhoan.length; i++) {
            if (dsTaiKhoan[i].tenDN == currentUser.tenDN) {
                dsTaiKhoan[i].matKhau = mkMoi;
                currentUser = dsTaiKhoan[i];
                break;
            }
        }
        localStorage.setItem("dsTaiKhoan", JSON.stringify(dsTaiKhoan));
        localStorage.setItem("currentUser", JSON.stringify(currentUser));

        inputsMK[0].value = "";
        inputsMK[1].value = "";
        inputsMK[2].value = "";
        boxMatKhau.style.display = "none";
        alert("Đổi mật khẩu thành công!");
    };

    var questionBtn = document.getElementById("question-btn");
    var questionPostBox = document.getElementById("question-post-box")
    questionBtn.onclick = function(){
        questionPostBox.style.display = "block";
    };
    var closeBtn = document.getElementById("close-btn");
    closeBtn.onclick = function(){
        questionPostBox.style.display = "none";
    };

    function taoBaiViet(){
        var tieuDe = document.getElementById("title");
        var chuDe = document.getElementById("Tag");
        var phamVi = document.getElementById("showTo");
        var noiDung = document.getElementById("content");

        var baiVietMoi = {
            id: dsBaiViet.length + 1,
            tieuDe: tieuDe.value,
            noiDung: noiDung.value,
            tacGia: currentUser.tenDN,
            tenTacGia: currentUser.hoTen,
            chuDe: chuDe.value,
            phamVi: phamVi.value,
            duyet: "choDuyet",
            camXuc: {like: 0, dislike: 0},
            baoCao: {},
            ghiChuAdmin: "",
            binhLuan: []
        };
        dsBaiViet.push(baiVietMoi);
        localStorage.setItem("dsBaiViet", JSON.stringify(dsBaiViet));
        
        tieuDe.value = "";
        noiDung.value = "";
        document.getElementById("question-post-box").style.display = "none";
        alert("Đã gửi bài viết chờ duyệt!");
    }
    document.getElementById("thaoLuanForm").onsubmit = taoBaiViet;

    function bamLike(id) {
        for (var i = 0; i < dsBaiViet.length; i++) {
            if (dsBaiViet[i].id == id) {
                dsBaiViet[i].camXuc.like++;
                localStorage.setItem("dsBaiViet", JSON.stringify(dsBaiViet));
                document.getElementById("like-" + id).value = "Like (" + dsBaiViet[i].camXuc.like + ")";
                break;
            }
        }
    }
    function bamDislike(id) {
        for (var i = 0; i < dsBaiViet.length; i++) {
            if (dsBaiViet[i].id == id) {
                dsBaiViet[i].camXuc.dislike++;
                localStorage.setItem("dsBaiViet", JSON.stringify(dsBaiViet));
                document.getElementById("dislike-" + id).value = "Dislike (" + dsBaiViet[i].camXuc.dislike + ")";
                break;
            }
        }
    }

    function guiBinhLuan(id) {
        var input = document.getElementById("comment-input-" + id);
        var noiDung = input.value.trim();
        if (noiDung == "") {
            alert("Vui lòng nhập nội dung bình luận!");
            return;
        }

        for (var i = 0; i < dsBaiViet.length; i++) {
            if (dsBaiViet[i].id == id) {
                var binhLuanMoi = {
                    tacGia: currentUser.tenDN,
                    tenTacGia: currentUser.hoTen,
                    noiDung: noiDung
                };

                dsBaiViet[i].binhLuan.push(binhLuanMoi);
                localStorage.setItem("dsBaiViet", JSON.stringify(dsBaiViet));

                input.value = "";
                veDsBaiViet();
                break;
            }
        }
    }

    var btnFilterAll = document.getElementById("filter-all");
    var btnFilterHot = document.getElementById("filter-hot");

    btnFilterAll.onclick = function () {
        var dataBaiVietMoi = localStorage.getItem("dsBaiViet");
        if (dataBaiVietMoi != null && dataBaiVietMoi != "" && dataBaiVietMoi != "undefined") {
            dsBaiViet = JSON.parse(dataBaiVietMoi);
        }
        veDsBaiViet();
    };

    btnFilterHot.onclick = function () {
        var dsCopy = dsBaiViet.slice();
        for (var i = 0; i < dsCopy.length - 1; i++) {
            for (var j = i + 1; j < dsCopy.length; j++) {
                var tuongTacI = dsCopy[i].camXuc.like + dsCopy[i].camXuc.dislike + dsCopy[i].binhLuan.length;
                var tuongTacJ = dsCopy[j].camXuc.like + dsCopy[j].camXuc.dislike + dsCopy[j].binhLuan.length;
                if (tuongTacI > tuongTacJ) {
                    var temp = dsCopy[i];
                    dsCopy[i] = dsCopy[j];
                    dsCopy[j] = temp;
                }
            }
        }
        dsBaiViet = dsCopy;
        veDsBaiViet();
    };

    if (currentUser.vaiTro == "admin") {
        document.getElementById("admin-link").style.display = "block";
    }
}