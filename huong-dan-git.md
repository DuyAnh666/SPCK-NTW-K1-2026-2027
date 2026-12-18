# HƯỚNG DẪN NHANH CÁC CÂU LỆNH GIT CHO NHÁNH `duy_anh`

> **Repo GitHub:** https://github.com/DuyAnh666/SPCK-NTW-K1-2026-2027  
> **Nhánh của bạn:** `duy_anh` · **Nhánh chung:** `main` · **Nhánh của Đạt:** `q_dat`

---

## 1. Push code lên nhánh `duy_anh` *(dùng hằng ngày)*

```bash
# Kiểm tra xem đang đứng ở nhánh nào và đã sửa những file gì
git status

# Nếu chưa đứng ở duy_anh thì chuyển sang duy_anh
git checkout duy_anh

# Thêm toàn bộ file vừa tạo / vừa sửa
git add .

# Lưu bản ghi (thay nội dung trong ngoặc kép cho đúng việc vừa làm)
git commit -m "Mo ta ngan gon phan vua code"

# Đẩy code lên nhánh duy_anh trên GitHub
git push
```

*(Nếu lần đầu đẩy 1 nhánh mới chưa liên kết với GitHub thì dùng: `git push -u origin duy_anh`).*

---

## 2. Gộp code từ nhánh `duy_anh` lên nhánh `main`

Làm bước này khi phần bạn code đã chạy ổn và muốn chia sẻ cho Đạt lấy về:

```bash
# Bước 1: Đảm bảo đã lưu và push hết code ở nhánh duy_anh trước
git checkout duy_anh
git add .
git commit -m "Hoan thien chuc nang ..."
git push

# Bước 2: Chuyển sang nhánh main và kéo bản mới nhất trên GitHub về
git checkout main
git pull origin main

# Bước 3: Gộp nhánh duy_anh vào main rồi đẩy main lên GitHub
git merge duy_anh
git push origin main

# Bước 4: Quay lại nhánh duy_anh để tiếp tục code (rất quan trọng!)
git checkout duy_anh
```

---

## 3. Lấy code mới nhất từ `main` về nhánh `duy_anh`

Làm bước này khi Đạt báo vừa push code mới lên `main`:

```bash
# Đảm bảo đang đứng ở nhánh duy_anh (và không còn file sửa dở chưa commit)
git checkout duy_anh

# Kéo toàn bộ code mới nhất từ main về gộp vào duy_anh
git pull origin main
```

---

## 4. Các lệnh kiểm tra nhanh hay dùng

| Câu lệnh | Tác dụng |
| --- | --- |
| `git status` | Xem đang ở nhánh nào, có những file nào vừa sửa/thêm/xóa |
| `git branch` | Liệt kê các nhánh trên máy (nhánh có dấu `*` là nhánh hiện tại) |
| `git log --oneline -n 5` | Xem 5 lần commit gần nhất |
| `git checkout duy_anh` | Chuyển về nhánh `duy_anh` |
| `git checkout main` | Chuyển sang nhánh `main` |

---

## 5. Xử lý 2 tình huống hay gặp

### Tình huống A: Lỡ sửa code khi chưa commit mà muốn chuyển nhánh / kéo `main`
Hãy lưu commit trước trên nhánh `duy_anh`:
```bash
git add .
git commit -m "Luu tam code dang lam"
```
rồi mới chạy `git pull origin main` hoặc `git checkout ...`.

### Tình huống B: Bị báo xung đột (`CONFLICT`) khi `git pull` hoặc `git merge`
1. Mở file bị báo đỏ, tìm đoạn có dấu `<<<<<<<`, `=======`, `>>>>>>>`.
2. Giữ lại đoạn code đúng, xóa các dòng đánh dấu `<<<<<<<`, `=======`, `>>>>>>>` rồi lưu file (`Ctrl + S`).
3. Chạy lại 3 lệnh:
   ```bash
   git add .
   git commit -m "Xu ly conflict"
   git push
   ```
