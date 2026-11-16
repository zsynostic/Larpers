# 🎬 KỊCH BẢN DEMO SẢN PHẨM: CHEFGUARD — TỦ LẠNH THÔNG MINH (5 PHÚT)

**Người trình bày:** Hoàng (Presenter & UI Developer)  
**Mục tiêu demo:** Chứng minh hệ thống vận hành mượt mà end-to-end: Quản lý hạn sử dụng thực tế $\rightarrow$ Bảo vệ dị ứng & bệnh nền (SAFE_REFUSAL) $\rightarrow$ Gợi ý giải cứu thực phẩm $\rightarrow$ Trợ lý ngôn ngữ tự nhiên $\rightarrow$ Thống kê chống lãng phí.

---

## ⏱️ TỔNG QUAN THỜI GIAN (5 PHÚT)

| Mốc thời gian | Phân đoạn | Tab / Khu vực thao tác | Điểm nhấn kỹ thuật |
| :--- | :--- | :--- | :--- |
| **0:00 – 0:45** | 1. Mở đầu & Tổng quan Tủ lạnh | Header + Banner + Tab `🥗 Tủ lạnh thông minh` | Công thức tính hạn thực tế ($d_{\text{eff}}$), màu cảnh báo 3 mức |
| **0:45 – 1:45** | 2. Thiết lập Hồ sơ & Chặn an toàn | Tab `👤 Hồ sơ người dùng` $\rightarrow$ `🥗 Tủ lạnh` | Gộp dị ứng gia đình, cảnh báo chéo ngay khi mở tủ |
| **1:45 – 2:45** | 3. Màn chắn `SAFE_REFUSAL` | Tab `🍳 Gợi ý nấu ăn` | Từ chối an toàn có cấu trúc (Lý do + Gợi ý xử lý), không lỗi hệ thống |
| **2:45 – 3:45** | 4. Giải cứu thực phẩm & Nấu ăn | Tab `🍳 Gợi ý nấu ăn` | Xếp hạng ưu tiên món sắp hỏng, tự động trừ tồn kho |
| **3:45 – 4:30** | 5. Trợ lý Ngôn ngữ Tự nhiên (NL) | Sidebar `🤖 Hỏi ChefGuard` | Thêm món & hỏi thực đơn bằng tiếng Việt không dấu/tự nhiên |
| **4:30 – 5:00** | 6. Thống kê & Kết luận | Tab `📊 Thống kê` | Biểu đồ cột theo tuần, tỷ lệ tiết kiệm thực phẩm |

---

## 🎯 CHI TIẾT TỪNG BƯỚC THAO TÁC & LỜI THOẠI

### Bước 1: Mở đầu & Hạn sử dụng thực tế (0:00 – 0:45)
* **Thao tác:** Mở ứng dụng `app_demo.py`, chỉ vào phần **Header**, **3 thẻ chỉ số** trên cùng và **Banner cảnh báo hết hạn**, sau đó đứng ở tab **`🥗 Tủ lạnh thông minh`**.
* **Điểm cần chỉ trên màn hình:**
  * *Sữa tươi* có hạn bao bì còn 2 ngày, nhưng vì **đã mở nắp** và **để sai ngăn** nên hạn thực tế bị rút ngắn xuống mức **🔴 Khẩn cấp**.
  * *Cà rốt* hạn bao bì 6 ngày, nhưng để cạnh trái cây sinh khí Ethylene (chuối/táo) nên bị giảm một nửa hạn thực tế xuống mức **🟡 Cần ăn sớm**.
* **Lời thoại mẫu:**
  > *"Chào thầy/cô và các bạn. Đây là ChefGuard — hệ thống quản lý tủ lạnh thông minh. Khác với các app ghi chú thông thường chỉ nhìn hạn in trên bao bì, ChefGuard tính toán **hạn sử dụng thực tế** dựa trên trạng thái mở nắp, ngăn bảo quản và khí Ethylene. Nhờ đó, hệ thống phát hiện ngay hộp sữa tươi dù còn hạn trên vỏ nhưng thực chất đã ở mức khẩn cấp."*

