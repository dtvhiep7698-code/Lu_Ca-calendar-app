# Nhật ký Lu_Ca

Mục mới nhất ở trên. Mỗi pull request có một mục. Không sửa mục cũ; nếu sai thì thêm mục đính chính.

## 2026-12-30: README và nhật ký

- **Đã làm:** thêm `README.md` và nhật ký này. Các mục bên dưới được viết lại từ lịch sử git và các pull request.
- **Kiểm tra:** chỉ thêm tài liệu, không đổi code.
- **Tiếp theo:** ngày tốt/xấu (M6) đang ở [PR 5](https://github.com/dtvhiep7698-code/Lu_Ca-calendar-app/pull/5). Khi gộp PR đó thì bổ sung mục của nó vào đây và vào README.

## 2026-12-30: Thêm vào lịch của máy ([PR 4](https://github.com/dtvhiep7698-code/Lu_Ca-calendar-app/pull/4))

- **Đã làm:** đưa sự kiện hằng năm vào lịch trên điện thoại cho 10 năm tới. Sửa hoặc xóa trong app thì lịch cập nhật theo.
- **Kiểm tra:** 44 test, máy ảo Android 12, và chủ dự án xác nhận trên máy thật với Google Calendar. Chưa thử iPhone.

## 2026-12-30: Giao diện lịch mới ([PR 3](https://github.com/dtvhiep7698-code/Lu_Ca-calendar-app/pull/3))

- **Đã làm:** lịch tháng và tờ lịch ngày mới, tìm ngày, thời tiết theo vị trí, chọn ngôn ngữ, ngày nghỉ lễ màu đỏ.
- **Quyết định:** chỉ xin vị trí gần đúng, làm tròn khoảng 1 km trước khi gửi đi.
- **Kiểm tra:** test, kiểm tra kiểu, expo-doctor, máy ảo cỡ điện thoại và máy tính bảng, chữ 200%.

## 2026-12-30: Chia sẻ sự kiện ([PR 2](https://github.com/dtvhiep7698-code/Lu_Ca-calendar-app/pull/2))

- **Đã làm:** gửi sự kiện bằng file `.json`, xem trước rồi mới nhập. File lỗi thì không ghi gì.
- **Quyết định:** trùng sự kiện thì giữ bản sửa sau cùng.
- **Kiểm tra:** 37 test, gửi và nhận thật trên máy ảo Android 12, chủ dự án đồng ý gộp sau khi thử.

## 2026-12-30: CI ([PR 1](https://github.com/dtvhiep7698-code/Lu_Ca-calendar-app/pull/1))

- **Đã làm:** GitHub chạy kiểm tra kiểu, test và expo-doctor mỗi khi push.

## 2026-12-30: Đếm ngược, thời tiết và liên kết (358adf8)

- **Đã làm:** tab Tiện ích, và số ngày trên lịch tháng lớn hơn, không bị cắt.
- **Quyết định:** chữ số luôn phải lớn và dễ đọc cho người lớn tuổi.

## 2026-12-30: Bản đầu tiên, M1 đến M4 (fc277d3)

- **Đã làm:** đổi ngày âm dương, xem tháng và ngày, sự kiện, ngày lễ, ghi chú, nhắc trên máy.
- **Kiểm tra:** chủ dự án đối chiếu 24 ngày với lịch in.
