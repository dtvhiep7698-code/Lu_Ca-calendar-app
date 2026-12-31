# Đưa Lu_Ca lên Google Play: thử kín 14 ngày (M8)

Tài liệu này dành cho chủ dự án. Quy định lấy từ trang trợ giúp của Google, xem ngày 2026-12-31; khi làm hãy đọc lại vì Google có thể đổi.

## Việc chỉ chủ dự án làm được

1. **Tạo tài khoản Google Play Console** loại cá nhân tại <https://play.google.com/console/signup>: trả phí, xác minh danh tính, nhận điều khoản.
2. **Tạo khóa ký** (một lần duy nhất), mở PowerShell rồi chạy lệnh dưới. Tự đặt mật khẩu, không gửi mật khẩu cho ai.

   ```powershell
   & "C:\Android\jdk17\bin\keytool.exe" -genkeypair -v -keystore "$HOME\luca-upload.jks" -alias upload -keyalg RSA -keysize 4096 -validity 10000
   ```

   Cất một bản `luca-upload.jks` và mật khẩu ở nơi an toàn khác. Không đưa file này vào repo.
3. **Ký bản phát hành** (mỗi lần có file `.aab` mới), chạy trong thư mục dự án:

   ```powershell
   & "C:\Android\jdk17\bin\jarsigner.exe" -keystore "$HOME\luca-upload.jks" luca-1.0.0-1.aab upload
   ```

4. **Tạo app trong Play Console:** tên `Lịch Vạn Niên Lu_Ca`, ngôn ngữ mặc định tiếng Việt, loại App, miễn phí. Điền phần "Câu trả lời cho Play Console" bên dưới.
5. **Tạo bản thử kín:** Test and release > Testing > Closed testing > Manage track. Chọn nước, tạo danh sách email người thử ở tab Testers, tải file `.aab` đã ký lên, gửi duyệt.
6. **Gửi link tham gia** cho người thử. Link chỉ hiện sau khi Google duyệt xong bản thử.

## Quy định 12 người, 14 ngày

- Tài khoản cá nhân tạo sau 13/11/2023 cần ít nhất 12 người thử, tham gia liên tục trong 14 ngày gần nhất trước khi xin phát hành.
- Ai rời ra rồi vào lại thì phải tính lại đủ 14 ngày liên tục. Nên mời 15 đến 18 người để dự phòng.
- Google có thể bắt thử thêm nếu người thử ít dùng app. Nhờ mọi người mở app thường xuyên và gửi góp ý.
- Người thử cần điện thoại Android 7 trở lên và tài khoản Google.

## Lưu ý khi đổi từ file APK sang bản Google Play

Bản trên Google Play ký bằng khóa khác nên không cài đè lên các file `luca-m*.apk`. Làm theo thứ tự:

1. Mở từng sự kiện đã thêm vào lịch của máy và bấm "Xóa khỏi lịch của máy", để sau này không bị trùng.
2. Cài đặt > Sao lưu và khôi phục > Tạo file sao lưu, cất ở Google Drive.
3. Gỡ app cũ, cài từ Google Play, khôi phục từ file đó.

## Câu trả lời cho Play Console

| Mục | Trả lời |
|---|---|
| Privacy policy | `https://github.com/dtvhiep7698-code/Lu_Ca-calendar-app/blob/main/PRIVACY.md` |
| App access | Mọi phần dùng được ngay, không cần đăng nhập |
| Ads | Không có quảng cáo. Trang web ngoài mở bằng trình duyệt có thể có |
| Target audience | Đề xuất 18 tuổi trở lên, để không vào nhóm app cho trẻ em |
| Category | Tools (đề xuất) |
| News, health, finance, government | Không |
| Exact alarm (`USE_EXACT_ALARM`) | App lịch, nhắc ngày giỗ và sự kiện đúng giờ người dùng chọn |
| Data safety: có thu thập hoặc chia sẻ dữ liệu | Có |
| Data safety: loại dữ liệu | Approximate location: thu thập và chia sẻ, không bắt buộc, dùng cho App functionality |
| Data safety: xử lý tạm thời (ephemeral) | Không, vì Open-Meteo có thể giữ nhật ký đến 90 ngày |
| Data safety: mã hóa khi gửi | Có (HTTPS) |
| Data safety: tài khoản | App không có tài khoản |

