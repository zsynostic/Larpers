# BÁO CÁO TỔNG KẾT KIỂM THỬ CHỨC NĂNG (QA TESTING)

**Dự án:** ChefGuard — Tủ Lạnh Thông Minh 
**Kho lưu trữ GitHub:** `zsynostic/Larpers`  
**Môi trường kiểm thử:** `https://chefguard.duckdns.org` (Trình duyệt web, chế độ ẩn danh, tỷ lệ thu phóng 100%)  
**Tài liệu đối chiếu:** `kich_ban_demo.md`  
**Người thực hiện:** Trần Ngọc Dũng (`tndung2533-arch`)  
**Ngày hoàn thành:** 17/11/2026  

---

## 1. TỔNG QUAN KẾT QUẢ KIỂM THỬ

Quá trình kiểm thử chức năng đã được thực hiện đầy đủ trên toàn bộ **6 phân hệ / chặng kiểm thử (từ chặng a đến chặng f)**, bao phủ các luồng nghiệp vụ cốt lõi, tính đồng bộ dữ liệu và các tình huống biên.

* **Tổng số lỗi ghi nhận (GitHub Issues):** **9 Issues** (`Open 9` trên repository `zsynostic/Larpers`, kèm đầy đủ ảnh chụp màn hình bằng chứng) — bao gồm **1 Critical**, **5 Major**, **3 Minor**.
* **Tổng số ca kiểm thử đạt chuẩn (Test Pass):** **8 Test Cases** hoạt động ổn định theo đúng thiết kế trong `kich_ban_demo.md`.

### Bảng tổng hợp theo từng chặng kiểm thử

| Chặng | Phân hệ kiểm thử | Kết quả | Tóm tắt tình trạng & Mã Issue liên quan |
| :--- | :--- | :--- | :--- |
| **(a)** | **Tủ lạnh thông minh** (Kho & FEFO) | **Phát hiện 2 lỗi** | Tính toán hạn thực tế, cảnh báo màu sắc, thêm/sửa/xoá hoạt động cơ bản; phát hiện **mâu thuẫn cơ chế chọn ngăn** giữa form Thêm & form Sửa (`#24`) và **trùng 2 thông báo Toast** (`#14`). |
| **(b)** | **Hồ sơ người dùng** (Cá nhân & Gia đình) | **Đạt (PASS)** | Lưu trữ thông tin, gộp danh sách dị ứng gia đình, kích hoạt banner cảnh báo đỏ ở kho và xoá thành viên hoạt động ổn định. |
| **(c)** | **Chatbot ChefGuard** (NLP & Giao diện khung chat) | **Phát hiện 2 lỗi** | Hiểu tốt tiếng Việt có/không dấu, tự động cập nhật kho, xử lý câu mơ hồ/ngoài phạm vi; bị **gợi ý trùng lặp 2 bữa giống hệt nhau** (`#19`) và **không mở lại được khung chat sau khi bấm thu gọn** (`#13`). |
| **(d)** | **Gợi ý nấu ăn & Bộ lọc an toàn** | **Phát hiện 3 lỗi** | **Lỗi nghiêm trọng:** Để lọt nguyên liệu `"Trứng gà"` dù hồ sơ khai báo dị ứng `"Trứng"` (`#20`); **đề xuất trùng món Bữa 1 & Bữa 2** (`#18`) và **không ưu tiên giải cứu Hành lá (còn 1 ngày) ở Bữa 1** (`#21`). |
| **(e)** | **Tích hợp Nấu ăn – Trừ kho – Thống kê** | **Phát hiện 1 lỗi** | Bấm *"Nấu món này ngay"* trừ kho chính xác từng đơn vị, cập nhật thẻ số liệu và nhật ký; trục ngang biểu đồ tuần xếp sai thứ tự (`CN` đứng trước `T2`) (`#22`). |
| **(f)** | **Kiểm thử Regression & Giao diện tổng thể** | **Phát hiện 1 lỗi** | Tải lại trang (F5) khôi phục sạch sẽ 4 món demo ban đầu, không treo session; còn lọt tên biến tiếng Anh `(effective_expiry)` ở mô tả tab Tủ lạnh (`#23`). |

