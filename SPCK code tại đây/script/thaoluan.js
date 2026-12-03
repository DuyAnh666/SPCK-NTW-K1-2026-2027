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