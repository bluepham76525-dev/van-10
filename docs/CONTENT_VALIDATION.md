# BÁO CÁO KIỂM CHỨNG HỌC LIỆU (CONTENT_VALIDATION.md)

## 1. Kết quả kiểm tra tính đầy đủ & không trùng lặp
- **Chương trình mục tiêu:** Ngữ văn 10 Tập 1 – Chương trình GDPT 2018 (5 bài học + Ôn tập Học kì I).
- **Tổng số văn bản bao phủ:** 18 văn bản (bao gồm đầy đủ văn bản đọc chính và các bài Thực hành đọc: *Tê-dê*, *Cánh đồng*, *Thế giới mạng và tôi*, *Ra-ma buộc tội*, *Hồn thiêng đưa đường*).
- **Ngân hàng câu hỏi:** Đủ **250 câu hỏi độc lập** (50 câu/bài × 5 bài), mỗi câu có `id` duy nhất (`U1-Q001`..`U5-Q050`), phân mức Nhận biết / Thông hiểu / Vận dụng / Vận dụng cao, có dẫn chiếu trang SGK và lời giải thích chuẩn.
- **Trò chơi văn học:** **25 trò chơi** (5 trò chơi/bài), mỗi trò chơi lấy 1 lát cắt 10 câu hỏi riêng biệt (`offset = 0, 10, 20, 30, 40`) bảo đảm không trùng lặp giữa các trò chơi trong cùng một bài.
- **Thực hành tiếng Việt:** Đủ 4 nhóm kiến thức SGK (Từ Hán Việt; Lỗi dùng từ & trật tự từ; Lỗi mạch lạc & liên kết; Trích dẫn, cước chú & dấu tỉnh lược).
- **Nhân vật AI 3D:** Đủ **12 nhân vật AI chính** × 15 câu hỏi gợi ý = **180 câu hỏi gợi ý**, tách biệt hoàn toàn với 8 nhân vật phụ và Người dẫn chuyện thư viện.

## 2. Kiểm chứng đạo đức học thuật & an toàn AI
- **Nhãn bắt buộc:** Tất cả màn hình nhân vật AI đều hiển thị cố định `"Nhân vật mô phỏng bằng AI phục vụ học tập"`.
- **Tách 3 phần câu trả lời AI:** (1) Căn cứ SGK, (2) Giải thích / Suy luận văn học, (3) Lời thoại nhập vai sáng tạo + Câu hỏi gợi mở.
- **Nguyên tắc 4 Không – 3 Bắt buộc:** Máy chủ (`server.ts`) kiểm tra bắt buộc trước khi cho phép nhận phản hồi AI 4 chiều và trước khi nộp bản V2 (phải có xác nhận V1 viết tay, tối thiểu 1 mục Nhật kí tiếp nhận/phản biện, và văn bản V2 tự sửa).
- **Tách biệt Sử thi & Đời thực:** Trong cả Không gian 3D Đăm Săn lẫn Góc văn hóa Đắk Lắk đều ghi rõ Rừng Sáp Đen, nhà Nữ Thần Mặt Trời là không gian sử thi hư cấu, không đồng nhất với địa danh thực tại Đắk Lắk.
- **Trung thực số liệu SKKN:** Bảng điều khiển giáo viên hiển thị 100% dữ liệu thật từ SQLite (`data/vanhocsong10.sqlite`). Chế độ xem thử **DEMO** được tách biệt bằng nút bật/tắt riêng kèm cảnh báo rõ ràng.

## 3. Ghi chú về tệp nguồn chưa đính kèm
- Ba tệp nguồn `.docx` và `.pdf` chưa có sẵn trong thư mục dự án tại thời điểm biên soạn. Mọi số trang trong `SOURCE_MAP.md` được dẫn chiếu theo bản in chuẩn SGK Ngữ văn 10 Tập 1 (Kết nối tri thức với cuộc sống) để giáo viên dễ dàng đối chiếu và cập nhật thêm khi cần.
