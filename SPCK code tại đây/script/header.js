var dataCurrentUser = localStorage.getItem("currentUser");
var currentUser = null;
if (dataCurrentUser !== null && dataCurrentUser !== "" && dataCurrentUser !== "undefined") {
    currentUser = JSON.parse(dataCurrentUser);
}

var loginBtn = document.getElementById("login-btn");
var userBox = document.getElementById("user");
var nameUser = document.getElementById("name-user");
var adminLink = document.getElementById("admin-link");

if (currentUser === null) {
    if (loginBtn !== null) {
        loginBtn.onclick = function () {
            window.location = "login.html";
        };
    }
} else {
    if (loginBtn !== null) {
        loginBtn.style.display = "none";
    }
    if (userBox !== null) {
        userBox.style.display = "block";
    }
    if (nameUser !== null) {
        nameUser.textContent = currentUser.hoTen;
        nameUser.onclick = function () {
            var menuUser = document.getElementById("user-content");
            if (menuUser.style.display === "block") {
                menuUser.style.display = "none";
            } else {
                menuUser.style.display = "block";
            }
        };
    }

    var logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn !== null) {
        logoutBtn.onclick = function () {
            localStorage.removeItem("currentUser");
            window.location = "index.html";
        };
    }

    if (adminLink !== null && currentUser.vaiTro === "admin") {
        adminLink.style.display = "block";
    }

    // Xử lý menu Hồ sơ (Đổi tên đăng nhập, Đổi họ tên hiển thị, Đổi mật khẩu)
    var profileBtn = document.querySelector(".profile > input");
    var preProfile = document.querySelector(".pre-profile");
    if (profileBtn !== null && preProfile !== null) {
        profileBtn.onclick = function () {
            if (preProfile.style.display === "block") {
                preProfile.style.display = "none";
            } else {
                preProfile.style.display = "block";
            }
        };
    }

    var linkTenDN = document.getElementById("change-tenDN");
    var boxTenDN = document.querySelector(".change-tenDN");
    var linkHoTen = document.getElementById("change-hoTen");
    var boxHoTen = document.querySelector(".change-hoTen");
    var linkMatKhau = document.getElementById("change-matKhau");
    var boxMatKhau = document.querySelector(".change-matKhau");

    if (linkTenDN !== null && boxTenDN !== null) {
        linkTenDN.onclick = function (e) {
            e.preventDefault();
            if (boxTenDN.style.display === "block") {
                boxTenDN.style.display = "none";
            } else {
                boxTenDN.style.display = "block";
            }
            if (boxHoTen !== null) boxHoTen.style.display = "none";
            if (boxMatKhau !== null) boxMatKhau.style.display = "none";
        };
    }

    if (linkHoTen !== null && boxHoTen !== null) {
        linkHoTen.onclick = function (e) {
            e.preventDefault();
            if (boxHoTen.style.display === "block") {
                boxHoTen.style.display = "none";
            } else {
                boxHoTen.style.display = "block";
            }
            if (boxTenDN !== null) boxTenDN.style.display = "none";
            if (boxMatKhau !== null) boxMatKhau.style.display = "none";
        };
    }

    if (linkMatKhau !== null && boxMatKhau !== null) {
        linkMatKhau.onclick = function (e) {
            e.preventDefault();
            if (boxMatKhau.style.display === "block") {
                boxMatKhau.style.display = "none";
            } else {
                boxMatKhau.style.display = "block";
            }
            if (boxTenDN !== null) boxTenDN.style.display = "none";
            if (boxHoTen !== null) boxHoTen.style.display = "none";
        };
    }

    var btnAcceptTenDN = document.getElementById("accept-change-tenDN");
    if (btnAcceptTenDN !== null) {
        btnAcceptTenDN.onclick = function () {
            var inputsTenDN = boxTenDN.querySelectorAll("input");
            var cu = inputsTenDN[0].value.trim();
            var moi = inputsTenDN[1].value.trim();

            if (cu === "" || moi === "") {
                alert("Vui lòng nhập đầy đủ tên đăng nhập cũ và mới!");
                return;
            }
            if (cu !== currentUser.tenDN) {
                alert("Tên đăng nhập cũ không đúng!");
                return;
            }

            var dsTaiKhoan = JSON.parse(localStorage.getItem("dsTaiKhoan"));
            for (var i = 0; i < dsTaiKhoan.length; i++) {
                if (dsTaiKhoan[i].tenDN === moi) {
                    alert("Tên đăng nhập mới đã tồn tại!");
                    return;
                }
            }

            for (var i = 0; i < dsTaiKhoan.length; i++) {
                if (dsTaiKhoan[i].tenDN === cu) {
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
    }

    var btnAcceptHoTen = document.getElementById("accept-change-hoTen");
    if (btnAcceptHoTen !== null) {
        btnAcceptHoTen.onclick = function () {
            var hoTenMoi = boxHoTen.querySelector("input").value.trim();
            if (hoTenMoi === "") {
                alert("Vui lòng nhập họ tên mới!");
                return;
            }

            var dsTaiKhoan = JSON.parse(localStorage.getItem("dsTaiKhoan"));
            for (var i = 0; i < dsTaiKhoan.length; i++) {
                if (dsTaiKhoan[i].tenDN === currentUser.tenDN) {
                    dsTaiKhoan[i].hoTen = hoTenMoi;
                    currentUser = dsTaiKhoan[i];
                    break;
                }
            }
            localStorage.setItem("dsTaiKhoan", JSON.stringify(dsTaiKhoan));
            localStorage.setItem("currentUser", JSON.stringify(currentUser));

            if (nameUser !== null) {
                nameUser.textContent = currentUser.hoTen;
            }
            boxHoTen.querySelector("input").value = "";
            boxHoTen.style.display = "none";
            alert("Đổi họ tên hiển thị thành công!");
        };
    }

    var btnAcceptMatKhau = document.getElementById("accept-change-matKhau");
    if (btnAcceptMatKhau !== null) {
        btnAcceptMatKhau.onclick = function () {
            var inputsMK = boxMatKhau.querySelectorAll("input");
            var mkCu = inputsMK[0].value;
            var mkMoi = inputsMK[1].value;
            var mkXacNhan = inputsMK[2].value;

            if (mkCu === "" || mkMoi === "" || mkXacNhan === "") {
                alert("Vui lòng nhập đầy đủ thông tin mật khẩu!");
                return;
            }
            if (mkCu !== currentUser.matKhau) {
                alert("Mật khẩu cũ không đúng!");
                return;
            }
            if (mkMoi !== mkXacNhan) {
                alert("Mật khẩu xác nhận không khớp!");
                return;
            }

            var dsTaiKhoan = JSON.parse(localStorage.getItem("dsTaiKhoan"));
            for (var i = 0; i < dsTaiKhoan.length; i++) {
                if (dsTaiKhoan[i].tenDN === currentUser.tenDN) {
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
    }
}
