# Kịch bản demo: Ứng dụng gợi ý món ăn từ nguyên liệu có sẵn

> Ngày demo giả định: **24/10/2026**. Cả 4 kịch bản dùng chung một bộ dữ liệu mẫu (gia đình chị Lan).

## Dữ liệu mẫu

### Người dùng

| Tên | Tuổi | Cân nặng | Tình trạng |
|---|---|---|---|
| Chị Lan | 45 | 62 kg | Tiểu đường tuýp 2 |
| Bé Minh | 10 | 35 kg | Dị ứng đậu phộng |
| Anh Hào  | 48 | 75 kg | Không có |

### Kho nguyên liệu

| Nguyên liệu | Số lượng | Hạn dùng | Ghi chú |
|---|---|---|---|
| Thịt ba chỉ | 500 g | 25/10/2026 | Sắp hết hạn, giá cao |
| Cá hồi | 300 g | 26/10/2026 | Sắp hết hạn, giá cao |
| Đậu phộng | 200 g | 15/01/2027 | Dị ứng, vào danh sách cảnh báo |
| Đường | 1 kg | 01/2028 | Hạn chế do tiểu đường |
| Sữa tươi | 1 hộp | 20/10/2026 | **Đã quá hạn**, vào danh sách nguy hiểm |
| Cà chua, trứng, hành, gạo | Tùy ý | Còn lâu | Nguyên liệu nền |

---

## Kịch bản 1: Thiết lập gia đình và tủ lạnh

**Mục tiêu:** quản lý người dùng, nguyên liệu, OCR, autocorrect, cảnh báo.

**Nhân vật:** gia đình chị Lan vừa cài app.

1. **Thêm người dùng:** tạo chị Lan (tiểu đường tuýp 2, 62 kg, đang đi làm), bé Minh (dị ứng đậu phộng) và anh Nam. Mở danh sách để cho thấy nhiều người dùng cùng tồn tại.
2. **Sửa và xóa:** sửa cân nặng chị Lan, tạo thêm một hồ sơ "Test" rồi xóa để chứng minh dữ liệu dễ chỉnh sửa.
3. **Nhập nguyên liệu thủ công:** gõ sai "thit ba chi" hoặc "ca hoi" để **autocorrect** gợi ý sửa thành "Thịt ba chỉ", "Cá hồi". Chỉ điền các trường cần thiết (có món nhập đủ tên, cân nặng, hạn, hãng, giá; có món chỉ nhập tên và cân nặng).
4. **OCR hạn dùng:** chụp bao bì hộp sữa, app điền sẵn hạn dùng, người dùng xác nhận trước khi lưu.
5. **OCR hóa đơn:** chụp một hóa đơn siêu thị, app điền cùng lúc nhiều nguyên liệu kèm giá. Chỉnh một ô bị đọc sai để thể hiện bước xác nhận.
6. **Nguyên liệu không có hạn dùng:** thêm "Gạo" hoặc "Nước mắm" không nhập hạn. App ước tính hạn dùng và hiện cảnh báo "hạn ước tính".
7. **Danh sách cảnh báo tự động:**
   - Đậu phộng chuyển vào danh sách cảnh báo vĩnh viễn (vì bé Minh dị ứng).
   - Đường chuyển tạm thời (vì chị Lan tiểu đường).
   - Sữa quá hạn chuyển vào danh sách nguy hiểm.
8. **Tắt tính năng tự chuyển:** vào cài đặt tắt thử để cho thấy người dùng kiểm soát được, rồi bật lại.

---

## Kịch bản 2: Bữa tối cả nhà (main)

**Mục tiêu:** gợi ý AI, lọc nguyên liệu và sức khỏe, nhiều người ăn chung, hướng dẫn nấu, trừ nguyên liệu đã nấu.

**Tình huống:** tối thứ Bảy, cả 3 người ăn chung, tủ lạnh có thịt ba chỉ và cá hồi sắp hết hạn.

1. Chọn **"3 người ăn chung"** (món chung cho cả nhà).
2. Chọn **Random Meals → gợi ý dựa trên thông tin người dùng và nguyên liệu sẵn có**.
3. App kiểm tra sức khỏe, loại đậu phộng, hạn chế đường, loại sữa quá hạn, rồi **ưu tiên thịt ba chỉ và cá hồi** (sắp hết hạn, giá cao).
4. AI trả về **3 món** dưới dạng JSON được giải mã thành 3 thẻ lựa chọn.
5. Bấm **bỏ qua cả 3**, app gợi ý lại 3 món mới.
6. Chọn một món (ví dụ cá hồi áp chảo sốt chanh). Xem **hướng dẫn nấu** và danh sách nguyên liệu. Nguyên liệu thiếu dữ liệu được AI bổ sung từ nguồn uy tín.
7. App hiện **danh sách nguyên liệu còn thiếu cần mua** (chanh, bơ).
8. Gợi ý thêm **đồ uống** đi kèm (ví dụ nước chanh không đường, phù hợp tiểu đường).
9. Bấm **xác nhận đã nấu**, nguyên liệu bị trừ khỏi kho (cá hồi từ 300 g còn 100 g).
10. Đánh giá **thích**, món vào Favored List kèm công thức và nguyên liệu.

