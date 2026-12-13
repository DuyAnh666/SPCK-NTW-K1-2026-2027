# LEARNING2NE1 – DEMO SẢN PHẨM CUỐI KỲ LẬP TRÌNH MẠNG

Mở `index.html` để xem giao diện. Tương đương có file `Learning2ne1_DEMO_MO_TRUC_TIEP.html` chạy độc lập, không cần cài thư viện.

## Tài khoản demo
- Admin: `admin` / `admin123`
- User 1: `minh` / `123456`
- User 2: `lan` / `123456`
- Khách: không cần đăng nhập.

## Chức năng
- Đăng ký, đăng nhập (kèm validate form), biến tạm `A` (gồm `maNguoiDung`, `vaiTro`), xác thực quyền, đăng xuất; tài khoản ở trạng thái `0` (bình thường) / `1` (bị Admin khóa).
- Khách chỉ xem bài viết/tài liệu Public đã duyệt. User xem bài phù hợp Public/Friends/Only Me.
- Đăng bài, sửa bài, đổi phạm vi, xóa bài; nội dung mới/sửa cần Admin duyệt.
- Like/Dislike: nhấn lần nữa để hủy; đổi từ Like sang Dislike và ngược lại.
- Bình luận 2 cấp (bình luận gốc & trả lời), đính kèm ảnh/video, xóa mềm bình luận giữ nguyên câu trả lời con.
- Tìm bạn, gửi lời mời, chấp nhận/từ chối, hủy kết bạn.
- Tìm kiếm/lọc, tài liệu, lưu nội dung, hồ sơ, bảng thống kê chủ đề (`<table>`).
- Admin duyệt/yêu cầu sửa/loại bỏ bài viết/tài liệu, xử lý báo cáo, khóa/mở tài khoản.

## Kịch bản nhanh
1. Đăng nhập `minh`; tạo bài Public. Bài ở trạng thái chờ duyệt; xem trong trang Cá nhân.
2. Đăng xuất, đăng nhập `admin`; mở Quản trị và duyệt bài.
3. Đăng xuất để chuyển sang Khách; xem bài vừa duyệt.
4. Đăng nhập `lan`; thử Like hai lần, bình luận rồi xóa.
5. Admin có thể khóa tài khoản User; đăng nhập bị từ chối đến khi mở lại.

## Phạm vi bản DEMO
Website dùng HTML/CSS/JavaScript thuần. Dữ liệu và mật khẩu demo lưu trong localStorage của **trình duyệt hiện tại**; biến `A` giữ người đang đăng nhập trong thời gian chạy. Đây là mô phỏng phục vụ xem và chấm logic, **không phải giải pháp xác thực an toàn hoặc đa máy**. Đừng sử dụng mật khẩu thật. Nếu mở trực tiếp file HTML mà trình duyệt chặn lưu trữ cục bộ, hãy mở bằng Live Server trong VS Code hoặc chạy `python -m http.server 8000` trong thư mục và truy cập `http://localhost:8000`.
