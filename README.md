# LexiUp

Mở `index.html` trong trình duyệt để học. Tệp này chứa giao diện, phông chữ, hình minh họa và dữ liệu từ vựng. Có thể dùng trực tiếp hoặc đưa riêng tệp này lên hosting tĩnh như GitHub Pages. Phần học chữ và bài tập chạy được khi mở tệp đã tải về mà không có mạng.

## Học và ôn

- Trang chủ cho chọn kho từ, cấp độ và chủ đề. Nút học ưu tiên hoàn thành chủ đề đang học dở, tối đa 10 từ mỗi lượt và có xét số từ còn thiếu của mục tiêu hôm nay.
- Thư viện tìm theo từ, nghĩa tiếng Việt có dấu hoặc không dấu, cụm từ và chủ đề. Có thể lưu từ yêu thích, thêm hoặc sửa từ riêng, chọn cả nhóm hay một từ để học.
- Ôn tập lấy các từ đến hạn trong kho hiện tại, không giới hạn theo cấp độ. Lịch có 5 khoảng cách là 1, 3, 7, 14 và 30 ngày. Ôn tự do không thay đổi lịch.
- Điểm và lịch ôn được ghi theo từng câu. Mục tiêu ngày đếm từ mới, mỗi từ một lần dù có phải làm lại. Các lượt ôn vẫn đóng góp vào chuỗi ngày học.
- Dùng phím 1–4 để chọn đáp án, Enter để tiếp tục và Esc để tạm dừng. Có thể tiếp tục buổi đang dở trong cùng tab sau khi tải lại trang.

## Kho từ

| Kho | B1 | B2 | C1 | Tổng |
| --- | ---: | ---: | ---: | ---: |
| Tất cả từ | 1.001 | 1.631 | 270 | 2.902 |
| IELTS Reading | 233 | 659 | 202 | 1.094 |

Có 26 chủ đề. Từng kho và cấp độ chỉ hiện các chủ đề có từ phù hợp. IELTS là tập con của kho đầy đủ, có thêm 61 mục đã có hồ sơ đọc hiểu trong dữ liệu trước đây. Hai kho dùng chung ID và tiến độ, kể cả khi nghĩa, chủ đề và ví dụ được thay đổi theo ngữ cảnh. Các cấp độ mang tính hướng dẫn. Ví dụ do người biên tập soạn. Danh sách không xác nhận từ xuất hiện trong một đề thi cụ thể.

## Sao lưu và quyền riêng tư

Dữ liệu học nằm trong `localStorage` của trình duyệt. Buổi học đang dở nằm trong `sessionStorage`. Trang không có tài khoản hay đồng bộ máy chủ. Nên dùng một tab khi học. Khi đổi thiết bị, hồ sơ trình duyệt, đường dẫn tệp cục bộ hoặc địa chỉ web, hãy xuất bản sao trong Cài đặt và khôi phục ở nơi mới. Bản sao lưu tiến độ LexiUp 2.1 vẫn được hỗ trợ.

Tính năng phát âm ưu tiên giọng thiết bị. Nếu không có giọng phù hợp, chế độ dự phòng có thể gửi từ hoặc câu cần đọc đến Youdao hoặc Google Translate. Có thể tắt **Giọng đọc dự phòng** trong Cài đặt. Để nghe ngoại tuyến, thiết bị cần có giọng tiếng Anh cục bộ.

## Bảo trì

- Sửa từ trong `data/vocabulary-export.json`. Giữ nguyên `metadata.id`. Dữ liệu đầy đủ gồm nghĩa nền, hồ sơ `metadata.ielts`, dấu chọn `metadata.ieltsSelection`, ghi chú biên tập và đối chiếu nguồn. Không chứa tiến độ cá nhân.
- Sửa giao diện và hành vi trong `src/`. Phông Plus Jakarta Sans đi kèm giấy phép trong `src/OFL.txt`.
- Chạy `python build.py` bằng Python 3.10 trở lên. Tập lệnh kiểm tra số lượng, trường bắt buộc, trùng ID và trùng từ trước khi tạo lại `index.html`. Phần đối chiếu nguồn được giữ riêng trong JSON để giảm dung lượng trang. Sửa trực tiếp tệp HTML sẽ bị ghi đè ở lần dựng kế tiếp.
- Các tệp trong `backups/` chỉ để đối chiếu mã và dữ liệu. Bản trước khi nâng cấp nằm trong `index.before-refresh-2026-12-15.html`, `vocabulary.before-refresh-2026-12-15.json` và `readme.before-refresh-2026-12-15.md`. Những bản này cùng nằm trên máy và không thay thế bản sao tiến độ cá nhân.

## Kiểm thử

Chạy máy chủ cục bộ từ thư mục dự án.

```powershell
python -m http.server 8176 --bind 127.0.0.1
```

Trong cửa sổ lệnh khác, chạy bộ kiểm tra bằng Playwright CLI với Chrome đã cài. Bộ kiểm tra dùng hồ sơ tạm riêng, có dữ liệu giả lập và đóng sau khi chạy.

```powershell
npx --yes --package @playwright/cli playwright-cli -s=lexiup-check open http://127.0.0.1:8176/ --browser=chrome
npx --yes --package @playwright/cli playwright-cli -s=lexiup-check run-code --filename=tests/smoke.js
npx --yes --package @playwright/cli playwright-cli -s=lexiup-check close
```
