# LEARNING2NE1 – DEMO SẢN PHẨM CUỐI KỲ LẬP TRÌNH MẠNG

Mở `index.html` để xem giao diện. Tương đương có file `Learning2ne1_DEMO_MO_TRUC_TIEP.html` chạy độc lập, không cần cài thư viện.

## Tài khoản demo
- Admin: `admin` / `admin123` (email `admin@demo.local`)
- User 1: `minh` / `123456` (email `minh@demo.local`)
- User 2: `lan` / `123456` (email `lan@demo.local`)
- Khách: không cần đăng nhập.

## Chức năng
- Đăng ký, đăng nhập, biến tạm `A` (gồm `maNguoiDung`, `vaiTro`), đăng xuất; tài khoản ở trạng thái 0/1/2.
- Khách chỉ xem bài viết/tài liệu Public đã duyệt. User xem bài phù hợp Public/Friends/Only Me.
- Đăng bài, sửa bài, đổi phạm vi, xóa bài; nội dung mới/sửa cần Admin duyệt.
- Like/Dislike: nhấn lần nữa để hủy; đổi từ Like sang Dislike và ngược lại.
- Bình luận, trả lời, sửa, xóa bình luận; giữ chuỗi trả lời bên dưới bình luận đã xóa.
- Tìm bạn, gửi lời mời, chấp nhận/từ chối, hủy kết bạn.
- Tìm kiếm/lọc, tài liệu, lưu nội dung, hồ sơ, các thống kê.
- Admin duyệt/yêu cầu sửa/loại bỏ bài viết/tài liệu, xử lý báo cáo, khóa/mở tài khoản.

## Kịch bản nhanh
1. Đăng nhập `minh`; tạo bài Public. Bài ở trạng thái chờ duyệt; xem trong trang Cá nhân.
2. Đăng xuất, đăng nhập `admin`; mở Quản trị và duyệt bài.
3. Đăng xuất để chuyển sang Khách; xem bài vừa duyệt.
4. Đăng nhập `lan`; thử Like hai lần, bình luận rồi xóa.
5. Admin có thể khóa tài khoản User; đăng nhập bị từ chối đến khi mở lại.

## Phạm vi bản DEMO
Website dùng HTML/CSS/JavaScript thuần. Dữ liệu và mật khẩu demo lưu trong localStorage của **trình duyệt hiện tại**; biến `A` giữ người đang đăng nhập trong thời gian chạy. Đây là mô phỏng phục vụ xem và chấm logic, **không phải giải pháp xác thực an toàn hoặc đa máy**. Đừng sử dụng mật khẩu thật. Nếu mở trực tiếp file HTML mà trình duyệt chặn lưu trữ cục bộ, hãy mở bằng Live Server trong VS Code hoặc chạy `python -m http.server 8000` trong thư mục và truy cập `http://localhost:8000`.
