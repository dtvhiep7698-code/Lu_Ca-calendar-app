# Spec: Lịch Vạn Niên Lu_Ca

Tài liệu này dành cho Claude Code. Tên app và tên trên store: **Lịch Vạn Niên Lu_Ca**. Tên ngắn dưới icon: `Lu_Ca`. Trong package name, bundle ID và tên repo dùng `luca`, không dùng dấu gạch dưới vì bundle ID của iOS không cho phép. Để tên trong một file config duy nhất, vì tên có thể còn đổi trước khi phát hành.

## 1. Mục tiêu

App nhắc giỗ và lịch âm cho mọi người Việt, ở Việt Nam và ở nước ngoài.

- Android trước, iPhone sau, chung một codebase.
- Tính lịch, lưu giỗ và nhắc giỗ chạy offline. Chỉ phần xem chi tiết ngày tốt/xấu cần mạng.
- Bản 1 không có tử vi, bói toán hay phong thủy. Lá số tử vi làm ở bản 2, xem mục 14.
- Không cần tài khoản.

## 2. Quy tắc cho Claude Code

- Tên biến, hàm, file và commit bằng tiếng Anh.
- Không viết comment trong code.
- Mọi chữ trên giao diện nằm trong file i18n `vi.json` và `en.json`.
- Làm từng milestone ở mục 10. Xong một milestone thì chạy test, báo kết quả rồi dừng chờ duyệt.
- Không đổi `lunar.ts` nếu không có test mới chứng minh lỗi.
- Không thêm thư viện lịch Trung Quốc.

## 3. Stack

- Expo (development build) + TypeScript
- `expo-sqlite`: lưu dữ liệu
- `expo-notifications`: nhắc lịch
- `expo-calendar`: ghi vào lịch của máy. Dùng API mới (`calendar.createEvent()`), không dùng các hàm `*Async` đã deprecated. Thư viện này không chạy trong Expo Go.
- `expo-web-browser`: mở trang ngày tốt/xấu
- `expo-sharing` và `expo-document-picker`: gửi và nhận danh sách giỗ

## 4. Tính lịch

Dùng `lunar.ts` và `lunar.test.ts` kèm theo.

- Mặc định UTC+7 cho mọi người dùng, kể cả ở nước ngoài. Không lấy múi giờ của máy để tính ngày âm.
- "Hôm nay" là ngày dương trên máy người dùng, sau đó đổi sang âm theo UTC+7.
- Hỗ trợ 1900 đến 2100.
- Đã đối chiếu chế độ UTC+8 với thư viện `lunardate` (1901 đến 2098): khớp hoàn toàn từ 1921 đến 2096, lệch 120 ngày ở các năm 1914, 1916, 1920 và 2097. Ngày mất trước 1921 cần hiện dòng nhắc người dùng kiểm tra lại.
- Chế độ UTC+7 chưa có nguồn độc lập đối chiếu toàn bộ. M1 phải so với lịch Việt Nam in chính thức.

### Ngày mất trước 13/6/1975

Miền Bắc chuyển từ UTC+8 sang UTC+7 ngày 8/8/1967. Miền Nam vẫn dùng UTC+8 tới năm 1975. Ngày âm vì vậy có thể khác nhau.

- Khi ngày mất nằm trong giai đoạn này, tính cả UTC+7 và UTC+8.
- Hai kết quả giống nhau: dùng luôn.
- Hai kết quả khác nhau: hiện cả hai và để người dùng chọn. Không tự đoán theo vùng.
- Luôn có nút nhập thẳng ngày âm.

Mốc 13/6/1975 là giới hạn an toàn để hiện lựa chọn, không phải khẳng định lịch sử.

### Mất sau 23 giờ

Nhiều gia đình tính từ 23 giờ là sang ngày mới. Form có ô "Mất sau 23 giờ", mặc định tắt. Khi bật, cộng một ngày trước khi đổi sang âm.

## 5. Sự kiện và nhắc lịch

### Loại sự kiện

- `memorial`: giỗ
- `birthday`: sinh nhật
- `custom`: sự kiện khác
- `holiday`: lễ có sẵn, bật hoặc tắt được

### Lặp lại

