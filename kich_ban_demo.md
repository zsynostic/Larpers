# Kịch bản Demo 5 phút — Tủ Lạnh Thông Minh

> Kịch bản trình diễn dành cho bản demo Streamlit (`app_fixed.py`).
> Dữ liệu demo khớp Slide 8: Cà chua (2 ngày), Hành lá (1 ngày), Đậu phụ (3 ngày), Trứng (5 ngày).
> Điểm nhấn kỹ thuật: luồng "Nấu món này ngay" tự động TRỪ nguyên liệu khỏi tủ và cập nhật Thống kê (đã sửa lỗi).

---

## 1. Checklist chuẩn bị (làm trước khi lên sân khấu)

- [ ] Chạy app: `streamlit run app_fixed.py` — mở trình duyệt full màn hình, zoom 100%.
- [ ] Nhấn F5 (refresh) để reset session → tủ lạnh có đúng 4 món demo.
- [ ] Nhìn thanh bên (sidebar): KHÔNG được hiện dòng "Đang dùng engine dự phòng". Nếu hiện → dừng, kiểm tra `src/engine.py` và `data/recipes.json`.
- [ ] Kiểm tra nhanh 1 lần (trước khán giả vào): bấm "Tạo gợi ý món ăn" thấy có món → refresh lại trang.
- [ ] Chuẩn bị sẵn 2 câu chat dán nhanh cho ChefGuard:
  - `hôm nay ăn gì`
  - `thêm 1 kg thịt bò vào tủ lạnh`
- [ ] Tab dự phòng sẵn: mở trước tab "Gợi ý nấu ăn" để tiết kiệm thời gian chuyển tab.
- [ ] Đồng hồ đếm ngược 5 phút đặt cạnh màn hình.

---

## 2. Bảng phân bổ thời gian (tổng 5:00)

| Khúc | Thời gian | Nội dung | Màn hình |
|------|-----------|----------|----------|
| 1 | 0:00 – 0:30 | Mở đầu: vấn đề lãng phí thực phẩm | Header hero + 3 ô số liệu |
| 2 | 0:30 – 1:10 | Hồ sơ người dùng: dị ứng + bệnh nền | Tab "Hồ sơ người dùng" |
| 3 | 1:10 – 2:10 | Tủ lạnh thông minh: hạn thực tế + cảnh báo | Tab "Tủ lạnh thông minh" |
| 4 | 2:10 – 3:25 | Gợi ý nấu ăn + trừ nguyên liệu tự động (ĐIỂM NHẤN) | Tab "Gợi ý nấu ăn" |
| 5 | 3:25 – 4:05 | Thống kê chống lãng phí | Tab "Thống kê" |
| 6 | 4:05 – 5:00 | Chat ChefGuard + chốt thông điệp | Sidebar chat |

---

## 3. Kịch bản chi tiết

### Khúc 1 — Mở đầu (0:00 – 0:30)

**Thao tác:** đứng ở màn hình chính, KHÔNG bấm gì. Cho khán giả nhìn 3 ô số liệu trên cùng.

**Lời thoại:**
> "Mỗi gia đình Việt bỏ đi trung bình vài ký thực phẩm mỗi tuần chỉ vì không biết trong tủ còn gì, thứ gì sắp hỏng. Tủ Lạnh Thông Minh giải quyết đúng bài toán đó: quản lý thực phẩm theo hạn sử dụng THỰC TẾ, tự động gợi ý món ăn để GIẢI CỨU đồ sắp hết hạn, và chặn mọi nguy cơ dị ứng cho từng thành viên."

**Màn hình phải thấy:**
- Hero xanh lá "Tủ Lạnh Thông Minh".
- 3 ô số liệu: "Thực phẩm trong tủ: 4 món" · "Cần xử lý khẩn cấp: 2 món" · "Cần dùng sớm: 2 món".

---

### Khúc 2 — Hồ sơ người dùng (0:30 – 1:10)