---

## 2. DANH SÁCH LỖI ĐÃ GHI NHẬN TRÊN GITHUB (9 ISSUES)

### Mức độ Critical (1 Issue — Cần xử lý ưu tiên cao nhất trước Demo)

1. **`#20` — `[Critical]` Bộ lọc an toàn để lọt món ăn chứa `"Trứng gà"` dù hồ sơ gia đình đã khai báo dị ứng `"Trứng"`** *(Chặng d)*
   * **Chi tiết:** So khớp chuỗi cứng (`"Trứng"` $\neq$ `"Trứng gà"`), khiến hệ thống vẫn đề xuất *"Trứng chiên hành"* và *"Canh cà chua trứng"* dù tab Tủ lạnh đã bật cảnh báo đỏ dị ứng Trứng.

### Mức độ Major (5 Issues — Ảnh hưởng trực tiếp đến logic & trải nghiệm sử dụng)

2. **`#24` — `[Major]` Mâu thuẫn dữ liệu giữa form "Thêm" (dùng checkbox `"Để đúng ngăn"`) và form "Sửa" (dùng dropdown `"Ngăn để"`), thiếu logic đối chiếu ngăn chuẩn** *(Chặng a)*
   * **Chi tiết:** Form *Thêm thực phẩm* dùng 3 checkbox thủ công (`Đã mở nắp / cắt`, `Để đúng ngăn`, `Để cạnh chuối/táo`), trong khi form *Sửa món* lại thay bằng dropdown `Ngăn để` (`Ngăn mát`, `Ngăn đông`, `Ngăn rau củ`, `Cửa tủ`) và thiếu cơ chế đối chiếu theo danh mục thực phẩm để xác định đúng/sai ngăn.

3. **`#21` — `[Major]` Tab "Gợi ý nấu ăn" không ưu tiên giải cứu Hành lá (còn 1 ngày) ở Bữa 1 và đề xuất trùng lặp món** *(Chặng d)*
   * **Chi tiết:** Bữa 1 và Bữa 2 đều đề xuất trùng một món *"Đậu phụ sốt cà chua"*, đẩy món giải cứu nguyên liệu khẩn cấp nhất là Hành lá (*"Trứng chiên hành"*) xuống Bữa 3.

4. **`#19` — `[Major]` Chatbot "Hỏi ChefGuard" gợi ý trùng lặp 2 bữa giống hệt nhau khi hỏi `"nấu gì hôm nay"`** *(Chặng c)*
   * **Chi tiết:** Chatbot trả về trùng lặp cùng một món ăn cho nhiều bữa thay vì đa dạng hoá thực đơn theo nguyên liệu tồn kho.

5. **`#18` — `[Major]` Tab "Gợi ý nấu ăn" đề xuất trùng lặp cùng một món ăn ở Bữa 1 và Bữa 2** *(Chặng d)*
   * **Chi tiết:** Thuật toán gợi ý thiếu bước khử trùng lặp (deduplication) khi chọn danh sách bữa ăn đề xuất từ cùng tập nguyên liệu.

6. **`#13` — `[Major]` Không thể mở lại khung chat "Hỏi ChefGuard" sau khi bấm thu gọn** *(Chặng c)*
   * **Chi tiết:** Sau khi người dùng bấm nút thu gọn thanh bên trái *Hỏi ChefGuard*, giao diện không hiển thị nút mở rộng lại khiến người dùng mất quyền truy cập Chatbot cho đến khi tải lại trang.

### Mức độ Minor (3 Issues — Cải thiện giao diện & thẩm mỹ)