| Kiểu | Ví dụ | Nhắc trước mặc định |
|---|---|---|
| Hằng năm | Giỗ 15/8 âm | 7, 3, 1 ngày và đúng ngày |
| Hằng tháng | Mùng 1, rằm | 1 ngày và đúng ngày |
| Hằng ngày | Cúng cơm trong 49 ngày | Đúng giờ, bắt buộc có ngày kết thúc |

Người dùng đổi được các mốc nhắc và giờ nhắc. Giờ mặc định là 8:00 sáng theo giờ địa phương.

### Quy tắc âm lịch

- Sự kiện ngày 30 mà tháng chỉ có 29 ngày: chuyển sang ngày 29.
- Sự kiện hằng năm trong năm có tháng nhuận: mặc định chỉ tháng thường. Có thể chọn tháng nhuận hoặc cả hai.
- Người mất trong tháng nhuận: các năm sau giỗ vào tháng thường cùng số.
- Sự kiện hằng tháng: có tính cả tháng nhuận.

### Đặt thông báo

- iOS chỉ giữ tối đa 64 thông báo đang chờ cho mỗi app. Gom mọi lần nhắc, sắp theo thời gian, chỉ đặt 60 lần gần nhất.
- Đặt lại toàn bộ khi mở app, khi sửa sự kiện và khi múi giờ thay đổi.
- Android: khai báo `USE_EXACT_ALARM` vì đây là app lịch, và xin quyền `POST_NOTIFICATIONS`.
- Nội dung ví dụ: "Còn 3 ngày: Giỗ ông nội (15/8 âm, thứ Tư 15/9)".

### Lễ có sẵn (ngày/tháng âm)

| Lễ | Âm lịch |
|---|---|
| Tết Nguyên Đán | 1/1 |
| Rằm tháng Giêng | 15/1 |
| Tết Hàn Thực | 3/3 |
| Giỗ Tổ Hùng Vương | 10/3 |
| Phật Đản | 15/4 |
| Tết Đoan Ngọ | 5/5 |
| Vu Lan | 15/7 |
| Tết Trung Thu | 15/8 |
| Ông Táo chầu trời | 23/12 |

Giao thừa là ngày trước mùng 1 Tết, không ghi cứng 30/12.

## 6. Data model

```ts
type EventKind = "memorial" | "birthday" | "custom" | "holiday";
type Recurrence = "yearly" | "monthly" | "daily";
type LeapRule = "regular" | "leap" | "both";

interface LunarEvent {
  id: string;
  kind: EventKind;
  title: string;
  personName: string | null;
  relationship: string | null;
  lunarDay: number;
  lunarMonth: number | null;
  originalSolarDate: string | null;
  recurrence: Recurrence;
  startDate: string | null;
  endDate: string | null;
  leapRule: LeapRule;
  reminderOffsets: number[];
  reminderTime: string;
  note: string | null;
  updatedAt: string;
}

interface CalendarLink {
  eventId: string;
  calendarId: string;
  deviceEventId: string;
  solarDate: string;
}
```

## 7. Thêm vào Google Calendar

Google Calendar lặp theo dương lịch, nên lặp "hằng năm" sẽ sai ngày giỗ từ năm thứ hai.

- Người dùng bấm "Thêm vào lịch" và chọn lịch trên máy. Lịch Google hiện ra nếu máy đã đăng nhập và đồng bộ tài khoản đó.
- App tạo từng sự kiện cả ngày riêng lẻ cho 10 năm tới, mỗi năm một ngày dương đúng.
- Lưu `CalendarLink` để cập nhật hoặc xóa đúng các sự kiện đã tạo.
- Chỉ xin quyền lịch khi người dùng bấm nút.
- Bản 1 chỉ hỗ trợ sự kiện hằng năm.
- Không dùng Google Calendar API, nên không cần đăng nhập Google trong app.

Cần thử trên máy thật ở M5: sự kiện có lên Google Calendar trên web không.

## 8. Chia sẻ cho cả nhà

Bản 1 không cần server:

