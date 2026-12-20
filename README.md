# Hướng dẫn sử dụng Website bán hàng online - Tiệm Nhà Nắng

Website bán hàng online tĩnh xây dựng bằng **HTML, CSS, JavaScript thuần** kết hợp **Tailwind CSS qua CDN**, hiển thị tốt trên cả điện thoại lẫn máy tính. Website không cần backend phức tạp: giỏ hàng được lưu bằng `localStorage` và đơn hàng được gửi thẳng về **Google Sheets**.

---

## 1. Cấu trúc thư mục

```text
FIT/
├── index.html     # Giao diện chính (header, banner, bộ lọc, lưới sản phẩm, giỏ hàng, modal đặt hàng)
├── style.css      # CSS tùy chỉnh (font Be Vietnam Pro, hiệu ứng drawer/modal/toast, trạng thái chọn radio, spinner)
├── products.js    # Danh sách sản phẩm mẫu (dễ dàng thêm/sửa/xóa tên, giá, ảnh, mô tả, danh mục)
├── script.js      # Logic lọc sản phẩm, tìm kiếm, giỏ hàng (localStorage), kiểm tra form và gửi đơn
├── qr.html        # Trang tạo mã QR & poster để bàn (tải PNG sắc nét hoặc in trực tiếp)
└── README.md      # Tài liệu hướng dẫn sử dụng này
```

---

## 2. Cách chạy thử nhanh

1. Mở trực tiếp file `index.html` bằng trình duyệt bất kỳ (Chrome, Edge, Safari, Firefox).
   - Hoặc nếu dùng VS Code, bạn có thể cài extension **Live Server**, bấm chuột phải vào `index.html` → chọn **Open with Live Server**.
2. Khi biến `GOOGLE_SCRIPT_URL` trong `script.js` chưa được thay bằng link thật, website sẽ tự chạy ở **chế độ chạy thử**:
   - Mọi thao tác thêm món, tăng/giảm số lượng, lọc danh mục, nhập form và bấm **Đặt hàng** đều hoạt động bình thường.
   - Thông báo thành công sẽ hiển thị ghi chú *"Chế độ chạy thử"* và dữ liệu đơn hàng JSON được in trong **Console** (nhấn `F12` → tab **Console**).

---

## 3. Hướng dẫn tùy chỉnh cửa hàng

### 3.1. Thêm, sửa, xóa sản phẩm (`products.js`)
Mở file `products.js` và chỉnh sửa mảng `PRODUCTS`. Mỗi sản phẩm có cấu trúc như sau:

```javascript
{
  id: "sp-07", // Mã duy nhất, không trùng với các món khác
  name: "Trà Chanh Giã Tay",
  price: 20000, // Kiểu số, đơn vị VNĐ (không ghi dấu chấm hay chữ "đ")
  category: "Đồ uống", // Danh mục: thanh lọc trên trang tự động cập nhật theo trường này
  description: "Trà chanh tươi thơm mùi vỏ chanh, vị chua ngọt mát lạnh.",
  image: "https://example.com/tra-chanh.jpg" // URL ảnh online hoặc ảnh nội bộ như "./images/tra-chanh.jpg"
}
```

> **Mẹo:** Nếu bạn lưu ảnh trong máy, hãy tạo thêm thư mục `images/` ngang hàng với `index.html`, chép ảnh vào đó và dùng đường dẫn tương đối ví dụ `"./images/tra-chanh.jpg"`. Nếu ảnh online bị lỗi hoặc mất mạng, website sẽ tự hiện ảnh SVG dự phòng.

### 3.2. Chỉnh phí giao hàng nội khu (`script.js`)
Mở file `script.js` và sửa hằng số `SHIPPING_FEE` ở dòng đầu:

```javascript
const SHIPPING_FEE = 10000; // Phí giao hàng nội khu (VNĐ). Đổi thành 0 nếu miễn phí ship.
```

Khi khách chọn **"Nhận trực tiếp tại quầy"**, phí ship luôn bằng `0đ`. Khi chọn **"Giao hàng (Ship nội khu)"**, `SHIPPING_FEE` sẽ tự động cộng vào tổng thanh toán.