---

### Bước 2: Khai báo Hồ sơ Gia đình & Cảnh báo Dị ứng (0:45 – 1:45)
* **Thao tác:**
  1. Chuyển sang tab **`👤 Hồ sơ người dùng`**, chọn chế độ **Gia đình**.
  2. Thêm nhanh 1 thành viên: Tên `Bé Minh`, Dị ứng chọn **`Sữa`** (hoặc `Tôm`), Bệnh nền chọn **`Gout`** $\rightarrow$ Bấm **`➕ Thêm thành viên`**.
  3. Quay lại tab **`🥗 Tủ lạnh thông minh`** (hoặc thêm nhanh `Tôm sú` nếu muốn test cảnh báo hải sản).
* **Điểm cần chỉ trên màn hình:**
  * Thẻ đỏ **`⚠️ Sữa`** hiển thị ở vùng *Danh sách dị ứng đang được bảo vệ*.
  * Khi sang tab Tủ lạnh, khung cảnh báo đỏ lập tức báo: *"Trong tủ đang có Sữa tươi (dị ứng Sữa)"*.
* **Lời thoại mẫu:**
  > *"ChefGuard đặt an toàn sức khỏe lên hàng đầu. Khi gia đình có bé nhỏ dị ứng sữa hoặc người lớn bị Gout, hệ thống tự động tổng hợp toàn bộ ràng buộc của cả nhà và quét chéo ngay với nguyên liệu đang nằm trong tủ."*

---

### Bước 3: Kiểm thử Màn chắn An toàn `SAFE_REFUSAL` (1:45 – 2:45)
* **Thao tác:**
  1. Chuyển sang tab **`🍳 Gợi ý nấu ăn`**.
  2. Chọn mục tiêu *Bữa ăn nhanh gọn* (hoặc giả lập tình huống tủ chỉ toàn món gây dị ứng / tủ trống).
  3. Bấm **`✨ Tạo gợi ý món ăn`**.
* **Điểm cần chỉ trên màn hình:**
  * Nếu toàn bộ nguyên liệu khả dụng đều vi phạm dị ứng/bệnh nền hoặc tủ trống, giao diện hiển thị thẻ **`🛡️ CHẶN AN TOÀN · SAFE_REFUSAL`** với 2 phần rõ ràng: **Lý do** và **💡 Gợi ý xử lý** (tuyệt đối không văng lỗi code hay hiện JSON thô).
* **Lời thoại mẫu:**
  > *"Trong trường hợp tủ lạnh không đủ nguyên liệu an toàn hoặc mọi phương án đều chạm ngưỡng dị ứng, ChefGuard kích hoạt cơ chế **SAFE_REFUSAL** — từ chối gợi ý một cách minh bạch, giải thích rõ lý do và hướng dẫn người dùng cách bổ sung nguyên liệu thay vì cố ép ra một công thức nguy hiểm."*

---

### Bước 4: Gợi ý Giải cứu Thực phẩm & Ghi nhận Nấu ăn (2:45 – 3:45)
* **Thao tác:**
  1. Quay lại **`👤 Hồ sơ người dùng`**, xóa tạm dị ứng `Sữa` (hoặc thêm nguyên liệu an toàn như `Trứng gà`, `Cà chua` vào tủ) để mở khóa thực đơn.
  2. Vào tab **`🍳 Gợi ý nấu ăn`** $\rightarrow$ Chọn *Ưu tiên giải cứu đồ sắp hết hạn* $\rightarrow$ Bấm **`✨ Tạo gợi ý món ăn`**.
  3. Chọn món đầu tiên trong danh sách $\rightarrow$ Bấm **`✅ Nấu món này ngay`**.
  4. Tick thử 1–2 bước trong màn hình hướng dẫn nấu $\rightarrow$ Bấm **`⬅️ Xong, quay lại gợi ý món`**.