- Chọn một hoặc nhiều giỗ, xuất file `.json`, gửi qua Zalo, Messenger hoặc email.
- Người nhận mở file trong app, xem trước danh sách, rồi mới bấm nhập.
- Trùng `id`: giữ bản có `updatedAt` mới hơn, và cho xem trước thay đổi.
- Kiểm tra schema trước khi nhập. File lỗi thì báo rõ và không ghi gì.

Bản 2 mới làm đồng bộ tự động, vì cần tài khoản và server.

## 9. Ngày tốt/xấu

Chỉ hiện khi người dùng bấm "Xem ngày tốt/xấu" ở màn hình chi tiết ngày.

### Phần 1: app tự tính

Bốn mục có quy tắc cố định, không cần mạng:

- Can chi ngày
- Trực (12 trực, theo chi của tháng tiết khí và chi của ngày)
- Giờ hoàng đạo (theo chi của ngày)
- Tuổi xung (chi đối diện trong 12 chi)

Tháng của trực đổi theo tiết khí, không đổi theo mùng 1 âm lịch. Test phải có ngày ngay trước và sau ngày giao tiết.

Ngày mẫu 29/12/2026: ngày Đinh Sửu, trực Trừ, xung Mùi, giờ hoàng đạo Dần, Mão, Tỵ, Thân, Tuất, Hợi.

### Phần 2: xem chi tiết online

- Nút "Xem chi tiết trên lichngaytot.com" mở đúng trang của ngày đó bằng `expo-web-browser`.
- Mẫu URL: `https://lichngaytot.com/xem-ngay-tot-xau-DD-MM-YYYY`
- Mở nguyên trang. Không scrape, không copy nội dung, không cắt quảng cáo của họ.
- Để mẫu URL trong config để đổi được khi trang thay đổi.
- Mất mạng: báo cần mạng. Phần 1 vẫn xem được.

Cả hai phần có dòng "Theo quan niệm dân gian, chỉ để tham khảo".

```ts
interface DayQuality {
  dayCanChi: string;
  dayOfficer: string;
  auspiciousHours: string[];
  conflictingBranch: string;
}
```

Không làm sao tốt/xấu, nên/kiêng ở bản 1.

## 10. Milestones

| # | Việc | Tuần | Xong khi |
|---|---|---|---|
| M1 | Khung app, `lunar.ts`, test | 1 | Mọi test pass; đối chiếu 24 ngày với lịch in |
| M2 | Màn hình tháng, chi tiết ngày, đổi ngày, can chi, tiết khí | 2 | Lướt tháng mượt, đúng tháng nhuận |
| M3 | Thêm, sửa, xóa sự kiện; form ngày mất | 3–4 | Đủ các trường hợp ở mục 4 và 5 |
| M4 | Thông báo | 5 | Nhắc đúng sau khi tắt app, khởi động lại máy, đổi múi giờ |
| M5 | Thêm vào lịch máy, chia sẻ file | 6 | Chạy đúng trên máy thật với tài khoản Google |
| M6 | Ngày tốt/xấu | 7 | Bốn mục khớp lichngaytot.com trên 24 ngày mẫu; mở đúng trang theo ngày |
| M7 | Song ngữ, chữ to, backup | 8 | Dùng được ở cỡ chữ hệ thống 200% |
| M8 | Closed test 14 ngày, sửa lỗi | 9–10 | Đủ 12 tester liên tục 14 ngày |
| M9 | Xin phát hành Google Play | 11 | Đã nộp |

Thời gian là ước tính cho người làm part-time. iPhone bắt đầu sau M9.

## 11. Giao diện

- Ba tab: Lịch, Ngày giỗ, Cài đặt.
- Ngày âm hiện to và rõ, không chỉ là chữ nhỏ dưới ngày dương.
- Có chế độ chữ to; nút bấm tối thiểu 48dp.
- Không chỉ dùng màu để phân biệt.
- Tiếng Việt mặc định nếu máy dùng tiếng Việt, còn lại tiếng Anh.

## 12. Quyền riêng tư

- Tên người mất, ngày giỗ và ghi chú chỉ nằm trên máy.
- App không tự gửi dữ liệu giỗ đi đâu. Dữ liệu chỉ rời app khi người dùng bấm chia sẻ, thêm vào lịch hoặc backup.
- Mở lichngaytot.com chỉ gửi ngày cần xem trong URL. Trang đó có chính sách riêng.

