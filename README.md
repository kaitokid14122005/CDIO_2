# AquaTrace

## 📖 Tổng Quan Dự Án
AquaTrace là một hệ thống quản lý và truy xuất nguồn gốc nuôi trồng thủy sản hiện đại. Hệ thống kết hợp một trang quản trị (dashboard) nền web mạnh mẽ với khả năng thu thập dữ liệu cảm biến IoT theo thời gian thực để giám sát môi trường ao nuôi, quản lý vụ mùa, và theo dõi toàn bộ vòng đời của sản phẩm thủy sản từ khi thả giống đến khi thu hoạch.

## ✨ Các Tính Năng Chính

- **Bảng Điều Khiển (Dashboard):** Xem tổng quan trạng thái tất cả các ao, lượng vật tư tồn kho, và các hoạt động diễn ra gần nhất.
- **Quản Lý Ao Nuôi:** Tạo mới, cập nhật và quản lý trạng thái ao (đang thả, đang thu hoạch, đang nghỉ).
- **Tích Hợp IoT:** Theo dõi chất lượng nước (nhiệt độ, pH, v.v.) theo thời gian thực qua biểu đồ, nhận dữ liệu trực tiếp từ vi điều khiển ESP32.
- **Truy Xuất Nguồn Gốc (Traceability):** Ghi nhận và theo dõi toàn bộ vòng đời của từng lô thủy sản từ khi thả giống đến khi xuất bán.
- **Giao Diện Hiện Đại:** Xây dựng với Next.js, Tailwind CSS và Radix UI mang lại trải nghiệm người dùng cao cấp, mượt mà trên mọi thiết bị.
- **Backend & Database:** Xử lý xác thực an toàn, lưu trữ dữ liệu tập trung và truyền tải thời gian thực bằng Supabase.

## 🎯 Mục Đích & Tầm Quan Trọng

### Mục Đích Đem Lại Cho Người Dùng:
- **Nông dân / Chủ trại nuôi:** Dễ dàng số hóa quá trình quản lý ao nuôi (nhật ký cho ăn, dùng thuốc, thu hoạch), tự động theo dõi chất lượng nước thông qua cảm biến, từ đó đưa ra quyết định kịp thời giúp giảm rủi ro dịch bệnh và hao hụt.
- **Người tiêu dùng & Doanh nghiệp thu mua:** Có thể quét mã QR (hoặc nhập mã truy xuất) để xem toàn bộ quá trình nuôi trồng, gia tăng độ tin cậy vào chất lượng và sự an toàn của sản phẩm thủy sản.

### Vì Sao Dự Án Này Quan Trọng?
Ngành nuôi trồng thủy sản truyền thống thường ghi chép sổ sách thủ công, dẫn đến thiếu tính minh bạch và khó nắm bắt sự thay đổi của môi trường nước một cách liên tục. AquaTrace số hóa toàn bộ quy trình này. Việc kết hợp phần cứng IoT giúp giám sát rủi ro tự động (như cảnh báo oxy thấp, nhiệt độ bất thường), đồng thời hồ sơ truy xuất nguồn gốc minh bạch giúp sản phẩm dễ dàng đáp ứng các tiêu chuẩn xuất khẩu, hoặc bán vào các siêu thị lớn với giá trị kinh tế cao hơn.

## 🏗️ Kiến Trúc Hệ Thống

Hệ thống được thiết kế theo mô hình hiện đại, chia làm 3 thành phần chính tương tác với nhau:

1. **Phần Cứng (IoT Device - ESP32):** Các cụm cảm biến được lắp đặt trực tiếp tại ao nuôi, liên tục đọc các thông số môi trường (Nhiệt độ, pH, Oxy hòa tan, v.v.) và gửi dữ liệu về hệ thống máy chủ thông qua kết nối Wi-Fi.
2. **Hệ Quản Trị Cơ Sở Dữ Liệu & Backend (Supabase):** Đóng vai trò là "bộ não" lưu trữ dữ liệu an toàn, quản lý phân quyền người dùng, và cung cấp khả năng truyền tải dữ liệu cảm biến theo thời gian thực (real-time) lên giao diện người dùng.
3. **Ứng Dụng Web (Next.js):** Giao diện tương tác chính cho mọi thao tác. Bao gồm:
   - Các biểu đồ thống kê trực quan.
   - Các trang quản lý trạng thái ao, quản lý lô thả giống, nhật ký hoạt động hàng ngày.
   - Cổng thông tin tra cứu nguồn gốc công khai cho người tiêu dùng.