**Thao tác (tối đa 40 giây):**
1. Bấm tab "Hồ sơ người dùng".
2. Nếu đang dùng dữ liệu cá nhân đã lưu sẵn → chỉ trỏ tay vào phần "Danh sách dị ứng đang được bảo vệ".
3. (Nếu phải nhập): điền tên, tick dị ứng "Tôm", bệnh nền "Gout", bấm "Lưu hồ sơ cá nhân".

**Lời thoại:**
> "Trước tiên là lớp bảo vệ cá nhân. Tôi khai báo dị ứng Tôm và bệnh nền Gout. Hệ thống sẽ ghi nhớ và tự động áp dụng cho MỌI gợi ý phía sau — tôi không cần nhắc lại lần nào nữa."

**Màn hình phải thấy:**
- Tag dị ứng đỏ "Tôm" trong phần "Danh sách dị ứng đang được bảo vệ".
- Cảnh báo vàng: "Hệ thống sẽ tự động cảnh báo và loại trừ các nguyên liệu này khi gợi ý món ăn."

---

### Khúc 3 — Tủ lạnh thông minh (1:10 – 2:10)

**Thao tác (tối đa 60 giây):**
1. Bấm tab "Tủ lạnh thông minh". Trỏ vào 4 món demo: Cà chua (2 ngày), Hành lá (1 ngày), Đậu phụ (3 ngày), Trứng (5 ngày) — dòng Hành lá nền ĐỎ.
2. Chỉ vào cột "Hạn thực tế" khác "Hạn bao bì": giải thích công thức effective_expiry.
3. Mở khung "Thêm thực phẩm mới vào tủ" → nhập "Tôm sú", số lượng 1, đơn vị kg, hạn 5 ngày → bấm "Thêm vào tủ lạnh".
4. Chỉ vào banner lỗi đỏ xuất hiện: "Cảnh báo dị ứng: Trong tủ đang có Tôm sú (dị ứng Tôm)".

**Lời thoại:**
> "Đây là trái tim của hệ thống. Hạn trên bao bì chỉ là con số — hạn THỰC TẾ phụ thuộc điều kiện bảo quản: để sai ngăn giảm còn 20% tuổi thọ, đặt cạnh chuối hoặc táo giảm 50%, đã mở nắp thì áp chuẩn USDA cho từng nhóm. Hành lá còn 1 ngày nên bảng tô đỏ ngay. Giờ tôi thêm Tôm sú — và thấy chưa, hệ thống lập tức gắn cờ dị ứng với hồ sơ vừa nãy, không cần tôi nhắc."

**Màn hình phải thấy:**
- Bảng tồn kho với legend 3 màu (Đỏ ≤ 1 ngày / Vàng 1–3 ngày / Xanh > 3 ngày).
- Banner đỏ cảnh báo dị ứng Tôm sú sau khi thêm.
- Ô "Thực phẩm trong tủ" tăng thành 5 món (top trang).

---

### Khúc 4 — Gợi ý nấu ăn + trừ nguyên liệu tự động (2:10 – 3:25) — ĐIỂM NHẤN

**Thao tác (tối đa 75 giây):**
1. Bấm tab "Gợi ý nấu ăn". Mục tiêu đã chọn sẵn: "Ưu tiên giải cứu đồ sắp hết hạn". Bấm nút xanh "Tạo gợi ý món ăn".
2. Trong lúc chờ (~2 giây), nói câu dẫn.
3. Chỉ vào thẻ món đầu tiên: chú ý dòng "Giải cứu: Cà chua, Hành lá" (hoặc tên món chứa nguyên liệu sắp hết hạn).
4. Bấm "Nấu món này ngay (Bữa 1: ...)".
5. Ở màn hình chi tiết, CHỜ 2 GIÂY cho khán giả đọc khối xanh: "Đã ghi nhận bữa nấu! Đã trừ N nguyên liệu..." và danh sách chi tiết kiểu:
   - `Cà chua: −2 quả → còn 2 quả`
   - `Hành lá: −1 bó → còn 0 bó`