## 13. Chưa làm ở bản 1

Lá số tử vi (mục 14), widget, đồng bộ gia đình tự động, văn khấn, iPhone, thanh toán.

## 14. Bản 2: Lá số tử vi

Đã chốt: làm sau khi bản 1 phát hành, chỉ hiện lá số.

Nguồn: https://github.com/doanguyen/lasotuvi (Python, MIT License, copyright 2016 doanguyen).

### Cách làm

- Port phần an sao sang TypeScript trong module `tuvi/`, chạy offline. Không chạy Python trong app và không dựng server.
- Chỉ port `App.py`, `AmDuong.py`, `DiaBan.py`, `ThienBan.py`, `Sao.py`. Không port `Lich_HND.py` và `Lich_EPHEM.py`; dùng `lunar.ts`.
- Giữ nguyên nội dung MIT License của tác giả trong repo và trong màn hình "Giấy phép mã nguồn mở".
- Chỉ hiện lá số: 12 cung, sao, cục, đại hạn, tiểu hạn, Tuần, Triệt. Không làm luận giải trong app và không dùng AI để tự viết lời giải.
- Nút "Xem luận giải trên lichngaytot.com" mở `https://lichngaytot.com/la-so-tu-vi.html` bằng `expo-web-browser`. Người dùng tự nhập ngày sinh trên trang đó; app không gửi ngày sinh hay tên sang. Để URL trong config. Không scrape, không copy nội dung.
- Dưới nút có dòng: "Lá số trên trang này có thể khác vài sao do cách an sao khác nhau."

### Lỗi của repo phải sửa khi port

1. Tên chi của tháng sai: tháng Giêng ra Tý, đúng là Dần. Dùng `(lunarMonth + 1) % 12` với Tý = 0.
2. Mệnh chủ và Thân chủ đang tra theo can năm. Mệnh chủ phải theo chi của cung Mệnh, Thân chủ theo chi năm sinh.
3. Can giờ sai khi nhập ngày âm, vì hàm coi ngày âm như ngày dương. Luôn đổi sang ngày dương trước.
4. Các lá số dùng chung object sao, nên lập lá số thứ hai làm đổi đặc tính sao của lá số thứ nhất. Tạo object mới cho mỗi lá số.
5. Bỏ qua tháng nhuận. Cần luật rõ ràng và cho người dùng thấy luật đang dùng.
6. Đổi lịch ra ngày 0 ở 7/5/2054 và 9/4/2062. `lunar.ts` đã sửa.

### Dữ liệu nhập

- Ngày sinh dương hoặc âm, giờ sinh theo 12 chi, nam hoặc nữ.
- Sinh từ 23 giờ: cho chọn tính sang ngày mới hay không.
- Sinh trước 13/6/1975: áp dụng cách chọn UTC+7 hoặc UTC+8 ở mục 4.
- Dữ liệu ngày sinh chỉ lưu trên máy.

### Kiểm tra

- Đối chiếu với bản Python gốc trên ít nhất 3.000 lá số, trừ các lỗi đã liệt kê.
- Dùng `iztro` (MIT) làm dev dependency để đối chiếu, không đưa vào app vì thư viện này đổi ngày theo lịch Trung Quốc.
- Kết quả đối chiếu repo gốc với `iztro` 2.7.1 trên 3.000 lá số ngẫu nhiên (1930 đến 2025, tháng thường): 14 chính tinh, cung Mệnh, cung Thân, cục và đại hạn khớp toàn bộ.
- Các điểm khác nhau cần chốt theo một sách hoặc một phái: Hỏa Tinh, Linh Tinh, Thiên Khôi, Thiên Việt, Hóa Khoa và Hóa Kỵ năm can Canh, Hóa Khoa năm can Nhâm.

### Milestones bản 2

| # | Việc | Xong khi |
|---|---|---|
| T1 | Port và sửa lỗi, có test | Đạt phần Kiểm tra ở trên |
| T2 | Form nhập và màn hình 12 cung | Đọc được trên điện thoại nhỏ và ở chế độ chữ to |
| T3 | Lưu nhiều lá số, xuất ảnh | Mở lại lá số cũ không đổi kết quả |
