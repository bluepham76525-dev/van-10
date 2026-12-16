# VĂN HỌC SỐNG 10 – AI & 3D

**Mô hình:** *Văn học sống – Từ trang sách đến không gian số*  
**Thông điệp:** *Giữ chiều sâu văn học – Phát huy sức mạnh công nghệ*  
**Đơn vị:** Trường THPT Nguyễn Văn Linh, Phường Hòa Hiệp, tỉnh Đắk Lắk  
**Năm học:** 2026–2027 • **Quy mô:** 176 học sinh thuộc 4 lớp (`10A8`: 40, `10A10`: 48, `10A12`: 44, `10A13`: 44)

## Tính năng cốt lõi (12 không gian học tập tự nhiên)
1. **Trang chủ (Thư viện 3D):** Cuốn sách khổng lồ có trang lật, Người dẫn chuyện 3D có lời chào tiếng Việt, 5 cánh cổng phát sáng dẫn tới 5 bài học SGK, chế độ 2D nhẹ dự phòng.
2. **Thư viện bài học:** Đầy đủ 5 bài SGK Ngữ văn 10 Tập 1 (18 văn bản gồm cả Thực hành đọc), sơ đồ tư duy, Ôn tập Học kì I và Xưởng Infographic A3 → Số có xác nhận kiểm chứng.
3. **Không gian văn học 3D:** 4 không gian trọng điểm (*Cảnh cho chữ*, *Phiên tòa Minh ti*, *Sử thi Đăm Săn*, *Xuý Vân giả dại*) và 10 không gian mở rộng với điểm tương tác, góc quay đa chiều và chế độ đồ họa linh hoạt.
4. **Gặp gỡ nhân vật (12 nhân vật AI 3D):** Xoay 360°, 11 trạng thái hoạt ảnh, đồng bộ khẩu hình, xuất tệp `.glb` thật, 180 câu hỏi gợi ý, đối thoại Gemini RAG tách rõ 3 phần (Căn cứ SGK / Suy luận văn học / Lời thoại nhập vai), tổng hợp giọng nói tiếng Việt và kiểm chứng SGK.
5. **Nhật kí đọc sách:** Chụp ảnh trang viết tay, ghi chi tiết ấn tượng, ngôn từ, cảm nhận, 2 câu hỏi thảo luận và duyệt bài từ giáo viên.
6. **Xưởng viết sáng tạo 6 bước (4 Không – 3 Bắt buộc):** Lập dàn ý → Tải ảnh bản nháp V1 viết tay & che PII → OCR chữ viết tay tiếng Việt → Phản hồi AI 4 chiều không viết bài hộ → Nhật kí tiếp nhận/phản biện → Tự sửa V2 → So sánh 4 cột & Nộp giáo viên.
7. **Thực hành tiếng Việt:** 4 chuyên đề SGK (Từ Hán Việt, Lỗi dùng từ & trật tự từ, Mạch lạc & liên kết, Trích dẫn – cước chú – dấu tỉnh lược).
8. **Diễn đàn văn học:** 8 hình thức tổ chức Nói – Nghe, bình chọn Trước/Sau tranh biện, thu giọng nói tiếng Việt và góp ý độ rõ ràng lời nói.
9. **Thử thách kiến thức:** 25 trò chơi tương tác rút từ ngân hàng **250 câu hỏi SGK không trùng lặp** kèm giải thích và trang sách.
10. **Hồ sơ học tập:** Đồng bộ toàn bộ minh chứng cá nhân, biểu đồ 5 bài và Phiếu khảo sát 12 câu Likert Đầu/Cuối kì.
11. **Góc văn hóa Đắk Lắk:** 6 chuyên đề gắn Bài 4–5 với mô hình 3D xoay 360° (Nhà dài Ê-đê, Chiêng đồng, Thổ cẩm, Quạt chèo, Trống tuồng, Nhà thủy đình), tách bạch rõ sử thi và đời thực.
12. **Quản trị giáo viên:** Quản lí 176 mã học sinh + nhập CSV + mã kích hoạt lớp (`NVL2026`), 7 chỉ số SKKN, chế độ DEMO tách biệt hoàn toàn, chấm bài viết/nhật kí, bảng điểm kiểm tra giấy 3 giai đoạn và xuất hồ sơ minh chứng (CSV/Excel, PDF, ZIP).

## Cài đặt & Khởi chạy
```bash
npm install
npm run dev
```
- Cấu hình biến môi trường trong `.env` theo mẫu `.env.example` (`GEMINI_API_KEY`, `ADMIN_PASSWORD`, `SESSION_SECRET`).
- Nếu chưa thiết lập `ADMIN_PASSWORD`, lần đầu mở cổng đăng nhập sẽ hiển thị tab **Thiết lập GV** để đặt mật khẩu quản trị `admin` an toàn (lưu dạng băm `scrypt` trong cơ sở dữ liệu SQLite `./data/vanhocsong10.sqlite`).
