#!/usr/bin/env node
// Bước 7 – Đợt 1 (08/12/2026): gộp bài trùng nhóm Gym, PT, Pickleball.
// Script này chép nội dung vào 6 BÀI GIỮ trong DB. Phần gộp vào trang danh mục /dong-phuc-gym và
// /dong-phuc-pickleball nằm trong code (GymUniviPage.jsx, PickleballUniviPage.jsx).
// Lý do chọn/bỏ từng đoạn: reports/silo-merge/2026-12-08-dot1-gym-pt-pickleball.md
//
//   node --env-file=.env scripts/merge-dot1-2026-12-08.cjs              # xem trước, không ghi
//   node --env-file=.env scripts/merge-dot1-2026-12-08.cjs --apply      # chép nội dung + FAQ vào bài giữ
//   node --env-file=.env scripts/merge-dot1-2026-12-08.cjs --draft-old  # 16 bài bỏ → nháp (SAU khi deploy redirect và kiểm tra đạt)
//
// --apply: sao lưu nội dung + FAQ cũ vào reports/silo-merge/, chỉ ghi nếu bài chưa bị sửa từ lúc đọc,
// chạy lại không chèn trùng (MARKER).

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const MARKER = "<!-- merge-dot1-2026-12-08 -->";
const SITE = "https://dongphucunivi.com";
const a = (href, text) => `<a target="" rel="noopener noreferrer" href="${SITE}${href}">${text}</a>`;
const ul = (items) => `<ul>${items.map((i) => `<li><p>${i}</p></li>`).join("")}</ul>`;
const table = (head, rows) =>
  `<table class="tiptap-table border-collapse border border-gray-300 dark:border-gray-600"><tbody>` +
  `<tr>${head.map((h) => `<th colspan="1" rowspan="1"><p>${h}</p></th>`).join("")}</tr>` +
  rows.map((r) => `<tr>${r.map((c) => `<td colspan="1" rowspan="1"><p>${c}</p></td>`).join("")}</tr>`).join("") +
  `</tbody></table>`;

// 16 bài bỏ (đợt 1). Redirect: lib/siloRedirects.js.
const OLD_SLUGS = [
  "3-mau-ao-gym-duoc-ua-chuong-tai-univi",
  "quan-ao-tap-gym-chuyen-dung-7-tieu-chi-chon-dung-or-univi",
  "ao-gym-chuyen-dung-cho-phong-tap-pt-and-fitness",
  "ao-gym-hlv-ha-noi-vi-sao-80-phong-tap-chon-univi",
  "ao-gym-nam-chuyen-dung",
  "ao-polo-the-thao-cho-hlv-phong-tap-vi-sao-khac-polo-truyen-thong",
  "may-dong-phuc-phong-tap-gym-chuyen-nghiep-univi",
  "dong-phuc-phong-tap-chuyen-nghiep-cho-gym-fitness",
  "dong-phuc-phong-tap-the-duc-univi",
  "dat-may-dong-phuc-gym-so-luong-lon",
  "dong-phuc-personal-trainer-chon-ao-phu-hop-cho-pt",
  "may-dong-phuc-pickleball-cho-clb-theo-yeu-cau-or-univi",
  "dong-phuc-pickleball-cho-cau-lac-bo",
  "dong-phuc-pickleball-nhom-univi",
  "dong-phuc-pickleball-univi-kho-thoang-3s-thiet-ke-doc-ban-tu-10-ao",
  "ao-pickleball-8-tieu-chi-lua-chon-cho-nguoi-choi-2026",
];