Sự kiện, tên người, ghi chú và lịch không khai là thu thập, vì chỉ rời máy khi người dùng tự bấm chia sẻ, sao lưu hoặc thêm vào lịch. Phần xếp loại nội dung (content rating): trả lời "không" cho bạo lực, tình dục, cờ bạc, ma túy, trò chuyện giữa người dùng. Nút "Gieo quẻ" chỉ mở trang web xem quẻ, không có tiền cược; nếu có câu hỏi về nội dung web bên ngoài thì trả lời đúng là có link.

## Nội dung trang cửa hàng

Hình ảnh: `icon.png` (512 x 512), `feature.png` (1024 x 500), ảnh màn hình (1080 x 2160) trong `vi/` và `en/`.

### Tiếng Việt

**Tên:** Lịch Vạn Niên Lu_Ca

**Mô tả ngắn:** Lịch âm dương chữ to, dễ đọc, nhắc ngày giỗ và lễ. Không quảng cáo.

**Mô tả đầy đủ:**

> Lu_Ca là lịch âm dương dành cho cả nhà, chữ số to và rõ để ông bà cũng xem được.
>
> • Lịch tháng và tờ lịch ngày như cuốn lịch treo tường, từ năm 1900 đến 2100
> • Ngày âm, can chi, tiết khí, giờ hoàng đạo, tuổi xung
> • Nhắc ngày giỗ, sinh nhật, mùng một, rằm theo ngày âm
> • Tính đúng tháng nhuận và tháng thiếu
> • Ghi chú cho từng ngày
> • Gửi ngày giỗ cho người nhà bằng một file
> • Thêm sự kiện vào lịch của máy cho 10 năm tới
> • Đếm ngược đến Tết, thời tiết nơi bạn ở
> • Đổi ngày âm dương hai chiều
> • Chế độ chữ to, tiếng Việt và tiếng Anh
> • Sao lưu và khôi phục khi đổi điện thoại
>
> App không có quảng cáo và không cần tài khoản. Ngày giỗ và ghi chú nằm trên máy bạn, chỉ rời máy khi bạn tự chia sẻ, sao lưu hoặc thêm vào lịch. Lịch và lời nhắc dùng được khi không có mạng.
>
> Phần xem ngày theo quan niệm dân gian, chỉ để tham khảo. Thời tiết từ Open-Meteo.

### English

**Name:** Lịch Vạn Niên Lu_Ca

**Short description:** Vietnamese lunar calendar with large digits and memorial reminders. No ads.

**Full description:**

> Lu_Ca is a Vietnamese lunar calendar for the whole family, with large, clear digits that older people can read.
>
> • Month view and a tear-off style day view, from 1900 to 2100
> • Lunar dates, can chi, solar terms, auspicious hours and conflicting signs
> • Reminders for memorial days, birthdays and other lunar dates
> • Correct handling of leap months and short months
> • Notes for any day
> • Send memorial days to family as a file
> • Add events to your phone calendar for the next 10 years
> • Countdown to Lunar New Year and local weather
> • Convert between solar and lunar dates
> • Large text mode, in Vietnamese and English
> • Backup and restore for a new phone
>
> There are no ads and no account. Memorials and notes stay on your phone unless you share them, back them up or add them to a calendar. The calendar and reminders work offline.
>
> Good and bad day details follow folk belief and are for reference only. Weather by Open-Meteo.

## Lời nhắn cho người thử

> Chào bạn, mình làm app lịch âm Lu_Ca và cần người thử trong 14 ngày để được đưa lên Google Play. Bạn giúp mình nhé:
>
> 1. Gửi mình địa chỉ Gmail bạn dùng trên điện thoại Android.
> 2. Khi mình gửi link, bấm "Trở thành người thử nghiệm" rồi cài app từ Google Play.
> 3. Giữ app ít nhất 14 ngày, đừng rời chương trình thử. Mỗi ngày mở xem lịch một chút.
> 4. Có gì khó đọc, sai ngày hay bị lỗi thì nhắn mình kèm ảnh chụp.
>
> Thử giúp mình: thêm một ngày giỗ, xem có nhắc đúng giờ không, đổi sang chữ to, xem ngày rằm tháng tới có đúng với lịch ở nhà không.

## Mỗi lần tải bản mới

Tăng `versionCode` thêm 1, vì Google Play không nhận lại số cũ. File `.aab` đặt tên theo `luca-<version>-<versionCode>.aab` và không đưa vào repo.
