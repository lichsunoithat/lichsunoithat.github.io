# lichsunoithat.github.io
Lịch Sử Nội Thất — thư viện tiếng Việt về vật liệu, kỹ thuật chế tác và lịch sử thiết kế.

## Cập nhật nội dung

Website xây dựng bằng Eleventy và Pagefind. Chạy `npm ci` rồi `npm run build`.
GitHub Actions dựng lại nội dung và chỉ mục khi cập nhật nhánh `main`.

Mỗi bài là một bản ghi trong `content/articles/`. Soạn phần `body` bằng Markdown
trong Pages CMS hoặc trong JSON. Tiêu đề bài là H1 và được sinh tự động. Dùng
`##` và `###` cho mục lục, `![Mô tả ảnh](/assets/images/ten-anh.webp)` để chèn ảnh.

- Giữ nguyên `section` và `slug` của bài đã xuất bản.
- `periods` là mảng ID niên biểu từ `src/_data/periods.js`. Các trường tùy chọn
  `styles`, `regions`, `materials` là mảng nhãn tiếng Việt hoặc tên trường phái.
- `caption` chứa `title`, `creator`, `year`, `location`, `source` cho ảnh bìa
  có hồ sơ tư liệu. Để trống trường chưa xác minh trong hồ sơ nguồn.
- `beforeAfter` gồm `label`, `before` và `after`. Mỗi ảnh có `src`, `alt`.
  Chọn hai ảnh cùng góc nhìn, cùng tỷ lệ và nêu nguồn trong bài.
- Dùng ảnh WebP và cung cấp alt mô tả phần thông tin ảnh thể hiện. Khuyến nghị
  1200×900 cho ảnh bối cảnh 4:3, 1200×675 cho ảnh 16:9, hoặc 900×1200 cho ảnh
  chi tiết 3:4. Với ảnh tư liệu, giữ bản lớn để mở lightbox. Thêm biến thể nhỏ
  và khai báo kích thước thực trong `localImages` của `eleventy.config.cjs`.
- Kiểm tra bài mới ở trang chuyên mục, tìm theo tiêu đề và thử bộ lọc liên quan.

## Design system

Token màu và thành phần nằm trong `src/assets/site.css`. Dùng Playfair Display
cho tiêu đề và Lexend 16px / 1.65 cho nội dung. Nền giấy `#FDFBF7`, nền khối
`#F4EEE4`, chữ `#2C3437`, chữ phụ `#535953`, trạng thái nhấn `#785037`,
đồng cổ `#9A7B56` cho đường viền. Thành phần gồm nút, thẻ bài, niên biểu,
hộp tìm kiếm, bộ lọc, bảng, mục lục và lightbox. Các mẫu được dùng trực tiếp
ở trang chủ, trang tra cứu, trang so sánh và trang bài viết.