// Mỗi bài giữ: inserts = [anchor duy nhất, HTML chèn NGAY TRƯỚC anchor]; replace = [đoạn cũ, đoạn mới]; faqs = FAQ thêm cuối.
// Bài 20-mau-ao-gym-…: không chép gì (xem báo cáo) — chỉ redirect.
const TARGETS = {
  // ← quan-ao-tap-gym-chuyen-dung-7-…, ao-gym-chuyen-dung-cho-phong-tap-…, ao-gym-hlv-ha-noi-…
  "ao-gym-cach-chon-ao-tap-phu-hop-cho-hlv-va-phong-gym": {
    inserts: [
      [
        "<h2><strong>6. Thiết kế áo gym chuyên nghiệp cần chú ý điều gì?</strong></h2>",
        MARKER +
          "<h3>5.1. Bảng chọn nhanh 5 dòng vải theo ưu tiên</h3>" +
          "<p>Khi đã trả lời được ai mặc và mặc ở đâu, có thể khoanh vùng dòng vải theo bảng dưới, rồi kiểm tra lại trên áo mẫu.</p>" +
          table(
            ["Ưu tiên chính", "Dòng nên xem xét", "Vai trò phù hợp", "Cần xác nhận khi duyệt mẫu"],
            [
              ["Nhanh khô, nhẹ, dễ triển khai", "UNI QUICKDRY", "Hội viên, cardio, sự kiện", "Độ hồi form, màu và logo sau giặt"],
              ["Mềm, mát, mặc nhiều giờ", "UNI SUPERCOOL", "HLV, PT, Fitness Coach", "Độ ôm, vùng nách, độ hồi form"],
              ["Mỏng, nhẹ, thoáng", "UNI AIR", "Lớp cường độ cao, phòng tập nóng", "Độ ổn định của cấu trúc lỗ thoáng"],
              ["Polo thể thao lịch sự", "UNI COOL PIQUÉ", "PT, quản lý, lễ tân", "Bo cổ, độ đứng form, thoát ẩm"],
              ["Bề mặt dệt sang trọng", "UNI ELITE", "HLV, quản lý, sự kiện", "Màu, họa tiết dệt, độ bền sau giặt"],
            ]
          ) +
          "<h3>5.2. Co giãn và hồi form là hai chuyện khác nhau</h3>" +
          "<p>Co giãn là vải kéo ra được bao xa; hồi form là vải có trở lại gần hình dáng ban đầu sau khi kéo hay không. Co giãn giúp áo đi theo chuyển động của vai, lưng, ngực. Hồi form mới quyết định áo có bai ở cổ, vai, gấu sau vài tháng hay không. Áo giãn tốt nhưng hồi form kém vẫn nhanh xuống cấp.</p>" +
          "<p>Khi thử mẫu, hãy nâng tay qua đầu, xoay vai, gập người, squat và plank, rồi xem nách có bị kéo căng, gấu có cuộn lên, logo có biến dạng theo vải không.</p>",
      ],
      [
        "<h3>6.3. Chọn màu theo nhận diện</h3>",
        "<p>Fit body không có nghĩa là cắt nhỏ hơn size thường. Một form ôm gọn phải được tính đồng thời ở vai, ngực, eo, gấu và tay áo, cùng độ đàn hồi của vải. Còn compression fit (ôm sát, có lực nén) chỉ nên dùng cho mục tiêu tập chuyên biệt, không nên áp đại trà cho đồng phục nhân sự.</p>",
      ],
      [
        "<h3>6.4. Đặt logo ở vị trí có chủ đích</h3>",
        "<p>Nếu chưa có màu riêng, có thể bắt đầu từ hai nhóm:</p>" +
          ul([
            "<strong>Nhóm cơ bản: đen, trắng, xám.</strong> Đen dễ phối, ít lộ bẩn; trắng làm nổi logo nhưng cần bảo quản kỹ; xám trung tính, dễ dùng lâu dài. Nếu cả đội chỉ mặc màu trung tính, cần thêm dấu hiệu vai trò để hội viên phân biệt HLV, lễ tân và người tập.",
            "<strong>Nhóm performance: navy, charcoal, olive.</strong> Giữ hình ảnh cao cấp mà không phô trương. Dùng làm màu nền, rồi đưa màu thương hiệu vào vai áo, viền cổ hoặc logo.",
          ]) +
          `<p>Dù chọn nhóm nào, hãy chốt bằng mã màu cụ thể trên ${a("/bang-mau", "bảng màu")} để các đợt đặt sau và các cơ sở khác nhau không lệch sắc độ.</p>`,
      ],
    ],
    faqs: [
      [
        "Áo gym co giãn tốt có chắc là bền form không?",
        "Chưa chắc. Co giãn là vải kéo ra được bao xa, còn hồi form là vải có trở lại hình dáng cũ hay không. Áo giãn tốt nhưng hồi form kém vẫn bai cổ, vai, gấu sau thời gian mặc. Khi thử mẫu, hãy kéo căng rồi thả, và hỏi xưởng về độ hồi form của đúng mã vải.",
      ],
    ],
  },

  // ← ao-gym-nam-chuyen-dung
  "ao-tap-gym-cho-nam-chon-kieu-form-va-chat-lieu-phu-hop": {
    inserts: [
      [
        "<h2><strong>3. Nên chọn form ôm vừa, tiêu chuẩn hay rộng?</strong></h2>",
        MARKER +
          "<h3>2.5 Áo raglan, polo gym và compression</h3>" +
          "<p><strong>Raglan</strong> có đường tay chạy chéo từ cổ xuống nách, thường cho vai nhiều khoảng chuyển động hơn áo tay tra thường. Người tập sức mạnh nên chọn thân áo đủ dài để che khi squat hoặc deadlift, nhưng không rộng đến mức mắc vào máy.</p>" +
          "<p><strong>Polo gym</strong> hợp PT, HLV hoặc quản lý sàn cần hình ảnh chỉn chu. Khác polo văn phòng dày, polo gym cần vải nhẹ, thoát ẩm, có co giãn và phần cổ không gây bí.</p>" +
          "<p><strong>Compression</strong> ôm sát và có lực nén, giúp giảm vải thừa. Nhưng áo bó thông thường không phải là compression kỹ thuật, và hiệu quả còn phụ thuộc mức nén, thiết kế và cơ thể. Với đồng phục cho nhiều người, form ôm vừa (athletic fit) dễ ứng dụng hơn.</p>",
      ],
      [
        "<h2><strong>6. Khi nào nên đặt áo đồng phục cho PT hoặc phòng gym?</strong></h2>",
        "<h3>Kiểm tra áo trong 8 bước trước khi chốt</h3>" +
          ul([
            "Xác định người mặc: người tập, PT, HLV, head coach hay quản lý.",
            "Xác định bài tập chính: sức mạnh, HIIT, functional training, kickfit hay cardio.",
            "Hỏi rõ thành phần sợi, cách vải quản lý mồ hôi và định lượng vải.",
            "Mặc thử rồi nâng tay, xoay vai, squat, chống đẩy, gập thân.",
            "Đánh giá lưng, nách, ngực sau khi cơ thể đã nóng lên, không chỉ sờ áo lúc khô.",
            "Kiểm tra cổ, đường may, gấu áo và vị trí logo.",
            "Hỏi điều kiện thử độ bền màu, hướng dẫn giặt và khả năng đặt bổ sung.",
            "Với phòng tập: chuẩn hóa mã màu, bảng size, file logo và vai trò người mặc.",
          ]) +
          "<p>Logo cũng cần hợp với nền vải: ngực trái thường ít biến dạng hơn vai hoặc sườn; in chuyển nhiệt hợp họa tiết phức tạp; ép nhiệt, in lụa hoặc thêu hợp bố cục khác. Cách nào cũng nên thử trên vải thật để kiểm tra độ bám và nguy cơ cọ vào da.</p>",
      ],
    ],
    // Case The One Kickfit: cuối mục 6, ngay trước khối liên hệ cuối bài.
    appendBefore: [
      " và phương án triển khai theo nhu cầu.</p><p></p><p><strong>UNIVI SPORTS UNIFORM",
      "<h3>Phản hồi thực tế từ HLV The One Kickfit</h3>" +
        "<p>PT Bùi Quốc Huy (Boxing, tăng cơ, giảm mỡ) nhận xét áo ôm body, co giãn tốt, rất nhẹ, và anh không thấy bí khi tập liên tục 4–5 tiếng; áo cũ của anh dày, giữ mồ hôi và nhanh nặng người. Một HLV khác đánh giá áo nhẹ, thoáng và thoát mồ hôi tốt. Đây là cảm nhận chủ quan trong ca làm việc thật, không thay cho phép thử trong phòng thí nghiệm, nhưng nó chỉ đúng những điểm người mua nên kiểm tra: áo có cản chuyển động, có bết khi ra mồ hôi, có mặc được suốt ca không.</p>" +
        `<p>Anh Huy cũng cho rằng đồng phục giúp hội viên nhận ra ngay ai là HLV. Xem đầy đủ ${a("/feedback/feedback-the-one-kickfit", "feedback The One Kickfit")}.</p>`,
    ],
    faqs: [
      [
        "Áo gym nam nặng bao nhiêu là phù hợp?",
        "Không có một con số chung. Cần phân biệt định lượng vải (GSM) với trọng lượng chiếc áo hoàn thiện; áo cổ tròn, polo, dài tay hay có khóa kéo đều khác nhau. Hãy hỏi thông số của đúng mẫu và mặc thử trong bài tập thật.",
      ],
      [
        "Bao lâu nên thay đồng phục gym cho PT?",
        "Không nên thay theo một mốc thời gian cứng. Hãy kiểm tra độ đàn hồi, form, màu, cổ và tay áo, bề mặt vải và logo. Khi áo mất diện mạo hoặc gây khó chịu khi vận động thì thay hoặc bổ sung theo tình trạng thực tế.",
      ],
    ],
  },

  // ← ao-polo-the-thao-cho-hlv-phong-tap-vi-sao-khac-polo-truyen-thong
  // Thay luôn đoạn số liệu chưa xác minh (27-can-xac-minh.md #1, #9, #10) bằng phần định tính của bài gộp.
  "polo-hay-ao-thun-the-thao-phong-tap-univi": {
    replace: [
      [
        "<p>Tuy nhiên, không phải áo polo nào cũng phù hợp với môi trường thể thao. Áo polo truyền thống làm từ cotton hoặc pha polyester thấp cấp có trọng lượng 250–300g, khô chậm sau khi thấm mồ hôi (60–120 phút), và dễ bai nhão, xù lông sau 20–30 lần giặt.</p><p><strong>Áo polo thể thao chuyên dụng</strong> của <strong>Đồng phục Univi</strong> hoàn toàn khác: làm từ Polyester hoặc Polyamide cao cấp pha spandex 12–25%, co giãn gấp 3–5 lần so với polo thường. Trọng lượng chỉ từ 150–200g, khô trong 10–15 phút nhờ công nghệ <strong>UNI DRY</strong> - vải hoạt động như một chiếc van một chiều, mồ hôi chỉ thoát ra ngoài, không bao giờ thấm ngược vào da.</p>",
        MARKER +
          "<p>Tuy nhiên, không phải áo polo nào cũng hợp với phòng tập. Polo truyền thống sinh ra cho công sở: vải nhiều cotton, dệt dày để đứng form, nên đẹp khi đứng yên nhưng bất tiện khi vận động:</p>" +
          ul([
            "<strong>Ngậm mồ hôi:</strong> vải giữ ẩm lâu, áo nặng và dính vào người sau vài giờ đứng lớp.",
            "<strong>Thiếu co giãn:</strong> vai và nách bị giật ngược khi HLV giơ tay cao hoặc thị phạm động tác.",
            "<strong>Lộ vệt mồ hôi:</strong> ngực và lưng loang ẩm, HLV mất tự tin khi chuyển từ sàn tập sang bàn tư vấn.",
          ]) +
          `<p><strong>Áo polo thể thao</strong> giữ vẻ lịch sự của cổ bẻ nhưng dùng vải thể thao nhẹ, co giãn, mềm mặt da, được xử lý thoát ẩm ${a("/cong-nghe-uni-dry", "UNI DRY")} để mồ hôi được dẫn ra mặt ngoài vải rồi bay hơi. Câu hỏi cần đặt ra không phải “nhìn có đứng đắn không” mà là “áo có cho HLV vận động thoải mái suốt ca không”.</p>`,
      ],
    ],
    inserts: [
      [
        "<p></p><p><strong>UNIVI SPORTS UNIFORM — YOUR UNIFORM, YOUR BRAND!</strong>",
        "<h3>Chọn vải cho áo polo phòng tập theo nhu cầu</h3>" +
          table(
            ["Nhu cầu", "Dòng vải gợi ý", "Phù hợp"],
            [
              ["Mềm, mát, co giãn cao", "UNI SUPERCOOL", "PT cá nhân, HLV Yoga, Pilates"],
              ["Nhẹ, khô nhanh, vận động nặng", "UNI QUICKDRY", "HLV Gym, Kickfit, Boxing, Group X"],
              ["Mỏng nhẹ, thoáng gió", "UNI AIR", "Hoạt động ngoài trời, sự kiện"],
              ["Bề mặt polo truyền thống, lịch sự", "UNI COOL PIQUÉ", "Quản lý sàn, giám sát, HLV trưởng"],
              ["Họa tiết dệt sang trọng", "UNI ELITE", "HLV cao cấp, sự kiện, giải đấu"],
            ]
          ) +
          "<p>Một cách làm phổ biến là giữ chung bảng màu thương hiệu nhưng tách chất liệu: HLV mặc vải co giãn cao, còn quản lý và lễ tân mặc vải đứng form hơn.</p>" +
          "<h3>Dấu hiệu nên nâng cấp đồng phục cho HLV</h3>" +
          ul([
            "HLV thường xuyên phàn nàn áo nóng, ngứa hoặc có mùi sau vài giờ làm việc.",
            "Áo bị giật, kéo nách mỗi khi thị phạm động tác.",
            "Áo quá giống áo văn phòng, làm nhạt tinh thần thể thao của phòng tập.",
            "Mỗi cơ sở hoặc mỗi HLV mặc một kiểu, một màu.",
            "Chuỗi đang mở thêm cơ sở và cần lưu rập, giữ chuẩn màu cho các lần đặt sau.",
          ]) +
          `<p>Xem thêm ${a("/dong-phuc-gym", "đồng phục Gym")} và ${a("/giai-phap-2s", "giải pháp 2S Uniform")}.</p>`,
      ],
    ],
  },

  // ← dat-may-dong-phuc-gym-so-luong-lon
  // Đổi hướng bài sang "chuỗi phòng tập" (duyệt 08/12/2026): tiêu đề cũ "May Đồng Phục Gym Cho HLV, PT Và Hội Viên"
  // trùng ý định với /dong-phuc-gym. Slug giữ nguyên. Phân vai: /giai-phap-2s giới thiệu gói giải pháp, bài này
  // hướng dẫn cách triển khai và link sang /giai-phap-2s.
  "dong-phuc-chuoi-phong-tap": {
    set: {
      title: "Đồng Phục Chuỗi Phòng Tập: Cách Đồng Bộ Nhiều Cơ Sở",
      meta: "Cách triển khai đồng phục cho chuỗi phòng tập nhiều cơ sở: chuẩn hóa mẫu, gom size, đặt bổ sung khi tuyển thêm nhân sự, giữ màu đồng nhất giữa các lô.",
    },
    prepend:
      MARKER +
      `<p>Với chuỗi phòng tập, khó nhất không phải chọn một mẫu áo đẹp mà là giữ mẫu đó giống nhau ở mọi cơ sở và qua mọi đợt đặt: cùng màu, cùng form, cùng vị trí logo, kể cả khi nhân sự thay đổi liên tục. Bài viết đi từ cách chọn đồng phục theo vai trò (HLV, PT, lễ tân, hội viên) đến cách gom size, đặt số lượng lớn và lưu mẫu chuẩn cho các lần đặt bổ sung (mục 4.5 và 4.6). Nếu cần một gói trọn vẹn cho cả nhân sự và hội viên, xem ${a("/giai-phap-2s", "giải pháp 2S Uniform")} của Univi.</p>`,
    inserts: [
      [
        '<h2><span style="color: rgb(0, 0, 0);"><strong>5. Vì Sao Chọn UNIVI Cho Dự Án Đồng Phục Gym?</strong></span></h2>',
        MARKER +
          "<h3>4.5 Khi đặt số lượng lớn hoặc cho nhiều cơ sở</h3>" +
          "<p>Đừng chỉ ghi “500 áo”. Bảng số lượng nên tách theo mẫu, màu, form, size, cơ sở và đợt giao, để xưởng kiểm tra được tổng số và phòng tập cấp phát nhanh khi nhận hàng. Hãy thu size từ người mặc thật nếu có thể; phần dự phòng cho nhân sự chưa tuyển cần đánh dấu riêng. Không coi bảng size của hai nhà cung cấp là tương đương, vì mỗi form có số đo khác nhau.</p>" +
          "<p>Tiến độ nên tính từ ngày chốt brief và duyệt mẫu, không phải từ tin nhắn đầu tiên, và cần khoảng đệm trước ngày khai trương, giải đấu hoặc chiến dịch hội viên. Đừng bỏ bước duyệt mẫu để đổi lấy vài ngày: sai cả lô tốn hơn nhiều.</p>" +
          "<p>Sau lô đầu, lưu lại mã mẫu, loại vải, mã màu, logo, vị trí in, bảng size và ảnh mẫu chuẩn, kèm ghi chú size nào thiếu, vị trí nào cần thêm áo, lỗi nào cần chỉnh. Hồ sơ này giúp cơ sở mới đặt bổ sung mà không phải làm lại từ đầu.</p>" +
          "<h3>4.6 Checklist trước khi xác nhận đơn</h3>" +
          ul([
            "Danh sách người mặc đã chia theo vai trò chưa?",
            "Mỗi vai trò đã có sản phẩm, form và chất liệu phù hợp chưa?",
            "Số lượng đã tách theo mẫu, màu, size và cơ sở chưa?",
            "Logo, màu và kỹ thuật hoàn thiện đã duyệt trên mẫu thật chưa?",
            "Mẫu thử đã được mặc trong ca làm việc thật chưa?",
            "Báo giá ghi rõ phạm vi thiết kế, sản xuất, đóng gói và giao hàng chưa?",
            "Tiến độ đã tính thời gian duyệt mẫu và khoảng đệm chưa?",
            "Tiêu chí nghiệm thu và cách xử lý sai lệch đã rõ chưa?",
            "Hồ sơ mẫu chuẩn có được lưu cho lần đặt sau không?",
          ]),
      ],
    ],
    faqs: [
      [
        "Đặt đồng phục cho nhiều cơ sở cùng lúc cần chuẩn bị gì?",
        "Chuẩn bị bảng số lượng tách theo mẫu, màu, form, size, cơ sở và đợt giao; thu size từ người mặc thật; chốt một file logo và mã màu duy nhất; và hẹn ngày cần hàng có khoảng đệm sau bước duyệt mẫu. Sau lô đầu, lưu hồ sơ mẫu chuẩn để cơ sở mới đặt bổ sung không bị lệch.",
      ],
    ],
  },

  // ← dong-phuc-personal-trainer-chon-ao-phu-hop-cho-pt
  "dong-phuc-pt-chuyen-nghiep-giai-phap-xay-dung-hinh-anh-huan-luyen-vien-hien-dai": {
    inserts: [
      [
        '<h2><span style="color: rgb(15, 71, 97);"><strong>9. Kết luận</strong></span></h2>',
        MARKER +
          "<h3>8.5. Một mẫu cho cả đội PT hay tách theo vai trò?</h3>" +
          "<p>Có ba cách thường gặp. <strong>Một mẫu thống nhất</strong> hợp khi các PT có vai trò và môi trường giống nhau: dễ giữ nhận diện, chỉ cần chọn size riêng. <strong>Một thiết kế, nhiều màu</strong> hợp khi cần phân biệt nhóm hoặc ca làm, nhưng các màu phải được kiểm soát để tổng thể không rời rạc. <strong>Tách theo vai trò</strong> hợp khi PT, lễ tân và quản lý có nhu cầu khác nhau rõ; trước khi tách, hãy chắc rằng phòng tập quản lý được số phiên bản đó khi đặt bổ sung.</p>" +
          "<p>Đồng phục PT hướng tới thị phạm, di chuyển và trao đổi với học viên; đồng phục nhân viên Gym phụ thuộc từng vị trí; áo hội viên hay áo sự kiện chọn theo chương trình cụ thể. Ba nhóm có thể chung một hệ màu nhưng không nhất thiết chung một cấu hình.</p>" +
          "<h3>8.6. Sai lầm nên tránh khi đặt áo cho PT</h3>" +
          ul([
            "<strong>Chọn áo chỉ dựa trên ảnh mẫu</strong> mà không mặc thử khi vận động.",
            "<strong>Dùng cùng một size cho cả đội</strong> thay vì tổng hợp size từng người theo bảng size của đúng mẫu.",
            "<strong>Đổi file logo hoặc mã màu giữa chừng</strong>: hãy chốt một phiên bản duy nhất cho đơn hàng.",
            "<strong>Không lưu bản thiết kế đã duyệt</strong>, nên lần đặt thêm mất thời gian dò lại mẫu, màu, vị trí logo.",
            "<strong>Chỉ so giá</strong> mà không so trên cùng tiêu chí về vải, form và kỹ thuật logo.",
          ]),
      ],
    ],
    faqs: [
      [
        "Có nên dùng chung một mẫu áo cho toàn bộ đội ngũ PT không?",
        "Được, nếu các PT có vai trò và môi trường làm việc giống nhau; chỉ cần chọn size riêng từng người. Nếu cần phân biệt nhóm hoặc ca, có thể giữ một thiết kế và đổi màu. Nếu PT, lễ tân và quản lý có nhu cầu khác hẳn, nên tách mẫu theo vai trò nhưng giữ chung hệ màu và logo.",
      ],
    ],
  },

  // ← ao-pickleball-8-tieu-chi-lua-chon-cho-nguoi-choi-2026
  "quan-ao-pickleball-2026-chon-sao-cho-dung-khi-ra-san": {
    inserts: [
      [
        "<h2><strong>4. 6 Xu Hướng Quần Áo Pickleball Chiếm Sóng Năm 2026</strong></h2>",
        MARKER +
          "<h3>3.5. Áo Pickleball khác áo Tennis ở đâu?</h3>" +
          "<p>Hai môn cùng cần áo nhẹ, thoát mồ hôi tốt và vai áo linh hoạt, nhưng khác nhau ở nhịp di chuyển và phong cách:</p>" +
          table(
            ["Tiêu chí", "Áo Pickleball", "Áo Tennis"],
            [
              ["Nhịp di chuyển", "Quãng chạy ngắn, đổi hướng liên tục, nhiều tình huống sát lưới", "Bao sân rộng, quãng chạy dài hơn"],
              ["Kiểu dáng", "Năng động, dễ cá nhân hóa theo nhóm", "Thường thanh lịch, tối giản"],
              ["Phong cách", "Color block, chuyển màu, họa tiết đội", "Ngôn ngữ cổ điển, truyền thống hơn"],
            ]
          ) +
          "<p>Ngoài polo và cổ tròn, <strong>áo raglan</strong> (đường tay chéo từ cổ xuống nách) cho vai khoảng mở rộng hơn, còn <strong>áo in chuyển nhiệt</strong> hợp đội muốn màu và họa tiết chạy toàn thân áo.</p>",
      ],
    ],
  },
};