* **Điểm cần chỉ trên màn hình:**
  * Món ăn hiển thị rõ điểm ưu tiên từ Engine và danh sách **nguyên liệu được giải cứu**.
  * Ngay khi bấm *Nấu món này ngay*, thông báo Toast bật lên và số lượng nguyên liệu trong tab Tủ lạnh tự động được trừ đi.
* **Lời thoại mẫu:**
  > *"Khi có nguyên liệu hợp lệ, thuật toán lập lịch sẽ ưu tiên các món dùng được thực phẩm sắp hết hạn nhất. Chỉ với một nút bấm 'Nấu món này ngay', kho thực phẩm tự động khấu trừ định lượng và chuyển sang hướng dẫn nấu từng bước."*

---

### Bước 5: Tương tác nhanh qua Trợ lý Ngôn ngữ Tự nhiên (3:45 – 4:30)
* **Thao tác:** Nhìn sang thanh bên trái **`🤖 Hỏi ChefGuard`**, gõ câu lệnh tiếng Việt tự nhiên (không dấu cũng được):
  * Lệnh 1: `them 3 qua ca chua han 4 ngay` $\rightarrow$ Bấm **`🚀 Gửi lệnh`**.
  * Lệnh 2: `hom nay an gi` $\rightarrow$ Bấm **`🚀 Gửi lệnh`**.
* **Điểm cần chỉ trên màn hình:**
  * Hệ thống tự bóc tách tên món, số lượng, đơn vị, hạn sử dụng, thêm thẳng vào bảng Tủ lạnh và trả lời ngay trong khung chat.
* **Lời thoại mẫu:**
  > *"Ngoài thao tác bấm nút, người dùng bận tay nội trợ có thể nhập lệnh tự nhiên ở thanh bên trái. Bộ định tuyến ngôn ngữ sẽ tự hiểu ý định thêm đồ hoặc xin thực đơn mà không cần điền form thủ công."*

---

### Bước 6: Báo cáo Chống Lãng Phí & Kết thúc (4:30 – 5:00)
* **Thao tác:**
  1. (Tùy chọn) Vào tab **`🥗 Tủ lạnh thông minh`**, chọn 1 món và bấm **`⚠️ Đánh dấu bỏ hỏng (hết hạn)`** để có cả cột đỏ trên biểu đồ.
  2. Chuyển sang tab **`📊 Thống kê`**.
* **Điểm cần chỉ trên màn hình:**
  * 3 thẻ tổng hợp: **Tổng món đã dùng**, **Tổng món bỏ hỏng**, **Tỷ lệ tiết kiệm (%)**.
  * Biểu đồ cột theo tuần (**T2 – CN**) phân biệt màu xanh (đã dùng) và màu đỏ (bỏ hỏng) cùng bảng nhật ký chi tiết.
* **Lời thoại mẫu:**
  > *"Cuối cùng, mọi hành động nấu ăn hay bỏ hỏng đều được đồng bộ sang tab **Thống kê** theo tuần, giúp gia đình theo dõi trực quan tỷ lệ tiết kiệm thực phẩm. Cảm ơn thầy/cô và các bạn đã lắng nghe!"*

---

## 🛡️ CHECKLIST PHÒNG SỰ CỐ TRƯỚC GIỜ DEMO (20:30 T2 16/11)

- [ ] Đổi tên file chạy chính thức thành `app_demo.py` (nếu đang để tên `app_demo(2)_test.py`).
- [ ] Kiểm tra thanh Sidebar không hiện cảnh báo vàng *"Đang dùng engine dự phòng"* (xác nhận `src/engine.py`, `src/notify.py`, `src/router.py` đã nằm đúng thư mục `src/`).
- [ ] Mở sẵn trình duyệt ở chế độ **Light mode**, zoom 100%, chuẩn bị sẵn dữ liệu mẫu sạch trước khi bước lên thuyết trình.