### 3.3. Đổi tên cửa hàng, lời chào và khung giờ lấy hàng (`index.html`)
Mở file `index.html` để chỉnh trực tiếp nội dung hiển thị:
- **Tiêu đề tab trình duyệt:** thẻ `<title>...</title>`
- **Tên cửa hàng & tagline:** trong phần `<header>` (mặc định là `Tiệm Nhà Nắng` và `Đồ ăn & Đồ uống tươi ngon mỗi ngày`)
- **Banner chào mừng:** trong thẻ `<section>` ngay dưới `<header>`
- **Các nút chọn nhanh khung giờ qua lấy:** tìm các nút có class `time-chip` và thuộc tính `data-time-chip="..."` (ví dụ `11:30 - 12:00`, `17:00 - 17:30`)
- **Lưu ý khu vực giao hàng:** tìm dòng `Chỉ hỗ trợ ship trong khu vực quy định.` trong `#delivery-address-group`

---

## 4. Hướng dẫn kết nối Google Sheets để nhận đơn hàng

### Bước 1: Tạo Google Sheet và dòng tiêu đề
Tạo một bảng tính Google Sheets mới. Ở **dòng 1**, nhập lần lượt 8 cột tiêu đề từ `A1` đến `H1`:

| A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|
| Thời gian | Họ và tên | Số điện thoại | Hình thức nhận hàng | Giờ lấy / Địa chỉ | Chi tiết món | Tổng tiền | Ghi chú |

### Bước 2: Mở Apps Script và dán code xử lý
1. Trên Google Sheets, chọn **Tiện ích mở rộng (Extensions) → Apps Script**.
2. Xóa đoạn code mặc định trong file `Code.gs` và dán đoạn mã sau vào:

```javascript
function doPost(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const data = JSON.parse(e.postData.contents);

    sheet.appendRow([
      new Date(),
      data.customerName || "",
      "'" + (data.phone || ""), // Thêm dấu nháy đơn để giữ số 0 ở đầu SĐT
      data.deliveryMethod || "",
      data.addressOrTime || "",
      data.itemsSummary || "",
      Number(data.totalAmount) || 0,
      data.note || ""
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: "success" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

3. Nhấn biểu tượng **Lưu** (hoặc `Ctrl + S`).

### Bước 3: Triển khai (Deploy) dưới dạng Ứng dụng web
1. Nhấn nút **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)**.
2. Nhấn biểu tượng bánh răng cạnh mục *Chọn loại* → chọn **Ứng dụng web (Web app)**.
3. Cấu hình như sau:
   - **Mô tả:** `API nhận đơn hàng` (tùy chọn)
   - **Thực thi dưới danh nghĩa (Execute as):** `Tôi (Me)`
   - **Người có quyền truy cập (Who has access):** `Bất kỳ ai (Anyone)` *(bắt buộc)*
4. Nhấn **Triển khai (Deploy)** → **Cấp quyền truy cập (Authorize access)**.
   - Nếu Google hiện cảnh báo *"Google chưa xác minh ứng dụng này"*, chọn **Nâng cao (Advanced) → Đi tới ... (không an toàn) → Cho phép (Allow)**.
5. Sao chép đường dẫn **URL ứng dụng web** (có dạng `https://script.google.com/macros/s/.../exec`).

### Bước 4: Gắn URL vào `script.js`
Mở file `script.js`, dán đường dẫn vừa sao chép vào hằng số `GOOGLE_SCRIPT_URL`:

```javascript
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/XXXXXXXXXXXX/exec";
```

Lưu file lại, mở lại `index.html` và thử đặt một đơn hàng để kiểm tra dữ liệu đã nhảy vào Google Sheets chưa.

### Dữ liệu JSON website gửi đi
Website gửi yêu cầu `POST` với header `Content-Type: text/plain;charset=utf-8` (để tránh lỗi CORS preflight với Google Apps Script) và phần body gồm 7 trường:

```json
{
  "customerName": "Nguyễn Văn An",
  "phone": "0912345678",
  "deliveryMethod": "Giao hàng (Ship nội khu)",
  "addressOrTime": "Tòa B, Phòng 305",
  "itemsSummary": "Bánh Mì Bò Nướng Phô Mai x2, Trà Đào Cam Sả x1",
  "totalAmount": 108000,
  "note": "Ít đá"
}
```

