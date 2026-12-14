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

    var dsTaiKhoan = [];
    var dataTaiKhoan = localStorage.getItem("dsTaiKhoan");
    if (dataTaiKhoan != null && dataTaiKhoan != "" && dataTaiKhoan != "undefined") {
        dsTaiKhoan = JSON.parse(dataTaiKhoan);
    }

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
                    for (var j = 0; j < dsTaiKhoan.length; j++) {
                        if (dsTaiKhoan[j].tenDN == bv.tacGia) {
                            var dsBanBe = dsTaiKhoan[j].banBe;
                            for (var k = 0; k < dsBanBe.length; k++) {
                                if (dsBanBe[k] == currentUser.tenDN) {
                                    hienThi = "block";
                                    break;
                                }
                            }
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

        var htmlBaiViet = `
            <div class="thaoLuan-card" id="post-${bv.id}" style="display: ${hienThi};">
                <div class="card-header">
                    <div class="card-header-content">
                        <p><strong>${bv.tenTacGia}</strong></p>
                        <p> · ${bv.phamVi} · </p>
                        <p>#${bv.chuDe}</p>
                    </div>
                    <p class="thaoLuan-card-action">...</p> 
                </div>
                <h3 class="card-title">${bv.tieuDe}</h3>
                <p class="card-body">${bv.noiDung}</p>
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

    var questionBtn = document.getElementById("question-btn");
    var questionPostBox = document.getElementById("question-post-box")
    questionBtn.onclick = function(){
        questionPostBox.style.display = "block";
    };
    var closeBtn = document.getElementById("close-btn");
    closeBtn.onclick = function(){
        questionPostBox.style.display = "none";
    };

    var submitPost = document.getElementById("submitPost");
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
            camXuc: {},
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
    submitPost.onclick = taoBaiViet;

    if (currentUser.vaiTro == "admin") {
        document.getElementById("admin-link").style.display = "block";
    }
}