6. Bấm "Xong, quay lại gợi ý món" → chuyển ngay sang tab "Tủ lạnh thông minh" → chỉ Cà chua còn 2 quả, Hành lá đã biến mất khỏi bảng.

**Lời thoại:**
> "Và đây là phần hay nhất. Tôi yêu cầu hệ thống ưu tiên GIẢI CỨU đồ sắp hết hạn. Engine chấm điểm urgency cho từng món — càng gần hết hạn điểm càng cao — rồi chọn món ăn tiêu thụ đúng những nguyên liệu đó, đồng thời loại bỏ mọi món vi phạm dị ứng. Tôi bấm nấu món này NGAY. Nhìn này: hệ thống tự trừ đúng nguyên liệu khỏi tủ, quy đổi đơn vị kg–gram, lít–mililít, và không bao giờ đụng vào đồ đã quá hạn. Giờ quay lại tab tủ lạnh — cà chua còn đúng 2 quả, hành lá đã hết và tự động rút khỏi danh sách. Không một hành động thủ công nào."

**Màn hình phải thấy:**
- Thẻ công thức viền xanh với "Điểm Engine" + "Giải cứu: ...".
- Khối xanh thành công liệt kê TỪNG nguyên liệu đã trừ và số còn lại.
- Tab tủ lạnh: số lượng đã giảm so với lúc đầu.

*(Điểm kỹ thuật rình rang nếu giám khảo hỏi: khối chi tiết "Nguyên liệu đã trừ" chính là cơ chế kiểm chứng chống lỗi mà chúng tôi bổ sung — mọi lần trừ đều hiển thị minh bạch.)*

---

### Khúc 5 — Thống kê chống lãng phí (3:25 – 4:05)

**Thao tác (tối đa 40 giây):**
1. Bấm tab "Thống kê". Chỉ 3 ô: "Tổng món đã dùng: N món" · "Tổng món bỏ hỏng: 0" · "Tỷ lệ tiết kiệm: 100%".
2. Chỉ biểu đồ cột tuần (T2 – CN): cột ngày hôm nay đã cao lên nhờ bữa vừa nấu.
3. (Tùy thời gian) Về nhanh tab "Tủ lạnh thông minh", chọn Sữa tươi quá hạn → bấm "Đánh dấu bỏ hỏng (hết hạn)" → về lại tab "Thống kê" → cột "Món bỏ hỏng" nhảy lên, tỷ lệ tiết kiệm giảm.

**Lời thoại:**
> "Mọi bữa nấu và cả việc bỏ hỏng đều tự động ghi vào Thống kê. Biểu đồ tuần cho thấy hành vi tiêu thụ, tỷ lệ tiết kiệm phản ánh đúng mục tiêu chống lãng phí. Vào hết hạn thì phải bỏ — hệ thống ghi nhận minh bạch thay vì giấu."

**Màn hình phải thấy:**
- Biểu đồ cột hai màu (xanh = đã dùng, đỏ = bỏ hỏng) theo ngày trong tuần.
- Nhật ký hoạt động gần đây có dòng "Bữa 1: ..." và (nếu làm) "Bỏ hỏng: Sữa tươi".

---

### Khúc 6 — Chat ChefGuard + Chốt (4:05 – 5:00)

**Thao tác (tối đa 55 giây):**
1. Gõ vào sidebar: `hôm nay ăn gì` → bấm "Gửi lệnh". Chat trả về thực đơn gợi ý; đồng thời tab "Gợi ý nấu ăn" đã tự cập nhật kết quả.
2. Gõ: `thêm 1 kg thịt bò vào tủ lạnh` → toast "Đã thêm Thịt bò (1 kg) vào tủ lạnh!" và tủ có món mới.
3. Chốt lại, chỉ tay vào hero.

