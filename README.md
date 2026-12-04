# Smeech Lab · ĐTCL Mùa 19

Công cụ chạy trên trình duyệt để tìm đội mở khóa Smeech ở cấp 9 và nhìn các thay đổi cần làm trước và sau khi mở. Không kết nối tài khoản game, không lấy dữ liệu người chơi. Lựa chọn lưu trên thiết bị.

## GitHub Pages

Chọn **Settings → Pages → Deploy from a branch → main / (root)**. Không cần build, server hoặc thư viện ngoài. Các tệp HTML, CSS và ES modules sử dụng đường dẫn tương đối để chạy dưới tên repo.

- `engine.mjs`: tính tộc hệ, giới hạn ô, ấn, sao K/DA, gợi ý đổi bài.
- `search.mjs`: chạy tìm kiếm giới hạn trong worker. Không phải tìm kiếm toàn bộ tổ hợp.
- `roster.mjs`: ảnh chụp dữ liệu 94 tướng Mùa 19 từ bảng [TFT Ninja](https://tft.ninja/sets/19/units). Không kéo dữ liệu meta trực tiếp.
- `portraits.webp`: ảnh tướng Riot từ bảng TFT Ninja, ảnh Smeech từ [La Casita del TFT](https://lacasitadeltft.com/en/tierlist/comps/19/how-to-unlock-smeech). Tài sản game thuộc Riot Games. Trang fan không được Riot bảo trợ.
- MetaTFT và Mobalytics là nguồn tham khảo cho hai bài cuối trận. Kiểm tra lại điều kiện trong game nếu bản vá thay đổi. Không tính các cơ chế đặc biệt của Collab, Sona hay nâng cấp cộng mốc.

Thử các nút bàn mẫu để kiểm tra thứ tự chuyển bài.

## Bố cục ghép nâng cao

Trang chính dùng `planner.mjs` và `planner-core.mjs`: chọn Mở khóa Smeech, Thứ Hạng Tộc Hệ, Jazz hoặc Collab. Collab nhập thủ công các tướng có hệ trong trận. Nhập và sao chép mã Team Planner Mùa 19 (chỉ tướng, không có sao, đồ, hay vị trí). Mã tướng đối chiếu từ [PivotTFT](https://www.pivottft.com/builder/) và định dạng từ [Turny](https://docs.turny.gg/reference/card-data/tft). Bàn đã chọn chuyển qua `xoay-bai.html` để so với bài cuối trận. Bộ tìm có giới hạn, không bảo đảm liệt kê mọi nghiệm; thứ hạng kết quả dựa vào số hệ và ít thay tướng, không phải xếp hạng meta.

Kiểm thử: `node --test engine.test.mjs planner.test.mjs`.