7. **`#23` — `[Minor]` Giao diện tab "Tủ lạnh thông minh" để lọt tên biến lập trình tiếng Anh `"(effective_expiry)"`** *(Chặng f)*
   * **Chi tiết:** Dòng phụ đề dưới tiêu đề chính hiển thị nguyên tên biến kỹ thuật nội bộ cho người dùng cuối.

8. **`#22` — `[Minor]` Biểu đồ tuần tại tab "Thống kê" sắp xếp nhãn trục ngang sai thứ tự thời gian (`CN` đứng trước `T2`)** *(Chặng e)*
   * **Chi tiết:** Trục hoành sắp xếp theo bảng chữ cái (`CN (22/11) → T2 (16/11) → ... → T7 (21/11)`) thay vì thứ tự thời gian trong tuần từ Thứ Hai đến Chủ Nhật.

9. **`#14` — `[Minor]` Hiển thị trùng lặp 2 thông báo Toast cùng lúc khi thêm hoặc cập nhật thực phẩm** *(Chặng a)*
   * **Chi tiết:** Hệ thống hiển thị đồng thời hai hộp thông báo xác nhận góc trên bên phải mỗi khi người dùng thêm mới hoặc cập nhật món trong tủ lạnh.

---

## 3. DANH SÁCH CA KIỂM THỬ ĐẠT YÊU CẦU (8 TEST PASS)

1. **`[Test Pass 01]`** Khởi tạo dữ liệu mẫu tủ lạnh 4 món và phân loại 3 mức cảnh báo hạn sử dụng thực tế (Đỏ $\le 1$ ngày, Vàng $1\text{–}3$ ngày, Xanh $> 3$ ngày).
2. **`[Test Pass 02]`** Thêm mới thực phẩm vào tủ lạnh và tự động kích hoạt banner cảnh báo đỏ khi trùng danh mục dị ứng.
3. **`[Test Pass 03]`** Chỉnh sửa số lượng/thông tin thực phẩm và xoá thực phẩm khỏi kho.
4. **`[Test Pass 04]`** Thiết lập hồ sơ cá nhân/gia đình, gộp danh sách dị ứng chung và xoá thành viên gia đình.
5. **`[Test Pass 05]`** Chatbot ChefGuard truy vấn tồn kho (*"trong tu con gi"*) và thực thi lệnh thêm thực phẩm qua ngôn ngữ tự nhiên (*"thêm 2 quả cà chua hạn 5 ngày"*).
6. **`[Test Pass 06]`** Chatbot ChefGuard xử lý an toàn các câu lệnh mơ hồ (*"doi qua an gi cung duoc"*) và từ chối lịch sự câu hỏi ngoài phạm vi (*"thời tiết hôm nay thế nào"*).
7. **`[Test Pass 07]`** Luồng *"Nấu món này ngay"* tự động trừ đúng định lượng nguyên liệu trong tủ lạnh và cập nhật chỉ số, biểu đồ, nhật ký tại tab **Thống kê**.
8. **`[Test Pass 08]`** Kiểm thử hồi quy (Regression): Tải lại trang (F5) khôi phục sạch sẽ trạng thái 4 món demo ban đầu, không xảy ra lỗi treo session.

---

## 4. KẾT LUẬN & KHUYẾN NGHỊ TRƯỚC NGÀY DEMO

* **Đánh giá chung:** Các luồng nghiệp vụ nền tảng của *ChefGuard* (quản lý kho FEFO, tự động trừ nguyên liệu khi nấu, cập nhật thống kê và xử lý ngôn ngữ tự nhiên cơ bản) hoạt động ổn định, bám sát `kich_ban_demo.md`.
* **Khuyến nghị hành động:** Đội ngũ phát triển cần ưu tiên khắc phục ngay **lỗi Critical `#20` (lọt dị ứng `Trứng gà`)**, các **lỗi Major `#18`, `#19`, `#21` (trùng món & thứ tự giải cứu FEFO)** và **lỗi đồng bộ ngăn bảo quản `#24`** trước buổi trình diễn chính thức để đảm bảo tính chính xác và an toàn tuyệt đối.