### 🛠️ Công Nghệ Sử Dụng
- **Frontend:** Next.js 16+, React 19, Tailwind CSS v4, Framer Motion, Radix UI.
- **Backend & Database:** Supabase (PostgreSQL).
- **Phần cứng (Firmware):** Vi điều khiển ESP32, lập trình C++ (thông qua PlatformIO).
- **Ngôn ngữ chính:** TypeScript.

## 📂 Cấu Trúc Thư Mục Dự Án

- `/app`: Chứa mã nguồn giao diện chính (Sử dụng Next.js App Router).
  - `/(dashboard)`: Giao diện quản trị (quản lý ao, nhật ký, truy xuất, cài đặt).
  - `/(auth)`: Các trang đăng nhập, đăng ký hệ thống.
  - `/(marketing)`: Trang giới thiệu chung (Landing page).
- `/components`: Chứa các thành phần giao diện độc lập, có thể tái sử dụng (nút bấm, bảng, biểu đồ).
- `/firmware`: Chứa mã nguồn C/C++ nạp vào thiết bị phần cứng IoT (mạch ESP32).
- `/models` & `/repositories`: Tầng giao tiếp với cơ sở dữ liệu và khai báo cấu trúc dữ liệu (TypeScript types).
- `/services`: Chứa các logic nghiệp vụ hoặc gọi API bên ngoài.
- `/scripts`: Các công cụ hỗ trợ nhỏ (ví dụ: chạy giả lập dữ liệu IoT).

## 💻 Hướng Dẫn Cài Đặt & Cách Chạy Dự Án

### Yêu Cầu Hệ Thống
- Đã cài đặt [Node.js](https://nodejs.org/) (Khuyên dùng phiên bản v18 trở lên).
- Trình quản lý gói `npm` (hoặc `pnpm`).
- Đã có tài khoản và cấu hình Project trên Supabase.

### Các Bước Cài Đặt và Chạy Ứng Dụng Web

1. **Cài đặt các gói thư viện (Dependencies):**
   Mở terminal tại thư mục gốc của dự án và chạy:
   ```bash
   npm install
   ```

2. **Cấu hình biến môi trường:**
   Tạo hoặc mở file `.env.local` ở thư mục gốc và cung cấp các khóa kết nối từ project Supabase của bạn:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=link-supabase-cua-ban
   NEXT_PUBLIC_SUPABASE_ANON_KEY=khoa-anon-supabase-cua-ban
   ```

3. **Chạy máy chủ phát triển (Development Server):**
   ```bash
   npm run dev
   ```

4. **Trải nghiệm ứng dụng:**
   Mở trình duyệt web và truy cập vào địa chỉ: [http://localhost:3000](http://localhost:3000).

### 🧪 Chạy Giả Lập Dữ Liệu IoT (Simulator)
Nếu bạn đang phát triển web nhưng chưa có thiết bị cảm biến phần cứng trên tay, bạn có thể chạy kịch bản giả lập để liên tục đẩy dữ liệu ảo, giúp test tính năng biểu đồ theo thời gian thực:
```bash
npm run iot:simulate
```

## 🔌 Triển Khai Code Lên Phần Cứng (Thiết bị IoT)
1. Di chuyển vào thư mục chứa code thiết bị: `firmware/esp32-iot-client`.
2. Mở thư mục này bằng VS Code và đảm bảo bạn đã cài đặt tiện ích mở rộng [PlatformIO](https://platformio.org/).
3. Mở file mã nguồn và cập nhật thông tin mạng Wi-Fi cũng như thông số máy chủ của bạn.
4. Bấm nút **Build** và **Upload** trên PlatformIO để tiến hành nạp code vào mạch ESP32.