function mergedPost(post, cfg) {
  let out = post.content || "";
  if (out.includes(MARKER)) return { already: true };
  for (const [from, to] of cfg.replace || []) {
    const n = out.split(from).length - 1;
    if (n !== 1) throw new Error(`[${post.slug}] Đoạn cần thay xuất hiện ${n} lần (cần 1): ${from.slice(0, 80)}`);
    out = out.replace(from, to);
  }
  for (const [anchor, html] of cfg.inserts || []) {
    const n = out.split(anchor).length - 1;
    if (n !== 1) throw new Error(`[${post.slug}] Anchor xuất hiện ${n} lần (cần 1): ${anchor.slice(0, 80)}`);
    out = out.replace(anchor, html + anchor);
  }
  if (cfg.appendBefore) {
    // anchor = "<đuôi đoạn cuối mục></p>" + "<p></p><p><strong>UNIVI SPORTS UNIFORM": chèn sau </p> đầu tiên của anchor
    const [anchor, html] = cfg.appendBefore;
    const n = out.split(anchor).length - 1;
    if (n !== 1) throw new Error(`[${post.slug}] Anchor xuất hiện ${n} lần (cần 1): ${anchor.slice(0, 80)}`);
    const cut = out.indexOf(anchor) + anchor.indexOf("</p>") + 4;
    out = out.slice(0, cut) + html + out.slice(cut);
  }
  if (cfg.prepend) out = cfg.prepend + out;
  if (!out.includes(MARKER)) throw new Error(`[${post.slug}] Thiếu MARKER sau khi gộp`);
  const faqs = [...(post.faqs || [])];
  const have = new Set(faqs.map((f) => f.question.trim().toLowerCase()));
  for (const [question, answer] of cfg.faqs || []) {
    if (!have.has(question.toLowerCase())) faqs.push({ _id: new mongoose.Types.ObjectId(), question, answer });
  }
  return { content: out, faqs, set: cfg.set || {} };
}