---

## Kịch bản 3: Mỗi người một nhu cầu

**Mục tiêu:** một người ăn, 5 chế độ con, Eaten Meals, danh sách món đã ăn, món không thích.

**Tình huống:** chị Lan ăn trưa một mình hai ngày sau.

1. Chọn **"1 người"**, chọn chị Lan.
2. Mở **Random Meals** và thử lần lượt các chế độ con:
   - *Ngẫu nhiên thuần:* chỉ cho biết cần mua gì.
   - *Theo thông tin người dùng:* cần mua gì và hợp sức khỏe.
   - *Theo nguyên liệu sẵn có:* không cần mua.
   - *Theo nhu cầu hiện tại:* gõ "ăn nhẹ, ít đường, tận dụng cá hồi còn lại".
3. Cho thấy **món cá hồi hôm kia không xuất hiện** vì đang nằm trong danh sách món đã ăn 2-3 ngày. Sau đó chọn tay chính món này để chứng minh người dùng có thể ghi đè.
4. Chuyển sang **Eaten Meals**: gợi ý lại từ các món đã ăn trong 3-4 ngày qua. Dùng nút **thêm món đã ăn ngoài app** (ví dụ "phở bò hôm qua ăn ở quán") để dữ liệu đủ.
5. Một món gợi ý không hợp, bấm **không thích**. Món này vào danh sách ẩn và tỉ lệ được gợi ý lại thấp đi rõ rệt.
6. Chọn món cuối, nấu và trừ kho.

---

## Kịch bản 4: Kế hoạch ăn một tuần

**Mục tiêu:** lịch ăn tự động và thủ công, lịch sử, vòng đời cảnh báo, xóa dữ liệu, đồ uống độc lập.

**Tình huống:** chị Lan muốn ăn kiêng đường trong một tuần.

1. **Lịch tự động:** chọn 1 tuần, người ăn chị Lan, chế độ theo thông tin người dùng và nguyên liệu sẵn có. App tạo lịch 7 ngày không trùng món trong 2-3 ngày liền nhau.
2. **Lịch thủ công:** đổi tay bữa tối thứ Tư sang một món khác (cho thấy lịch tự động vẫn chỉnh được).
3. **Tích hoàn thành trên lịch:** tick bữa sáng ngày đầu, nguyên liệu của bữa đó tự trừ khỏi kho.
4. **Danh sách cần mua cả tuần:** tổng hợp nguyên liệu còn thiếu.
5. **Đồ uống độc lập:** thêm gợi ý một thức uống không đường như một mục riêng.
6. **Giả lập thời gian trôi qua:** chỉnh ngày hệ thống sang vài ngày sau để cho thấy đường (cảnh báo tạm thời) quay lại danh sách thường, còn đậu phộng vẫn ở lại danh sách cảnh báo. Đồng thời một nguyên liệu vừa hết hạn tự chuyển vào danh sách nguy hiểm.
7. **Xem lịch sử:** mở Meals history, hiển thị ngày giờ, tênadawd món, nguyên liệu, hướng dẫn nấu, ai ăn và chế độ gợi ý đã dùng.
8. **Xóa dữ liệu:** xóa một nguyên liệu và một hồ sơ người dùng, kiểm tra không còn xuất hiện trong gợi ý.

---

## Bảng đối chiếu chức năng 

| Chức năng | KB1 | KB2 | KB3 | KB4 |
|---|:-:|:-:|:-:|:-:|
| Thêm/sửa/xóa người dùng | ✓ | | | ✓ |
| Thêm/xóa nguyên liệu, trường tùy chọn | ✓ | | | ✓ |
| Autocorrect | ✓ | | | |
| OCR hạn dùng, hóa đơn | ✓ | | | |
| Ước tính hạn dùng + cảnh báo | ✓ | | | |
| Danh sách cảnh báo/nguy hiểm, bật tắt | ✓ | | | ✓ |
| Tích hợp AI, 3 món, bỏ qua và lặp lại | | ✓ | ✓ | |
| Lọc theo sức khỏe | | ✓ | ✓ | ✓ |
| Ưu tiên sắp hết hạn, đắt tiền | | ✓ | | |
| Nhiều người ăn chung | | ✓ | | |
| Một người ăn | | | ✓ | |
| Random và Eaten Meals + 5 chế độ con | | ✓ | ✓ | |
| Danh sách món đã ăn 2-3 ngày | | | ✓ | |
| Hướng dẫn nấu, nguyên liệu thiếu | | ✓ | | |
| Trừ nguyên liệu sau khi nấu | | ✓ | ✓ | ✓ |
| Lịch ăn tự động/thủ công | | | | ✓ |
| Thích/không thích, Favored List | | ✓ | ✓ | |
| Lịch sử món ăn | | ✓ | | ✓ |
| Đồ uống | | ✓ | | ✓ |