**Lời thoại:**
> "Cuối cùng, toàn bộ hệ thống điều khiển được bằng tiếng Việt tự nhiên: hỏi 'hôm nay ăn gì' là có thực đơn ngay; bảo 'thêm 1 kg thịt bò' là tủ lạnh tự ghi nhận. Tóm lại: Tủ Lạnh Thông Minh = quản lý hạn thực tế + giải cứu thực phẩm tự động + an toàn dị ứng cho từng người + thống kê minh bạch. Cảm ơn ban giám khảo!"

**Màn hình phải thấy:**
- Bong bóng chat xanh phản hồi trong sidebar.
- Toast góc màn hình khi thêm món qua chat.

---

## 4. Kịch bản dự phòng khi sự cố (học thuộc 3 tình huống)

| Sự cố | Xử lý trên sân khấu | Lời nói che |
|-------|---------------------|-------------|
| Engine không trả món (thẻ đỏ SAFE_REFUSAL xuất hiện) | Giữ nguyên, trỏ vào thẻ đỏ | "Đây chính là cơ chế CHẶN AN TOÀN: khi dữ liệu đầu vào không đủ an toàn, hệ thống từ chối gợi ý thay vì đưa món rủi ro — thiết kế an toàn trước tiên." |
| Bấm nấu mà báo "0 món được trừ" | Đọc dòng chữ nhỏ "Công thức cần: ..." ngay bên dưới | "Hệ thống minh bạch đến mức cho biết công thức cần gì để tôi đối chiếu tên nguyên liệu trong tủ — đúng tinh thần debug tại chỗ." (rồi bấm món khác có "Giải cứu: ...") |
| Chat ChefGuard không phản hồi | Bỏ qua chat, kết thúc bằng tab Thống kê | "Module ngôn ngữ tự nhiên đang chạy thử nghiệm, luồng chính của sản phẩm là 4 tab phía dưới." |
| Trang treo / lỗi hiển thị | Refresh (F5), lướt nhanh lại tab tủ lạnh | "Tôi khởi động lại phiên demo để dữ liệu về trạng thái chuẩn." |

---

## 5. Q&A — câu hỏi giám khảo hay gặp

1. **Hạn thực tế tính thế nào?** — `effective_expiry = d_exp − t_curr`, nhân hệ số `k_temp` (sai ngăn ×0.2), `k_eth` (cạnh ethylene ×0.5); nếu đã mở nắp lấy min với chuẩn USDA: sữa 7 ngày, thịt 2, rau 3, trứng 5.
2. **Điểm ưu tiên món ăn?** — `urgency = 1/(ngày_còn + 0.1)`: càng sắp hết hạn điểm càng cao → engine ưu tiên giải cứu.
3. **Chặn dị ứng thế nào?** — khớp tên theo từ khóa (`matches_allergen`) giữa nguyên liệu công thức và hồ sơ từng thành viên; ăn chay được xử lý qua `diet`.
4. **Trừ nguyên liệu theo đơn vị nào?** — cùng đơn vị trừ trực tiếp; kg↔gram và lít↔ml có quy đổi ×1000; khác họ đơn vị thì trừ tối đa 1 đơn vị tồn kho.
5. **Vì sao dữ liệu lưu session_state?** — đây là bản trình diễn; kiến trúc tách sẵn tầng engine nên chuyển sang DB/API không đụng luồng nghiệp vụ.
6. **Luồng trừ nguyên liệu làm sao tin được?** — mỗi lần trừ đều ghi log chi tiết (tên, lượng đã trừ, lượng còn) hiển thị ngay trên màn hình nấu ăn, và thống kê nhận `used_count` từ đúng log đó.

---



**Ba con số nên nhớ:** 20% (sai ngăn) · 50% (cạnh ethylene) · USDA (sữa 7 / thịt 2 / rau 3 / trứng 5 ngày khi mở nắp).