const words = (h) => h.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;

(async () => {
  const apply = process.argv.includes("--apply");
  const draftOld = process.argv.includes("--draft-old");
  if (!process.env.MONGODB_URI) throw new Error("Thiếu MONGODB_URI (chạy với --env-file=.env)");
  await mongoose.connect(process.env.MONGODB_URI);
  const posts = mongoose.connection.db.collection("posts");
  const dir = path.join(__dirname, "..", "reports", "silo-merge");

  // Đọc và gộp hết trước, chỉ ghi khi mọi bài đều qua kiểm tra anchor.
  const plan = [];
  for (const [slug, cfg] of Object.entries(TARGETS)) {
    const post = await posts.findOne({ slug });
    if (!post) throw new Error(`Không thấy bài giữ ${slug}`);
    if (post.isDraft) throw new Error(`Bài giữ ${slug} đang là nháp`);
    const r = mergedPost(post, cfg);
    if (r.already) console.log(`= ${slug}: đã gộp trước đó, bỏ qua.`);
    else {
      console.log(
        `+ ${slug}: ${words(post.content)} → ${words(r.content)} chữ (+${words(r.content) - words(post.content)}); FAQ ${(post.faqs || []).length} → ${r.faqs.length}`
      );
      for (const [k, v] of Object.entries(r.set)) console.log(`    ${k}: "${post[k]}"\n      → "${v}"`);
      plan.push({ post, ...r });
    }
  }

  if (!apply && plan.length) {
    const prev = path.join(dir, "preview-dot1");
    fs.mkdirSync(prev, { recursive: true });
    for (const p of plan) fs.writeFileSync(path.join(prev, `${p.post.slug}.html`), p.content);
    console.log(`Xem trước — HTML sau gộp ở ${path.relative(process.cwd(), prev)}/ (không commit). Thêm --apply để ghi.`);
  }

  if (apply && plan.length) {
    fs.mkdirSync(dir, { recursive: true });
    const backup = path.join(dir, `backup-dot1-${Date.now()}.json`);
    fs.writeFileSync(
      backup,
      JSON.stringify(plan.map(({ post }) => ({ _id: post._id, slug: post.slug, title: post.title, meta: post.meta, content: post.content, faqs: post.faqs })), null, 1)
    );
    console.log(`Sao lưu: ${path.relative(process.cwd(), backup)}`);
    for (const p of plan) {
      const res = await posts.updateOne(
        { _id: p.post._id, content: p.post.content },
        { $set: { ...p.set, content: p.content, faqs: p.faqs, updatedAt: new Date() } }
      );
      if (res.modifiedCount !== 1) throw new Error(`${p.post.slug} vừa bị sửa ở nơi khác — dừng. Chạy lại.`);
      console.log(`Đã ghi ${p.post.slug}`);
    }
  }

  const old = await posts.find({ slug: { $in: OLD_SLUGS } }, { projection: { slug: 1, isDraft: 1 } }).toArray();
  if (old.length !== OLD_SLUGS.length) console.log(`! Chỉ thấy ${old.length}/${OLD_SLUGS.length} bài bỏ trong DB`);
  const live = old.filter((p) => !p.isDraft).length;
  console.log(`Bài bỏ: ${live} đang đăng, ${old.length - live} nháp.`);
  if (draftOld) {
    const res = await posts.updateMany({ slug: { $in: OLD_SLUGS } }, { $set: { isDraft: true } });
    console.log(`Đã chuyển ${res.modifiedCount} bài bỏ sang nháp (không xoá).`);
  }
  await mongoose.disconnect();
})().catch(async (e) => {
  console.error("Lỗi:", e.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
