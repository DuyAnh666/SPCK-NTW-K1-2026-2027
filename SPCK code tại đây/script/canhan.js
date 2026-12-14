var khoiTongQuan = document.querySelector(".khoi-tong-quan");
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