---

## 5. Đưa website lên mạng miễn phí

Vì là website tĩnh, bạn có thể đưa lên mạng trong vài phút bằng một trong các cách sau:
- **Netlify Drop:** Truy cập `https://app.netlify.com/drop` và kéo thả cả thư mục dự án vào để nhận ngay đường link truy cập.
- **GitHub Pages:** Đẩy các file lên 1 repository trên GitHub → vào **Settings → Pages** → chọn nhánh `main` và thư mục `/ (root)` → **Save**.
- **Vercel:** Kết nối repository từ GitHub hoặc kéo thả qua giao diện Vercel để triển khai tự động.

> **Lưu ý:** Khi gửi link cho khách hàng đặt qua điện thoại, hãy nhớ gắn `GOOGLE_SCRIPT_URL` thật trước khi đăng lên mạng.

---

## 6. Tạo mã QR & Poster để bàn (`qr.html`)

Website đã đi kèm sẵn công cụ tạo mã QR và poster để bàn tại file `qr.html`:

1. Đưa website lên mạng trước (theo mục 5) để lấy đường dẫn công khai dạng `https://...` (ví dụ `https://tiem-nha-nang.netlify.app`). Điện thoại khách sẽ **không** mở được link nội bộ `file://` hoặc `localhost`.
2. Mở file `qr.html` trên trình duyệt (nếu mở trực tiếp từ link online, trang sẽ tự điền sẵn đường dẫn của `index.html`).
3. Dán đường dẫn công khai vào ô **Đường dẫn trang đặt hàng (URL)** và tùy chỉnh tên cửa hàng, tiêu đề, dòng hướng dẫn, màu chủ đạo và độ bền khi in (mặc định mức **H** để quét tốt khi in).
4. Chọn một trong các tùy chọn xuất file:
   - **Tải Poster để bàn (PNG):** tải ảnh poster độ phân giải cao (`1200×1680`) sẵn sàng in ra đặt tại quầy/bàn.
   - **Tải riêng mã QR:** tải riêng ảnh QR nền trắng (`1024×1024`) để ghép vào menu, sticker hoặc tờ rơi.
   - **In Poster ngay:** mở hộp thoại in chỉ chứa riêng phần poster đã căn giữa gọn gàng.

---

## 7. Xử lý sự cố thường gặp

- **Báo lỗi khi gửi đơn / không thấy dữ liệu vào Google Sheets:**
  - Kiểm tra lại mục **Người có quyền truy cập (Who has access)** khi deploy Apps Script đã chọn **`Bất kỳ ai (Anyone)`** chưa.
  - Kiểm tra URL dán vào `GOOGLE_SCRIPT_URL` có đúng là đường dẫn kết thúc bằng `/exec` (không phải `/dev`).
- **Đã sửa code Apps Script nhưng đơn hàng vẫn chạy theo code cũ:**
  - Mỗi lần sửa file `Code.gs`, bạn phải vào **Triển khai → Quản lý các tùy chọn triển khai → biểu tượng bút chì (Chỉnh sửa) → Phiên bản: Phiên bản mới (New version) → Triển khai**.
- **Sản phẩm không hiện ảnh:**
  - Kiểm tra lại đường dẫn ảnh trong `products.js` (nếu là ảnh trong máy thì kiểm tra đúng tên file, chữ hoa/thường và phần mở rộng `.jpg`/`.png`).
- **Muốn xóa dữ liệu giỏ hàng cũ khi đang test:**
  - Nhấn nút **Xóa tất cả món trong giỏ** ngay trong sidebar giỏ hàng, hoặc mở `F12` → **Console** và chạy lệnh:
    ```javascript
    localStorage.removeItem("tiem_nha_nang_cart_v1");
    location.reload();
    ```
- **Chỉnh sửa danh mục / xóa sản phẩm nhưng vẫn còn kẹt trong giỏ hàng cũ:**
  - Website đã tự lọc bỏ các sản phẩm không còn tồn tại trong `PRODUCTS` mỗi khi tải lại trang.
